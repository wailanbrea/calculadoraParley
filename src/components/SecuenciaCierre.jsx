import CalendarioVacaciones from './CalendarioVacaciones';
import { generationSlots, weekdayDefaults, sequenceEmployeeIds } from '../generationDefaults';
import { mergeDanielEmployee } from '../mergeDanielEmployee';
import React, { useEffect, useMemo, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';

const STORAGE_KEY = 'closing_sequence_state_v1';
const SERVER_STATE_URL = './api.php?action=get_closing_sequence';
const SERVER_SAVE_URL = './api.php?action=save_closing_sequence';
const HISTORY_SEED_VERSION = '2026-07-23-secuencia-real-v4';
const ACCESS_PASSWORD = 'ubet@';
const STATS_PASSWORD = 'ubet0909';
const FIXED_START_TIME = '16:00';
const FIXED_END_TIME = '00:00';
const DAYS = ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado', 'Domingo'];
const GENERATION_DAYS = ['Viernes', 'Sabado', 'Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves'];
const SHIFT_SLOTS = [
  { key: 'morning', label: 'Dia' },
  { key: 'middle', label: 'Intermedio' },
  { key: 'night', label: 'Noche' }
];
const STATUS_OPTIONS = ['Pendiente', 'Generado', 'Confirmado', 'En curso', 'Completado', 'Cancelado', 'Modificado'];
const ABSENCE_TYPES = ['Libre', 'Vacaciones', 'Permiso', 'Cambio de turno', 'Enfermedad', 'Sustitucion', 'Otro'];
const SENIOR_EMPLOYEE_IDS = new Set(['emp-1', 'emp-2', 'emp-3', 'emp-4']);
const NIGHT_SEQUENCE_EMPLOYEE_IDS = new Set(['emp-1', 'emp-2', 'emp-3', 'emp-4', 'emp-5', 'emp-6']);
const WEEKEND_FREE_EMPLOYEE_IDS = new Set(['emp-3', 'emp-5', 'emp-6', 'emp-1', 'emp-8', 'emp-9', 'emp-10', 'emp-11', 'emp-12']);

const defaultEmployees = [
  { id: 'emp-1', name: 'Daniel', canCloseAlone: true, canMiniRotate: true, level: 'Senior', active: true, participatesInNight: true, participatesInWeekendFree: true },
  { id: 'emp-2', name: 'Ariel', canCloseAlone: true, canMiniRotate: true, level: 'Senior', active: true, participatesInNight: true, participatesInWeekendFree: false },
  { id: 'emp-3', name: 'Diego', canCloseAlone: true, canMiniRotate: true, level: 'Senior', active: true, participatesInNight: true, participatesInWeekendFree: true, weekendAlias: 'Diego Pineda' },
  { id: 'emp-4', name: 'Chamo', canCloseAlone: true, canMiniRotate: true, level: 'Senior', active: true, participatesInNight: true, participatesInWeekendFree: false },
  { id: 'emp-5', name: 'Michael', canCloseAlone: false, canMiniRotate: false, level: 'Semi Senior', active: true, participatesInNight: true, participatesInWeekendFree: true, weekendAlias: 'Michael Duval JS' },
  { id: 'emp-6', name: 'Guillermo', canCloseAlone: false, canMiniRotate: false, level: 'Semi Senior', active: true, participatesInNight: true, participatesInWeekendFree: true, weekendAlias: 'Guillermo Done Js' },
  { id: 'emp-8', name: 'Juan Carlos Amador', canCloseAlone: false, canMiniRotate: false, level: 'Junior', active: true, participatesInNight: false, participatesInWeekendFree: true },
  { id: 'emp-9', name: 'Ruben JS', canCloseAlone: false, canMiniRotate: false, level: 'Junior', active: true, participatesInNight: false, participatesInWeekendFree: true },
  { id: 'emp-10', name: 'OG Js', canCloseAlone: false, canMiniRotate: false, level: 'Junior', active: true, participatesInNight: false, participatesInWeekendFree: true },
  { id: 'emp-11', name: 'Jose Js', canCloseAlone: false, canMiniRotate: false, level: 'Junior', active: true, participatesInNight: false, participatesInWeekendFree: true },
  { id: 'emp-12', name: 'Angel Js', canCloseAlone: false, canMiniRotate: false, level: 'Junior', active: true, participatesInNight: false, participatesInWeekendFree: true }
];

const EMPLOYEE_IDS = {
  Daniel: 'emp-1',
  Ariel: 'emp-2',
  Diego: 'emp-3',
  Chamo: 'emp-4',
  Michael: 'emp-5',
  Guillermo: 'emp-6',
  'Diego Pineda': 'emp-3',
  'Michael Duval JS': 'emp-5',
  'Guillermo Done Js': 'emp-6',
  'Bsolutions.dev': 'emp-1',
  'Juan Carlos Amador': 'emp-8',
  'Ruben JS': 'emp-9',
  'OG Js': 'emp-10',
  'Jose Js': 'emp-11',
  'Angel Js': 'emp-12'
};

const defaultWeekendRotationOrder = ['emp-3', 'emp-1', 'emp-5', 'emp-8', 'emp-9', 'emp-6', 'emp-10', 'emp-11', 'emp-12'];

const defaultWeekendPolicy = {
  effectiveFrom: '2026-09-01',
  maxFullWeekendFree: 1,
  allowExtraSundayFree: false,
  blockIfAnyVacation: true,
  blockedWeekendConsumesRotationTurn: false
};

const defaultWeekendFreeAssignments = [
  ['2026-01-03', '2026-01-04', 'emp-6', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-01-10', '2026-01-11', 'emp-12', 'FULL_WEEKEND', 'Fin de semana libre adicional'],
  ['2026-02-28', '2026-03-01', 'emp-3', 'FULL_WEEKEND', 'Fin de semana libre adicional'],
  ['2026-03-14', '2026-03-15', 'emp-6', 'FULL_WEEKEND', 'Fin de semana libre adicional'],
  ['2026-03-21', '2026-03-22', 'emp-10', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-03-28', '2026-03-29', 'emp-5', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-04-04', '2026-04-05', 'emp-8', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-04-11', '2026-04-12', 'emp-11', 'FULL_WEEKEND', 'Fin de semana libre adicional'],
  ['2026-04-18', '2026-04-19', 'emp-7', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-04-25', '2026-04-26', 'emp-3', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-05-09', '2026-05-10', 'emp-9', 'FULL_WEEKEND', 'Fin de semana libre adicional'],
  ['2026-05-16', '2026-05-17', 'emp-6', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-05-23', '2026-05-24', 'emp-10', 'FULL_WEEKEND', 'Fin de semana libre adicional'],
  ['2026-05-30', '2026-05-31', 'emp-12', 'FULL_WEEKEND', 'Fin de semana libre adicional'],
  ['2026-06-06', '2026-06-07', 'emp-11', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-06-20', '2026-06-21', 'emp-3', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-06-27', '2026-06-28', 'emp-7', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-07-04', '2026-07-05', 'emp-5', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-07-11', '2026-07-12', 'emp-8', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-07-18', '2026-07-19', 'emp-9', 'FULL_WEEKEND', 'Fin de semana libre adicional'],
  ['2026-07-25', '2026-07-26', 'emp-6', 'FULL_WEEKEND', 'Fin de semana libre adicional'],
  ['2026-08-01', '2026-08-02', 'emp-10', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-08-22', '2026-08-23', 'emp-11', 'FULL_WEEKEND', 'Fin de semana libre'],
  ['2026-08-29', '2026-08-30', 'emp-12', 'FULL_WEEKEND', 'Fin de semana libre adicional'],
  ['2026-09-05', '2026-09-06', 'emp-3', 'FULL_WEEKEND', 'Fin de semana libre']
].map(([start, end, employeeId, assignmentType, notes]) => ({
  id: `wfree-${start}-${employeeId}`,
  employeeId: employeeId === 'emp-7' ? 'emp-1' : employeeId,
  weekendStartDate: start,
  weekendEndDate: end,
  assignmentType,
  status: 'CONFIRMED',
  reason: 'Historial confirmado 2026',
  source: 'HISTORICAL_IMPORT',
  isManualOverride: false,
  notes
}));

const defaultSundayFreeAssignments = [
  ['2026-01-18', 'emp-8', 'Domingo libre por cumpleanos'],
  ['2026-02-08', 'emp-10', 'Domingo libre adicional'],
  ['2026-02-15', 'emp-11', 'Domingo libre adicional'],
  ['2026-02-22', 'emp-7', 'Domingo libre adicional'],
  ['2026-03-08', 'emp-9', 'Domingo libre adicional'],
  ['2026-05-03', 'emp-8', 'Dia libre domingo'],
  ['2026-06-07', 'emp-8', 'Domingo solamente'],
  ['2026-06-14', 'emp-9', 'Domingo libre adicional'],
  ['2026-06-21', 'emp-11', 'Domingo libre adicional'],
  ['2026-06-28', 'emp-12', 'Domingo libre adicional'],
  ['2026-07-05', 'emp-3', 'Domingo libre adicional'],
  ['2026-07-19', 'emp-5', 'Domingo libre por cumpleanos'],
  ['2026-07-26', 'emp-10', 'Domingo libre adicional'],
  ['2026-08-02', 'emp-12', 'Domingo libre por cumpleanos'],
  ['2026-08-09', 'emp-7', 'Domingo libre adicional'],
  ['2026-08-16', 'emp-6', 'Domingo libre adicional'],
  ['2026-08-23', 'emp-8', 'Domingo libre'],
  ['2026-08-30', 'emp-5', 'Ultimo domingo libre adicional anunciado']
].map(([date, employeeId, notes]) => ({
  id: `wfree-sunday-${date}-${employeeId}`,
  employeeId: employeeId === 'emp-7' ? 'emp-1' : employeeId,
  weekendStartDate: date,
  weekendEndDate: date,
  assignmentType: 'SUNDAY_ONLY',
  status: 'CONFIRMED',
  reason: 'Domingo libre historico',
  source: 'HISTORICAL_IMPORT',
  isManualOverride: false,
  notes
}));

const defaultVacations = [
  { id: 'vac-juan-2026-01-20', employeeId: 'emp-8', startDate: '2026-01-20', endDate: '2026-02-13', returnDate: '2026-02-14', status: 'CONFIRMED', notes: 'Reintegro 2026-02-14' },
  { id: 'vac-jose-2026-04-25', employeeId: 'emp-11', startDate: '2026-04-25', endDate: '2026-05-08', returnDate: '2026-05-09', status: 'CONFIRMED', notes: 'Reintegro 2026-05-09' },
  { id: 'vac-guillermo-2026-06-13', employeeId: 'emp-6', startDate: '2026-06-13', endDate: '2026-07-02', returnDate: '', status: 'CONFIRMED', notes: 'Vacaciones confirmadas' },
  { id: 'vac-jose-2026-07-11', employeeId: 'emp-11', startDate: '2026-07-11', endDate: '2026-07-25', returnDate: '', status: 'CONFIRMED', notes: 'Confirmada segun chat' },
  { id: 'vac-diego-2026-08-07', employeeId: 'emp-3', startDate: '2026-08-07', endDate: '2026-08-16', returnDate: '2026-08-17', status: 'CONFIRMED', notes: 'Reintegro 2026-08-17' },
  { id: 'vac-ruben-2026-09-22', employeeId: 'emp-9', startDate: '2026-09-22', endDate: '', returnDate: '', status: 'PENDING_END_DATE', notes: 'Inicio previsto; falta fecha final' }
];

const historicalSequence = [
  { date: '2026-06-15', day: 'Lunes', names: ['Daniel', 'Michael', 'Diego'] },
  { date: '2026-06-18', day: 'Jueves', names: ['Michael', 'Ariel', 'Daniel'] },
  { date: '2026-06-19', day: 'Viernes', names: ['Michael', 'Ariel', 'Chamo'] },
  { date: '2026-06-20', day: 'Sabado', names: ['Ariel', 'Daniel'] },
  { date: '2026-06-21', day: 'Domingo', names: [] },
  { date: '2026-06-22', day: 'Lunes', names: ['Daniel', 'Michael', 'Diego'], miniApplied: ['Daniel'] },
  { date: '2026-06-23', day: 'Martes', names: [] },
  { date: '2026-06-24', day: 'Miercoles', names: ['Chamo', 'Ariel'] },
  { date: '2026-06-25', day: 'Jueves', names: [] },
  { date: '2026-06-26', day: 'Viernes', names: ['Michael', 'Ariel', 'Daniel'] },
  { date: '2026-06-27', day: 'Sabado', names: ['Ariel', 'Chamo'] },
  { date: '2026-06-28', day: 'Domingo', names: [] },
  { date: '2026-06-29', day: 'Lunes', names: ['Michael', 'Diego', 'Daniel'], miniApplied: ['Daniel'] },
  { date: '2026-06-30', day: 'Martes', names: [] },
  { date: '2026-07-01', day: 'Miercoles', names: ['Chamo', 'Ariel'] },
  { date: '2026-07-02', day: 'Jueves', names: ['Ariel', 'Daniel', 'Michael'] },
  { date: '2026-07-03', day: 'Viernes', names: ['Chamo', 'Guillermo', 'Ariel'] },
  { date: '2026-07-04', day: 'Sabado', names: ['Guillermo', 'Ariel', 'Daniel'], miniApplied: ['Ariel'] },
  { date: '2026-07-05', day: 'Domingo', names: [] },
  { date: '2026-07-06', day: 'Lunes', names: ['Diego', 'Daniel', 'Michael'], miniApplied: ['Daniel'] },
  { date: '2026-07-07', day: 'Martes', names: ['Daniel', 'Michael', 'Ariel'] },
  { date: '2026-07-08', day: 'Miercoles', names: ['Guillermo', 'Ariel', 'Chamo'] },
  { date: '2026-07-09', day: 'Jueves', names: ['Michael', 'Ariel', 'Daniel'], miniApplied: ['Daniel'] },
  { date: '2026-07-10', day: 'Viernes', names: ['Ariel', 'Daniel', 'Michael'] },
  { date: '2026-07-11', day: 'Sabado', names: ['Ariel', 'Chamo', 'Michael'] },
  { date: '2026-07-12', day: 'Domingo', names: ['Chamo', 'Michael', 'Ariel'] },
  { date: '2026-07-13', day: 'Lunes', names: [] },
  { date: '2026-07-14', day: 'Martes', names: [] },
  { date: '2026-07-15', day: 'Miercoles', names: [] },
  { date: '2026-07-16', day: 'Jueves', names: [] },
  { date: '2026-07-17', day: 'Viernes', names: ['Ariel', 'Daniel', 'Guillermo'] },
  { date: '2026-07-18', day: 'Sabado', names: ['Michael', 'Ariel', 'Chamo'] },
  { date: '2026-07-19', day: 'Domingo', names: ['Ariel', 'Daniel'], miniApplied: ['Daniel'] },
  { date: '2026-07-20', day: 'Lunes', names: ['Michael', 'Diego', 'Daniel'], miniApplied: ['Daniel'] },
  { date: '2026-07-21', day: 'Martes', names: ['Michael', 'Daniel', 'Ariel'], miniApplied: ['Ariel'] },
  { date: '2026-07-22', day: 'Miercoles', names: ['Ariel', 'Chamo', 'Guillermo'] },
  { date: '2026-07-23', day: 'Jueves', names: ['Ariel', 'Daniel', 'Michael'] }
];

const defaultSettings = {
  startTime: FIXED_START_TIME,
  endTime: FIXED_END_TIME,
  firstExitTime: '22:00',
  closingCount: 2,
  miniRotationSize: 2,
  sequenceMode: 'triple',
  timezone: 'America/Santo_Domingo',
  maxEmployees: 5,
  generationDay: 'Jueves'
};

const defaultState = {
  employees: defaultEmployees,
  settings: defaultSettings,
  templates: {
    Lunes: ['emp-1', 'emp-2', 'emp-3'],
    Martes: ['emp-1', 'emp-2', 'emp-3'],
    Miercoles: ['emp-1', 'emp-2', 'emp-3'],
    Jueves: ['emp-1', 'emp-2', 'emp-3']
  },
  rotations: {},
  schedules: [],
  weekendFree: {
    rotationOrder: defaultWeekendRotationOrder,
    rotationPointer: 1,
    policy: defaultWeekendPolicy,
    assignments: [...defaultWeekendFreeAssignments, ...defaultSundayFreeAssignments],
    vacations: defaultVacations
  },
  logs: [],
  historySeedVersion: ''
};

function normalizeEmployees(employees) {
  const source = Array.isArray(employees) && employees.length ? employees : [];
  const byId = new Map(defaultEmployees.map(emp => [emp.id, { ...emp }]));
  source.forEach(emp => {
    const defaults = byId.get(emp.id) || {};
    byId.set(emp.id, { ...defaults, ...emp });
  });
  source.forEach(emp => {
    if (!defaultEmployees.some(defaultEmp => defaultEmp.id === emp.id)) byId.set(emp.id, { ...emp });
  });
  return [...byId.values()].map(emp => ({
    ...emp,
    level: SENIOR_EMPLOYEE_IDS.has(emp.id) ? 'Senior' : emp.level,
    participatesInNight: emp.participatesInNight ?? NIGHT_SEQUENCE_EMPLOYEE_IDS.has(emp.id),
    participatesInWeekendFree: emp.participatesInWeekendFree ?? WEEKEND_FREE_EMPLOYEE_IDS.has(emp.id)
  }));
}

function normalizeWeekendFree(weekendFree) {
  const loaded = weekendFree || {};
  const assignmentsById = new Map([
    ...defaultWeekendFreeAssignments,
    ...defaultSundayFreeAssignments,
    ...(Array.isArray(loaded.assignments) ? loaded.assignments : [])
  ].map(item => [item.id, item]));
  const vacationsById = new Map([
    ...defaultVacations,
    ...(Array.isArray(loaded.vacations) ? loaded.vacations : [])
  ].map(item => [item.id, item]));

  return {
    rotationOrder: Array.isArray(loaded.rotationOrder) && loaded.rotationOrder.length ? loaded.rotationOrder : defaultWeekendRotationOrder,
    rotationPointer: Number.isInteger(loaded.rotationPointer) ? loaded.rotationPointer : 1,
    policy: { ...defaultWeekendPolicy, ...(loaded.policy || {}) },
    assignments: [...assignmentsById.values()].sort((a, b) => String(a.weekendStartDate).localeCompare(String(b.weekendStartDate))),
    vacations: [...vacationsById.values()].sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))
  };
}

function normalizeSchedules(schedules) {
  return (Array.isArray(schedules) ? schedules : []).map(shift => {
    const shifts = normalizeShiftSlots(shift);
    const employeeIds = Array.isArray(shift.employeeIds) ? shift.employeeIds : shifts.night;
    return {
      ...shift,
      shifts,
      employeeIds,
      order: Array.isArray(shift.order) ? shift.order : employeeIds,
      primaryOrder: Array.isArray(shift.primaryOrder) ? shift.primaryOrder : employeeIds,
      miniOrder: Array.isArray(shift.miniOrder) ? shift.miniOrder : [],
      morningOnlyIds: Array.isArray(shift.morningOnlyIds) ? shift.morningOnlyIds : []
    };
  });
}

function normalizeState(parsed) {
  parsed = mergeDanielEmployee(parsed);
  const loadedState = {
    ...defaultState,
    ...(parsed || {}),
    settings: { ...defaultSettings, ...(parsed?.settings || {}) },
    employees: normalizeEmployees(parsed?.employees),
    templates: { ...defaultState.templates, ...(parsed?.templates || {}) },
    rotations: parsed?.rotations || {},
    schedules: normalizeSchedules(parsed?.schedules),
    weekendFree: normalizeWeekendFree(parsed?.weekendFree),
    logs: Array.isArray(parsed?.logs) ? parsed.logs : [],
    historySeedVersion: parsed?.historySeedVersion || ''
  };
  return loadedState.historySeedVersion !== HISTORY_SEED_VERSION ? applyHistoricalSeed(loadedState) : loadedState;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = applyHistoricalSeed(defaultState);
      saveState(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    const loadedState = normalizeState(parsed);
    if (loadedState.historySeedVersion !== parsed.historySeedVersion) saveState(loadedState);
    return loadedState;
  } catch {
    const seeded = applyHistoricalSeed(defaultState);
    saveState(seeded);
    return seeded;
  }
}

function saveState(nextState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
}

function hasUserSavedState(nextState) {
  return Boolean(
    nextState?.schedules?.some(shift => !String(shift.id || '').startsWith('hist-')) ||
    nextState?.logs?.some(log => log.action !== 'history.seeded')
  );
}

async function saveStateToServer(nextState) {
  const response = await fetch(SERVER_SAVE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Closing-Sequence-Key': ACCESS_PASSWORD
    },
    body: JSON.stringify(nextState)
  });
  return response.ok;
}

function groupKey(ids) {
  ids = sequenceEmployeeIds(ids);
  return [...new Set(ids)].sort().join('-');
}

function sameGroup(idsA, idsB) {
  return groupKey(idsA) === groupKey(idsB);
}

function sequenceForRotation(ids, rotationState) {
  ids = sequenceEmployeeIds(ids);
  if (Array.isArray(rotationState?.sequence) && sameGroup(ids, rotationState.sequence)) {
    return sequenceEmployeeIds(rotationState.sequence);
  }
  return ids;
}

function rotate(ids, cursor = 0) {
  if (!ids.length) return [];
  const safeCursor = cursor % ids.length;
  return [...ids.slice(safeCursor), ...ids.slice(0, safeCursor)];
}

function idsFromNames(list) {
  return list.map(name => EMPLOYEE_IDS[name]).filter(Boolean);
}

function setRotationFromSequence(rotations, ids, sequence, date) {
  ids = sequenceEmployeeIds(ids); sequence = sequenceEmployeeIds(sequence);
  if (!ids.length) return rotations;
  const key = groupKey(ids);
  const normalizedSequence = sequenceForRotation(ids, { sequence });
  return {
    ...rotations,
    [key]: {
      sequence: normalizedSequence,
      cursor: normalizedSequence.length > 1 ? 1 : 0,
      lastAdvancedAt: `${date}T23:59:00`
    }
  };
}

function buildHistoricalSchedules() {
  return historicalSequence.map(item => {
    const employeeIds = idsFromNames(item.names);
    const isEmpty = employeeIds.length === 0;
    const closingPool = employeeIds.length > 1 ? employeeIds.slice(-2) : [];
    const miniOrder = item.miniApplied?.length && canMiniRotateGroup(closingPool, defaultEmployees) ? closingPool : [];
    return {
      id: `hist-${item.date}`,
      date: item.date,
      day: item.day,
      startTime: defaultSettings.startTime,
      endTime: defaultSettings.endTime,
      firstExitTime: defaultSettings.firstExitTime,
      shifts: {
        morning: [],
        middle: [],
        night: employeeIds
      },
      employeeIds,
      order: employeeIds,
      primaryOrder: employeeIds,
      miniOrder,
      groupKey: isEmpty ? '' : groupKey(employeeIds),
      miniKey: miniOrder.length > 1 ? groupKey(miniOrder) : '',
      closerId: employeeIds[employeeIds.length - 1] || '',
      status: isEmpty ? 'Cancelado' : 'Completado',
      absenceType: isEmpty ? 'Sin Secuencia' : '',
      notes: item.miniApplied?.length ? `Mini secuencia aplicada: ${item.miniApplied.join(', ')}` : '',
      reason: isEmpty ? 'Sin Secuencia' : 'Historial real cargado',
      completedAt: isEmpty ? null : `${item.date}T23:59:00`
    };
  });
}

function buildHistoricalRotations() {
  return historicalSequence.reduce((rotations, item) => {
    const employeeIds = idsFromNames(item.names);
    if (!employeeIds.length) return rotations;
    let nextRotations = setRotationFromSequence(rotations, employeeIds, employeeIds, item.date);
    if (employeeIds.length > 2 && item.miniApplied?.length) {
      const miniOrder = employeeIds.slice(-2);
      if (canMiniRotateGroup(miniOrder, defaultEmployees)) {
        nextRotations = setRotationFromSequence(nextRotations, miniOrder, miniOrder, item.date);
      }
    }
    return nextRotations;
  }, {});
}

function applyHistoricalSeed(state) {
  const historicalSchedules = buildHistoricalSchedules();
  const historicalIds = new Set(historicalSchedules.map(item => item.id));
  const schedules = [
    ...state.schedules.filter(item => !historicalIds.has(item.id)),
    ...historicalSchedules
  ].sort((a, b) => a.date.localeCompare(b.date));

  return {
    ...state,
    employees: normalizeEmployees(state.employees),
    rotations: {
      ...state.rotations,
      ...buildHistoricalRotations()
    },
    schedules,
    historySeedVersion: HISTORY_SEED_VERSION,
    logs: [
      buildLog('history.seeded', { version: HISTORY_SEED_VERSION, shifts: historicalSchedules.length }),
      ...state.logs.filter(log => log.action !== 'history.seeded')
    ]
  };
}

function parseLocalDate(dateIso) {
  const [year, month, day] = String(dateIso || '').split('-').map(Number);
  if (!year || !month || !day) return new Date(dateIso);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

function formatLocalIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function nextIsoDate(dateIso, offsetDays) {
  const base = dateIso ? parseLocalDate(dateIso) : new Date();
  base.setDate(base.getDate() + offsetDays);
  return formatLocalIsoDate(base);
}

function weekStartIso(dateIso) {
  const base = parseLocalDate(dateIso);
  const day = base.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  base.setDate(base.getDate() + diff);
  return formatLocalIsoDate(base);
}

function getNextWeekendStart() {
  const today = new Date();
  const currentDay = today.getDay();
  const fridayIndex = 5;
  const diff = (fridayIndex - currentDay + 7) % 7 || 7;
  today.setDate(today.getDate() + diff);
  return formatLocalIsoDate(today);
}

function fridayOnOrBefore(dateIso) {
  if (!dateIso) return '';
  const date = parseLocalDate(dateIso);
  if (Number.isNaN(date.getTime())) return dateIso;
  const daysSinceFriday = (date.getDay() - 5 + 7) % 7;
  date.setDate(date.getDate() - daysSinceFriday);
  return formatLocalIsoDate(date);
}

function effectiveShiftIds(shift) {
  const ids = Array.isArray(shift?.order) && shift.order.length ? shift.order : (shift?.employeeIds || []);
  const morningOnlyIds = Array.isArray(shift?.morningOnlyIds) ? shift.morningOnlyIds : [];
  return sequenceEmployeeIds(ids).filter(id => !morningOnlyIds.includes(id));
}

function usesTripleSequence(employeeIds) {
  return sequenceEmployeeIds(employeeIds).length >= 3;
}

function findPreviousShiftForGroup(schedules, employeeIds, date, morningOnlyIds = []) {
  const effectiveIds = sequenceEmployeeIds(employeeIds).filter(id => !morningOnlyIds.includes(id));
  if (!effectiveIds.length) return null;
  const key = groupKey(effectiveIds);
  return (Array.isArray(schedules) ? schedules : [])
    .filter(shift => shift.date < date && shift.status !== 'Cancelado' && !shift.excludeFromFutureCalculations && shift.order?.length && groupKey(effectiveShiftIds(shift)) === key)
    .sort((a, b) => b.date.localeCompare(a.date))[0] || null;
}

function applyPreviousGroupRotation(rotations, employeeIds, previousShift, settings, morningOnlyIds = []) {
  const effectiveIds = sequenceEmployeeIds(employeeIds).filter(id => !morningOnlyIds.includes(id));
  if ((!usesTripleSequence(effectiveIds, settings) && effectiveIds.length !== 2) || !previousShift) return rotations;
  let previousOrder = effectiveShiftIds(previousShift);
  if (!sameGroup(effectiveIds, previousOrder) || effectiveIds.length !== previousOrder.length) return rotations;
  // En un turno de solo dos, alternar el cierre real aunque se haya editado
  // manualmente el cerrador sin cambiar el orden visible.
  if (effectiveIds.length === 2 && previousOrder.includes(previousShift.closerId)) {
    previousOrder = [...previousOrder.filter(id => id !== previousShift.closerId), previousShift.closerId];
  }
  const key = groupKey(effectiveIds);
  return {
    ...rotations,
    [key]: {
      ...(rotations[key] || {}),
      sequence: previousOrder,
      cursor: 1,
      lastAdvancedAt: `${previousShift.date}T23:59:00`
    }
  };
}

function getCurrentWeekendStart() {
  return fridayOnOrBefore(formatLocalIsoDate(new Date()));
}

function getSuggestedGenerationStart(schedules = []) {
  const currentWeekendStart = getCurrentWeekendStart();
  const scheduledDates = new Set((Array.isArray(schedules) ? schedules : []).map(shift => shift.date).filter(Boolean));
  const datesUntilToday = [...scheduledDates].filter(date => date <= formatLocalIsoDate(new Date())).sort();
  if (!datesUntilToday.length) return currentWeekendStart || getNextWeekendStart();

  const lastScheduledDate = datesUntilToday[datesUntilToday.length - 1];
  const lastScheduledWeekStart = fridayOnOrBefore(lastScheduledDate);
  const lastScheduledWeekComplete = GENERATION_DAYS.every((_, index) => scheduledDates.has(nextIsoDate(lastScheduledWeekStart, index)));

  if (lastScheduledWeekComplete && lastScheduledWeekStart <= currentWeekendStart) {
    return nextIsoDate(lastScheduledWeekStart, 7);
  }

  return lastScheduledWeekStart || currentWeekendStart || getNextWeekendStart();
}

function dayNameFromDate(dateIso) {
  const dayIndex = parseLocalDate(dateIso).getDay();
  return ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'][dayIndex];
}

function formatTime12(value) {
  if (!value) return '';
  const [hourRaw, minute = '00'] = value.split(':');
  let hour = Number(hourRaw);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12 || 12;
  return `${hour}:${minute.padStart(2, '0')} ${suffix}`;
}

function buildManualShiftPatch(order, employees = defaultEmployees, settings = defaultSettings, closerId = '', reason = 'Secuencia editada manualmente') {
  order = sequenceEmployeeIds(order);
  if (!order.length) {
    return {
      employeeIds: [],
      order: [],
      primaryOrder: [],
      miniOrder: [],
      groupKey: '',
      miniKey: '',
      closerId: '',
      absenceType: 'Sin Secuencia',
      reason: 'Sin Secuencia',
      status: 'Cancelado'
    };
  }

  const closingPool = usesTripleSequence(order, settings) ? [] : order.slice(-2);
  const miniOrder = canMiniRotateGroup(closingPool, employees) ? closingPool : [];
  const resolvedCloserId = order.includes(closerId) ? closerId : order[order.length - 1] || '';
  return {
    employeeIds: order,
    order,
    primaryOrder: order,
    miniOrder,
    groupKey: order.length ? groupKey(order) : '',
    miniKey: miniOrder.length > 1 ? groupKey(miniOrder) : '',
    closerId: resolvedCloserId,
    reason,
    status: 'Modificado'
  };
}

function employeeNameMap(employees) {
  return Object.fromEntries(employees.map(emp => [emp.id, emp.name]));
}

function names(ids, nameMap) {
  return ids.map(id => nameMap[id] || id);
}

function normalizeShiftSlots(shift) {
  return {
    morning: Array.isArray(shift?.shifts?.morning) ? shift.shifts.morning : [],
    middle: Array.isArray(shift?.shifts?.middle) ? shift.shifts.middle : [],
    night: Array.isArray(shift?.shifts?.night)
      ? shift.shifts.night
      : (Array.isArray(shift?.employeeIds) ? shift.employeeIds : [])
  };
}

function shiftSlotIds(shift, slot) {
  return normalizeShiftSlots(shift)[slot] || [];
}

function withShiftSlot(shift, slot, employeeIds) {
  const shifts = { ...normalizeShiftSlots(shift), [slot]: [...new Set(employeeIds)].filter(Boolean) };
  const patch = { shifts };
  if (slot === 'night') {
    patch.employeeIds = shifts.night;
  }
  return patch;
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function parseSequenceInput(value, employeeIds, employees) {
  const employeeByName = Object.fromEntries(employees.map(emp => [normalizeText(emp.name), emp.id]));
  const parsed = String(value || '')
    .split(',')
    .map(item => employeeByName[normalizeText(item)])
    .filter(Boolean);
  if (parsed.length !== employeeIds.length) return [];
  if (new Set(parsed).size !== parsed.length) return [];
  return sameGroup(parsed, employeeIds) ? parsed : [];
}

function requestMissingRotation(rotations, employeeIds, employees, date, day) {
  employeeIds = sequenceEmployeeIds(employeeIds);
  if (!employeeIds.length) return rotations;
  const key = groupKey(employeeIds);
  if (rotations[key]) return rotations;
  const currentNames = names(employeeIds, employeeNameMap(employees));
  const answer = window.prompt(
    `El grupo de ${day} ${date} no tiene registro pasado.\n\nGrupo: ${currentNames.join(', ')}\n\nEscribe el ultimo orden usado separado por coma para registrarlo.`
  );
  if (answer === null) return null;
  const sequence = parseSequenceInput(answer, employeeIds, employees);
  if (!sequence.length) {
    window.alert('Orden invalido. Debes escribir exactamente los nombres del grupo, separados por coma.');
    return null;
  }
  return setRotationFromSequence(rotations, employeeIds, sequence, date);
}

function closingPoolForMini(employeeIds, rotations, settings) {
  employeeIds = sequenceEmployeeIds(employeeIds);
  const uniqueIds = [...new Set(employeeIds)].filter(Boolean);
  if (!uniqueIds.length || usesTripleSequence(uniqueIds, settings)) return [];
  const mainRotation = rotations[groupKey(uniqueIds)] || {};
  const mainSequence = sequenceForRotation(uniqueIds, mainRotation);
  const primaryOrder = rotate(mainSequence, mainRotation.cursor || 0);
  const closingCount = Math.max(1, Math.min(Number(settings.closingCount) || 2, primaryOrder.length));
  return primaryOrder.slice(Math.max(0, primaryOrder.length - closingCount));
}

function shouldAdvanceMini(result) {
  return Boolean(result.miniKey && result.miniKey !== result.groupKey && result.miniOrder?.length > 1);
}

function hasMiniSequence(shift) {
  return Boolean(shift?.miniKey && Array.isArray(shift?.miniOrder) && shift.miniOrder.length > 1);
}

function canEmployeeMiniRotate(employeeId, employees) {
  const employee = employees.find(emp => emp.id === employeeId);
  return Boolean(employee?.canCloseAlone && employee?.canMiniRotate);
}

function displayEmployeeName(employeeId, nameMap, shift, employees = defaultEmployees) {
  const baseName = nameMap[employeeId] || employeeId;
  return hasMiniSequence(shift) && employeeId === shift?.closerId && canEmployeeMiniRotate(employeeId, employees) ? `${baseName}.` : baseName;
}

function departureTimeForEmployee(employeeId, shift, employees = defaultEmployees) {
  if (!employeeId || !shift?.order?.length) return '';
  if (employeeId === shift.closerId) return 'Cierra';

  const employee = employees.find(emp => emp.id === employeeId);
  const orderIndex = shift.order.indexOf(employeeId);
  if (shift.day === 'Domingo') {
    if (employee?.level === 'Senior') return '8:00 PM';
    if (orderIndex === 0) return '8:00 PM';
    if (orderIndex === 1) return '9:00 PM';
  }

  if (employee?.level === 'Senior') return '10:00 PM';

  if (!canEmployeeMiniRotate(employeeId, employees)) {
    return orderIndex <= 0 ? '10:00 PM' : '11:00 PM';
  }

  if (hasMiniSequence(shift) && shift.miniOrder?.includes(employeeId)) {
    return '11:00 PM';
  }

  return orderIndex <= 0 ? '10:00 PM' : '11:00 PM';
}

function displayEmployeeWithDeparture(employeeId, nameMap, shift, employees = defaultEmployees) {
  const name = displayEmployeeName(employeeId, nameMap, shift, employees);
  const departure = departureTimeForEmployee(employeeId, shift, employees);
  return departure ? `${name} · ${departure}` : name;
}

function shiftSlotLabel(slot, day) {
  if (slot.key === 'morning') {
    return day === 'Domingo' ? `${slot.label} - 9:00 AM a 3:30 PM` : `${slot.label} - 9:00 AM a 4:00 PM`;
  }
  return slot.label;
}

function canMiniRotateGroup(employeeIds, employees) {
  return employeeIds.length > 1 && employeeIds.every(id => canEmployeeMiniRotate(id, employees));
}

function calculateShift(employeeIds, rotations, settings, employees = defaultEmployees, morningOnlyIds = []) {
  employeeIds = sequenceEmployeeIds(employeeIds);
  const uniqueIds = [...new Set(employeeIds)].filter(Boolean);
  if (!uniqueIds.length) {
    return { groupKey: '', order: [], primaryOrder: [], miniOrder: [], closerId: '', reason: 'Sin empleados seleccionados' };
  }

  const effectiveIds = uniqueIds.filter(id => !morningOnlyIds.includes(id));
  if (!effectiveIds.length) {
    return { groupKey: '', order: [], primaryOrder: [], miniOrder: [], closerId: '', reason: 'Todos en turno mañana' };
  }

  if (effectiveIds.length === 1 && !employees.find(employee => employee.id === effectiveIds[0])?.canCloseAlone) {
    return {
      groupKey: '',
      miniKey: '',
      order: [],
      primaryOrder: [],
      miniOrder: [],
      closerId: '',
      reason: 'El empleado asignado no puede cerrar solo'
    };
  }

  const mainKey = groupKey(effectiveIds);
  const mainRotation = rotations[mainKey] || {};
  const mainSequence = sequenceForRotation(effectiveIds, mainRotation);
  const mainCursor = mainRotation.cursor || 0;
  const primaryOrder = rotate(mainSequence, mainCursor);
  if (usesTripleSequence(effectiveIds, settings)) {
    return {
      groupKey: mainKey,
      miniKey: '',
      order: primaryOrder,
      primaryOrder,
      miniOrder: [],
      closerId: primaryOrder[primaryOrder.length - 1] || '',
      reason: 'Secuencia de 3 aplicada'
    };
  }

  const closingCount = Math.max(1, Math.min(Number(settings.closingCount) || 2, primaryOrder.length));
  const earlyCount = Math.max(0, primaryOrder.length - closingCount);
  const closingPool = primaryOrder.slice(earlyCount);

  let miniOrder = closingPool;
  let miniKey = '';
  if (canMiniRotateGroup(closingPool, employees)) {
    miniKey = groupKey(closingPool);
    const miniRotation = rotations[miniKey] || {};
    const miniSequence = sequenceForRotation(closingPool, miniRotation);
    const miniCursor = miniRotation.cursor || 0;
    miniOrder = rotate(miniSequence, miniCursor);
  }

  // La mini secuencia solo define quien cierra; el orden visible siempre sigue la rotacion principal.
  const order = primaryOrder;
  return {
    groupKey: mainKey,
    miniKey,
    order,
    primaryOrder,
    miniOrder,
    closerId: miniOrder[miniOrder.length - 1] || '',
    reason: miniKey ? 'Mini rotacion aplicada al grupo de cierre' : 'Rotacion principal aplicada sin mini rotacion'
  };
}

function advanceRotation(rotations, ids) {
  ids = sequenceEmployeeIds(ids);
  if (!ids.length) return rotations;
  const key = groupKey(ids);
  const currentRotation = rotations[key] || {};
  const sequence = sequenceForRotation(ids, currentRotation);
  const current = currentRotation.cursor || 0;
  return {
    ...rotations,
    [key]: {
      ...currentRotation,
      sequence,
      cursor: (current + 1) % sequence.length,
      lastAdvancedAt: new Date().toISOString()
    }
  };
}

function calculateShiftFromHistory(shift, schedules, rotations, settings, employees) {
  const morningOnlyIds = shift.morningOnlyIds || [];
  const previousShift = findPreviousShiftForGroup(schedules, shift.employeeIds, shift.date, morningOnlyIds);
  const nextRotations = applyPreviousGroupRotation(rotations, shift.employeeIds, previousShift, settings, morningOnlyIds);
  return calculateShift(shift.employeeIds, nextRotations, settings, employees, morningOnlyIds);
}

function saturdayOnOrAfter(dateIso) {
  const date = parseLocalDate(dateIso);
  const diff = (6 - date.getDay() + 7) % 7;
  date.setDate(date.getDate() + diff);
  return formatLocalIsoDate(date);
}

function vacationOverlapsWeekend(vacation, saturday, sunday) {
  if (!vacation?.startDate) return false;
  if (vacation.status === 'CANCELLED') return false;
  const endDate = vacation.endDate || vacation.returnDate || vacation.startDate;
  return vacation.startDate <= sunday && endDate >= saturday;
}

function assignmentForWeekend(assignments, saturday) {
  return (assignments || []).find(item => item.weekendStartDate === saturday && item.assignmentType === 'FULL_WEEKEND');
}

function fullWeekendFreeEmployeeForDate(assignments, date) {
  const assignment = (assignments || []).find(item => (
    item.assignmentType === 'FULL_WEEKEND' &&
    ['CONFIRMED', 'PLANNED'].includes(item.status) &&
    item.employeeId &&
    item.weekendStartDate <= date &&
    item.weekendEndDate >= date
  ));
  return assignment?.employeeId || '';
}

function calculateWeekendFree(weekendFree, employees, saturday) {
  const sunday = nextIsoDate(saturday, 1);
  const existing = assignmentForWeekend(weekendFree.assignments, saturday);
  if (existing) return { ...existing, reason: existing.reason || 'Asignacion existente', existing: true };

  const policy = weekendFree.policy || defaultWeekendPolicy;
  const rotationOrder = (weekendFree.rotationOrder || []).filter(id => employees.some(emp => emp.id === id && emp.active && emp.participatesInWeekendFree));
  const vacations = (weekendFree.vacations || []).filter(vacation => vacationOverlapsWeekend(vacation, saturday, sunday));
  const blockingVacations = vacations.filter(vacation => vacation.status !== 'PENDING_END_DATE');
  const pendingVacations = vacations.filter(vacation => vacation.status === 'PENDING_END_DATE');

  if (policy.blockIfAnyVacation && blockingVacations.length) {
    return {
      id: `wfree-blocked-${saturday}`,
      employeeId: '',
      weekendStartDate: saturday,
      weekendEndDate: sunday,
      assignmentType: 'FULL_WEEKEND',
      status: 'BLOCKED',
      reason: 'VACATION_BLOCK',
      source: 'AUTO_ROTATION',
      isManualOverride: false,
      notes: `Bloqueado por vacaciones: ${blockingVacations.map(vacation => vacation.employeeId).join(', ')}`
    };
  }

  if (policy.blockIfAnyVacation && pendingVacations.length) {
    return {
      id: `wfree-pending-${saturday}`,
      employeeId: '',
      weekendStartDate: saturday,
      weekendEndDate: sunday,
      assignmentType: 'FULL_WEEKEND',
      status: 'PENDING',
      reason: 'PENDING_VACATION_END_DATE',
      source: 'AUTO_ROTATION',
      isManualOverride: false,
      notes: `Falta fecha final de vacaciones: ${pendingVacations.map(vacation => vacation.employeeId).join(', ')}`
    };
  }

  const pointer = Math.max(0, Math.min(Number(weekendFree.rotationPointer) || 0, Math.max(rotationOrder.length - 1, 0)));
  const employeeId = rotationOrder[pointer] || '';
  return {
    id: `wfree-auto-${saturday}-${employeeId || 'none'}`,
    employeeId,
    weekendStartDate: saturday,
    weekendEndDate: sunday,
    assignmentType: 'FULL_WEEKEND',
    status: employeeId ? 'PLANNED' : 'BLOCKED',
    reason: employeeId ? 'AUTO_ROTATION' : 'NO_ROTATION_MEMBER',
    source: 'AUTO_ROTATION',
    isManualOverride: false,
    notes: employeeId ? 'Calculado por rotacion vigente desde septiembre 2026' : 'No hay miembros activos en la rotacion'
  };
}

function removeEmployeeFromAllSlots(shift, employeeId) {
  const slots = normalizeShiftSlots(shift);
  const nextSlots = Object.fromEntries(
    SHIFT_SLOTS.map(slot => [slot.key, (slots[slot.key] || []).filter(id => id !== employeeId)])
  );
  const nightIds = nextSlots.night || [];
  return {
    ...shift,
    shifts: nextSlots,
    employeeIds: nightIds,
    order: (shift.order || []).filter(id => id !== employeeId),
    primaryOrder: (shift.primaryOrder || []).filter(id => id !== employeeId),
    miniOrder: (shift.miniOrder || []).filter(id => id !== employeeId),
    closerId: shift.closerId === employeeId ? '' : shift.closerId
  };
}

function buildLog(action, payload) {
  return {
    id: `log-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    action,
    at: new Date().toISOString(),
    user: 'Local',
    payload
  };
}

function formatLogAction(action) {
  const labels = {
    'history.seeded': 'Historial base cargado',
    'weekend.generated': 'Semana generada',
    'template.updated': 'Plantilla actualizada',
    'employee.created': 'Empleado agregado',
    'employee.updated': 'Empleado actualizado',
    'employees.saved': 'Empleados guardados',
    'shift.updated': 'Turno actualizado',
    'shift.draft_created': 'Dia vacio preparado para editar',
    'shift.date_repaired': 'Fecha de turno corregida',
    'shift.unofficial_saved': 'Secuencia no oficial guardada',
    'shift.recalculated': 'Turno recalculado',
    'shift.completed': 'Turno completado',
    'shift.manual_day_updated': 'Secuencia editada para un dia',
    'shift.manual_week_recalculated': 'Secuencia editada y semana recalculada'
  };
  return labels[action] || action;
}

function summarizeLogPayload(log, nameMap) {
  const payload = log.payload || {};
  if (log.action === 'history.seeded') {
    return `Version ${payload.version || '-'} · ${payload.shifts || 0} turnos cargados.`;
  }
  if (log.action === 'weekend.generated') {
    const shifts = payload.shifts || [];
    return `${shifts.length} turnos desde ${payload.weekStart || '-'}: ${shifts.map(shift => `${shift.day} ${shift.date}`).join(', ')}`;
  }
  if (log.action === 'weekend_free.generated') {
    return `${payload.weekendStartDate || '-'} a ${payload.weekendEndDate || '-'} · ${payload.employeeId ? `libre ${nameMap[payload.employeeId] || payload.employeeId}` : payload.reason || 'sin libre'}.`;
  }
  if (log.action === 'weekend_free.integration_seeded') {
    return `Integracion fines libres: ${payload.employees || 0} empleados, ${payload.assignments || 0} registros, ${payload.vacations || 0} vacaciones.`;
  }
  if (log.action === 'shift.slot_updated') {
    return `Turno ${payload.id || '-'} · ${payload.slot || '-'} actualizado.`;
  }
  if (log.action === 'shift.draft_created') {
    return `Se preparo ${payload.date || '-'} para editar su secuencia.`;
  }
  if (log.action === 'shift.date_repaired') {
    return `Turno ${payload.id || '-'} movido de ${payload.from || '-'} a ${payload.to || '-'}.`;
  }
  if (log.action === 'shift.unofficial_saved') {
    return `Orden no oficial: ${names(payload.order || [], nameMap).join(' -> ') || '-'}; no afecta calculos futuros.`;
  }
  if (log.action === 'template.updated') {
    return `${payload.day || '-'}: ${names(payload.employees || [], nameMap).join(', ') || 'sin empleados'}.`;
  }
  if (log.action === 'employee.created') {
    return `Nuevo empleado: ${payload.name || '-'}.`;
  }
  if (log.action === 'employee.updated') {
    const changes = Object.entries(payload.patch || {}).map(([key, value]) => `${key}: ${String(value)}`).join(', ');
    return `Empleado ${nameMap[payload.id] || payload.id || '-'} · ${changes || 'sin detalles'}.`;
  }
  if (log.action === 'employees.saved') {
    return `${payload.count || 0} empleados guardados con sus capacidades.`;
  }
  if (log.action === 'shift.completed') {
    return `Turno completado · grupo ${payload.groupKey || '-'} · cierra ${nameMap[payload.closerId] || payload.closerId || '-'}.`;
  }
  if (log.action === 'shift.manual_day_updated' || log.action === 'shift.manual_week_recalculated') {
    return `Nuevo orden: ${names(payload.order || [], nameMap).join(' -> ') || '-'}.`;
  }
  if (log.action === 'shift.updated') {
    const changes = Object.entries(payload.patch || {}).map(([key, value]) => `${key}: ${String(value)}`).join(', ');
    return `Turno ${payload.id || '-'} · ${changes || 'actualizado'}.`;
  }
  if (log.action === 'shift.recalculated') {
    return `Turno ${payload.id || '-'} recalculado.`;
  }
  return JSON.stringify(payload);
}

export default function SecuenciaCierre() {
  const [state, setState] = useState(loadState);
  const [calendarVacations, setCalendarVacations] = useState([]);
  const [syncStatus, setSyncStatus] = useState('Cargando datos compartidos...');
  const [statsAccessGranted, setStatsAccessGranted] = useState(false);
  const [statsPassword, setStatsPassword] = useState('');
  const [statsError, setStatsError] = useState('');
  const [activeTab, setActiveTab] = useState('calendario');
  const [selectedShiftId, setSelectedShiftId] = useState('');
  const [editShiftId, setEditShiftId] = useState('');
  const [editOrder, setEditOrder] = useState([]);
  const [editCloserId, setEditCloserId] = useState('');
  const [editIsUnofficial, setEditIsUnofficial] = useState(false);
  const [editError, setEditError] = useState('');
  const [employeeDrafts, setEmployeeDrafts] = useState(() => state.employees);
  const [employeeDraftError, setEmployeeDraftError] = useState('');
  const [employeeDraftSuccess, setEmployeeDraftSuccess] = useState('');
  const [newEmployeeName, setNewEmployeeName] = useState('');
  const [weekStart, setWeekStart] = useState(() => getSuggestedGenerationStart(state.schedules));
  const [generationOverrides, setGenerationOverrides] = useState({});
  const [simSelection, setSimSelection] = useState(['emp-1', 'emp-2', 'emp-3']);
  const [simCount, setSimCount] = useState(10);
  const [morningOnlyDraft, setMorningOnlyDraft] = useState([]);
  const [weekendFreeStart, setWeekendFreeStart] = useState(() => saturdayOnOrAfter(formatLocalIsoDate(new Date())));

  useEffect(() => {
    let cancelled = false;
    async function loadServerState() {
      try {
        const response = await fetch(`${SERVER_STATE_URL}&_=${Date.now()}`, { cache: 'no-store' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        if (cancelled) return;

        if (payload?.state) {
          const sharedState = normalizeState(payload.state);
          saveState(sharedState);
          setState(sharedState);
          setEmployeeDrafts(sharedState.employees);
          setWeekStart(getSuggestedGenerationStart(sharedState.schedules));
          setSyncStatus('Datos compartidos cargados');
          return;
        }

        const initialState = loadState();
        if (hasUserSavedState(initialState)) {
          await saveStateToServer(initialState);
          if (!cancelled) setWeekStart(getSuggestedGenerationStart(initialState.schedules));
          if (!cancelled) setSyncStatus('Datos locales subidos al servidor');
          return;
        }
        if (!cancelled) setSyncStatus('Sin datos compartidos guardados');
      } catch {
        if (!cancelled) setSyncStatus('Sin conexion con datos compartidos');
      }
    }

     loadServerState();
     return () => {
       cancelled = true;
     };
   }, []);

useEffect(() => {
    setMorningOnlyDraft([]);
  }, [selectedShiftId]);

  useEffect(() => {
    let active = true;
    async function refreshVacations() {
      try {
        const response = await fetch('./api.php?action=get_vacations', { cache: 'no-store' });
        const payload = await response.json();
        if (active && response.ok && payload.success) setCalendarVacations(payload.state.requests);
      } catch { /* El calendario muestra los errores de conexi?n en su propia vista. */ }
    }
    refreshVacations();
    const timer = setInterval(refreshVacations, 15000);
    return () => { active = false; clearInterval(timer); };
  }, []);

  const nameMap = useMemo(() => employeeNameMap(state.employees), [state.employees]);
  const activeEmployees = state.employees.filter(emp => emp.active);
  const activeNightEmployees = activeEmployees.filter(emp => sequenceEmployeeIds([emp.id]).length);
  const activeWeekendFreeEmployees = activeEmployees.filter(emp => emp.participatesInWeekendFree);
  const generationStart = fridayOnOrBefore(weekStart);

  const selectedShift = state.schedules.find(shift => shift.id === selectedShiftId) || null;
  const selectedPreviousShift = selectedShift
    ? findPreviousShiftForGroup(state.schedules, selectedShift.employeeIds, selectedShift.date, selectedShift.morningOnlyIds || [])
    : null;
  const weekendFreePreview = calculateWeekendFree({ ...state.weekendFree, vacations: [...state.weekendFree.vacations, ...calendarVacations.filter(v => ['APPROVED', 'HISTORICAL'].includes(v.status)).map(v => ({ ...v, status: 'CONFIRMED' }))] }, state.employees, weekendFreeStart);
  const weekendFreeCounts = (state.weekendFree.assignments || []).reduce((acc, assignment) => {
    if (assignment.assignmentType === 'FULL_WEEKEND' && assignment.status === 'CONFIRMED' && assignment.employeeId) {
      acc[assignment.employeeId] = (acc[assignment.employeeId] || 0) + 1;
    }
    return acc;
  }, {});
  const shiftCalendarEvents = state.schedules.map(shift => ({
    id: shift.id,
    title: shift.day,
    start: shift.date,
    allDay: true,
    backgroundColor: shift.excludeFromFutureCalculations ? '#c2410c' : shift.status === 'Completado' ? '#059669' : shift.status === 'Cancelado' ? '#dc2626' : '#7c3aed',
    borderColor: shift.excludeFromFutureCalculations ? '#c2410c' : shift.status === 'Completado' ? '#059669' : shift.status === 'Cancelado' ? '#dc2626' : '#7c3aed',
    extendedProps: {
      day: shift.day,
      shifts: normalizeShiftSlots(shift),
      order: shift.order,
      miniOrder: shift.miniOrder,
      closerId: shift.closerId,
      status: shift.status,
      excludeFromFutureCalculations: Boolean(shift.excludeFromFutureCalculations),
      closer: nameMap[shift.closerId] || '-'
    }
  }));
  const weekendFreeCalendarEvents = (state.weekendFree.assignments || []).map(assignment => ({
    id: assignment.id,
    title: assignment.status === 'BLOCKED' ? 'FDS bloqueado' : 'Libre FDS',
    start: assignment.weekendStartDate,
    end: nextIsoDate(assignment.weekendEndDate, 1),
    allDay: true,
    editable: false,
    backgroundColor: assignment.status === 'BLOCKED' ? '#b45309' : '#0f766e',
    borderColor: assignment.status === 'BLOCKED' ? '#b45309' : '#0f766e',
    extendedProps: {
      eventType: 'weekend-free',
      assignment,
      employee: nameMap[assignment.employeeId] || '-',
      status: assignment.status
    }
  }));
  const calendarEvents = [...shiftCalendarEvents, ...weekendFreeCalendarEvents];
  const weekendPreview = (() => {
    let rotations = { ...state.rotations };
    const sequenceHistory = state.schedules.filter(shift => shift.date < generationStart);
    const preview = [];

    for (const [index, day] of GENERATION_DAYS.entries()) {
      const date = nextIsoDate(generationStart, index);
      const freeWeekendEmployeeId = fullWeekendFreeEmployeeForDate(state.weekendFree.assignments, date);
      const slots = generationSlots(day, date, state.schedules, generationOverrides, state.employees, state.weekendFree.assignments, calendarVacations);
      const employeeIds = slots.night;
      const previousShift = findPreviousShiftForGroup(sequenceHistory, employeeIds, date);
      rotations = applyPreviousGroupRotation(rotations, employeeIds, previousShift, state.settings);
      const miniCandidate = closingPoolForMini(employeeIds, rotations, state.settings);
      const result = calculateShift(employeeIds, rotations, state.settings, state.employees, []);
      const missingMainHistory = Boolean(sequenceEmployeeIds(employeeIds).length && !previousShift && !rotations[groupKey(employeeIds)]);
      const missingMiniHistory = Boolean(canMiniRotateGroup(miniCandidate, state.employees) && groupKey(miniCandidate) !== groupKey(employeeIds) && !rotations[groupKey(miniCandidate)]);
      const missingHistory = missingMainHistory || missingMiniHistory;
      if (result.order.length) rotations = advanceRotation(rotations, employeeIds);
      if (shouldAdvanceMini(result)) rotations = advanceRotation(rotations, result.miniOrder);
      sequenceHistory.push({ id: `preview-${day}`, date, day, employeeIds, ...result, status: employeeIds.length ? 'Generado' : 'Cancelado' });
      preview.push({
        id: `preview-${day}`,
        date,
        day,
        employeeIds,
        freeWeekendEmployeeId,
        morningIds: slots.morning,
        freeIds: slots.free,
        missingHistory,
        result,
        previousShift
      });
    }
    return preview;
  })();

  function persist(updater) {
    setState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveState(next);
      setSyncStatus('Guardando datos compartidos...');
      saveStateToServer(next)
        .then(ok => setSyncStatus(ok ? 'Datos compartidos guardados' : 'No se pudo guardar en servidor'))
        .catch(() => setSyncStatus('No se pudo guardar en servidor'));
      return next;
    });
  }

  function toggleGenerationSlot(item, slot, employeeId) {
    const current = slot === 'morning' ? item.morningIds : item.employeeIds;
    const next = current.includes(employeeId) ? current.filter(id => id !== employeeId) : [...current, employeeId];
    setGenerationOverrides(prev => ({ ...prev, [item.date]: { ...prev[item.date], [slot]: next } }));
  }

  function toggleTemplate(day, employeeId) {
    persist(prev => {
      const current = prev.templates[day] || [];
      const exists = current.includes(employeeId);
      const templates = {
        ...prev.templates,
        [day]: exists ? current.filter(id => id !== employeeId) : [...current, employeeId]
      };
      return { ...prev, templates, logs: [buildLog('template.updated', { day, employees: templates[day] }), ...prev.logs] };
    });
  }

  function generateWeekend() {
    let rotations = { ...state.rotations };
    const sequenceHistory = state.schedules.filter(shift => shift.date < generationStart);
    const shifts = [];
    const generatedAt = Date.now();

    for (const item of weekendPreview) {
      const previousShift = findPreviousShiftForGroup(sequenceHistory, item.employeeIds, item.date);
      rotations = applyPreviousGroupRotation(rotations, item.employeeIds, previousShift, state.settings);
      rotations = requestMissingRotation(rotations, item.employeeIds, state.employees, item.date, item.day);
      if (!rotations) return;
      const miniCandidate = closingPoolForMini(item.employeeIds, rotations, state.settings);
      if (canMiniRotateGroup(miniCandidate, state.employees) && groupKey(miniCandidate) !== groupKey(item.employeeIds)) {
        rotations = requestMissingRotation(rotations, miniCandidate, state.employees, item.date, `${item.day} mini rotacion`);
        if (!rotations) return;
      }
       const result = calculateShift(item.employeeIds, rotations, state.settings, state.employees, []);
      shifts.push({
        id: `shift-${item.date}-${item.day}-${generatedAt}`,
        date: item.date,
        day: item.day,
        startTime: FIXED_START_TIME,
        endTime: FIXED_END_TIME,
        firstExitTime: state.settings.firstExitTime,
        shifts: {
          morning: item.morningIds,
          middle: [],
          night: item.employeeIds
        },
        employeeIds: item.employeeIds,
        freeEmployeeIds: item.freeIds,
        order: result.order,
        primaryOrder: result.primaryOrder,
        miniOrder: result.miniOrder,
        groupKey: result.groupKey,
        miniKey: result.miniKey,
        closerId: result.closerId,
        status: item.employeeIds.length || item.morningIds.length ? 'Generado' : 'Cancelado',
        absenceType: item.employeeIds.length ? '' : 'Sin Secuencia',
        notes: '',
        reason: item.employeeIds.length ? result.reason : 'Sin Secuencia',
        completedAt: null
      });
      sequenceHistory.push(shifts[shifts.length - 1]);
      if (result.order.length) rotations = advanceRotation(rotations, item.employeeIds);
      if (shouldAdvanceMini(result)) rotations = advanceRotation(rotations, result.miniOrder);
    }

    persist(prev => {
      const otherSchedules = prev.schedules.filter(existing => !shifts.some(next => next.date === existing.date));
      const mergedShifts = shifts.map(shift => {
        const existing = prev.schedules.find(item => item.date === shift.date);
        return {
          ...shift,
          shifts: {
            ...normalizeShiftSlots(existing),
            morning: shift.shifts.morning,
            night: shift.employeeIds
          }
        };
      });
      return {
        ...prev,
        rotations,
        schedules: [...otherSchedules, ...mergedShifts].sort((a, b) => a.date.localeCompare(b.date)),
        logs: [buildLog('weekend.generated', { weekStart: generationStart, shifts: mergedShifts }), ...prev.logs]
      };
    });
    setActiveTab('calendario');
  }

  function loadHistoricalBase() {
    persist(prev => applyHistoricalSeed(prev));
    setActiveTab('calendario');
  }

  function generateWeekendFreeAssignment() {
    persist(prev => {
      const assignment = calculateWeekendFree({ ...prev.weekendFree, vacations: [...prev.weekendFree.vacations, ...calendarVacations.filter(v => ['APPROVED', 'HISTORICAL'].includes(v.status)).map(v => ({ ...v, status: 'CONFIRMED' }))] }, prev.employees, weekendFreeStart);
      const existing = assignmentForWeekend(prev.weekendFree.assignments, assignment.weekendStartDate);
      if (existing || assignment.status === 'PENDING') return prev;

      const rotationOrder = prev.weekendFree.rotationOrder || [];
      const currentPointer = Number(prev.weekendFree.rotationPointer) || 0;
      const shouldAdvance = Boolean(assignment.employeeId) ||
        (assignment.status === 'BLOCKED' && prev.weekendFree.policy?.blockedWeekendConsumesRotationTurn);
      const nextPointer = rotationOrder.length && shouldAdvance ? (currentPointer + 1) % rotationOrder.length : currentPointer;
      const blockedDates = new Set([assignment.weekendStartDate, assignment.weekendEndDate]);
      const nextSchedules = assignment.employeeId
        ? prev.schedules.map(shift => blockedDates.has(shift.date) ? removeEmployeeFromAllSlots(shift, assignment.employeeId) : shift)
        : prev.schedules;

      return {
        ...prev,
        schedules: nextSchedules,
        weekendFree: {
          ...prev.weekendFree,
          rotationPointer: nextPointer,
          assignments: [...prev.weekendFree.assignments, assignment].sort((a, b) => String(a.weekendStartDate).localeCompare(String(b.weekendStartDate)))
        },
        logs: [buildLog('weekend_free.generated', assignment), ...prev.logs]
      };
    });
  }

  function addEmployee() {
    const name = newEmployeeName.trim();
    if (!name) return;
    persist(prev => ({
      ...prev,
      employees: [
        ...prev.employees,
        { id: `emp-${Date.now()}`, name, canCloseAlone: false, canMiniRotate: false, level: 'Junior', active: true, participatesInNight: false, participatesInWeekendFree: false }
      ],
      logs: [buildLog('employee.created', { name }), ...prev.logs]
    }));
    setNewEmployeeName('');
  }

  function updateEmployee(id, patch) {
    persist(prev => ({
      ...prev,
      employees: prev.employees.map(emp => emp.id === id ? { ...emp, ...patch } : emp),
      logs: [buildLog('employee.updated', { id, patch }), ...prev.logs]
    }));
  }

  function addEmployeeDraft() {
    const name = newEmployeeName.trim();
    if (!name) return;
    setEmployeeDrafts(prev => [
      ...prev,
      { id: `emp-${Date.now()}`, name, canCloseAlone: false, canMiniRotate: false, level: 'Junior', active: true, participatesInNight: false, participatesInWeekendFree: false }
    ]);
    setNewEmployeeName('');
    setEmployeeDraftError('');
    setEmployeeDraftSuccess('');
  }

  function updateEmployeeDraft(id, patch) {
    setEmployeeDrafts(prev => prev.map(emp => {
      if (emp.id !== id) return emp;
      const next = { ...emp, ...patch };
      if (patch.canCloseAlone === false) {
        next.canMiniRotate = false;
      }
      return next;
    }));
    setEmployeeDraftError('');
    setEmployeeDraftSuccess('');
  }

  function resetEmployeeDrafts() {
    setEmployeeDrafts(state.employees);
    setEmployeeDraftError('');
    setEmployeeDraftSuccess('');
    setNewEmployeeName('');
  }

  function saveEmployeeDrafts() {
    const normalized = normalizeEmployees(employeeDrafts.map(emp => ({
      ...emp,
      name: emp.name.trim(),
      canMiniRotate: emp.canCloseAlone ? Boolean(emp.canMiniRotate) : false
    })));
    if (normalized.some(emp => !emp.name)) {
      setEmployeeDraftError('Todos los empleados deben tener nombre.');
      return;
    }
    persist(prev => ({
      ...prev,
      employees: normalized,
      logs: [buildLog('employees.saved', { count: normalized.length }), ...prev.logs]
    }));
    setEmployeeDrafts(normalized);
    setEmployeeDraftError('');
    setEmployeeDraftSuccess('Cambios guardados correctamente.');
  }

  function updateSettings(patch) {
    persist(prev => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }

  function updateShift(id, patch) {
    persist(prev => ({
      ...prev,
      schedules: prev.schedules.map(shift => shift.id === id ? { ...shift, ...patch, status: patch.status || 'Modificado' } : shift),
      logs: [buildLog('shift.updated', { id, patch }), ...prev.logs]
    }));
  }

  function selectOrCreateShift(date) {
    const existing = state.schedules.find(shift => shift.date === date);
    if (existing) {
      setSelectedShiftId(existing.id);
      cancelEditShift();
      return;
    }

    const id = `shift-${date}-${dayNameFromDate(date)}-${Date.now()}`;
    const draft = {
      id,
      date,
      day: dayNameFromDate(date),
      startTime: FIXED_START_TIME,
      endTime: FIXED_END_TIME,
      firstExitTime: state.settings.firstExitTime,
      shifts: { morning: [], middle: [], night: [] },
      employeeIds: [],
      freeEmployeeIds: [],
      order: [],
      primaryOrder: [],
      miniOrder: [],
      groupKey: '',
      miniKey: '',
      closerId: '',
      status: 'Pendiente',
      absenceType: 'Sin Secuencia',
      notes: '',
      reason: 'Pendiente de definir',
      completedAt: null,
      morningOnlyIds: []
    };

    persist(prev => ({
      ...prev,
      schedules: [...prev.schedules, draft].sort((a, b) => a.date.localeCompare(b.date)),
      logs: [buildLog('shift.draft_created', { id, date }), ...prev.logs]
    }));
    setSelectedShiftId(id);
    cancelEditShift();
  }

  function toggleShiftSlot(shiftId, slot, employeeId) {
    persist(prev => ({
      ...prev,
      schedules: prev.schedules.map(shift => {
        if (shift.id !== shiftId) return shift;
        const current = shiftSlotIds(shift, slot);
        const nextIds = current.includes(employeeId)
          ? current.filter(id => id !== employeeId)
          : [...current, employeeId];
        const slotPatch = withShiftSlot(shift, slot, nextIds);
        if (slot !== 'night') {
          return { ...shift, ...slotPatch, status: 'Modificado' };
        }

        const result = calculateShiftFromHistory({ ...shift, ...slotPatch }, prev.schedules, prev.rotations, prev.settings, prev.employees);
        return {
          ...shift,
          ...slotPatch,
          order: result.order,
          primaryOrder: result.primaryOrder,
          miniOrder: result.miniOrder,
          groupKey: result.groupKey,
          miniKey: result.miniKey,
          closerId: result.closerId,
          reason: result.reason,
          status: slotPatch.employeeIds.length ? 'Modificado' : 'Cancelado',
          absenceType: slotPatch.employeeIds.length ? shift.absenceType || '' : 'Sin Secuencia'
        };
      }),
      logs: [buildLog('shift.slot_updated', { id: shiftId, slot, employeeId }), ...prev.logs]
    }));
  }

   function startEditShift(shift) {
     const order = sequenceEmployeeIds(shift.order?.length ? shift.order : shift.employeeIds);
     setEditShiftId(shift.id);
     setEditOrder(order);
     setEditCloserId(shift.closerId || order[order.length - 1] || '');
     setEditIsUnofficial(Boolean(shift.excludeFromFutureCalculations));
     setMorningOnlyDraft(shift.morningOnlyIds || []);
     setEditError('');
   }

   function cancelEditShift() {
     setEditShiftId('');
     setEditOrder([]);
     setEditCloserId('');
     setEditIsUnofficial(false);
     setMorningOnlyDraft([]);
     setEditError('');
   }

  function changeEditOrder(index, employeeId) {
    if (editOrder[index] === editCloserId) {
      setEditCloserId(employeeId);
    }
    setEditOrder(prev => prev.map((id, i) => i === index ? employeeId : id));
  }

  function addEditEmployee(employeeId) {
    if (!sequenceEmployeeIds([employeeId]).length) return;
    setEditOrder(prev => prev.includes(employeeId) ? prev : [...prev, employeeId]);
    if (!editCloserId) setEditCloserId(employeeId);
    setEditError('');
  }

  function moveEditOrder(index, direction) {
    setEditOrder(prev => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  }

  function removeEditEmployee(index) {
    setEditOrder(prev => {
      const employeeId = prev[index];
      const next = prev.filter((_, i) => i !== index);
      if (employeeId === editCloserId) {
        setEditCloserId(next[next.length - 1] || '');
      }
      setMorningOnlyDraft(current => current.filter(id => id !== employeeId));
      return next;
    });
    setEditError('');
  }

  function saveEmptyShift() {
    persist(prev => {
      const selected = prev.schedules.find(shift => shift.id === editShiftId);
      if (!selected) return prev;
      const emptyPatch = buildManualShiftPatch([], prev.employees, prev.settings);
      return {
        ...prev,
        schedules: prev.schedules.map(shift => (
          shift.id === selected.id
            ? {
              ...shift,
              ...emptyPatch,
              shifts: { ...normalizeShiftSlots(shift), night: [] },
              notes: [shift.notes, 'Editado manualmente'].filter(Boolean).join(' | ')
            }
            : shift
        )),
        logs: [buildLog('shift.manual_day_updated', { id: selected.id, order: [], closerId: '' }), ...prev.logs]
      };
    });
    cancelEditShift();
  }

  function validateEditOrder() {
    if (sequenceEmployeeIds(editOrder).length !== editOrder.length) return 'Ruben, Juan Carlos y Jose no participan en secuencias.';
    if (!editOrder.length) return '';
    if (new Set(editOrder).size !== editOrder.length) return 'No repitas empleados en la misma secuencia.';
    if (editOrder.length === 1 && !state.employees.find(employee => employee.id === editOrder[0])?.canCloseAlone) {
      return `${nameMap[editOrder[0]] || editOrder[0]} no puede cerrar solo.`;
    }
    if (!editCloserId || !editOrder.includes(editCloserId)) return 'Selecciona quien cierra dentro de la secuencia.';
    return '';
  }

  function saveManualOrder(scope) {
    const validation = validateEditOrder();
    if (validation) {
      setEditError(validation);
      return;
    }

    const effectiveScope = editIsUnofficial ? 'day' : scope;
    persist(prev => {
      const selected = prev.schedules.find(shift => shift.id === editShiftId);
      if (!selected) return prev;
      let rotations = effectiveScope === 'week'
        ? setRotationFromSequence(prev.rotations, editOrder, editOrder, selected.date)
        : prev.rotations;
      const manualPatch = buildManualShiftPatch(
        editOrder,
        prev.employees,
        prev.settings,
        editCloserId,
        editIsUnofficial ? 'Secuencia no oficial: no afecta calculos posteriores' : 'Secuencia editada manualmente'
      );
      const selectedWeekStart = weekStartIso(selected.date);
      const sequenceHistory = prev.schedules.filter(shift => shift.date < selected.date);
      const nextSchedules = [...prev.schedules].sort((a, b) => a.date.localeCompare(b.date)).map(shift => {
        if (shift.id === selected.id) {
          const updated = {
            ...shift,
            ...manualPatch,
            employeeIds: [...manualPatch.employeeIds, ...shiftSlotIds(shift, 'night').filter(id => !sequenceEmployeeIds([id]).length)],
            shifts: { ...normalizeShiftSlots(shift), night: [...manualPatch.employeeIds, ...shiftSlotIds(shift, 'night').filter(id => !sequenceEmployeeIds([id]).length)] },
            excludeFromFutureCalculations: editIsUnofficial,
            notes: [shift.notes, 'Editado manualmente'].filter(Boolean).join(' | ')
          };
          sequenceHistory.push(updated);
          return updated;
        }
        if (effectiveScope !== 'week' || weekStartIso(shift.date) !== selectedWeekStart || shift.date <= selected.date) {
          return shift;
        }
        const previousShift = findPreviousShiftForGroup(sequenceHistory, shift.employeeIds, shift.date, shift.morningOnlyIds || []);
        rotations = applyPreviousGroupRotation(rotations, shift.employeeIds, previousShift, prev.settings, shift.morningOnlyIds || []);
        const result = calculateShift(shift.employeeIds, rotations, prev.settings, prev.employees, shift.morningOnlyIds || []);
        rotations = advanceRotation(rotations, result.order);
        if (shouldAdvanceMini(result)) rotations = advanceRotation(rotations, result.miniOrder);
        sequenceHistory.push({ ...shift, ...result });
        return {
          ...shift,
          order: result.order,
          primaryOrder: result.primaryOrder,
          miniOrder: result.miniOrder,
          groupKey: result.groupKey,
          miniKey: result.miniKey,
          closerId: result.closerId,
          reason: 'Recalculado por cambio manual de la semana',
          status: 'Modificado'
        };
      });
      return {
        ...prev,
        rotations,
        schedules: nextSchedules,
        logs: [buildLog(
          editIsUnofficial ? 'shift.unofficial_saved' : effectiveScope === 'week' ? 'shift.manual_week_recalculated' : 'shift.manual_day_updated',
          { id: selected.id, order: editOrder, closerId: editCloserId }
        ), ...prev.logs]
      };
    });
    cancelEditShift();
  }

  function recalculateShift(id) {
    persist(prev => ({
      ...prev,
      schedules: prev.schedules.map(shift => {
        if (shift.id !== id) return shift;
        const result = calculateShiftFromHistory(shift, prev.schedules, prev.rotations, prev.settings, prev.employees);
        return {
          ...shift,
          order: result.order,
          primaryOrder: result.primaryOrder,
          miniOrder: result.miniOrder,
          groupKey: result.groupKey,
          miniKey: result.miniKey,
          closerId: result.closerId,
          reason: result.reason,
          status: 'Modificado'
        };
      }),
      logs: [buildLog('shift.recalculated', { id }), ...prev.logs]
    }));
  }

  function completeShift(id) {
    persist(prev => {
      const shift = prev.schedules.find(item => item.id === id);
      if (!shift || shift.status === 'Completado') return prev;
      const effectiveIds = shift.employeeIds.filter(eid => !(shift.morningOnlyIds || []).includes(eid));
      let rotations = prev.rotations;
      if (!shift.excludeFromFutureCalculations && shift.order?.length) {
        rotations = advanceRotation(rotations, effectiveIds);
        if (shouldAdvanceMini(shift)) rotations = advanceRotation(rotations, shift.miniOrder);
      }
      return {
        ...prev,
        rotations,
        schedules: prev.schedules.map(item => item.id === id ? { ...item, status: 'Completado', completedAt: new Date().toISOString() } : item),
        logs: [buildLog('shift.completed', { id, groupKey: shift.groupKey, miniKey: shift.miniKey, closerId: shift.closerId }), ...prev.logs]
      };
    });
  }

   function applyMorningChange(shiftId) {
     persist(prev => {
       const target = prev.schedules.find(s => s.id === shiftId);
       if (!target) return prev;
        const morningOnly = [...new Set(morningOnlyDraft)];
       let rotations = { ...prev.rotations };
        const sequenceHistory = prev.schedules.filter(shift => shift.date < target.date);
        const nextSchedules = [...prev.schedules].sort((a, b) => a.date.localeCompare(b.date)).map(shift => {
          if (shift.date < target.date) return shift;
          const shiftMorningOnly = shift.id === shiftId ? morningOnly : (shift.morningOnlyIds || []);
          if (shift.excludeFromFutureCalculations) {
            const updated = { ...shift, morningOnlyIds: shiftMorningOnly };
            sequenceHistory.push(updated);
            return updated;
          }
          const effectiveIds = shift.employeeIds.filter(eid => !shiftMorningOnly.includes(eid));
          const previousShift = findPreviousShiftForGroup(sequenceHistory, shift.employeeIds, shift.date, shiftMorningOnly);
          rotations = applyPreviousGroupRotation(rotations, shift.employeeIds, previousShift, shift.settings || prev.settings, shiftMorningOnly);
          const result = calculateShift(shift.employeeIds, rotations, shift.settings || prev.settings, prev.employees, shiftMorningOnly);
          sequenceHistory.push({ ...shift, ...result, morningOnlyIds: shiftMorningOnly });
         if (result.order.length) rotations = advanceRotation(rotations, effectiveIds);
         if (result.miniKey && result.miniKey !== result.groupKey && result.miniOrder?.length > 1) {
           rotations = advanceRotation(rotations, result.miniOrder);
         }
         return {
           ...shift,
            morningOnlyIds: shiftMorningOnly,
           order: result.order,
           primaryOrder: result.primaryOrder,
           miniOrder: result.miniOrder,
           groupKey: result.groupKey,
           miniKey: result.miniKey,
           closerId: result.closerId,
           reason: 'Recalculado por cambio de turno mañana',
           status: 'Modificado'
         };
       });
       return {
         ...prev,
         rotations,
         schedules: nextSchedules,
         logs: [buildLog('shift.manual_week_recalculated', { id: shiftId, morningOnlyIds: morningOnly }), ...prev.logs]
       };
     });
     setMorningOnlyDraft([]);
     setActiveTab('calendario');
   }

   function moveShift(info) {
     const nextDate = info.event.startStr;
     updateShift(info.event.id, { date: nextDate, day: dayNameFromDate(nextDate) });
   }

  function runSimulation() {
    let rotations = { ...state.rotations };
    const rows = [];
    for (let i = 1; i <= Number(simCount); i++) {
       const result = calculateShift(simSelection, rotations, state.settings, state.employees, []);
      rows.push({ n: i, ...result });
      if (result.order.length) rotations = advanceRotation(rotations, simSelection);
      if (shouldAdvanceMini(result)) rotations = advanceRotation(rotations, result.miniOrder);
    }
    return rows;
  }

  const stats = useMemo(() => {
    const base = Object.fromEntries(state.employees.map(emp => [emp.id, {
      name: emp.name,
      first: 0,
      second: 0,
      third: 0,
      last: 0,
      closed: 0,
      beforeClose: 0,
      morning: 0,
      middle: 0,
      night: 0,
      fullWeekendFree: 0,
      absences: 0
    }]));

    state.schedules.forEach(shift => {
      const slots = normalizeShiftSlots(shift);
      slots.morning.forEach(id => { if (base[id]) base[id].morning += 1; });
      slots.middle.forEach(id => { if (base[id]) base[id].middle += 1; });
      slots.night.forEach(id => { if (base[id]) base[id].night += 1; });
      if (shift.absenceType) {
        shift.employeeIds.forEach(id => { if (base[id]) base[id].absences += 1; });
      }
      shift.order.forEach((id, index) => {
        if (!base[id]) return;
        if (index === 0) base[id].first += 1;
        if (index === 1) base[id].second += 1;
        if (index === 2) base[id].third += 1;
        if (index === shift.order.length - 1) base[id].last += 1;
        if (id === shift.closerId) {
          base[id].closed += 1;
        } else {
          base[id].beforeClose += 1;
        }
      });
    });
    (state.weekendFree.assignments || []).forEach(assignment => {
      if (assignment.assignmentType === 'FULL_WEEKEND' && assignment.status === 'CONFIRMED' && base[assignment.employeeId]) {
        base[assignment.employeeId].fullWeekendFree += 1;
      }
    });
    return Object.values(base);
  }, [state.employees, state.schedules, state.weekendFree.assignments]);

  const simulation = runSimulation();

  function submitStatsAccess(e) {
    e.preventDefault();
    if (statsPassword === STATS_PASSWORD) {
      setStatsAccessGranted(true);
      setStatsError('');
      setStatsPassword('');
      return;
    }
    setStatsError('Clave incorrecta');
  }


  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h2 className="page-title">Secuencia de Cierre</h2>
          <p className="page-subtitle">Motor independiente para rotaciones, mini rotaciones, cierres y calendario semanal.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span className="badge badge-review" style={{ alignSelf: 'center' }}>{syncStatus}</span>
          {['generador', 'calendario', 'vacaciones', 'fines_libres', 'empleados', 'plantillas', 'simulador', 'estadisticas', 'historial'].map(tab => (
            <button
              key={tab}
              type="button"
              className={`filter-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === 'fines_libres' ? 'Fines libres' : tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'generador' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 0.9fr) minmax(360px, 1.1fr)', gap: '1.5rem' }}>
          <div className="glass-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center', marginBottom: '1rem' }}>
              <h3>Generar semana de cierre</h3>
              <button type="button" className="btn btn-secondary" onClick={loadHistoricalBase} style={{ padding: '0.45rem 0.8rem', fontSize: '0.82rem' }}>
                Cargar historial base
              </button>
            </div>
            <div className="form-group">
              <label className="form-label">Viernes de inicio</label>
              <input className="form-input" type="date" value={generationStart} onChange={e => setWeekStart(fridayOnOrBefore(e.target.value))} />
              <div style={{ marginTop: '0.45rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Si eliges otro dia, se ajustara al viernes anterior para mantener correcta toda la semana.
              </div>
            </div>
            <p style={{ color: 'var(--text-muted)' }}>Selecciona ma?ana y tarde/noche de viernes a domingo. Rub?n, Juan Carlos y Jos? pueden trabajar en ambos turnos, pero no participan en secuencias. De lunes a jueves se carga el horario habitual; abre un d?a para hacer un cambio. Las fechas ya guardadas conservan sus asignaciones.</p>
            {weekendPreview.map(item => (
              <details key={item.date} open={!weekdayDefaults[item.day]} style={{ marginTop: '1.25rem' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 600 }}>{item.day} ? {item.date}{weekdayDefaults[item.day] ? ' ? Cambiar horario' : ''}</summary>
                <div style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>
                  Ma?ana: {names(item.morningIds, nameMap).join(', ') || 'Sin asignar'}<br />
                  Tarde/noche: {names(item.employeeIds, nameMap).join(', ') || 'Sin asignar'}<br />
                  Libres: {names(item.freeIds, nameMap).join(', ') || 'Sin libres indicados'}
                </div>
                {['morning', 'night'].map(slot => (
                  <div key={slot} style={{ marginTop: '0.75rem' }}>
                    <div className="form-label">{slot === 'morning' ? shiftSlotLabel(SHIFT_SLOTS[0], item.day) : 'Tarde / Noche'}</div>
                    <div className="closing-employee-options">
                      {activeEmployees.map(emp => (
                        <label key={emp.id} className="closing-employee-option">
                          <input type="checkbox"
                            checked={(slot === 'morning' ? item.morningIds : item.employeeIds).includes(emp.id)}
                            disabled={state.weekendFree.assignments.some(a => a.employeeId === emp.id && ['CONFIRMED', 'PLANNED'].includes(a.status) && a.weekendStartDate <= item.date && a.weekendEndDate >= item.date)}
                            onChange={() => toggleGenerationSlot(item, slot, emp.id)} />
                          {emp.name}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </details>
            ))}
            <button type="button" className="btn btn-primary" style={{ width: '100%', marginTop: '1.5rem' }} onClick={generateWeekend}>
              Generar Semana
            </button>
          </div>

          <div className="glass-panel">
            <h3 style={{ marginBottom: '1rem' }}>Vista previa</h3>
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              {weekendPreview.map(item => (
                <div key={item.id} className="result-card" style={{ textAlign: 'left' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                    <strong>{item.day} · {item.date}</strong>
                    <span className="badge badge-review">{item.result.groupKey || 'Sin grupo'}</span>
                  </div>
                  <div style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>Tarde/noche: {names(item.employeeIds, nameMap).join(', ') || 'Ninguno'}</div>
                  <div style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>Ma?ana: {names(item.morningIds, nameMap).join(', ') || 'Sin asignar'}</div>
                  <div style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>Libres: {names(item.freeIds, nameMap).join(', ') || 'Sin libres indicados'}</div>
                  {item.previousShift && (
                    <div className="badge badge-review" style={{ marginTop: '0.5rem', display: 'block', textAlign: 'left' }}>
                      Sigue a {item.previousShift.day} {item.previousShift.date}: {names(effectiveShiftIds(item.previousShift), nameMap).join(' → ') || '-'} · Cierra: {nameMap[item.previousShift.closerId] || '-'}
                    </div>
                  )}
                  <div style={{ marginTop: '0.5rem' }}>Orden final: <strong>{item.result.order.map(employeeId => displayEmployeeWithDeparture(employeeId, nameMap, item.result, state.employees)).join(' → ') || '-'}</strong></div>
                  <div style={{ marginTop: '0.4rem', color: 'var(--color-ok)' }}>Cierra: {displayEmployeeWithDeparture(item.result.closerId, nameMap, item.result, state.employees) || '-'}</div>
                  <div style={{ marginTop: '0.4rem', color: 'var(--text-muted)' }}>{item.result.reason}</div>
                  {item.missingHistory && (
                    <div className="badge badge-review" style={{ marginTop: '0.5rem' }}>
                      Pedira historial pasado al generar
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'vacaciones' && <CalendarioVacaciones employees={state.employees} />}

      {activeTab === 'calendario' && (
        <div className="closing-calendar-layout" style={{ display: 'grid', gridTemplateColumns: 'minmax(640px, 1.55fr) minmax(280px, 0.55fr)', gap: '1.5rem' }}>
          <div className="glass-panel">
            <h3 style={{ marginBottom: '1rem' }}>Calendario de turnos</h3>
            <div className="closing-calendar">
              <FullCalendar
                plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                initialView="dayGridMonth"
                headerToolbar={{
                  left: 'prev,next today',
                  center: 'title',
                  right: 'dayGridMonth,timeGridWeek,timeGridDay'
                }}
                events={calendarEvents}
                editable
                eventDrop={moveShift}
                dateClick={(info) => selectOrCreateShift(info.dateStr)}
                eventClick={(info) => {
                  if (info.event.extendedProps.eventType === 'weekend-free') {
                    setActiveTab('fines_libres');
                    cancelEditShift();
                    return;
                  }
                  setSelectedShiftId(info.event.id);
                  cancelEditShift();
                }}
                eventContent={(info) => {
                  const props = info.event.extendedProps;
                  if (props.eventType === 'weekend-free') {
                    return (
                      <div className="closing-calendar-event">
                        <div className="closing-calendar-day">{info.event.title}</div>
                        <div className="closing-calendar-name">{props.employee}</div>
                      </div>
                    );
                  }
                  return (
                    <div className="closing-calendar-event">
                      <div className="closing-calendar-day">{props.day}</div>
                      {props.excludeFromFutureCalculations && (
                        <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>No oficial</div>
                      )}
                      {(props.shifts?.morning || []).length > 0 && (
                        <div className="closing-calendar-name">Dia: {names(props.shifts.morning, nameMap).join(', ')}</div>
                      )}
                      {(props.shifts?.middle || []).length > 0 && (
                        <div className="closing-calendar-name">Intermedio: {names(props.shifts.middle, nameMap).join(', ')}</div>
                      )}
                      {(props.order || []).map(employeeId => (
                        <div
                          key={employeeId}
                          className={employeeId === props.closerId ? 'closing-calendar-name closing-calendar-closer' : 'closing-calendar-name'}
                        >
                          {displayEmployeeWithDeparture(employeeId, nameMap, props, state.employees)}
                        </div>
                      ))}
                    </div>
                  );
                }}
                height="auto"
                locale="es"
                buttonText={{ today: 'Hoy', month: 'Mes', week: 'Semana', day: 'Agenda' }}
                eventDidMount={(info) => {
                  info.el.title = info.event.extendedProps.eventType === 'weekend-free'
                    ? `Estado: ${info.event.extendedProps.status}\nLibre: ${info.event.extendedProps.employee}`
                    : `${info.event.extendedProps.excludeFromFutureCalculations ? 'Secuencia no oficial: no afecta calculos futuros\n' : ''}Estado: ${info.event.extendedProps.status}\nCierra: ${info.event.extendedProps.closer}`;
                }}
              />
              {state.schedules.length === 0 && <div className="badge badge-review" style={{ marginTop: '1rem' }}>No hay turnos generados.</div>}
            </div>
          </div>

          <div className="glass-panel">
            <h3 style={{ marginBottom: '1rem' }}>Detalle del dia</h3>
            {!selectedShift ? (
              <p style={{ color: 'var(--text-muted)' }}>Selecciona un turno o pulsa un dia vacio para crear y editar su secuencia.</p>
            ) : (
              <div style={{ display: 'grid', gap: '1rem' }}>
                 <div><strong>{selectedShift.day}</strong> · {selectedShift.date}</div>
                 {selectedShift.excludeFromFutureCalculations && (
                   <div className="badge badge-review">Secuencia no oficial: no afecta calculos futuros</div>
                 )}
                 <div className="result-card" style={{ textAlign: 'left' }}>
                   <div className="form-label">Secuencia anterior usada para calcular este dia</div>
                   {selectedPreviousShift ? (
                     <>
                       <div>{selectedPreviousShift.day} · {selectedPreviousShift.date}</div>
                       <div className="closing-detail-list" style={{ marginTop: '0.45rem' }}>
                         {effectiveShiftIds(selectedPreviousShift).map(employeeId => (
                           <span key={`previous-${selectedPreviousShift.id}-${employeeId}`} className={employeeId === selectedPreviousShift.closerId ? 'closing-detail-closer' : ''}>
                             {displayEmployeeWithDeparture(employeeId, nameMap, selectedPreviousShift, state.employees)}
                           </span>
                         ))}
                       </div>
                       <div style={{ marginTop: '0.45rem' }}>Cerraba: <strong>{nameMap[selectedPreviousShift.closerId] || '-'}</strong></div>
                     </>
                   ) : (
                     <div style={{ color: 'var(--text-muted)' }}>No hay una secuencia anterior registrada para este grupo.</div>
                   )}
                 </div>
                 <div>
                  <div className="form-label">Orden de Personal</div>
                  <div className="closing-detail-list">
                    {selectedShift.order.map(employeeId => (
                      <span key={employeeId} className={employeeId === selectedShift.closerId ? 'closing-detail-closer' : ''}>
                        {displayEmployeeWithDeparture(employeeId, nameMap, selectedShift, state.employees)}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="form-label">Mini rotacion</div>
                  <div className="closing-detail-list">
                    {hasMiniSequence(selectedShift) ? selectedShift.miniOrder.map(employeeId => (
                      <span key={employeeId} className={employeeId === selectedShift.closerId ? 'closing-detail-closer' : ''}>
                        {displayEmployeeWithDeparture(employeeId, nameMap, selectedShift, state.employees)}
                      </span>
                    )) : <span>-</span>}
                  </div>
                </div>
                <div>Cierra: <strong className="closing-detail-closer" style={{ padding: '0.15rem 0.45rem', borderRadius: '6px' }}>{displayEmployeeWithDeparture(selectedShift.closerId, nameMap, selectedShift, state.employees) || '-'}</strong></div>
                <div>Motivo: {selectedShift.reason}</div>
                <div className="glass-panel" style={{ background: 'rgba(6,8,19,0.03)', padding: '1rem', borderRadius: '12px' }}>
                  <strong>Turnos del dia</strong>
                  <div style={{ display: 'grid', gap: '0.85rem', marginTop: '0.85rem' }}>
                    {SHIFT_SLOTS.map(slot => {
                      const slotEmployees = activeEmployees;
                      const selectedIds = shiftSlotIds(selectedShift, slot.key);
                      return (
                        <div key={slot.key}>
                          <div className="form-label">{shiftSlotLabel(slot, selectedShift.day)}</div>
                          {statsAccessGranted ? (
                            <div className="closing-employee-options">
                              {slotEmployees.map(emp => (
                                <label key={`${selectedShift.id}-${slot.key}-${emp.id}`} className="closing-employee-option">
                                  <input
                                    type="checkbox"
                                    checked={selectedIds.includes(emp.id)}
                                    onChange={() => toggleShiftSlot(selectedShift.id, slot.key, emp.id)}
                                  />
                                  {emp.name}
                                </label>
                              ))}
                            </div>
                          ) : (
                            <div className="closing-detail-list">
                              {selectedIds.length ? selectedIds.map(employeeId => <span key={`${slot.key}-${employeeId}`}>{nameMap[employeeId] || employeeId}</span>) : <span>-</span>}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="glass-panel" style={{ background: 'rgba(6,8,19,0.03)', padding: '1rem', borderRadius: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center', marginBottom: editShiftId === selectedShift.id ? '1rem' : 0 }}>
                    <strong>Editar secuencia</strong>
                    {statsAccessGranted ? (
                      editShiftId === selectedShift.id ? (
                        <button type="button" className="btn btn-secondary" onClick={cancelEditShift} style={{ padding: '0.45rem 0.8rem', fontSize: '0.82rem' }}>Cancelar</button>
                      ) : (
                        <button type="button" className="btn btn-secondary" onClick={() => startEditShift(selectedShift)} style={{ padding: '0.45rem 0.8rem', fontSize: '0.82rem' }}>Editar</button>
                      )
                    ) : null}
                  </div>
                  {!statsAccessGranted ? (
                    <form onSubmit={submitStatsAccess} style={{ display: 'grid', gap: '0.75rem' }}>
                      <p style={{ color: 'var(--text-muted)' }}>Para editar usa la clave privada.</p>
                      <input
                        className="form-input"
                        type="password"
                        placeholder="Clave"
                        value={statsPassword}
                        onChange={e => setStatsPassword(e.target.value)}
                        required
                      />
                      {statsError && <div className="badge badge-error">{statsError}</div>}
                      <button type="submit" className="btn btn-primary">Desbloquear edicion</button>
                    </form>
                  ) : editShiftId === selectedShift.id ? (
                    <div style={{ display: 'grid', gap: '0.75rem' }}>
                      {editOrder.map((employeeId, index) => (
                        <div key={`${employeeId}-${index}`} style={{ display: 'grid', gridTemplateColumns: '42px 1fr 40px 40px 90px', gap: '0.5rem', alignItems: 'center' }}>
                          <strong>#{index + 1}</strong>
                          <select className="form-input" value={employeeId} onChange={e => changeEditOrder(index, e.target.value)}>
                            {activeNightEmployees.map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
                          </select>
                          <button type="button" className="btn btn-secondary" onClick={() => moveEditOrder(index, -1)} style={{ padding: '0.45rem' }}>↑</button>
                          <button type="button" className="btn btn-secondary" onClick={() => moveEditOrder(index, 1)} style={{ padding: '0.45rem' }}>↓</button>
                          <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => removeEditEmployee(index)}
                            style={{ padding: '0.45rem 0.65rem', fontSize: '0.82rem' }}
                          >
                            Eliminar
                          </button>
                        </div>
                      ))}
                      {!editOrder.length && (
                        <div className="badge badge-review">Este dia quedara sin secuencia.</div>
                      )}
                      <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label">Agregar a la secuencia</label>
                        <select className="form-input" value="" onChange={e => {
                          if (e.target.value) addEditEmployee(e.target.value);
                        }}>
                          <option value="">Selecciona un empleado</option>
                          {activeNightEmployees.filter(emp => !editOrder.includes(emp.id)).map(emp => (
                            <option key={emp.id} value={emp.id}>{emp.name}</option>
                          ))}
                        </select>
                      </div>
                       <div className="form-group" style={{ margin: 0 }}>
                         <label className="form-label">Cierra</label>
                         <select className="form-input" value={editCloserId} onChange={e => setEditCloserId(e.target.value)} disabled={!editOrder.length}>
                           <option value="">Selecciona quien cierra</option>
                           {editOrder.map((employeeId, optionIndex) => (
                             <option key={`${employeeId}-${optionIndex}`} value={employeeId}>{nameMap[employeeId] || employeeId}</option>
                           ))}
                         </select>
                       </div>
                       <label className="closing-employee-option" style={{ alignItems: 'flex-start' }}>
                         <input
                           type="checkbox"
                           checked={editIsUnofficial}
                           onChange={e => setEditIsUnofficial(e.target.checked)}
                         />
                         <span>
                           <strong>Secuencia no oficial</strong>
                           <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                             Se muestra en el calendario, pero no cambia ningun calculo posterior.
                           </span>
                         </span>
                       </label>
                       {editError && <div className="badge badge-error">{editError}</div>}
                       <div className="glass-panel" style={{ background: 'rgba(6,8,19,0.03)', padding: '1rem', borderRadius: '12px' }}>
                         <div className="form-label">Turno mañana</div>
                         <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>Marca los empleados que se trasladan a la mañana. Quedan excluidos de la secuencia de cierre.</p>
                         <div style={{ display: 'grid', gap: '0.45rem' }}>
                           {editOrder.map(employeeId => (
                             <label key={employeeId} className="closing-employee-option">
                               <input
                                 type="checkbox"
                                 checked={(morningOnlyDraft).includes(employeeId)}
                                 onChange={e => {
                                   const next = e.target.checked
                                     ? [...morningOnlyDraft, employeeId]
                                     : morningOnlyDraft.filter(id => id !== employeeId);
                                   setMorningOnlyDraft(next);
                                 }}
                               />
                               {nameMap[employeeId] || employeeId}
                             </label>
                           ))}
                         </div>
                         {morningOnlyDraft.length > 0 && (
                           <button type="button" className="btn btn-primary" style={{ width: '100%', marginTop: '0.75rem' }} onClick={() => applyMorningChange(selectedShift.id)} disabled={editIsUnofficial} title={editIsUnofficial ? 'Una secuencia no oficial no recalcula dias posteriores.' : ''}>
                             Guardar y recalcular desde aqui
                           </button>
                         )}
                       </div>
                       <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                         <button type="button" className="btn btn-primary" onClick={() => saveManualOrder('day')}>Guardar solo este dia</button>
                         <button type="button" className="btn btn-success" onClick={() => saveManualOrder('week')} disabled={editIsUnofficial} title={editIsUnofficial ? 'Una secuencia no oficial no recalcula la semana.' : ''}>Guardar y recalcular semana</button>
                         <button type="button" className="btn btn-danger" onClick={saveEmptyShift}>Dejar dia vacio</button>
                       </div>
                    </div>
                  ) : (
                    <p style={{ color: 'var(--text-muted)' }}>Desbloqueado. Puedes editar el orden de este dia.</p>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label">Estado</label>
                  <select className="form-input" value={selectedShift.status} onChange={e => updateShift(selectedShift.id, { status: e.target.value })}>
                    {STATUS_OPTIONS.map(status => <option key={status}>{status}</option>)}
                  </select>
                </div>
                 <div className="form-group">
                   <label className="form-label">Ausencia / sustitucion</label>
                   <select className="form-input" value={selectedShift.absenceType || ''} onChange={e => updateShift(selectedShift.id, { absenceType: e.target.value })}>
                     <option value="">Ninguna</option>
                     {ABSENCE_TYPES.map(type => <option key={type}>{type}</option>)}
                   </select>
                 </div>
                  <div className="form-group">
                    <label className="form-label">Notas</label>
                    <textarea className="form-input" rows={3} value={selectedShift.notes || ''} onChange={e => updateShift(selectedShift.id, { notes: e.target.value })} />
                  </div>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => recalculateShift(selectedShift.id)}>Recalcular</button>
                  <button type="button" className="btn btn-success" onClick={() => completeShift(selectedShift.id)}>Marcar completado</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'fines_libres' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(360px, 0.9fr) minmax(420px, 1.1fr)', gap: '1.5rem' }}>
          <div className="glass-panel">
            <h3 style={{ marginBottom: '1rem' }}>Calculo de fin de semana libre</h3>
            <div className="form-group">
              <label className="form-label">Sabado</label>
              <input className="form-input" type="date" value={weekendFreeStart} onChange={e => setWeekendFreeStart(saturdayOnOrAfter(e.target.value))} />
            </div>
            <div className="result-card" style={{ textAlign: 'left', marginBottom: '1rem' }}>
              <div><strong>{weekendFreePreview.weekendStartDate}</strong> a <strong>{weekendFreePreview.weekendEndDate}</strong></div>
              <div style={{ marginTop: '0.45rem' }}>Resultado: <strong>{weekendFreePreview.employeeId ? nameMap[weekendFreePreview.employeeId] || weekendFreePreview.employeeId : weekendFreePreview.status}</strong></div>
              <div style={{ marginTop: '0.45rem', color: 'var(--text-muted)' }}>Motivo: {weekendFreePreview.reason}</div>
              {weekendFreePreview.notes && <div style={{ marginTop: '0.45rem', color: 'var(--text-muted)' }}>{weekendFreePreview.notes}</div>}
            </div>
            {!statsAccessGranted ? (
              <form onSubmit={submitStatsAccess} style={{ display: 'grid', gap: '0.75rem' }}>
                <p style={{ color: 'var(--text-muted)' }}>Introduce la clave privada para guardar fines libres.</p>
                <input className="form-input" type="password" value={statsPassword} onChange={e => setStatsPassword(e.target.value)} required />
                {statsError && <div className="badge badge-error">{statsError}</div>}
                <button type="submit" className="btn btn-primary">Desbloquear</button>
              </form>
            ) : (
              <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={generateWeekendFreeAssignment}>
                Guardar fin de semana libre
              </button>
            )}

            <h3 style={{ margin: '1.5rem 0 1rem' }}>Rotacion activa</h3>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              {(state.weekendFree.rotationOrder || []).map((employeeId, index) => (
                <div key={employeeId} className="result-card" style={{ display: 'flex', justifyContent: 'space-between', textAlign: 'left' }}>
                  <span>{index + 1}. {nameMap[employeeId] || employeeId}</span>
                  {index === state.weekendFree.rotationPointer && <span className="badge badge-ok">Siguiente</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel">
            <h3 style={{ marginBottom: '1rem' }}>Historial y bloqueos</h3>
            <div style={{ overflowX: 'auto', marginBottom: '1.25rem' }}>
              <table className="mapping-table">
                <thead>
                  <tr>
                    <th>Empleado</th>
                    <th>FDS completos</th>
                  </tr>
                </thead>
                <tbody>
                  {activeWeekendFreeEmployees.map(emp => (
                    <tr key={emp.id}>
                      <td>{emp.weekendAlias || emp.name}</td>
                      <td>{weekendFreeCounts[emp.id] || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'grid', gap: '0.75rem', maxHeight: '420px', overflowY: 'auto' }}>
              {(state.weekendFree.assignments || []).slice().sort((a, b) => String(b.weekendStartDate).localeCompare(String(a.weekendStartDate))).map(assignment => (
                <div key={assignment.id} className="result-card" style={{ textAlign: 'left' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                    <strong>{assignment.weekendStartDate} - {assignment.weekendEndDate}</strong>
                    <span className="badge badge-review">{assignment.status}</span>
                  </div>
                  <div style={{ marginTop: '0.45rem' }}>{nameMap[assignment.employeeId] || '-'}</div>
                  <div style={{ marginTop: '0.35rem', color: 'var(--text-muted)' }}>{assignment.assignmentType} · {assignment.notes || assignment.reason}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'empleados' && (
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem' }}>Empleados y capacidades</h3>
          {!statsAccessGranted ? (
            <form onSubmit={submitStatsAccess} style={{ maxWidth: '420px' }}>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>Introduce la clave privada para editar empleados.</p>
              <div className="form-group">
                <label className="form-label">Clave de edicion</label>
                <input
                  className="form-input"
                  type="password"
                  value={statsPassword}
                  onChange={e => setStatsPassword(e.target.value)}
                  required
                />
              </div>
              {statsError && (
                <div className="badge badge-error" style={{ width: '100%', justifyContent: 'center', marginBottom: '1rem' }}>
                  {statsError}
                </div>
              )}
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Desbloquear empleados
              </button>
            </form>
          ) : (
            <>
              <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
                <input className="form-input" value={newEmployeeName} onChange={e => setNewEmployeeName(e.target.value)} placeholder="Nombre del empleado" />
                <button type="button" className="btn btn-secondary" onClick={addEmployeeDraft}>Agregar</button>
                <button type="button" className="btn btn-primary" onClick={saveEmployeeDrafts}>Guardar cambios</button>
                <button type="button" className="btn btn-secondary" onClick={resetEmployeeDrafts}>Cancelar</button>
              </div>
              {employeeDraftError && (
                <div className="badge badge-error" style={{ width: '100%', justifyContent: 'center', marginBottom: '1rem' }}>
                  {employeeDraftError}
                </div>
              )}
              {employeeDraftSuccess && (
                <div className="badge badge-ok" style={{ width: '100%', justifyContent: 'center', marginBottom: '1rem' }}>
                  {employeeDraftSuccess}
                </div>
              )}
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {employeeDrafts.map(emp => (
                  <div key={emp.id} className="result-card" style={{ display: 'grid', gridTemplateColumns: '1fr 140px 120px 130px 105px 105px 105px', gap: '0.75rem', alignItems: 'center', textAlign: 'left' }}>
                    <input className="form-input" value={emp.name} onChange={e => updateEmployeeDraft(emp.id, { name: e.target.value })} />
                    <select className="form-input" value={emp.level} onChange={e => updateEmployeeDraft(emp.id, { level: e.target.value })}>
                      <option>Junior</option>
                      <option>Semi Senior</option>
                      <option>Senior</option>
                    </select>
                    <label><input type="checkbox" checked={emp.participatesInNight} onChange={e => updateEmployeeDraft(emp.id, { participatesInNight: e.target.checked })} /> Noche</label>
                    <label><input type="checkbox" checked={emp.participatesInWeekendFree} onChange={e => updateEmployeeDraft(emp.id, { participatesInWeekendFree: e.target.checked })} /> FDS libre</label>
                    <label><input type="checkbox" checked={emp.canCloseAlone} onChange={e => updateEmployeeDraft(emp.id, { canCloseAlone: e.target.checked })} /> Cierra solo</label>
                    <label title={!emp.canCloseAlone ? 'Si no cierra solo, no participa en mini secuencia.' : ''}>
                      <input
                        type="checkbox"
                        checked={emp.canCloseAlone && emp.canMiniRotate}
                        disabled={!emp.canCloseAlone}
                        onChange={e => updateEmployeeDraft(emp.id, { canMiniRotate: e.target.checked })}
                      /> Mini rotacion
                    </label>
                    <label><input type="checkbox" checked={emp.active} onChange={e => updateEmployeeDraft(emp.id, { active: e.target.checked })} /> Activo</label>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'plantillas' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(360px, 1fr) minmax(280px, 0.8fr)', gap: '1.5rem' }}>
          <div className="glass-panel">
            <h3 style={{ marginBottom: '1rem' }}>Plantilla fija lunes a jueves</h3>
            {DAYS.slice(0, 4).map(day => (
              <div key={day} style={{ marginBottom: '1rem' }}>
                <div className="form-label">{day}</div>
                <div className="closing-employee-options">
                  {activeNightEmployees.map(emp => (
                    <label key={`${day}-${emp.id}`} className="filter-btn" style={{ justifyContent: 'flex-start' }}>
                      <input type="checkbox" checked={(state.templates[day] || []).includes(emp.id)} onChange={() => toggleTemplate(day, emp.id)} />
                      {emp.name}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="glass-panel">
            <h3 style={{ marginBottom: '1rem' }}>Configuracion</h3>
            <div className="form-group">
              <label className="form-label">Tipo de secuencia</label>
              <div style={{ marginTop: '0.45rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Automatica: con 3 participantes aplica 123, 231, 312. Con 2 participantes aplica 1-2.
              </div>
            </div>
            {[
              ['firstExitTime', 'Primera salida', 'time'],
              ['closingCount', 'Empleados que permanecen', 'number'],
              ['miniRotationSize', 'Tamano mini rotacion', 'number'],
              ['maxEmployees', 'Maximo empleados por turno', 'number']
            ].map(([key, label, type]) => (
              <div className="form-group" key={key}>
                <label className="form-label">{label}</label>
                <input className="form-input" type={type} value={state.settings[key]} onChange={e => updateSettings({ [key]: e.target.value })} />
              </div>
            ))}
            <div className="form-group">
              <label className="form-label">Zona horaria</label>
              <input className="form-input" value={state.settings.timezone} onChange={e => updateSettings({ timezone: e.target.value })} />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'simulador' && (
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem' }}>Simulador de rotaciones futuras</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px', gap: '1rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {activeNightEmployees.map(emp => (
                <label key={emp.id} className="filter-btn">
                  <input
                    type="checkbox"
                    checked={simSelection.includes(emp.id)}
                    onChange={() => setSimSelection(prev => prev.includes(emp.id) ? prev.filter(id => id !== emp.id) : [...prev, emp.id])}
                  />
                  {emp.name}
                </label>
              ))}
            </div>
            <select className="form-input" value={simCount} onChange={e => setSimCount(e.target.value)}>
              {[5, 10, 20, 30].map(n => <option key={n} value={n}>{n} rotaciones</option>)}
            </select>
          </div>
          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {simulation.map(row => (
              <div key={row.n} className="result-card" style={{ display: 'grid', gridTemplateColumns: '80px 1fr 180px', gap: '1rem', textAlign: 'left' }}>
                <strong>#{row.n}</strong>
                <span>{row.order.map(employeeId => displayEmployeeWithDeparture(employeeId, nameMap, row, state.employees)).join(' → ')}</span>
                <span style={{ color: 'var(--color-ok)' }}>Cierra: {displayEmployeeWithDeparture(row.closerId, nameMap, row, state.employees) || '-'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'estadisticas' && (
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem' }}>Estadisticas de equidad</h3>
          {!statsAccessGranted ? (
            <form onSubmit={submitStatsAccess} style={{ maxWidth: '420px' }}>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>Introduce la clave para ver las estadisticas.</p>
              <div className="form-group">
                <label className="form-label">Clave de estadisticas</label>
                <input
                  className="form-input"
                  type="password"
                  value={statsPassword}
                  onChange={e => setStatsPassword(e.target.value)}
                  required
                />
              </div>
              {statsError && (
                <div className="badge badge-error" style={{ width: '100%', justifyContent: 'center', marginBottom: '1rem' }}>
                  {statsError}
                </div>
              )}
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Ver estadisticas
              </button>
            </form>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="mapping-table">
                <thead>
                  <tr>
                    <th>Empleado</th>
                    <th>Primero</th>
                    <th>Segundo</th>
                    <th>Tercero</th>
                    <th>Ultimo</th>
                    <th>Cerro</th>
                    <th>Salio antes</th>
                    <th>Dia</th>
                    <th>Intermedio</th>
                    <th>Noche</th>
                    <th>FDS libres</th>
                    <th>Ausencias</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.map(row => (
                    <tr key={row.name}>
                      <td>{row.name}</td>
                      <td>{row.first}</td>
                      <td>{row.second}</td>
                      <td>{row.third}</td>
                      <td>{row.last}</td>
                      <td>{row.closed}</td>
                      <td>{row.beforeClose}</td>
                      <td>{row.morning}</td>
                      <td>{row.middle}</td>
                      <td>{row.night}</td>
                      <td>{row.fullWeekendFree}</td>
                      <td>{row.absences}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'historial' && (
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem' }}>Auditoria e historial</h3>
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {state.logs.slice(0, 80).map(log => (
              <div key={log.id} className="result-card closing-audit-card">
                <div className="closing-audit-head">
                  <div>
                    <strong>{formatLogAction(log.action)}</strong>
                    <div className="closing-audit-meta">{log.user || 'Local'} · {new Date(log.at).toLocaleString()}</div>
                  </div>
                  <span className="badge badge-review">{log.action.split('.')[0]}</span>
                </div>
                <div className="closing-audit-summary">{summarizeLogPayload(log, nameMap)}</div>
              </div>
            ))}
            {state.logs.length === 0 && <div className="badge badge-review">Sin eventos registrados.</div>}
          </div>
        </div>
      )}
    </div>
  );
}
