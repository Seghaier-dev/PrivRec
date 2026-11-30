// Turns a failed account registration into something a person can act on.
//
// The indexer answers "key has no remaining uses" when approving this recovery
// phrase would create a new app connection and the Sia Storage key used for the
// approval has none left. A phrase that is already connected through that key is
// still let in, so signing in again with the earlier phrase works.

const NO_CONNECTIONS_LEFT =
  'Your Sia Storage account has no free app connections left, so this recovery ' +
  'phrase was not registered. If you have used PrivRec before, enter that same ' +
  'phrase under “I have a phrase” and approve it with the same Sia Storage login. Otherwise you ' +
  'need a free connection or a new connect key from your Sia Storage provider.'

const PHRASE_DOES_NOT_MATCH =
  'This recovery phrase does not match the PrivRec account on the Sia Storage ' +
  'login you approved with. Check the 12 words and try again. Nothing was ' +
  'created, so no app connection was used.'

export function describeRegistrationError(error) {
  // Thrown by completeRegistration() before register() runs (see sia.js).
  if (error?.code === 'PHRASE_MISMATCH') {
    return { message: PHRASE_DOES_NOT_MATCH, needsEarlierPhrase: true }
  }

  const raw = String(error?.message ?? error ?? '')

  if (/no remaining uses/i.test(raw)) {
    return { message: NO_CONNECTIONS_LEFT, needsEarlierPhrase: true }
  }
  return {
    message: raw || 'Something went wrong while connecting. Please try again.',
    needsEarlierPhrase: false,
  }
}
