<?php
function vacationDateValid($date) {
    if (!is_string($date)) return false;
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', $date);
    return $d && $d->format('Y-m-d') === $date;
}

function vacationMutation($state, $action, $input, $employees) {
    if ($action === 'request_vacation') {
        $employee = null;
        foreach ($employees as $candidate) {
            if ($candidate['id'] === ($input['employeeId'] ?? '') && !empty($candidate['active'])) $employee = $candidate;
        }
        $start = $input['startDate'] ?? '';
        $end = $input['endDate'] ?? '';
        if (!$employee || !vacationDateValid($start) || !vacationDateValid($end) || $end < $start) {
            throw new InvalidArgumentException('Selecciona un empleado y un período válido.', 400);
        }
        $today = (new DateTimeImmutable('now', new DateTimeZone('America/Santo_Domingo')))->format('Y-m-d');
        if ($start < $today) throw new InvalidArgumentException('Las nuevas solicitudes deben comenzar hoy o después.', 400);
        if (!str_starts_with($start, (new DateTimeImmutable('now', new DateTimeZone('America/Santo_Domingo')))->format('Y'))) {
            throw new InvalidArgumentException('El calendario solo permite solicitar vacaciones del año vigente.', 400);
        }
        foreach ($state['requests'] as $record) {
            if (in_array($record['status'], ['PENDING', 'APPROVED', 'HISTORICAL'], true) && $record['startDate'] <= $end && $record['endDate'] >= $start) {
                throw new RuntimeException('Fechas reservadas por ' . $record['employeeName'] . ' (' . $record['startDate'] . ' a ' . $record['endDate'] . ').', 409);
            }
        }
        $state['requests'][] = [
            'id' => bin2hex(random_bytes(16)), 'employeeId' => $employee['id'], 'employeeName' => $employee['name'],
            'startDate' => $start, 'endDate' => $end, 'status' => 'PENDING', 'createdAt' => gmdate('c'),
            'source' => 'Solicitud en calendario'
        ];
    } elseif ($action === 'review_vacation') {
        if (!hash_equals(hash('sha256', 'Ap@'), hash('sha256', (string)($input['approvalKey'] ?? '')))) {
            throw new RuntimeException('Clave de aprobación incorrecta.', 403);
        }
        if (!in_array($input['decision'] ?? '', ['APPROVED', 'REJECTED', 'CANCELLED'], true)) {
            throw new InvalidArgumentException('Decisión inválida.', 400);
        }
        $found = false;
        foreach ($state['requests'] as &$record) {
            if ($record['id'] !== ($input['id'] ?? '')) continue;
            $found = true;
            $allowed = $record['status'] === 'PENDING' || ($record['status'] === 'APPROVED' && $input['decision'] === 'CANCELLED');
            if (!$allowed) throw new RuntimeException('La solicitud ya fue procesada. Actualiza el calendario.', 409);
            $record['status'] = $input['decision'];
            $record['reviewedAt'] = gmdate('c');
        }
        unset($record);
        if (!$found) throw new RuntimeException('Solicitud no encontrada.', 404);
    } else {
        throw new InvalidArgumentException('Acción inválida.', 400);
    }
    return $state;
}

function vacationHandle($action, $path, $seedPath, $employeesPath, $inputOverride = null) {
    $handle = fopen($path, 'c+');
    if (!$handle || !flock($handle, LOCK_EX)) throw new RuntimeException('No se pudo bloquear el calendario.', 500);
    try {
        $raw = stream_get_contents($handle);
        $seed = json_decode(file_get_contents($seedPath), true, 512, JSON_THROW_ON_ERROR);
        $state = $raw === '' ? $seed : json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        $beforeSeed = $state;
        $historical = array_column($seed['requests'], null, 'id');
        foreach ($state['requests'] as &$record) {
            if ($record['status'] === 'HISTORICAL' && isset($historical[$record['id']])) $record = $historical[$record['id']];
            unset($historical[$record['id']]);
        }
        unset($record);
        $state['requests'] = array_merge($state['requests'], array_values($historical));
        $state['review'] = $seed['review'];
        // El calendario operativo solo muestra el año vigente; las solicitudes
        // nuevas de otros años no se aceptan, y las antiguas quedan fuera de la vista.
        $currentYear = (new DateTimeImmutable('now', new DateTimeZone('America/Santo_Domingo')))->format('Y');
        $state['requests'] = array_values(array_filter($state['requests'], function ($record) use ($currentYear) {
            return str_starts_with((string)($record['startDate'] ?? ''), $currentYear) || $record['status'] === 'PENDING';
        }));
        if ($action !== 'get_vacations') {
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') throw new RuntimeException('Método no permitido.', 405);
            $input = $inputOverride ?? json_decode(file_get_contents('php://input'), true, 512, JSON_THROW_ON_ERROR);
            if (!is_array($input)) throw new InvalidArgumentException('Solicitud inválida.', 400);
            $shared = json_decode(file_get_contents($employeesPath), true, 512, JSON_THROW_ON_ERROR);
            $state = vacationMutation($state, $action, $input, $shared['employees'] ?? []);
        } elseif ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            throw new RuntimeException('Método no permitido.', 405);
        }
        if ($raw === '' || $action !== 'get_vacations' || $state !== $beforeSeed) {
            $encoded = json_encode($state, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
            rewind($handle);
            if (fwrite($handle, $encoded) !== strlen($encoded) || !ftruncate($handle, strlen($encoded)) || !fflush($handle)) {
                throw new RuntimeException('No se pudo guardar el calendario.', 500);
            }
        }
        return $state;
    } finally {
        flock($handle, LOCK_UN);
        fclose($handle);
    }
}
