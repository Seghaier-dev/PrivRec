// Share links for recordings, in the sharing-key format (PrivRec v2):
//
//   <origin>/play?indexer=<indexer url>&id=<object id>#<seed>
//
// The seed is a sharing key's whole credential, so it lives in the URL
// fragment, which browsers never send to a server. The indexer and object id
// are not secret: they tell the recipient's browser where to connect and what
// to download. Upload and History build links with buildPlayUrl(); Play reads
// them back with parseShareUrl(). Keeping both sides in one file means the
// round trip can't silently drift apart.

import { validateIndexerUrl } from './indexer.js'

const SEED_PATTERN = /^[0-9a-f]{64}$/i
const OBJECT_ID_PATTERN = /^[0-9a-f]{1,128}$/i

// A sharing key seed is 32 bytes, written as 64 hex characters.
export function isValidSeed(seed) {
  return typeof seed === 'string' && SEED_PATTERN.test(seed)
}

// Build the shareable /play URL for one recording.
export function buildPlayUrl({ indexerUrl, objectId, seed }, origin = window.location.origin) {
  if (!isValidSeed(seed)) throw new Error('Invalid sharing key seed.')
  if (!OBJECT_ID_PATTERN.test(objectId)) throw new Error('Invalid recording id.')
  const params = new URLSearchParams({ indexer: indexerUrl, id: objectId })
  return `${origin}/play?${params.toString()}#${seed.toLowerCase()}`
}

// Reverse of buildPlayUrl, from a location's search string and hash.
// Returns one of:
//   { kind: 'share', indexerUrl, objectId, seed }   a valid v2 link
//   { kind: 'legacy' }                              a link from before v2
//   { kind: 'invalid', reason }                     anything else
export function parseShareUrl(search, hash) {
  const params = new URLSearchParams(search)

  // Links from the old signed-URL flow carried ?share=<url>.
  if (params.has('share') && !params.has('id')) return { kind: 'legacy' }

  const indexerUrl = params.get('indexer')
  const objectId = params.get('id')
  const seed = (hash || '').replace(/^#/, '')

  if (!indexerUrl || !objectId || !seed) {
    return { kind: 'invalid', reason: 'This share link is incomplete.' }
  }
  // The indexer comes from the link, so it gets the same check as one typed
  // into Settings: HTTPS only, plain HTTP for localhost.
  if (validateIndexerUrl(indexerUrl)) {
    return { kind: 'invalid', reason: 'This share link points to an invalid indexer.' }
  }
  if (!OBJECT_ID_PATTERN.test(objectId)) {
    return { kind: 'invalid', reason: 'This share link has an invalid recording id.' }
  }
  if (!isValidSeed(seed)) {
    return { kind: 'invalid', reason: 'This share link has an invalid key.' }
  }
  return { kind: 'share', indexerUrl, objectId, seed: seed.toLowerCase() }
}
