<?php

namespace Witme\Validators;

/**
 * Bank accounts. Same logic and results as js/accounts.js
 * (`fixtures/cases.json` pins both). Compatible with PHP 7.3 and without
 * bcmath/gmp: mod 97 is computed in chunks.
 */
final class Accounts
{
    const IBAN_SHAPE = '/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/';

    /** Country-specific length and shape. Other countries: generic IBAN shape + mod 97. */
    private static function ibanRules()
    {
        return [
            'ES' => ['length' => 24, 'pattern' => '/^ES\d{22}$/'],
            'PL' => ['length' => 28, 'pattern' => '/^PL\d{26}$/'],
            'DE' => ['length' => 22, 'pattern' => '/^DE\d{20}$/'],
        ];
    }

    /** ISO 13616 mod 97 over an alphanumeric IBAN. */
    public static function ibanMod97($iban)
    {
        $rearranged = substr($iban, 4) . substr($iban, 0, 4);
        $remainder = 0;
        $length = strlen($rearranged);
        for ($i = 0; $i < $length; $i++) {
            $char = $rearranged[$i];
            $code = ctype_upper($char) ? (string) (ord($char) - 55) : $char;
            $digits = strlen($code);
            for ($j = 0; $j < $digits; $j++) {
                $remainder = ($remainder * 10 + intval($code[$j])) % 97;
            }
        }

        return $remainder;
    }

    /**
     * @param string|null $country Form country. ES/PL/DE also check length and shape.
     */
    public static function validateIban($value, $country = null)
    {
        $iban = Result::normalize($value);
        if ($iban === '') {
            return Result::fail(Result::EMPTY, $iban);
        }

        $rules = self::ibanRules();
        $key = strtoupper((string) $country);
        if (isset($rules[$key])) {
            if (strlen($iban) !== $rules[$key]['length']) {
                return Result::fail(Result::LENGTH, $iban);
            }
            if (!preg_match($rules[$key]['pattern'], $iban)) {
                return Result::fail(Result::FORMAT, $iban);
            }
        } elseif (!preg_match(self::IBAN_SHAPE, $iban)) {
            return Result::fail(Result::FORMAT, $iban);
        }

        return self::ibanMod97($iban) === 1 ? Result::ok($iban) : Result::fail(Result::CHECKSUM, $iban);
    }

    // --- Mexico: CLABE ------------------------------------------------------

    public static function clabeCheckDigit($clabe17)
    {
        $weights = [3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7];
        $sum = 0;
        for ($i = 0; $i < 17; $i++) {
            $sum += (intval($clabe17[$i]) * $weights[$i]) % 10;
        }

        return (10 - ($sum % 10)) % 10;
    }

    public static function validateClabe($value)
    {
        $clabe = Result::normalize($value);
        if ($clabe === '') {
            return Result::fail(Result::EMPTY, $clabe);
        }
        if (!preg_match('/^\d{18}$/', $clabe)) {
            return Result::fail(Result::FORMAT, $clabe);
        }

        return intval($clabe[17]) === self::clabeCheckDigit($clabe)
            ? Result::ok($clabe)
            : Result::fail(Result::CHECKSUM, $clabe);
    }

    // --- Colombia -----------------------------------------------------------

    public static function validateAccountCo($value)
    {
        $account = Result::normalize($value);
        if ($account === '') {
            return Result::fail(Result::EMPTY, $account);
        }
        if (!preg_match('/^\d+$/', $account)) {
            return Result::fail(Result::FORMAT, $account);
        }
        $length = strlen($account);
        if ($length < 9 || $length > 20) {
            return Result::fail(Result::LENGTH, $account);
        }

        return Result::ok($account);
    }

    // --- Dispatcher ---------------------------------------------------------

    /** Bank account for a form country, as witme-forms picks it: CLABE (MX), CO, IBAN otherwise. */
    public static function validateAccount($value, $country)
    {
        switch (strtoupper((string) $country)) {
            case 'MX':
                return self::validateClabe($value);
            case 'CO':
                return self::validateAccountCo($value);
            default:
                return self::validateIban($value, $country);
        }
    }
}
