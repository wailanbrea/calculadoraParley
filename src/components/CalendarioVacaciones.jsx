import { useEffect, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';

const labels = { PENDING: 'Pendiente de aprobación', APPROVED: 'Aprobada', HISTORICAL: 'Historial del chat', REJECTED: 'Rechazada', CANCELLED: 'Cancelada' };
const colors = { PENDING: '#a16207', APPROVED: '#15803d', HISTORICAL: '#475569', REJECTED: '#b91c1c', CANCELLED: '#6b7280' };
const blocks = record => ['PENDING', 'APPROVED', 'HISTORICAL'].includes(record.status);
function offsetDate(value, days) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
async function vacationApi(action, body) {
  const response = await fetch(`./api.php?action=${action}`, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  } : { cache: 'no-store' });
  const payload = await response.json();
  if (!response.ok || !payload.success) throw new Error(payload.message || 'No se pudo cargar el calendario.');
  return payload.state;
}

export default function CalendarioVacaciones({ employees }) {
  const [state, setState] = useState({ requests: [], review: [] });
  const [loaded, setLoaded] = useState(false);
  const [employeeId, setEmployeeId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [approvalKey, setApprovalKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const next = await vacationApi('get_vacations');
        if (active) { setState(next); setLoaded(true); setError(''); }
      } catch (err) { if (active) setError(err.message); }
    };
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => { active = false; clearInterval(timer); };
  }, []);

  const conflict = state.requests.find(record => blocks(record) && startDate && endDate && record.startDate <= endDate && record.endDate >= startDate);
  const selected = state.requests.find(record => record.id === selectedId);
  const years = [...new Set([String(new Date().getFullYear()), ...state.requests.flatMap(r => [r.startDate.slice(0, 4), r.endDate.slice(0, 4)])])].sort().reverse();

  async function mutate(action, body) {
    setBusy(true); setError(''); setMessage('');
    try {
      const next = await vacationApi(action, body);
      setState(next);
      setMessage(action === 'request_vacation' ? 'Fechas reservadas a tu nombre. Solicitud pendiente de aprobación.' : 'Solicitud actualizada.');
      if (action === 'request_vacation') { setStartDate(''); setEndDate(''); }
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <div className="vacation-layout">
    <div className="glass-panel vacation-calendar">
      <h3>Calendario de vacaciones</h3>
      <p className="vacation-help">Las solicitudes pendientes y aprobadas reservan las fechas para una sola persona. Selecciona un rango y envía la solicitud para reservarlo.</p>
      <div className="vacation-legend">
        {['PENDING', 'APPROVED', 'HISTORICAL'].map(status => <span key={status} style={{ borderLeft: `4px solid ${colors[status]}` }}>{labels[status]}</span>)}
      </div>
      <FullCalendar plugins={[dayGridPlugin, interactionPlugin]} initialView="dayGridMonth" locale="es" firstDay={1}
        height="auto" selectable={!busy && loaded} selectMirror
        headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,dayGridYear' }}
        buttonText={{ today: 'Hoy', month: 'Mes', year: 'Año' }}
        events={state.requests.filter(blocks).map(record => ({
          id: record.id, title: `${record.employeeName} · ${labels[record.status]}`,
          start: record.startDate, end: offsetDate(record.endDate, 1), allDay: true, backgroundColor: colors[record.status], borderColor: colors[record.status]
        }))}
        select={info => { setStartDate(info.startStr); setEndDate(offsetDate(info.endStr, -1)); setMessage(''); }}
        eventClick={info => setSelectedId(info.event.id)} />
      {selected && <div className="vacation-record">
        <strong>{selected.employeeName} · {labels[selected.status]}</strong>
        <div>{selected.startDate} al {selected.endDate} (ambos incluidos)</div>
        <small>{selected.source}</small>
      </div>}
    </div>
    <div className="glass-panel">
      <h3>Solicitar vacaciones</h3>
      <form onSubmit={event => { event.preventDefault(); mutate('request_vacation', { employeeId, startDate, endDate }); }}>
        <label className="form-label" htmlFor="vac-employee">Empleado</label>
        <select id="vac-employee" className="form-input" required value={employeeId} onChange={e => setEmployeeId(e.target.value)}>
          <option value="">Selecciona tu nombre</option>
          {employees.filter(emp => emp.active).map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
        </select>
        <label className="form-label" htmlFor="vac-start">Primer día de vacaciones</label>
        <input id="vac-start" className="form-input" type="date" required value={startDate} onChange={e => setStartDate(e.target.value)} />
        <label className="form-label" htmlFor="vac-end">Último día de vacaciones (incluido)</label>
        <input id="vac-end" className="form-input" type="date" required min={startDate || undefined} value={endDate} onChange={e => setEndDate(e.target.value)} />
        {conflict && <p role="alert">Estas fechas están reservadas por <strong>{conflict.employeeName}</strong>: {conflict.startDate} al {conflict.endDate}.</p>}
        <button className="btn btn-primary" disabled={busy || !loaded || !!conflict} type="submit">Reservar y solicitar aprobación</button>
      </form>
      {error && <p role="alert" className="vacation-error">{error}</p>}
      {message && <p role="status">{message}</p>}
      <hr />
      <h3>Aprobaciones</h3>
      <label className="form-label" htmlFor="vac-key">Clave de aprobación</label>
      <input id="vac-key" className="form-input" type="password" autoComplete="off" value={approvalKey} onChange={e => setApprovalKey(e.target.value)} />
      <p className="vacation-help">Rechazar o cancelar libera las fechas. La clave se verifica al procesar cada solicitud.</p>
      {!state.requests.some(r => ['PENDING', 'APPROVED'].includes(r.status)) && <p>No hay solicitudes por gestionar.</p>}
      {state.requests.filter(r => ['PENDING', 'APPROVED'].includes(r.status)).map(record => <div className="vacation-record" key={record.id}>
        <strong>{record.employeeName}</strong><div>{record.startDate} al {record.endDate}</div>
        <small>{labels[record.status]}</small>
        <div className="vacation-actions">
          {(record.status === 'PENDING' ? ['APPROVED', 'REJECTED'] : ['CANCELLED']).map(decision => <button key={decision} type="button" className="btn btn-secondary" disabled={busy || !approvalKey}
            onClick={() => mutate('review_vacation', { id: record.id, decision, approvalKey })}>
            {{ APPROVED: 'Aprobar', REJECTED: 'Rechazar', CANCELLED: 'Cancelar' }[decision]}
          </button>)}
        </div>
      </div>)}
    </div>
    <div className="glass-panel vacation-history">
      <h3>Historial y solicitudes</h3>
      <label className="form-label" htmlFor="vac-year">Año</label>
      <select id="vac-year" className="form-input" value={year} onChange={e => setYear(e.target.value)}>
        {years.map(value => <option key={value}>{value}</option>)}
      </select>
      <div className="vacation-table"><table className="mapping-table"><thead><tr><th>Empleado</th><th>Desde</th><th>Hasta</th><th>Estado</th><th>Fuente</th></tr></thead>
        <tbody>{state.requests.filter(r => r.startDate.slice(0, 4) <= year && r.endDate.slice(0, 4) >= year).sort((a,b) => b.startDate.localeCompare(a.startDate)).map(r => <tr key={r.id}>
          <td>{r.employeeName}</td><td>{r.startDate}</td><td>{r.endDate}</td><td>{labels[r.status]}</td><td>{r.source}</td>
        </tr>)}</tbody></table></div>
      <details><summary>Datos del chat por revisar ({state.review.length})</summary>
        <p>No reservan fechas porque faltan datos. Las licencias médicas y los días libres no se importaron como vacaciones.</p>
        {state.review.map(r => <p key={r.id}><strong>{r.employeeName}</strong> · {r.source}<br />{r.notes}</p>)}
      </details>
    </div>
  </div>;
}
