<?php
require __DIR__ . '/../public/vacation_store.php';
$_SERVER['REQUEST_METHOD'] = 'POST';
try {
    vacationHandle('request_vacation', $argv[1] . '/state.json', $argv[1] . '/seed.json', $argv[1] . '/employees.json', [
        'employeeId' => $argv[2], 'startDate' => '2098-09-01', 'endDate' => '2098-09-10'
    ]);
    echo 'reserved';
} catch (Throwable $e) { echo 'error:' . $e->getCode(); }
