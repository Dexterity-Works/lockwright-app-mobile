import { JobStatus } from './constants'
import { deleteJobFile } from './JobFileReader'
import { processJob } from './JobWorker'
import { acquireDbWriteGuard, releaseDbWriteGuard } from '../utils/dbGuard'
import { logger } from '../utils/logger'

/**
 * Orchestrates job queue processing.
 *
 * @param {Object} params
 * @param {Function} params.createRecord - From useCreateRecord hook.
 * @param {Function} params.getRecord - Fetches a record by ID from the active vault.
 * @param {Function} params.updateRecord - Updates a record in the active vault.
 * @param {string} params.activeVaultId - The currently active vault ID.
 * @param {Object} params.vaultClient - The PearpassVaultClient instance.
 * @returns {Promise<{ processed: number, succeeded: number, failed: number, errors: Array }>}
 */
export const processJobQueue = async ({
  createRecord,
  getRecord,
  updateRecord,
  activeVaultId,
  vaultClient
}) => {
  const result = { processed: 0, succeeded: 0, failed: 0, errors: [] }

  const guardAcquired = acquireDbWriteGuard()
  if (!guardAcquired) {
    logger.log('[jobQueue] DB write guard not acquired, skipping processing')
    return result
  }

  try {
    let jobs
    try {
      jobs = await vaultClient.readJobQueue()
    } catch (error) {
      logger.error('[jobQueue] Failed to read job queue:', error)
      return result
    }

    if (!jobs || !Array.isArray(jobs) || jobs.length === 0) {
      return result
    }

    const pendingJobs = jobs.filter((j) => j.status === JobStatus.PENDING)
    const handled = new Map()

    for (const job of pendingJobs) {
      if (job.vaultId !== activeVaultId) {
        logger.log(
          `[jobQueue] Skipping job ${job.id}: target vault ${job.vaultId} !== active vault ${activeVaultId}`
        )
        continue
      }

      result.processed++
      handled.set(job.id, job)
      job.status = JobStatus.IN_PROGRESS
      job.updatedAt = Date.now()

      try {
        await processJob(job, { createRecord, getRecord, updateRecord })

        job.status = JobStatus.COMPLETED
        job.updatedAt = Date.now()
        result.succeeded++
      } catch (error) {
        job.retryCount = (job.retryCount || 0) + 1
        job.updatedAt = Date.now()
        job.error = error.message

        if (job.retryCount >= (job.maxRetries || 3)) {
          job.status = JobStatus.FAILED
        } else {
          job.status = JobStatus.PENDING
        }

        result.failed++
        result.errors.push({
          jobId: job.id,
          error: error.message
        })

        logger.error(
          `[jobQueue] Job ${job.id} failed (attempt ${job.retryCount}):`,
          error
        )
      }
    }

    // The autofill extension may have appended jobs while we processed
    // these. Re-read the file and only drop or update the jobs this drain
    // handled; keep everything else as the extension left it.
    let currentJobs
    try {
      currentJobs = (await vaultClient.readJobQueue()) || []
    } catch (error) {
      logger.error('[jobQueue] Failed to re-read job queue:', error)
      return result
    }

    // The worklet answers [] when it cannot read the queue (vault locked
    // during a long drain, file briefly absent). Do not read that as
    // "nothing left" while the first read held unfinished jobs.
    if (
      currentJobs.length === 0 &&
      jobs.some((j) => j.status !== JobStatus.COMPLETED)
    ) {
      logger.error('[jobQueue] Job queue re-read came back empty, keeping file')
      return result
    }

    const remainingJobs = currentJobs
      .map((j) => handled.get(j.id) || j)
      .filter((j) => j.status !== JobStatus.COMPLETED)

    if (remainingJobs.length === 0) {
      // Attachments are removed per job by the handlers; deleting the folder
      // here could take those of a job appended after the re-read.
      await deleteJobFile()
    } else {
      try {
        await vaultClient.writeJobQueue(remainingJobs)
      } catch (error) {
        logger.error('[jobQueue] Failed to write remaining jobs:', error)
      }
    }

    return result
  } finally {
    releaseDbWriteGuard()
  }
}
