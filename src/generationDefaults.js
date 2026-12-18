const NON_SEQUENCE_EMPLOYEE_IDS = new Set(['emp-8', 'emp-9', 'emp-10', 'emp-11', 'emp-12']);

export const sequenceEmployeeIds = ids => ids.filter(id => !NON_SEQUENCE_EMPLOYEE_IDS.has(id));

export const weekdayDefaults = {
  Lunes: { morning: ['emp-11', 'emp-4', 'emp-6'], night: ['emp-1', 'emp-3', 'emp-5'], free: ['emp-2'] },
  Martes: { morning: ['emp-11', 'emp-9', 'emp-3'], night: ['emp-2', 'emp-1', 'emp-5'], free: ['emp-6'] },
  Miercoles: { morning: ['emp-11', 'emp-3', 'emp-9'], night: ['emp-2', 'emp-4', 'emp-6'], free: ['emp-1', 'emp-5'] },
  Jueves: { morning: ['emp-11', 'emp-4', 'emp-6'], night: ['emp-2', 'emp-1', 'emp-5'], free: ['emp-3', 'emp-9'] }
};

export function generationSlots(day, date, schedules, overrides, employees, assignments, vacations = []) {
  const existing = schedules.find(shift => shift.date === date);
  const defaults = weekdayDefaults[day] || { morning: [], night: ['emp-2', 'emp-1', 'emp-5'], free: [] };
  const manualFree = Array.isArray(overrides[date]?.free) ? overrides[date].free : [];
  const unavailable = new Set(assignments.filter(item =>
    ['CONFIRMED', 'PLANNED'].includes(item.status) && item.employeeId &&
    item.weekendStartDate <= date && item.weekendEndDate >= date
  ).map(item => item.employeeId));
  manualFree.forEach(id => unavailable.add(id));
  vacations.filter(v => ['APPROVED', 'HISTORICAL'].includes(v.status) && v.employeeId && v.startDate <= date && v.endDate >= date)
    .forEach(v => unavailable.add(v.employeeId));
  const selected = {};
  for (const slot of ['morning', 'night']) {
    const ids = overrides[date]?.[slot] ?? existing?.shifts?.[slot] ??
      (slot === 'night' ? existing?.employeeIds : undefined) ?? defaults[slot];
    selected[slot] = ids.filter(id => !unavailable.has(id) && employees.some(emp =>
      emp.id === id && emp.active
    ));
  }
  selected.free = [...new Set([...defaults.free, ...unavailable, ...manualFree])]
    .filter(id => !selected.morning.includes(id) && !selected.night.includes(id));
  return selected;
}
