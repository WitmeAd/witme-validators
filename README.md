# witme-validators

Validadores compartidos de documentos de identidad y cuentas bancarias, en **JavaScript** (`@witme/validators`) y **PHP** (`witme/validators`) con la misma lógica y los mismos resultados.

Nacen para que un DNI o un IBAN se validen igual en el formulario (witme-forms), en Servy al recibir el lead y en cualquier otro proyecto. Antes, la validación vivía solo dentro del formulario y un dato que llegaba por otro camino (por ejemplo, prellenado desde Servy) no pasaba por ella.

## Qué valida

| Función | País | Qué comprueba |
| --- | --- | --- |
| `validateDniEs` | ES | DNI y NIE: formato y letra de control |
| `validateCurp` | MX | CURP: formato, entidad y dígito verificador |
| `validatePesel` | PL | PESEL: 11 dígitos y dígito de control |
| `validatePolishIdCard` | PL | Dowód osobisty: 3 letras + 6 dígitos y control |
| `validatePlId` | PL | PESEL o, con `kind: 'id_card'`, dowód / karta pobytu según nacionalidad |
| `validateCnp` | RO | CNP: formato, fecha de nacimiento posible y control (`parseCnp` devuelve fecha y sexo) |
| `validateCedulaCo` | CO | Cédula / registro civil: 6-11 dígitos |
| `validatePhId` | PH | SSS, UMID, carné de conducir, TIN, National ID, pasaporte (según tipo) |
| `validateNationalId` | — | Elige el anterior según el país, como el formulario (desconocido → ES) |
| `validateIban` | ES/PL/DE + resto | Longitud y forma por país (ES, PL, DE), forma genérica de IBAN en el resto, y mod 97 |
| `validateClabe` | MX | CLABE: 18 dígitos y dígito de control |
| `validateAccountCo` | CO | Cuenta: solo dígitos, 9-20 |
| `validateAccount` | — | CLABE (MX), cuenta CO o IBAN, según el país |

Todas aceptan el valor tal cual llegue: lo pasan a mayúsculas y le quitan los espacios (los documentos de Filipinas, también los guiones).

## Qué devuelven

Siempre el mismo objeto (en PHP, un array asociativo con las mismas claves):

```js
{ valid: true,  error: null,       normalized: 'ES9121000418450200051332' }
{ valid: false, error: 'checksum', normalized: '12345678A' }
```

- **`error`** es un código estable, nunca un texto para el usuario. Cada proyecto lo traduce a su mensaje:

  | Código | Significa |
  | --- | --- |
  | `empty` | No hay valor |
  | `format` | No tiene la forma del documento |
  | `checksum` | Tiene la forma pero el dígito o letra de control no cuadra |
  | `length` | Longitud incorrecta (IBAN de ES/PL/DE, cuenta CO) |
  | `date` | CNP con una fecha de nacimiento imposible |
  | `missing_type` | Documento de Filipinas sin tipo |
  | `document_format` | Polonia, campo de documento: ni dowód ni karta pobytu |

- **`normalized`** es el valor limpio: es el que conviene guardar.

## Instalación

Se instala desde este repositorio apuntando a un **tag** (`v1.0.0`). Sin registro privado.

**JavaScript** (`package.json`):

```json
"dependencies": {
  "@witme/validators": "github:WitmeAd/witme-validators#v1.0.0"
}
```

**PHP** (`composer.json`):

```json
"repositories": [
  { "type": "vcs", "url": "https://github.com/WitmeAd/witme-validators.git", "no-api": true }
],
"require": {
  "witme/validators": "^1.0"
}
```

`"no-api": true` hace que Composer clone por HTTPS con las credenciales de Git de la máquina. Sin él, al no tener token de GitHub, Composer intenta SSH y falla si no hay clave.

Requisitos: Node 18+ / PHP 7.3+. En PHP, con `mbstring` (Laravel ya lo exige) los caracteres no ASCII se pasan a mayúsculas igual que en JS.

### El repo es privado: acceso en servidores y CI

En local funciona con tus credenciales de Git. Cada servidor o build que instale el paquete necesita permiso de **lectura** sobre este repo, con una de estas opciones:

- **Token de GitHub** (fine-grained, solo lectura de contenidos de `witme-validators`), guardado como secreto del entorno:
  - Composer: `composer config --global github-oauth.github.com "$GITHUB_TOKEN"` antes de `composer install`.
  - npm (p.ej. en Amplify, en `preBuild`): `git config --global url."https://x-access-token:${GITHUB_TOKEN}@github.com/".insteadOf "https://github.com/"` antes de `npm ci`.
- **Deploy key** (clave SSH de solo lectura añadida en *Settings → Deploy keys* del repo) en el servidor que despliega.

Nunca pongas el token en `package.json`, `composer.json` ni en el lockfile.

## Uso

**JavaScript**

```js
import { validateIban, validateNationalId } from '@witme/validators'

const iban = validateIban(lead.iban, 'ES')
if (!iban.valid) console.log(iban.error) // 'checksum'

const id = validateNationalId(lead.dni, 'PL', { plKind: 'id_card', polishCitizen: true })
```

**PHP**

```php
use Witme\Validators\Validators;

$iban = Validators::validateIban($lead['iban'], 'ES');
if (!$iban['valid']) {
    // $iban['error'] === 'checksum'
}

$id = Validators::validateNationalId($lead['dni'], 'PL', ['plKind' => 'id_card', 'polishCitizen' => true]);
```

## Desarrollo

```
npm test            # JS y PHP
npm run test:js
npm run test:php    # o: composer test
npm run fixtures    # regenera fixtures/cases.json desde el JS
```

`fixtures/cases.json` es la tabla de casos que pasan **los dos** lenguajes: es lo que garantiza que JS y PHP den el mismo resultado. Para añadir un validador o un caso:

1. Implementarlo en `js/` y en `php/src/` (PHP compatible con 7.3: sin tipos en propiedades, sin `match`, sin funciones flecha).
2. Añadir casos en `scripts/build-fixtures.mjs`, con el resultado conocido (`true`/`false`) sacado de una fuente independiente cuando la haya.
3. `npm run fixtures` y `npm test`. Revisar el diff de `fixtures/cases.json`.
4. Subir la versión en `package.json`, anotar en `CHANGELOG.md` y crear el tag `vX.Y.Z`.

Versionado semántico: cambiar el resultado de un validador para una entrada que antes era válida (o al revés) es un cambio **mayor**.
