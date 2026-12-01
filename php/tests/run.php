<?php

/**
 * Runs fixtures/cases.json against the PHP package. No PHPUnit: the package has
 * no dependencies and this keeps it that way.
 *
 *   php php/tests/run.php
 */

require __DIR__ . '/../autoload.php';

use Witme\Validators\Validators;

$cases = json_decode(file_get_contents(__DIR__ . '/../../fixtures/cases.json'), true);
$failures = [];

foreach ($cases as $case) {
    $fn = $case['fn'];
    $args = $case['args'];
    // Options travel as JSON objects; `{}` decodes as an empty array.
    $actual = call_user_func_array([Validators::class, $fn], $args);
    if ($actual !== $case['expected']) {
        $failures[] = sprintf("%s(%s)\n  esperado: %s\n  obtenido: %s",
            $fn, json_encode($args), json_encode($case['expected']), json_encode($actual));
    }
}

$extra = [
    'parseCnp' => [Validators::parseCnp('1800101221144'), ['birthDate' => '1980-01-01', 'sex' => 'male', 'validDate' => true]],
    'parseCnp fecha imposible' => [Validators::parseCnp('2800230221144')['validDate'], false],
    'normalize' => [Validators::normalize(" es91 2100\t0418 "), 'ES9121000418'],
    'normalize null' => [Validators::normalize(null), ''],
    'normalize número' => [Validators::normalize(12345), '12345'],
];
foreach ($extra as $name => $pair) {
    if ($pair[0] !== $pair[1]) {
        $failures[] = sprintf("%s\n  esperado: %s\n  obtenido: %s", $name, json_encode($pair[1]), json_encode($pair[0]));
    }
}

$total = count($cases) + count($extra);
if ($failures) {
    fwrite(STDERR, implode("\n\n", $failures) . "\n\n");
    fwrite(STDERR, sprintf("FALLAN %d de %d (PHP %s)\n", count($failures), $total, PHP_VERSION));
    exit(1);
}

echo sprintf("OK %d casos (PHP %s)\n", $total, PHP_VERSION);
