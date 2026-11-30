import { describe, it, expect } from 'vitest'
import { friendlyPlayError } from './playError'

describe('friendlyPlayError', () => {
  it('explains an expired or revoked sharing key', () => {
    // The exact text sia.storage returned for an unknown seed.
    const err = new Error('client error: indexd responded with an error: 401 Unauthorized: sharing key not found\n')
    expect(friendlyPlayError(err)).toMatch(/expired or was revoked/)
  })

  it('explains a recording that is gone', () => {
    expect(friendlyPlayError(new Error('404 Not Found: shared object not found'))).toMatch(/could not be found/)
  })

  it('explains network failures', () => {
    expect(friendlyPlayError(new Error('Failed to fetch'))).toMatch(/Network problem/)
    expect(friendlyPlayError(new Error('transport error: WebTransport ready: Connection lost.'))).toMatch(/Network problem/)
  })

  it('never shows raw SDK text for unknown errors', () => {
    expect(friendlyPlayError(new Error('Api("weird internal thing")'))).toMatch(/Something went wrong/)
    expect(friendlyPlayError(undefined)).toMatch(/Something went wrong/)
  })
})
