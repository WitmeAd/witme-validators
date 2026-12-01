/**
 * National identity numbers. Logic ported from witme-forms
 * (`useIdValidator`, `validatePlId`, `validatePhId`) without behaviour changes;
 * `fixtures/cases.json` pins the results for both the JS and PHP packages.
 */
import { ERROR, fail, isBlank, normalize, ok } from './result.js'

// --- Spain: DNI / NIE -------------------------------------------------------

const DNI_LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE'

export const validateDniEs = (value) => {
  const id = normalize(value)
  if (isBlank(id)) return fail(ERROR.EMPTY, id)
  if (!/^[0-9]{8}[A-Z]$/.test(id) && !/^[XYZ][0-9]{7}[A-Z]$/.test(id)) return fail(ERROR.FORMAT, id)

  const number = id.slice(0, -1).replace('X', '0').replace('Y', '1').replace('Z', '2')
  const expected = DNI_LETTERS.charAt(parseInt(number, 10) % 23)
  return id.slice(-1) === expected ? ok(id) : fail(ERROR.CHECKSUM, id)
}

// --- Mexico: CURP -----------------------------------------------------------

const CURP_PATTERN =
  /^([A-Z][AEIOUX][A-Z]{2}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[HM](?:AS|B[CS]|C[CLMSH]|D[FG]|G[TR]|HG|JC|M[CNS]|N[ETL]|OC|PL|Q[TR]|S[PLR]|T[CSL]|VZ|YN|ZS)[B-DF-HJ-NP-TV-Z]{3}[A-Z\d])(\d)$/
const CURP_DICTIONARY = '0123456789ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'

export const curpCheckDigit = (curp17) => {
  let sum = 0
  for (let i = 0; i < 17; i++) sum += CURP_DICTIONARY.indexOf(curp17.charAt(i)) * (18 - i)
  const digit = 10 - (sum % 10)
  return digit === 10 ? 0 : digit
}

export const validateCurp = (value) => {
  const id = normalize(value)
  if (isBlank(id)) return fail(ERROR.EMPTY, id)
  const match = id.match(CURP_PATTERN)
  if (!match) return fail(ERROR.FORMAT, id)
  return Number(match[2]) === curpCheckDigit(match[1]) ? ok(id) : fail(ERROR.CHECKSUM, id)
}

// --- Poland: PESEL, dowód osobisty, karta pobytu ----------------------------

export const PL_ID_KIND = Object.freeze({ PESEL: 'pesel', ID_CARD: 'id_card' })

export const validatePesel = (value) => {
  const id = normalize(value)
  if (isBlank(id)) return fail(ERROR.EMPTY, id)
  if (!/^[0-9]{11}$/.test(id)) return fail(ERROR.FORMAT, id)

  const weights = [1, 3, 7, 9, 1, 3, 7, 9, 1, 3]
  let sum = 0
  for (let i = 0; i < 10; i++) sum += parseInt(id[i], 10) * weights[i]
  const control = (10 - (sum % 10)) % 10
  return parseInt(id[10], 10) === control ? ok(id) : fail(ERROR.CHECKSUM, id)
}

export const validatePolishIdCard = (value) => {
  const id = normalize(value)
  if (isBlank(id)) return fail(ERROR.EMPTY, id)
  if (!/^[A-Z]{3}[0-9]{6}$/.test(id)) return fail(ERROR.FORMAT, id)

  const weights = [7, 3, 1, 9, 7, 3, 1, 7, 3]
  let sum = 0
  for (let i = 0; i < 3; i++) sum += (id.charCodeAt(i) - 55) * weights[i]
  for (let i = 3; i < 9; i++) sum += parseInt(id[i], 10) * weights[i]
  return sum % 10 === 0 ? ok(id) : fail(ERROR.CHECKSUM, id)
}

/** Karta pobytu (foreigners): 2 letters + 7 digits, no public checksum. */
export const isResidenceCardNumber = (value) => /^[A-Z]{2}[0-9]{7}$/.test(normalize(value))

/**
 * Polish id. `kind` is PESEL (default) or ID_CARD. For ID_CARD a Polish
 * citizen must give a dowód; anyone else may also give a karta pobytu.
 * A value that is neither shape returns `document_format`.
 */
export const validatePlId = (value, { kind = PL_ID_KIND.PESEL, polishCitizen } = {}) => {
  if (kind !== PL_ID_KIND.ID_CARD) return validatePesel(value)

  const id = normalize(value)
  if (isBlank(id)) return fail(ERROR.EMPTY, id)
  if (polishCitizen === true) return validatePolishIdCard(id)
  if (isResidenceCardNumber(id)) return ok(id)
  const result = validatePolishIdCard(id)
  return result.error === ERROR.FORMAT ? fail(ERROR.DOCUMENT_FORMAT, id) : result
}

// --- Romania: CNP -------------------------------------------------------------

const CNP_CENTURY = { 1: 1900, 2: 1900, 3: 1800, 4: 1800, 5: 2000, 6: 2000, 7: 1900, 8: 1900, 9: 1900 }

/** Birth date (YYYY-MM-DD) and sex encoded in a CNP. `validDate` is false for impossible dates. */
export const parseCnp = (value) => {
  const cnp = normalize(value)
  const s = parseInt(cnp[0], 10)
  const yy = parseInt(cnp.slice(1, 3), 10)
  const mm = parseInt(cnp.slice(3, 5), 10)
  const dd = parseInt(cnp.slice(5, 7), 10)
  const year = (CNP_CENTURY[s] || 1900) + yy

  const date = new Date(Date.UTC(year, mm - 1, dd))
  const validDate =
    date.getUTCFullYear() === year && date.getUTCMonth() === mm - 1 && date.getUTCDate() === dd

  return {
    birthDate: `${year}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`,
    sex: s % 2 === 1 ? 'male' : 'female',
    validDate,
  }
}

export const validateCnp = (value) => {
  const cnp = normalize(value)
  if (isBlank(cnp)) return fail(ERROR.EMPTY, cnp)
  if (!/^[1-9][0-9]{12}$/.test(cnp)) return fail(ERROR.FORMAT, cnp)
  if (!parseCnp(cnp).validDate) return fail(ERROR.DATE, cnp)

  const weights = [2, 7, 9, 1, 4, 6, 3, 5, 8, 2, 7, 9]
  let sum = 0
  for (let i = 0; i < 12; i++) sum += parseInt(cnp[i], 10) * weights[i]
  let control = sum % 11
  if (control === 10) control = 1
  return control === parseInt(cnp[12], 10) ? ok(cnp) : fail(ERROR.CHECKSUM, cnp)
}

// --- Colombia: cédula / registro civil ----------------------------------------

export const validateCedulaCo = (value) => {
  const id = normalize(value)
  if (isBlank(id)) return fail(ERROR.EMPTY, id)
  return /^[0-9]{6,11}$/.test(id) ? ok(id) : fail(ERROR.FORMAT, id)
}

// --- Philippines --------------------------------------------------------------

export const PH_ID_TYPE = Object.freeze({
  SSS: 1,
  UMID: 2,
  DRIVERS_LICENSE: 3,
  TIN: 4,
  NATIONAL_ID: 5,
  PASSPORT: 6,
})

const PH_PATTERNS = {
  1: /^\d{10}$/,
  2: /^\d{12}$/,
  3: /^[A-Z]\d{10}$/,
  4: /^\d{9}$|^\d{12}$/,
  5: /^\d{16}$/,
  6: /^[A-Z]\d{6}$|^[A-Z]{2}\d{6}$|^[A-Z]{2}\d{7}$|^[A-Z]\d{7}[A-Z]$/,
}

/** Philippine ids also drop hyphens. */
export const normalizePhId = (value) => normalize(value).replace(/-/g, '')

/** `idType` is one of PH_ID_TYPE (the partner's `valid_type`). */
export const validatePhId = (value, idType) => {
  const id = normalizePhId(value)
  if (isBlank(id)) return fail(ERROR.EMPTY, id)
  const pattern = PH_PATTERNS[Number(idType)]
  if (!pattern) return fail(ERROR.MISSING_TYPE, id)
  return pattern.test(id) ? ok(id) : fail(ERROR.FORMAT, id)
}

// --- Dispatcher ---------------------------------------------------------------

/**
 * National id for a form country, as witme-forms picks it. Unknown countries
 * fall back to Spain (DNI/NIE), like the forms do.
 *
 * @param {string} value
 * @param {string} country ISO code: ES, MX, PL, RO, CO, PH
 * @param {{ plKind?: string, polishCitizen?: boolean, phIdType?: number }} [options]
 */
export const validateNationalId = (value, country, options = {}) => {
  switch (String(country || '').toUpperCase()) {
    case 'MX': return validateCurp(value)
    case 'PL': return validatePlId(value, { kind: options.plKind, polishCitizen: options.polishCitizen })
    case 'RO': return validateCnp(value)
    case 'CO': return validateCedulaCo(value)
    case 'PH': return validatePhId(value, options.phIdType)
    default: return validateDniEs(value)
  }
}
