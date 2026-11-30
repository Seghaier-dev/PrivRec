// Messages for the watch page.
//
// The SDK reports indexer errors as text, for example:
//   client error: indexd responded with an error: 401 Unauthorized: sharing key not found
// The indexer deletes a revoked key at once and prunes an expired one, so both
// come back as "sharing key not found" and can't be told apart.

export const LEGACY_LINK_MESSAGE =
  'This share link was created before PrivRec v2. Please ask the sender for a new link.'

export function friendlyPlayError(err) {
  const msg = String(err?.message ?? err ?? '').toLowerCase()

  if (msg.includes('sharing key not found')) {
    return 'This link has expired or was revoked by the sender. Ask them for a new one.'
  }
  if (msg.includes('shared object not found') || msg.includes('object not found') || msg.includes('404')) {
    return 'This recording could not be found. The sender may have deleted it or stopped sharing it.'
  }
  if (
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('webtransport')
  ) {
    return 'Network problem while loading the video. Check your connection and try again.'
  }
  return 'Something went wrong loading this video. The link may be invalid or expired.'
}
