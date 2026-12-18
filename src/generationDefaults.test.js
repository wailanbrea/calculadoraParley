import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generationSlots, sequenceEmployeeIds } from './generationDefaults.js';

const employees = Array.from({ length: 12 }, (_, index) => ({
  id: `emp-${index + 1}`, active: true, participatesInNight: index < 6
}));
const get = (day, overrides = {}, schedules = [], assignments = []) =>
  generationSlots(day, '2026-09-14', schedules, overrides, employees, assignments);

test('horarios habituales y libres indicados de lunes a jueves', () => {
  assert.deepEqual(get('Lunes'), { morning: ['emp-11', 'emp-4', 'emp-6'], night: ['emp-1', 'emp-3', 'emp-5'], free: ['emp-2'] });
  assert.deepEqual(get('Martes'), { morning: ['emp-11', 'emp-9', 'emp-3'], night: ['emp-2', 'emp-1', 'emp-5'], free: ['emp-6'] });
  assert.deepEqual(get('Miercoles'), { morning: ['emp-11', 'emp-3', 'emp-9'], night: ['emp-2', 'emp-4', 'emp-6'], free: ['emp-1', 'emp-5'] });
  assert.deepEqual(get('Jueves'), { morning: ['emp-11', 'emp-4', 'emp-6'], night: ['emp-2', 'emp-1', 'emp-5'], free: ['emp-3', 'emp-9'] });
});

test('fin de semana preselecciona Ariel, Daniel y Michael en tarde/noche', () => {
  for (const day of ['Viernes', 'Sabado', 'Domingo']) {
    assert.deepEqual(get(day), { morning: [], night: ['emp-2', 'emp-1', 'emp-5'], free: [] });
  }
});

test('conserva turnos guardados y permite vaciar o cambiar una fecha sin cambiar otras', () => {
  const schedules = [{ date: '2026-09-14', shifts: { morning: ['emp-9'], night: ['emp-4'] } }];
  assert.deepEqual(get('Lunes', {}, schedules).morning, ['emp-9']);
  const overrides = { '2026-09-14': { morning: [], night: ['emp-2'] } };
  assert.deepEqual(get('Lunes', overrides, schedules), { morning: [], night: ['emp-2'], free: [] });
  assert.deepEqual(generationSlots('Lunes', '2026-09-21', [], overrides, employees, []).morning, ['emp-11', 'emp-4', 'emp-6']);
});

test('un libre manual excluye al empleado del turno y lo muestra como libre', () => {
  const overrides = { '2026-09-14': { free: ['emp-1'] } };
  const result = generationSlots('Lunes', '2026-09-14', [], overrides, employees, []);
  assert.ok(result.free.includes('emp-1'));
  assert.deepEqual(result.night, ['emp-3', 'emp-5']);
});

test('todos pueden trabajar de noche, respetando los libres', () => {
  const assignments = [{ employeeId: 'emp-1', status: 'CONFIRMED', weekendStartDate: '2026-09-14', weekendEndDate: '2026-09-14' }];
  const result = get('Lunes', { '2026-09-14': { morning: ['emp-1', 'emp-11'], night: ['emp-1', 'emp-11', 'emp-2'] } }, [], assignments);
  assert.deepEqual(result, { morning: ['emp-11'], night: ['emp-11', 'emp-2'], free: ['emp-1'] });
});


test('los empleados nuevos de apoyo no participan en ninguna secuencia', () => {
  assert.deepEqual(sequenceEmployeeIds(['emp-1', 'emp-8', 'emp-9', 'emp-11', 'emp-10', 'emp-12']), ['emp-1']);
  assert.deepEqual(sequenceEmployeeIds(['emp-8', 'emp-9', 'emp-10', 'emp-11', 'emp-12']), []);
});

test('vacaciones aprobadas excluyen ambos turnos; una solicitud pendiente no cambia el horario', () => {
  const vacation = { employeeId: 'emp-1', startDate: '2026-09-14', endDate: '2026-09-15', status: 'APPROVED' };
  const overrides = { '2026-09-14': { morning: ['emp-1'], night: ['emp-1', 'emp-2'] } };
  const approved = generationSlots('Lunes', '2026-09-14', [], overrides, employees, [], [vacation]);
  assert.deepEqual(approved.morning, []);
  assert.deepEqual(approved.night, ['emp-2']);
  const pending = generationSlots('Lunes', '2026-09-14', [], overrides, employees, [], [{ ...vacation, status: 'PENDING' }]);
  assert.deepEqual(pending.morning, ['emp-1']);
  assert.deepEqual(pending.night, ['emp-1', 'emp-2']);
});
