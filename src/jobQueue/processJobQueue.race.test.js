import { deleteAttachmentsFolder, deleteJobFile } from './JobFileReader'
import { processJob } from './JobWorker'
import { processJobQueue } from './processJobQueue'
import { acquireDbWriteGuard } from '../utils/dbGuard'

jest.mock('./JobWorker', () => ({ processJob: jest.fn() }))
jest.mock('./JobFileReader', () => ({
  deleteJobFile: jest.fn(),
  deleteAttachmentsFolder: jest.fn()
}))
jest.mock('../utils/dbGuard', () => ({
  acquireDbWriteGuard: jest.fn(),
  releaseDbWriteGuard: jest.fn()
}))
jest.mock('../utils/logger', () => ({
  logger: { log: jest.fn(), error: jest.fn() }
}))

// One jobs.enc shared by the main app and the autofill extension. The
// extension's JobFileManager.appendJob is read, push, write (atomic rename,
// no lock). This models that file and that append.
const makeSharedJobFile = (initial) => {
  let file = initial
  return {
    read: () => (file ? file.map((j) => ({ ...j })) : []),
    write: (jobs) => {
      file = jobs.map((j) => ({ ...j }))
    },
    remove: () => {
      file = null
    },
    extensionAppend(job) {
      const jobs = this.read()
      jobs.push(job)
      this.write(jobs)
    },
    ids: () => (file ? file.map((j) => j.id) : [])
  }
}

const pending = (id) => ({
  id,
  status: 'PENDING',
  vaultId: 'vault-1',
  type: 'ADD_PASSKEY',
  retryCount: 0
})

describe('processJobQueue and a concurrent extension append', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    acquireDbWriteGuard.mockReturnValue(true)
  })

  const run = (shared) =>
    processJobQueue({
      createRecord: jest.fn(),
      getRecord: jest.fn(),
      updateRecord: jest.fn(),
      activeVaultId: 'vault-1',
      vaultClient: {
        readJobQueue: jest.fn(async () => shared.read()),
        writeJobQueue: jest.fn(async (jobs) => shared.write(jobs))
      }
    })

  it('keeps a passkey job the extension appends while job A is processed', async () => {
    const shared = makeSharedJobFile([pending('A')])
    deleteJobFile.mockImplementation(async () => shared.remove())
    deleteAttachmentsFolder.mockResolvedValue()
    processJob.mockImplementation(async (job) => {
      // User registers a passkey in the browser while the app is still
      // writing job A to the vault.
      if (job.id === 'A') shared.extensionAppend(pending('B'))
    })

    await run(shared)

    expect(shared.ids()).toContain('B')
  })

  it('keeps the appended job when job A fails and remaining jobs are written back', async () => {
    const shared = makeSharedJobFile([pending('A')])
    processJob.mockImplementation(async (job) => {
      if (job.id === 'A') {
        shared.extensionAppend(pending('B'))
        throw new Error('vault busy')
      }
    })

    await run(shared)

    expect(shared.ids()).toEqual(expect.arrayContaining(['A', 'B']))
  })

  it('does not bring back a job the extension replaced during the drain', async () => {
    const shared = makeSharedJobFile([pending('A'), pending('C')])
    processJob.mockImplementation(async (job) => {
      if (job.id === 'A') {
        // removeJobsForRecord(C's record) + appendJob(D)
        shared.write(shared.read().filter((j) => j.id !== 'C'))
        shared.extensionAppend(pending('D'))
        throw new Error('vault busy')
      }
    })

    await run(shared)

    expect(shared.ids()).toEqual(['A', 'D'])
  })

  it('never deletes the attachments folder', async () => {
    const shared = makeSharedJobFile([pending('A')])
    deleteJobFile.mockImplementation(async () => shared.remove())
    processJob.mockResolvedValue()

    await run(shared)

    expect(shared.ids()).toEqual([])
    expect(deleteAttachmentsFolder).not.toHaveBeenCalled()
  })

  it('leaves the file alone when the re-read comes back empty but jobs are unfinished', async () => {
    // The worklet answers [] when it cannot read the queue (vault locked
    // during a long drain, file briefly absent). That must not read as
    // "nothing left" and delete jobs that were never processed.
    const shared = makeSharedJobFile([
      pending('A'),
      { ...pending('Z'), vaultId: 'vault-2' }
    ])
    deleteJobFile.mockImplementation(async () => shared.remove())
    processJob.mockResolvedValue()
    let reads = 0
    const vaultClient = {
      readJobQueue: jest.fn(async () => (++reads === 1 ? shared.read() : [])),
      writeJobQueue: jest.fn(async (jobs) => shared.write(jobs))
    }

    await processJobQueue({
      createRecord: jest.fn(),
      getRecord: jest.fn(),
      updateRecord: jest.fn(),
      activeVaultId: 'vault-1',
      vaultClient
    })

    expect(deleteJobFile).not.toHaveBeenCalled()
    expect(shared.ids()).toContain('Z')
  })
})
