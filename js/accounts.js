/**
 * Bank accounts. Logic ported from witme-forms (`useAccountValidator`).
 * `fixtures/cases.json` pins the results for both the JS and PHP packages.
 *
 * One deliberate difference with the original: an IBAN for a country without
 * specific rules must at least have the IBAN shape (2 letters, 2 check digits,
 * 11-30 alphanumerics). The original only ran mod 97, so "1" passed.
 */
import { ERROR, fail, isBlank, normalize, ok } from './result.js'

// Country-specific length and shape. Other countries: generic IBAN shape + mod 97.
const IBAN_RULES = {
  ES: { length: 24, pattern: /^ES\d{22}$/ },
  PL: { length: 28, pattern: /^PL\d{26}$/ },
  DE: { length: 22, pattern: /^DE\d{20}$/ },
}
const IBAN_SHAPE = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/

/** ISO 13616 mod 97 over an alphanumeric IBAN, computed in chunks (no BigInt). */
export const ibanMod97 = (iban) => {
  const rearranged = iban.slice(4) + iban.slice(0, 4)
  let remainder = 0
  for (const char of rearranged) {
    const code = /[A-Z]/.test(char) ? String(char.charCodeAt(0) - 55) : char
    for (const digit of code) remainder = (remainder * 10 + Number(digit)) % 97
  }
  return remainder
}

/**
 * @param {string} value
 * @param {string} [country] Form country. ES/PL/DE also check length and shape.
 */
export const validateIban = (value, country) => {
  const iban = normalize(value)
  if (isBlank(iban)) return fail(ERROR.EMPTY, iban)

  const rules = IBAN_RULES[String(country || '').toUpperCase()]
  if (rules) {
    if (iban.length !== rules.length) return fail(ERROR.LENGTH, iban)
    if (!rules.pattern.test(iban)) return fail(ERROR.FORMAT, iban)
  } else if (!IBAN_SHAPE.test(iban)) {
    return fail(ERROR.FORMAT, iban)
  }

  return ibanMod97(iban) === 1 ? ok(iban) : fail(ERROR.CHECKSUM, iban)
}

// --- Mexico: CLABE ------------------------------------------------------------

const CLABE_WEIGHTS = [3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7]

export const clabeCheckDigit = (clabe17) => {
  let sum = 0
  for (let i = 0; i < 17; i++) sum += (Number(clabe17[i]) * CLABE_WEIGHTS[i]) % 10
  return (10 - (sum % 10)) % 10
}

export const validateClabe = (value) => {
  const clabe = normalize(value)
  if (isBlank(clabe)) return fail(ERROR.EMPTY, clabe)
  if (!/^\d{18}$/.test(clabe)) return fail(ERROR.FORMAT, clabe)
  return Number(clabe[17]) === clabeCheckDigit(clabe) ? ok(clabe) : fail(ERROR.CHECKSUM, clabe)
}

// --- Colombia -----------------------------------------------------------------

export const validateAccountCo = (value) => {
  const account = normalize(value)
  if (isBlank(account)) return fail(ERROR.EMPTY, account)
  if (!/^\d+$/.test(account)) return fail(ERROR.FORMAT, account)
  if (account.length < 9 || account.length > 20) return fail(ERROR.LENGTH, account)
  return ok(account)
}

// --- Dispatcher ---------------------------------------------------------------

/** Bank account for a form country, as witme-forms picks it: CLABE (MX), CO, IBAN otherwise. */
export const validateAccount = (value, country) => {
  switch (String(country || '').toUpperCase()) {
    case 'MX': return validateClabe(value)
    case 'CO': return validateAccountCo(value)
    default: return validateIban(value, country)
  }
}
