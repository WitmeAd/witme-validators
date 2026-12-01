/**
 * Shared helpers. Every validator returns the same shape:
 *
 *   { valid: boolean, error: string | null, normalized: string }
 *
 * `error` is a stable code (see ERROR), never a user-facing message: each app
 * maps codes to its own copy and translations.
 */

export const ERROR = Object.freeze({
  EMPTY: 'empty',
  FORMAT: 'format',
  CHECKSUM: 'checksum',
  LENGTH: 'length',
  DATE: 'date',
  MISSING_TYPE: 'missing_type',
  DOCUMENT_FORMAT: 'document_format',
})

/** Uppercase and strip whitespace, the way the forms normalize ids and accounts. */
export const normalize = (value) => {
  if (value === null || value === undefined) return ''
  return String(value).toUpperCase().replace(/\s/g, '')
}

export const ok = (normalized) => ({ valid: true, error: null, normalized })
export const fail = (error, normalized) => ({ valid: false, error, normalized })

export const isBlank = (normalized) => normalized === ''
