export const addHttps = (url) => {
  let lowerCaseUrl = url.toLowerCase()
  lowerCaseUrl = lowerCaseUrl.replace(
    /^(https?:\/\/)((?:android|ios)app:\/\/)/,
    '$2'
  )

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(lowerCaseUrl)) {
    return lowerCaseUrl
  }

  return `https://${lowerCaseUrl}`
}

/**
 * URL for "Open website", or null when it must not be handed to the OS.
 * A record's website is shared-vault data, so only http, https and mailto
 * open, as on desktop (electron/openExternalPolicy.cjs). Anything else
 * (file://, content://, market://, another app's scheme, androidapp://)
 * would launch that handler with values the record's author chose.
 */
export const toOpenableUrl = (website) => {
  const trimmed = (website || '').trim()
  if (!trimmed) return null
  if (/^mailto:/i.test(trimmed)) return trimmed
  const url = addHttps(trimmed)
  return /^https?:\/\//.test(url) ? url : null
}
