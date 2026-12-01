<?php

namespace Witme\Validators;

/**
 * National identity numbers. Same logic and results as js/identity.js
 * (`fixtures/cases.json` pins both). Compatible with PHP 7.3.
 */
final class Identity
{
    const PL_PESEL = 'pesel';
    const PL_ID_CARD = 'id_card';

    const PH_SSS = 1;
    const PH_UMID = 2;
    const PH_DRIVERS_LICENSE = 3;
    const PH_TIN = 4;
    const PH_NATIONAL_ID = 5;
    const PH_PASSPORT = 6;

    const DNI_LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE';

    // --- Spain: DNI / NIE ---------------------------------------------------

    public static function validateDniEs($value)
    {
        $id = Result::normalize($value);
        if ($id === '') {
            return Result::fail(Result::EMPTY, $id);
        }
        if (!preg_match('/^[0-9]{8}[A-Z]$/', $id) && !preg_match('/^[XYZ][0-9]{7}[A-Z]$/', $id)) {
            return Result::fail(Result::FORMAT, $id);
        }

        $number = strtr(substr($id, 0, -1), ['X' => '0', 'Y' => '1', 'Z' => '2']);
        $expected = self::DNI_LETTERS[intval($number, 10) % 23];

        return substr($id, -1) === $expected ? Result::ok($id) : Result::fail(Result::CHECKSUM, $id);
    }

    // --- Mexico: CURP -------------------------------------------------------

    const CURP_PATTERN = '/^([A-Z][AEIOUX][A-Z]{2}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[HM](?:AS|B[CS]|C[CLMSH]|D[FG]|G[TR]|HG|JC|M[CNS]|N[ETL]|OC|PL|Q[TR]|S[PLR]|T[CSL]|VZ|YN|ZS)[B-DF-HJ-NP-TV-Z]{3}[A-Z\d])(\d)$/';

    /** Character values for the check digit. "Ñ" is one position, not two bytes. */
    private static function curpDictionary()
    {
        return ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
            'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'Ñ',
            'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
    }

    public static function curpCheckDigit($curp17)
    {
        $dictionary = array_flip(self::curpDictionary());
        $sum = 0;
        for ($i = 0; $i < 17; $i++) {
            $char = $curp17[$i];
            $value = isset($dictionary[$char]) ? $dictionary[$char] : -1;
            $sum += $value * (18 - $i);
        }
        $digit = 10 - ($sum % 10);

        return $digit === 10 ? 0 : $digit;
    }

    public static function validateCurp($value)
    {
        $id = Result::normalize($value);
        if ($id === '') {
            return Result::fail(Result::EMPTY, $id);
        }
        if (!preg_match(self::CURP_PATTERN, $id, $match)) {
            return Result::fail(Result::FORMAT, $id);
        }

        return intval($match[2]) === self::curpCheckDigit($match[1])
            ? Result::ok($id)
            : Result::fail(Result::CHECKSUM, $id);
    }

    // --- Poland: PESEL, dowód osobisty, karta pobytu ------------------------

    public static function validatePesel($value)
    {
        $id = Result::normalize($value);
        if ($id === '') {
            return Result::fail(Result::EMPTY, $id);
        }
        if (!preg_match('/^[0-9]{11}$/', $id)) {
            return Result::fail(Result::FORMAT, $id);
        }

        $weights = [1, 3, 7, 9, 1, 3, 7, 9, 1, 3];
        $sum = 0;
        for ($i = 0; $i < 10; $i++) {
            $sum += intval($id[$i]) * $weights[$i];
        }
        $control = (10 - ($sum % 10)) % 10;

        return intval($id[10]) === $control ? Result::ok($id) : Result::fail(Result::CHECKSUM, $id);
    }

    public static function validatePolishIdCard($value)
    {
        $id = Result::normalize($value);
        if ($id === '') {
            return Result::fail(Result::EMPTY, $id);
        }
        if (!preg_match('/^[A-Z]{3}[0-9]{6}$/', $id)) {
            return Result::fail(Result::FORMAT, $id);
        }

        $weights = [7, 3, 1, 9, 7, 3, 1, 7, 3];
        $sum = 0;
        for ($i = 0; $i < 3; $i++) {
            $sum += (ord($id[$i]) - 55) * $weights[$i];
        }
        for ($i = 3; $i < 9; $i++) {
            $sum += intval($id[$i]) * $weights[$i];
        }

        return $sum % 10 === 0 ? Result::ok($id) : Result::fail(Result::CHECKSUM, $id);
    }

    /** Karta pobytu (foreigners): 2 letters + 7 digits, no public checksum. */
    public static function isResidenceCardNumber($value)
    {
        return preg_match('/^[A-Z]{2}[0-9]{7}$/', Result::normalize($value)) === 1;
    }

    /**
     * Polish id. `kind` is PL_PESEL (default) or PL_ID_CARD. For ID_CARD a
     * Polish citizen must give a dowód; anyone else may also give a karta
     * pobytu. A value that is neither shape returns `document_format`.
     *
     * @param array $options ['kind' => 'pesel'|'id_card', 'polishCitizen' => ?bool]
     */
    public static function validatePlId($value, array $options = [])
    {
        $kind = isset($options['kind']) ? $options['kind'] : self::PL_PESEL;
        if ($kind !== self::PL_ID_CARD) {
            return self::validatePesel($value);
        }

        $id = Result::normalize($value);
        if ($id === '') {
            return Result::fail(Result::EMPTY, $id);
        }
        $polishCitizen = array_key_exists('polishCitizen', $options) ? $options['polishCitizen'] : null;
        if ($polishCitizen === true) {
            return self::validatePolishIdCard($id);
        }
        if (self::isResidenceCardNumber($id)) {
            return Result::ok($id);
        }
        $result = self::validatePolishIdCard($id);

        return $result['error'] === Result::FORMAT ? Result::fail(Result::DOCUMENT_FORMAT, $id) : $result;
    }

    // --- Romania: CNP -------------------------------------------------------

    /**
     * Birth date (YYYY-MM-DD) and sex encoded in a CNP. `validDate` is false
     * for impossible dates.
     *
     * @return array ['birthDate' => string, 'sex' => 'male'|'female', 'validDate' => bool]
     */
    public static function parseCnp($value)
    {
        $cnp = Result::normalize($value);
        $centuries = [1 => 1900, 2 => 1900, 3 => 1800, 4 => 1800, 5 => 2000, 6 => 2000, 7 => 1900, 8 => 1900, 9 => 1900];
        $s = intval(substr($cnp, 0, 1));
        $yy = intval(substr($cnp, 1, 2));
        $mm = intval(substr($cnp, 3, 2));
        $dd = intval(substr($cnp, 5, 2));
        $year = (isset($centuries[$s]) ? $centuries[$s] : 1900) + $yy;

        return [
            'birthDate' => sprintf('%d-%02d-%02d', $year, $mm, $dd),
            'sex' => $s % 2 === 1 ? 'male' : 'female',
            'validDate' => checkdate($mm, $dd, $year),
        ];
    }

    public static function validateCnp($value)
    {
        $cnp = Result::normalize($value);
        if ($cnp === '') {
            return Result::fail(Result::EMPTY, $cnp);
        }
        if (!preg_match('/^[1-9][0-9]{12}$/', $cnp)) {
            return Result::fail(Result::FORMAT, $cnp);
        }
        $parsed = self::parseCnp($cnp);
        if (!$parsed['validDate']) {
            return Result::fail(Result::DATE, $cnp);
        }

        $weights = [2, 7, 9, 1, 4, 6, 3, 5, 8, 2, 7, 9];
        $sum = 0;
        for ($i = 0; $i < 12; $i++) {
            $sum += intval($cnp[$i]) * $weights[$i];
        }
        $control = $sum % 11;
        if ($control === 10) {
            $control = 1;
        }

        return $control === intval($cnp[12]) ? Result::ok($cnp) : Result::fail(Result::CHECKSUM, $cnp);
    }

    // --- Colombia: cédula / registro civil ----------------------------------

    public static function validateCedulaCo($value)
    {
        $id = Result::normalize($value);
        if ($id === '') {
            return Result::fail(Result::EMPTY, $id);
        }

        return preg_match('/^[0-9]{6,11}$/', $id) ? Result::ok($id) : Result::fail(Result::FORMAT, $id);
    }

    // --- Philippines --------------------------------------------------------

    private static function phPatterns()
    {
        return [
            self::PH_SSS => '/^\d{10}$/',
            self::PH_UMID => '/^\d{12}$/',
            self::PH_DRIVERS_LICENSE => '/^[A-Z]\d{10}$/',
            self::PH_TIN => '/^\d{9}$|^\d{12}$/',
            self::PH_NATIONAL_ID => '/^\d{16}$/',
            self::PH_PASSPORT => '/^[A-Z]\d{6}$|^[A-Z]{2}\d{6}$|^[A-Z]{2}\d{7}$|^[A-Z]\d{7}[A-Z]$/',
        ];
    }

    /** Philippine ids also drop hyphens. */
    public static function normalizePhId($value)
    {
        return str_replace('-', '', Result::normalize($value));
    }

    /** `$idType` is one of the PH_* constants (the partner's `valid_type`). */
    public static function validatePhId($value, $idType)
    {
        $id = self::normalizePhId($value);
        if ($id === '') {
            return Result::fail(Result::EMPTY, $id);
        }
        $patterns = self::phPatterns();
        $type = is_numeric($idType) ? intval($idType) : 0;
        if (!isset($patterns[$type])) {
            return Result::fail(Result::MISSING_TYPE, $id);
        }

        return preg_match($patterns[$type], $id) ? Result::ok($id) : Result::fail(Result::FORMAT, $id);
    }

    // --- Dispatcher ---------------------------------------------------------

    /**
     * National id for a form country, as witme-forms picks it. Unknown
     * countries fall back to Spain (DNI/NIE), like the forms do.
     *
     * @param string|null $country ISO code: ES, MX, PL, RO, CO, PH
     * @param array $options ['plKind' => ..., 'polishCitizen' => ..., 'phIdType' => ...]
     */
    public static function validateNationalId($value, $country, array $options = [])
    {
        switch (strtoupper((string) $country)) {
            case 'MX':
                return self::validateCurp($value);
            case 'PL':
                return self::validatePlId($value, [
                    'kind' => isset($options['plKind']) ? $options['plKind'] : self::PL_PESEL,
                    'polishCitizen' => array_key_exists('polishCitizen', $options) ? $options['polishCitizen'] : null,
                ]);
            case 'RO':
                return self::validateCnp($value);
            case 'CO':
                return self::validateCedulaCo($value);
            case 'PH':
                return self::validatePhId($value, isset($options['phIdType']) ? $options['phIdType'] : null);
            default:
                return self::validateDniEs($value);
        }
    }
}
