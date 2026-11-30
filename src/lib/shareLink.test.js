import { describe, it, expect } from 'vitest'
import { buildPlayUrl, parseShareUrl, isValidSeed } from './shareLink.js'

const ORIGIN = 'https://privrec.app'
const SEED = 'ab'.repeat(32)
const ID = 'cd'.repeat(32)
const INDEXER = 'https://sia.storage'

// Split a built /play URL into search + hash, like the browser would.
function split(url) {
  const u = new URL(url)
  return [u.search, u.hash]
}

describe('isValidSeed', () => {
  it('accepts 64 hex characters in either case', () => {
    expect(isValidSeed(SEED)).toBe(true)
    expect(isValidSeed(SEED.toUpperCase())).toBe(true)
  })

  it('rejects other lengths and non-hex input', () => {
    expect(isValidSeed('ab'.repeat(31))).toBe(false)
    expect(isValidSeed('ab'.repeat(33))).toBe(false)
    expect(isValidSeed('z'.repeat(64))).toBe(false)
    expect(isValidSeed('')).toBe(false)
    expect(isValidSeed(undefined)).toBe(false)
  })
})

describe('buildPlayUrl', () => {
  it('puts indexer and id in the query and the seed in the fragment', () => {
    const url = buildPlayUrl({ indexerUrl: INDEXER, objectId: ID, seed: SEED }, ORIGIN)
    expect(url).toBe(
      `${ORIGIN}/play?indexer=${encodeURIComponent(INDEXER)}&id=${ID}#${SEED}`
    )
  })

  it('never puts the seed in the query string', () => {
    const url = buildPlayUrl({ indexerUrl: INDEXER, objectId: ID, seed: SEED }, ORIGIN)
    expect(new URL(url).search).not.toContain(SEED)
  })

  it('refuses an invalid seed or id', () => {
    expect(() => buildPlayUrl({ indexerUrl: INDEXER, objectId: ID, seed: 'nope' }, ORIGIN)).toThrow()
    expect(() => buildPlayUrl({ indexerUrl: INDEXER, objectId: 'x/y', seed: SEED }, ORIGIN)).toThrow()
  })
})

describe('parseShareUrl', () => {
  it('reads back a link built by buildPlayUrl', () => {
    const url = buildPlayUrl({ indexerUrl: 'http://localhost:9982/api', objectId: ID, seed: SEED }, ORIGIN)
    expect(parseShareUrl(...split(url))).toEqual({
      kind: 'share',
      indexerUrl: 'http://localhost:9982/api',
      objectId: ID,
      seed: SEED,
    })
  })

  it('normalises an upper-case seed to lower case', () => {
    const [search] = split(buildPlayUrl({ indexerUrl: INDEXER, objectId: ID, seed: SEED }, ORIGIN))
    expect(parseShareUrl(search, '#' + SEED.toUpperCase()).seed).toBe(SEED)
  })

  it('recognises links from before v2', () => {
    const search = '?share=' + encodeURIComponent('https://sia.storage/objects/abc/shared?sig=x')
    expect(parseShareUrl(search, '#encryption_key=abc')).toEqual({ kind: 'legacy' })
  })

  it('rejects incomplete links', () => {
    expect(parseShareUrl('', '').kind).toBe('invalid')
    expect(parseShareUrl(`?indexer=${INDEXER}&id=${ID}`, '').kind).toBe('invalid')
    expect(parseShareUrl(`?id=${ID}`, '#' + SEED).kind).toBe('invalid')
  })

  it('rejects a bad seed, id or indexer', () => {
    expect(parseShareUrl(`?indexer=${INDEXER}&id=${ID}`, '#abc').kind).toBe('invalid')
    expect(parseShareUrl(`?indexer=${INDEXER}&id=not-hex`, '#' + SEED).kind).toBe('invalid')
    expect(parseShareUrl(`?indexer=${encodeURIComponent('http://evil.example')}&id=${ID}`, '#' + SEED).kind).toBe('invalid')
    expect(parseShareUrl(`?indexer=${encodeURIComponent('javascript:alert(1)')}&id=${ID}`, '#' + SEED).kind).toBe('invalid')
  })
})
