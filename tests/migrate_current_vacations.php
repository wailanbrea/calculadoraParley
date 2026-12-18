<?php
$path = __DIR__ . '/../server_vacations.json';
$seedPath = __DIR__ . '/../public/vacation_seed.json';
$state = json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
$seed = json_decode(file_get_contents($seedPath), true, 512, JSON_THROW_ON_ERROR);
$seedIds = array_column($seed['requests'], 'id');
$state['requests'] = array_values(array_filter($state['requests'] ?? [], function ($record) use ($seedIds) {
    return $record['status'] !== 'HISTORICAL' || in_array($record['id'], $seedIds, true);
}));
foreach ($seed['requests'] as $record) {
    $found = false;
    foreach ($state['requests'] as $index => $existing) {
        if ($existing['id'] === $record['id']) { $state['requests'][$index] = $record; $found = true; break; }
    }
    if (!$found) $state['requests'][] = $record;
}
$state['review'] = $seed['review'];
file_put_contents($path, json_encode($state, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
echo count($state['requests']);
