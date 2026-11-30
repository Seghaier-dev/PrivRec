import { describe, it, expect } from 'vitest'
import { describeRegistrationError } from './connectError'

describe('describeRegistrationError', () => {
  it('explains an exhausted connect key', () => {
    const result = describeRegistrationError(
      new Error('client error: indexd responded with an error: key has no remaining uses')
    )
    expect(result.needsEarlierPhrase).toBe(true)
    expect(result.message).toContain('no free app connections left')
    expect(result.message).not.toContain('indexd')
  })

  it('also recognises the error when it is thrown as a plain string', () => {
    expect(describeRegistrationError('key has no remaining uses').needsEarlierPhrase).toBe(true)
  })

  it('explains a returning phrase that does not match the account', () => {
    const err = Object.assign(new Error('mismatch'), { code: 'PHRASE_MISMATCH' })
    const result = describeRegistrationError(err)
    expect(result.needsEarlierPhrase).toBe(true)
    expect(result.message).toMatch(/does not match/)
  })

  it('passes other errors through unchanged', () => {
    expect(describeRegistrationError(new Error('request expired'))).toEqual({
      message: 'request expired',
      needsEarlierPhrase: false,
    })
  })

  it('has a fallback when there is no message', () => {
    expect(describeRegistrationError(undefined).message).toMatch(/something went wrong/i)
  })
})
