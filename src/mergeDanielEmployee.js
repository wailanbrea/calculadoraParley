// Bsolutions.dev was imported as a separate employee, but is Daniel.
export function mergeDanielEmployee(state) {
  if (!state) return state;
  const remap = value => {
    if (value === 'emp-7') return 'emp-1';
    if (Array.isArray(value)) {
      const mapped = value.map(remap);
      return value.includes('emp-7')
        ? mapped.filter((item, index) => item !== 'emp-1' || mapped.indexOf(item) === index)
        : mapped;
    }
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, remap(item)]));
    }
    return value;
  };
  const duplicate = state.employees?.find(emp => emp.id === 'emp-7');
  const next = remap(state);
  if (state.employees) {
    next.employees = state.employees.filter(emp => emp.id !== 'emp-7').map(emp => (
      emp.id === 'emp-1' && duplicate
        ? { ...emp, participatesInWeekendFree: emp.participatesInWeekendFree || duplicate.participatesInWeekendFree }
        : { ...emp }
    ));
  }
  if (state.weekendFree?.rotationOrder) {
    const nextId = remap(state.weekendFree.rotationOrder[state.weekendFree.rotationPointer]);
    const pointer = next.weekendFree.rotationOrder.indexOf(nextId);
    if (pointer >= 0) next.weekendFree.rotationPointer = pointer;
  }
  return next;
}
