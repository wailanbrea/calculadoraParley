<?php
require __DIR__ . '/../public/vacation_store.php';
function check($condition, $message) { if (!$condition) throw new Exception($message); }
function rejects($callback, $code) {
    try { $callback(); } catch (Throwable $e) { check($e->getCode() === $code, $e->getMessage()); return; }
    throw new Exception('Se esperaba rechazo ' . $code);
}
$employees = [['id' => 'emp-1', 'name' => 'Daniel', 'active' => true], ['id' => 'emp-2', 'name' => 'Ariel', 'active' => true]];
$empty = ['requests' => [], 'review' => []];
$request = ['employeeId' => 'emp-1', 'startDate' => '2026-10-01', 'endDate' => '2026-10-10'];
$state = vacationMutation($empty, 'request_vacation', $request, $employees);
check($state['requests'][0]['status'] === 'PENDING', 'Debe quedar pendiente');
rejects(function() use ($state, $request, $employees) { vacationMutation($state, 'request_vacation', array_merge($request, ['employeeId' => 'emp-2']), $employees); }, 409);
rejects(function() use ($state, $employees) { vacationMutation($state, 'request_vacation', ['employeeId' => 'emp-2', 'startDate' => '2026-10-10', 'endDate' => '2026-10-11'], $employees); }, 409);
$review = ['id' => $state['requests'][0]['id'], 'decision' => 'APPROVED', 'approvalKey' => 'incorrecta'];
rejects(function() use ($state, $review, $employees) { vacationMutation($state, 'review_vacation', $review, $employees); }, 403);
$review['approvalKey'] = 'Ap@';
$approved = vacationMutation($state, 'review_vacation', $review, $employees);
check($approved['requests'][0]['status'] === 'APPROVED', 'Debe aprobar');
rejects(function() use ($approved, $request, $employees) { vacationMutation($approved, 'request_vacation', $request, $employees); }, 409);
$review['decision'] = 'CANCELLED';
$cancelled = vacationMutation($approved, 'review_vacation', $review, $employees);
check(count(vacationMutation($cancelled, 'request_vacation', $request, $employees)['requests']) === 2, 'Cancelar debe liberar fechas');
$review['decision'] = 'REJECTED';
$rejected = vacationMutation($state, 'review_vacation', $review, $employees);
check(count(vacationMutation($rejected, 'request_vacation', $request, $employees)['requests']) === 2, 'Rechazar debe liberar fechas');
rejects(function() use ($empty, $request, $employees) { vacationMutation($empty, 'request_vacation', array_merge($request, ['startDate' => '2026-02-31']), $employees); }, 400);
echo "OK: pendiente, solapamientos inclusivos, clave, aprobacion, cancelacion, rechazo y fechas invalidas.\n";
