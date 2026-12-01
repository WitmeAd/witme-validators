/**
 * Builds fixtures/cases.json from the JS implementation. Run after adding a
 * case or a validator, then review the diff: the PHP tests must produce the
 * same table. `known` cases assert a value we know independently (published
 * examples), so a wrong JS change cannot silently rewrite them.
 *
 *   node scripts/build-fixtures.mjs
 */
import { writeFileSync } from 'node:fs'
import * as V from '../js/index.js'

const known = [
  // [fn, args, valid]
  ['validateDniEs', ['12345678Z'], true],
  ['validateDniEs', ['12345678z'], true],
  ['validateDniEs', [' 1234 5678 Z '], true],
  ['validateDniEs', ['X1234567L'], true],
  ['validateDniEs', ['Y1234567X'], true],
  ['validateDniEs', ['12345678A'], false],
  ['validateDniEs', ['1234567Z'], false],
  ['validateDniEs', ['12345678-Z'], false],
  ['validateDniEs', [''], false],
  ['validateDniEs', [null], false],
  ['validateCurp', ['GODE561231HDFRRN00'], true],
  ['validateCurp', ['GODE561231HDFRRN01'], false],
  ['validateCurp', ['gode561231hdfrrn00'], true],
  ['validateCurp', ['GODE561231HDFRRN0'], false],
  ['validateCurp', ['AAAA000000HDFAAA00'], false],
  ['validatePesel', ['44051401359'], true],
  ['validatePesel', ['44051401358'], false],
  ['validatePesel', ['4405140135'], false],
  ['validatePolishIdCard', ['ABA300000'], true],
  ['validatePolishIdCard', ['ABA300001'], false],
  ['validatePolishIdCard', ['AB1234567'], false],
  ['validatePlId', ['44051401359', {}], true],
  ['validatePlId', ['ABA300000', { kind: 'id_card', polishCitizen: true }], true],
  ['validatePlId', ['AB1234567', { kind: 'id_card', polishCitizen: true }], false],
  ['validatePlId', ['AB1234567', { kind: 'id_card', polishCitizen: false }], true],
  ['validatePlId', ['AB1234567', { kind: 'id_card' }], true],
  ['validatePlId', ['1234', { kind: 'id_card' }], false],
  ['validatePlId', ['ABA300001', { kind: 'id_card' }], false],
  ['validateCnp', ['1800101221144'], true],
  ['validateCnp', ['1800101221145'], false],
  ['validateCnp', ['1800230221144'], false],
  ['validateCnp', ['0800101221144'], false],
  ['validateCedulaCo', ['1020304050'], true],
  ['validateCedulaCo', ['12345'], false],
  ['validateCedulaCo', ['123456789012'], false],
  ['validatePhId', ['1234567890', 1], true],
  ['validatePhId', ['12-3456-7890', 1], true],
  ['validatePhId', ['123456789', 1], false],
  ['validatePhId', ['123456789012', 4], true],
  ['validatePhId', ['a1234567890', 3], true],
  ['validatePhId', ['AB123456', 6], true],
  ['validatePhId', ['1234567890', undefined], false],
  ['validatePhId', ['1234567890', 9], false],
  ['validateIban', ['ES9121000418450200051332', 'ES'], true],
  ['validateIban', ['es91 2100 0418 4502 0005 1332', 'ES'], true],
  ['validateIban', ['ES9121000418450200051333', 'ES'], false],
  ['validateIban', ['ES912100041845020005133', 'ES'], false],
  ['validateIban', ['ES91210004184502000513XX', 'ES'], false],
  ['validateIban', ['DE89370400440532013000', 'ES'], false],
  ['validateIban', ['PL61109010140000071219812874', 'PL'], true],
  ['validateIban', ['PL61109010140000071219812875', 'PL'], false],
  ['validateIban', ['DE89370400440532013000', 'DE'], true],
  ['validateIban', ['DE89370400440532013001', 'DE'], false],
  ['validateIban', ['IT60X0542811101000000123456', 'IT'], true],
  ['validateIban', ['IT60X0542811101000000123457', 'IT'], false],
  ['validateIban', ['GB82WEST12345698765432'], true],
  ['validateIban', ['DE89370400440532013000'], true],
  ['validateIban', ['1'], false],
  ['validateIban', ['ES12', 'IT'], false],
  ['validateIban', ['', 'ES'], false],
  ['validateClabe', ['032180000118359719'], true],
  ['validateClabe', ['032180000118359718'], false],
  ['validateClabe', ['03218000011835971'], false],
  ['validateAccountCo', ['123456789'], true],
  ['validateAccountCo', ['12345678'], false],
  ['validateAccountCo', ['123456789012345678901'], false],
  ['validateAccountCo', ['1234ABC567'], false],
  ['validateNationalId', ['12345678Z', 'ES'], true],
  ['validateNationalId', ['12345678Z', 'XX'], true],
  ['validateNationalId', ['12345678Z', null], true],
  ['validateNationalId', ['44051401359', 'PL'], true],
  ['validateNationalId', ['AB1234567', 'PL', { plKind: 'id_card', polishCitizen: true }], false],
  ['validateNationalId', ['1800101221144', 'RO'], true],
  ['validateNationalId', ['1020304050', 'co'], true],
  ['validateNationalId', ['1234567890', 'PH', { phIdType: 1 }], true],
  ['validateNationalId', ['1234567890', 'PH'], false],
  ['validateAccount', ['032180000118359719', 'MX'], true],
  ['validateAccount', ['123456789', 'CO'], true],
  ['validateAccount', ['ES9121000418450200051332', 'ES'], true],
  ['validateAccount', ['IT60X0542811101000000123456', 'IT'], true],
]

const cases = known.map(([fn, args, valid]) => {
  const result = V[fn](...args)
  if (result.valid !== valid) {
    throw new Error(`${fn}(${JSON.stringify(args)}) debería ser ${valid} y da ${JSON.stringify(result)}`)
  }
  // `undefined` no existe en JSON: se guarda como null (PHP lo recibe igual).
  return { fn, args: args.map(a => (a === undefined ? null : a)), expected: result }
})

writeFileSync(new URL('../fixtures/cases.json', import.meta.url), JSON.stringify(cases, null, 2) + '\n')
console.log(`fixtures/cases.json: ${cases.length} casos`)
