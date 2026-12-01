import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import * as V from '../index.js'

const cases = JSON.parse(readFileSync(new URL('../../fixtures/cases.json', import.meta.url), 'utf8'))

test('fixtures/cases.json: misma salida que la tabla compartida', () => {
  assert.ok(cases.length > 0)
  for (const { fn, args, expected } of cases) {
    assert.equal(typeof V[fn], 'function', `falta ${fn}`)
    assert.deepEqual(V[fn](...args), expected, `${fn}(${JSON.stringify(args)})`)
  }
})

test('parseCnp devuelve fecha y sexo', () => {
  assert.deepEqual(V.parseCnp('1800101221144'), { birthDate: '1980-01-01', sex: 'male', validDate: true })
  assert.equal(V.parseCnp('2800230221144').validDate, false)
})

test('normalize: mayúsculas y sin espacios; nulos a cadena vacía', () => {
  assert.equal(V.normalize(' es91 2100\t0418 '), 'ES9121000418')
  assert.equal(V.normalize(null), '')
  assert.equal(V.normalize(undefined), '')
  assert.equal(V.normalize(12345), '12345')
})

test('ibanMod97 coincide con el cálculo con BigInt', () => {
  for (const iban of ['ES9121000418450200051332', 'IT60X0542811101000000123456', 'GB82WEST12345698765432']) {
    const rearranged = iban.slice(4) + iban.slice(0, 4)
    const numeric = rearranged.split('').map(c => (/[A-Z]/.test(c) ? c.charCodeAt(0) - 55 : c)).join('')
    assert.equal(V.ibanMod97(iban), Number(BigInt(numeric) % 97n))
  }
})
