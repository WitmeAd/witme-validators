# Changelog

## 1.0.0

Primera versión. Validadores movidos desde witme-forms (`useIdValidator`, `useAccountValidator`, `validatePlId`, `validatePhId`) sin cambiar su resultado, comprobado contra la lógica original con ~200.000 entradas. Paquetes JS y PHP con la misma tabla de casos, comprobados entre sí con 39.000 entradas aleatorias en PHP 7.3 y 8.4.

- Identidad: DNI/NIE (ES), CURP (MX), PESEL, dowód y karta pobytu (PL), CNP (RO), cédula (CO), documentos de Filipinas.
- Cuentas: IBAN, CLABE (MX), cuenta CO.
- Errores como códigos estables (`format`, `checksum`, `length`...), no como textos.

Diferencias deliberadas con witme-forms:

- Un IBAN de un país sin reglas propias (todos salvo ES, PL y DE) tiene que tener forma de IBAN (2 letras, 2 dígitos de control y 11-30 alfanuméricos). Antes solo se comprobaba el mod 97, así que valores como `"1"` pasaban como válidos.
- Un IBAN con caracteres que no son letras ni dígitos devuelve `format`. Antes el cálculo lanzaba una excepción.
- `parseCnp` devuelve el sexo como `male` / `female`, no como el valor del formulario (`Hombre` / `Mujer`): cada proyecto lo traduce.
