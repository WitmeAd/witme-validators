<?php

namespace Witme\Validators;

/**
 * Single entry point with the same function names as the JS package, so the
 * shared fixtures (and people switching between projects) use one vocabulary.
 *
 *   use Witme\Validators\Validators;
 *
 *   $result = Validators::validateIban($lead['iban'], 'ES');
 *   if (!$result['valid']) { ... $result['error'] ... }
 */
final class Validators
{
    public static function normalize($value)
    {
        return Result::normalize($value);
    }

    // Identity
    public static function validateDniEs($value) { return Identity::validateDniEs($value); }
    public static function validateCurp($value) { return Identity::validateCurp($value); }
    public static function curpCheckDigit($curp17) { return Identity::curpCheckDigit($curp17); }
    public static function validatePesel($value) { return Identity::validatePesel($value); }
    public static function validatePolishIdCard($value) { return Identity::validatePolishIdCard($value); }
    public static function isResidenceCardNumber($value) { return Identity::isResidenceCardNumber($value); }
    public static function validatePlId($value, array $options = []) { return Identity::validatePlId($value, $options); }
    public static function parseCnp($value) { return Identity::parseCnp($value); }
    public static function validateCnp($value) { return Identity::validateCnp($value); }
    public static function validateCedulaCo($value) { return Identity::validateCedulaCo($value); }
    public static function normalizePhId($value) { return Identity::normalizePhId($value); }
    public static function validatePhId($value, $idType) { return Identity::validatePhId($value, $idType); }
    public static function validateNationalId($value, $country, array $options = []) { return Identity::validateNationalId($value, $country, $options); }

    // Accounts
    public static function ibanMod97($iban) { return Accounts::ibanMod97($iban); }
    public static function validateIban($value, $country = null) { return Accounts::validateIban($value, $country); }
    public static function clabeCheckDigit($clabe17) { return Accounts::clabeCheckDigit($clabe17); }
    public static function validateClabe($value) { return Accounts::validateClabe($value); }
    public static function validateAccountCo($value) { return Accounts::validateAccountCo($value); }
    public static function validateAccount($value, $country) { return Accounts::validateAccount($value, $country); }
}
