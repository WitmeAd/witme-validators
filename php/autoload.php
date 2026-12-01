<?php

/**
 * Autoload for running the package on its own (tests). Projects that install it
 * with Composer use Composer's PSR-4 autoload instead (composer.json).
 */
spl_autoload_register(function ($class) {
    $prefix = 'Witme\\Validators\\';
    if (strncmp($class, $prefix, strlen($prefix)) !== 0) {
        return;
    }
    $file = __DIR__ . '/src/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
    if (is_file($file)) {
        require $file;
    }
});
