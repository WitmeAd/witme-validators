export type ErrorCode =
  | 'empty'
  | 'format'
  | 'checksum'
  | 'length'
  | 'date'
  | 'missing_type'
  | 'document_format'

export interface ValidationResult {
  valid: boolean
  /** Stable code, never a user-facing message. `null` when valid. */
  error: ErrorCode | null
  /** Uppercased, whitespace removed (and hyphens for PH ids). Store this one. */
  normalized: string
}

type Input = string | number | null | undefined

export declare const ERROR: Readonly<{
  EMPTY: 'empty'
  FORMAT: 'format'
  CHECKSUM: 'checksum'
  LENGTH: 'length'
  DATE: 'date'
  MISSING_TYPE: 'missing_type'
  DOCUMENT_FORMAT: 'document_format'
}>

export declare function normalize(value: Input): string

// Identity
export declare const PL_ID_KIND: Readonly<{ PESEL: 'pesel'; ID_CARD: 'id_card' }>
export declare const PH_ID_TYPE: Readonly<{
  SSS: 1
  UMID: 2
  DRIVERS_LICENSE: 3
  TIN: 4
  NATIONAL_ID: 5
  PASSPORT: 6
}>

export declare function validateDniEs(value: Input): ValidationResult
export declare function validateCurp(value: Input): ValidationResult
export declare function curpCheckDigit(curp17: string): number
export declare function validatePesel(value: Input): ValidationResult
export declare function validatePolishIdCard(value: Input): ValidationResult
export declare function isResidenceCardNumber(value: Input): boolean
export declare function validatePlId(
  value: Input,
  options?: { kind?: 'pesel' | 'id_card'; polishCitizen?: boolean }
): ValidationResult
export declare function parseCnp(value: Input): {
  birthDate: string
  sex: 'male' | 'female'
  validDate: boolean
}
export declare function validateCnp(value: Input): ValidationResult
export declare function validateCedulaCo(value: Input): ValidationResult
export declare function normalizePhId(value: Input): string
export declare function validatePhId(value: Input, idType: number | string | null | undefined): ValidationResult
export declare function validateNationalId(
  value: Input,
  country: string | null | undefined,
  options?: { plKind?: 'pesel' | 'id_card'; polishCitizen?: boolean; phIdType?: number | string }
): ValidationResult

// Accounts
export declare function ibanMod97(iban: string): number
export declare function validateIban(value: Input, country?: string | null): ValidationResult
export declare function clabeCheckDigit(clabe17: string): number
export declare function validateClabe(value: Input): ValidationResult
export declare function validateAccountCo(value: Input): ValidationResult
export declare function validateAccount(value: Input, country: string | null | undefined): ValidationResult
