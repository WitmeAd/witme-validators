<?php

namespace Witme\Validators;

/**
 * Shared helpers. Every validator returns the same shape as the JS package:
 *
 *   ['valid' => bool, 'error' => ?string, 'normalized' => string]
 *
 * `error` is a stable code (see the constants), never a user-facing message:
 * each app maps codes to its own copy and translations.
 *
 * Compatible with PHP 7.3 (Servy).
 */
final class Result
{
    const EMPTY = 'empty';
    const FORMAT = 'format';
    const CHECKSUM = 'checksum';
    const LENGTH = 'length';
    const DATE = 'date';
    const MISSING_TYPE = 'missing_type';
    const DOCUMENT_FORMAT = 'document_format';

    /** Uppercase and strip whitespace, the way the forms normalize ids and accounts. */
    public static function normalize($value)
    {
        if ($value === null) {
            return '';
        }
        $string = (string) $value;
        $upper = function_exists('mb_strtoupper') ? mb_strtoupper($string, 'UTF-8') : strtoupper($string);

        return preg_replace('/\s/u', '', $upper);
    }

    public static function ok($normalized)
    {
        return ['valid' => true, 'error' => null, 'normalized' => $normalized];
    }

    public static function fail($error, $normalized)
    {
        return ['valid' => false, 'error' => $error, 'normalized' => $normalized];
    }
}
