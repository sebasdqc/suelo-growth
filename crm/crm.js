import { cloudDemo, crmRequest, pilotPage } from '../crm-pilot/pilot-api.mjs?v=4df08a0490';
import { advisorItems, control, escape as e, FieldError, formSpec, humanCode, personName, rangeStart, setPeople, timeLabel, title, visitBase } from './forms.js?v=4df08a0490';

import { gridColumn as col, recordGrid } from './grid.js?v=4df08a0490';
import { contactHref, contactProfile, contactRoute, timelineLabels } from './contact-view.js?v=4df08a0490';

const $ = (selector) => document.querySelector(selector);
const pages = {
  resumen: ['Resumen', 'Búsquedas, atención y visitas en un solo lugar.'],
  mensajes: ['Bandeja', 'Atiende conversaciones y sigue los traspasos al equipo.'],
  entradas: ['Entradas de WhatsApp', 'Convierte conversaciones recibidas en búsquedas y casos.'],
  casos: ['Bandeja de casos', 'Asigna consultas y registra la atención del equipo.'],
  contactos: ['Contactos', 'Consulta el perfil y las búsquedas de cada persona.'],
  busquedas: ['Búsquedas', 'Revisa criterios, preferencias y próximos pasos.'],
  inventario: ['Inventario', 'Mantén al día la disponibilidad y los datos de las fichas.'],
  agenda: ['Visitas', 'Coordina las visitas y registra su resultado.'],
  automatizaciones: ['Automatizaciones', 'Tareas de seguimiento del equipo y recordatorios para clientes.'],
  respuestas: ['Respuestas guardadas', 'Copia textos aprobados para atender desde la bandeja del canal.'],
  reportes: ['Reportes', 'Consulta resultados confirmados por período.']
};
const mainNavigation = ['resumen','mensajes','contactos','agenda','inventario'];
const moreNavigation = ['reportes','automatizaciones'];
const navigationSection = { entradas:'mensajes', casos:'mensajes', busquedas:'contactos', respuestas:'mensajes' };
const inboxViews = { todas:'Todas', mias:'Mis pendientes', sin_asignar:'Sin asignar', revision:'Por revisar' };
const visitViews = { todas:'Todas', solicitudes:'Por confirmar', proximas:'Próximas', resultado:'Por registrar resultado' };
let data;
let session;
let view = 'mensajes';
let presets;
let preview;
let report;
let reportRange;
let dialogAction;
const listStates = new Map();

function listState() {
  const key = view === 'mensajes' ? `mensajes/${selectedView(inboxViews)}` : view === 'agenda' ? `agenda/${selectedView(visitViews)}` : view;
  if (!listStates.has(key)) listStates.set(key,{ filters:{},columns:new Map(),sort:null,direction:'ascending' });
  return listStates.get(key);
}

class ApiError extends Error {
  constructor(status, code) { super(code); this.status = status; }
}
const errors = {
  unauthorized: cloudDemo ? 'El correo o la contraseña no son correctos, o la sesión terminó.' : 'La clave es incorrecta o la sesión terminó.',
  forbidden: 'Tu rol no tiene permiso para esta acción.',
  rate_limited: 'Espera un minuto antes de volver a intentar.',
  version_conflict: 'Otro cambio actualizó este registro. Cierra el formulario y vuelve a abrirlo.',
  invalid_option: 'El estado o valor elegido no está disponible para esta acción.',
  invalid_schedule: 'Elige una fecha futura y un responsable.',
  visit_evidence_required: 'El resultado requiere una referencia y una hora entre la cita y este momento.',
  incomplete_search: 'Completa operación, zona, tipo, moneda, período y presupuesto.',
  invalid_phone: 'Escribe el teléfono con código de país y solo dígitos después del signo +.',
  invalid_email: 'Revisa el formato del correo.',
  invalid_id: 'Usa una referencia corta, con letras, números, guiones o puntos.',
  invalid_amount: 'Escribe un importe decimal sin separadores de miles.',
  invalid_budget: 'El mínimo debe ser menor o igual al máximo.',
  incompatible_period: 'Para compra, usa período total. Para alquiler, mensual o diario.',
  expired_listing_verification: 'Verifica la disponibilidad con una fecha de vigencia futura.',
  global_grant_unsupported: 'Activa los avisos por propósito. La opción global sirve para bajas.',
  attribution_evidence_required: 'Registra el ID de anuncio o evidencia del origen.',
  unknown_source_with_reference: 'Selecciona un origen para guardar la referencia.',
  invalid_period: 'La fecha desde debe ser anterior a la fecha hasta.',
  inactive_search: 'Solo las búsquedas activas pueden agendar una visita.',
  case_owned_by_another: 'La conversación la lleva otro asesor. Solicita el traspaso a esa persona o a un administrador.',
  invalid_board_transition: 'La conversación no puede pasar a esa etapa desde su estado actual.',
  unknown_advisor: 'Selecciona un operador activo.',
  provider_pause_pending: 'Confirma primero la gestión del turno en la bandeja del canal.',
  social_text_key_unavailable: 'El servicio web necesita la clave de texto de la bandeja.',
  slot_unavailable: 'El horario está ocupado. Elige otro.',
  calendar_unavailable: 'No se pudo consultar Google Calendar. Intenta de nuevo.',
  calendar_owner_changed: 'La visita ya tiene otro responsable.',
  availability_required: 'Configura la disponibilidad del asesor antes de crear el enlace.',
  invalid_availability: 'Selecciona horas válidas y duración entre 15 y 180 minutos.',
  invalid_weekdays: 'Selecciona al menos un día.',
  visit_not_bookable: 'La visita ya no admite reservas.',
  booking_disabled: 'Configura el origen del servidor de reservas.',
  unidentified_thread: 'La conversación aún no tiene una identidad válida.',
  thread_already_linked: 'Ya existe una búsqueda activa para esta conversación.',
  dispatch_already_processed: 'Ese recordatorio ya se procesó o espera confirmación del proveedor.',
  dispatch_ineligible: 'El recordatorio dejó de ser elegible. Revisa la cita y sus preferencias.',
  unverified_recipient: 'Registra el teléfono de la conversación en el contacto y verifica que coincida.',
  dispatch_disabled: 'El envío está desactivado para esta instalación.',
  persistence_unavailable: 'El registro no está disponible. Conserva los cambios e intenta de nuevo.'
};

function message(error) {
  return errors[error.message] || (error instanceof ApiError ? 'Revisa los datos e intenta de nuevo.' : error.message);
}

// Indicador de carga: aparece si una consulta tarda más de 150 ms.
let pending = 0;
let busyTimer;
function busy(active) {
  pending = Math.max(0, pending + (active ? 1 : -1));
  clearTimeout(busyTimer);
  if (pending) busyTimer = setTimeout(() => { document.body.classList.add('is-loading'); $('#main').ariaBusy = 'true'; }, 150);
  else { document.body.classList.remove('is-loading'); $('#main').ariaBusy = 'false'; }
}

async function api(path, payload) {
  busy(true);
  try {
    const response = await crmRequest(path, payload);
    const result = await response.json();
    if (!response.ok) throw new ApiError(response.status, result.error);
    return result;
  } finally { busy(false); }
}

// Avisos temporales: los de éxito se retiran solos; los errores quedan hasta cerrarlos.
function notify(text, error = false) {
  if (!text) return;
  const modal = $('#dialog');
  let region = modal.open ? modal.querySelector('.toasts') : $('#toasts');
  if (!region) {
    region = document.createElement('div');
    region.className = 'toasts';
    modal.append(region);
  }
  const toast = document.createElement('div');
  toast.className = 'toast' + (error ? ' error' : '');
  toast.setAttribute('role', error ? 'alert' : 'status');
  toast.innerHTML = '<span></span><button type="button" class="toast-close" aria-label="Cerrar aviso">×</button>';
  toast.firstChild.textContent = text;
  toast.lastChild.onclick = () => toast.remove();
  region.append(toast);
  while (region.children.length > 3) region.firstChild.remove();
  if (!error) setTimeout(() => toast.remove(), 4500);
}

function loginMode() {
  data = null;
  session = null;
  listStates.clear();
  presets = undefined;
  preview = undefined;
  report = undefined;
  $('#shell').hidden = true;
  $('#boot').hidden = true;
  $('#view').replaceChildren();
  $('#login').hidden = false;
  const email = $('#crm-login-email');
  email.hidden = !cloudDemo;
  email.querySelector('input').required = cloudDemo;
  $('#crm-login-help').hidden = !cloudDemo;
  if (cloudDemo) $('#crm-login-secret').textContent = 'Contraseña';
  if ($('#dialog').open) $('#dialog').close();
  $('#login-form [name=' + (cloudDemo ? 'email' : 'token') + ']').focus();
}

let loadedAt = 0;
// Con la versión conocida, el servidor responde «sin cambios» sin reconstruir el registro.
async function fetchSnapshot(head) {
  const snapshot = await api(head === undefined ? '/api/snapshot' : `/api/snapshot?head=${encodeURIComponent(head)}`);
  return snapshot.unchanged ? undefined : snapshot;
}

function useSnapshot(snapshot) {
  data = snapshot;
  loadedAt = Date.now();
  if (session.role !== 'analyst' && !$('#shell').hidden) renderNavigation();
  setPeople({ ...data.advisorNames, ...(session.operatorName ? { [session.operator]: session.operatorName } : {}) });
  $('#operator').textContent = personName(session.operator);
}

// La sesión se consulta al entrar; después basta con el registro.
async function load() {
  session ??= await api('/api/session');
  useSnapshot(session.role === 'analyst' ? {} : await fetchSnapshot());
  $('#scope').textContent = session.demo ? 'Datos de demostración' : 'Operación local';
  $('#boot').hidden = true;
  $('#login').hidden = true;
  $('#shell').hidden = false;
}

function safely(handle) {
  return async (...args) => {
    try { await handle(...args); }
    catch (error) {
      if (error.status === 401) loginMode();
      else notify(message(error), true);
    }
  };
}

function button(action, label, id, type = 'secondary') {
  return `<button type="button" class="button ${type}" data-action="${action}" ${id === undefined ? '' : `data-id="${e(id)}"`}>${e(label)}</button>`;
}

function link(action, label, id) {
  return `<button type="button" class="link" data-action="${action}" data-id="${e(id)}">${e(label)}</button>`;
}

function chip(value) {
  const tone = ['active','available','completed','eligible','assigned','granted'].includes(value) ? 'good'
    : ['queued','blocked','unverified','paused','revoked'].includes(value) ? 'warn'
      : ['scheduled','requested'].includes(value) ? 'blue' : '';
  return `<span class="chip ${tone}">${e(title(value))}</span>`;
}

const find = (collection, id) => data[collection].find((item) => item.id === id);
const shortId = (id) => id?.length > 24 ? id.slice(0, 10) : id;
const contactName = (item) => item.name || `Sin nombre · ${String(item.id).slice(0,4).toUpperCase()}`;
const person = (id) => contactName(find('contacts', id) ?? { id });
const contactLink = (id, label, style = 'link') => `<a class="${style}" href="${contactHref(id)}">${e(label ?? person(id))}</a>`;
const contactForSearch = (id) => find('searches',id)?.contactId;
const searchName = (item) => `${person(item.contactId)} · ${humanZone(item.criteria.zone) ?? "Sin zona"}`;
const rowSearchName = (id) => find('searches', id) ? searchName(find('searches', id)) : shortId(id);
const humanZone = (zone) => zone?.replaceAll('-',' ').replace(/^./,(initial) => initial.toUpperCase());
const zoneLabel = (item) => humanZone(item?.criteria?.zone);
const fold = (value) => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const dateColumn = (id,label,value,options) => col(id,label,value,{ ...options,render:(row) => e(timeLabel(value(row))) });
const ownerColumn = (id,label,value) => col(id,label,(row) => personName(value(row)),{render:(row) => e(personName(value(row)) ?? 'Sin asignar')});
const statusColumn = (id,label,value) => col(id,label,value,{render:(row) => chip(value(row))});
const field = (id,label,extra = false) => col(id,label,(item) => item[id],{extra});
const listingStatus = (item) => item.status === 'available' && Date.parse(item.verifiedUntil) <= Date.now() ? 'unverified' : item.status;
const personForSearch = (id) => { const search = find('searches',id); return search ? person(search.contactId) : shortId(id); };
const contactCell = (searchId) => {
  const id = contactForSearch(searchId);
  return id ? contactLink(id) : e(shortId(searchId));
};
const number = new Intl.NumberFormat('es-VE',{maximumFractionDigits:2});
const budget = (item) => {
  const { budgetMin,budgetMax,currency,period } = item.criteria;
  if (!budgetMin && !budgetMax) return '—';
  const range = budgetMin && budgetMax ? `${number.format(budgetMin)} – ${number.format(budgetMax)}`
    : budgetMax ? `Hasta ${number.format(budgetMax)}` : `Desde ${number.format(budgetMin)}`;
  return [range,currency,period && title(period)].filter(Boolean).join(' · ');
};

function table(title, columns, rows, empty, note) {
  return `<section class="table-card"><div class="card-head"><div><h2>${e(title)}</h2>${note ? `<p>${e(note)}</p>` : ''}</div></div>
    ${rows.length ? `<div class="table-wrap" tabindex="0" aria-label="${e(title)}"><table aria-label="${e(title)}"><thead><tr>
      ${columns.map((col) => `<th scope="col">${e(col)}</th>`).join('')}</tr></thead><tbody>
      ${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : `<p class="empty">${e(empty)}</p>`}</section>`;
}
const metric = (label, amount, hint, style = '') =>
  `<section class="metric ${style}"><span>${e(label)}</span><strong>${e(amount)}</strong><small>${e(hint)}</small></section>`;

const stages = [
  ['unassigned','Nuevas','indigo','Recién recibidas, sin asesor'], ['queued','En cola','amber','Esperan que se asigne un asesor'],
  ['pending','Asignadas','purple','Tienen asesor; falta confirmar el turno en el canal'], ['assigned','En atención','teal','El asesor ya atiende'],
  ['resolved','Resueltas','slate','Atención cerrada']
];
// Tiempo de espera: desde el último mensaje del cliente (o la última entrada si no hay historial).
const waitingSince = (thread) => thread.messages?.findLast?.((item) => item.direction !== 'outbound')?.at ?? thread.latestAt;
const lastClientText = (thread) => thread.messages?.findLast?.((item) => item.direction !== 'outbound')?.text
  ?? (thread.searchId ? find('searches',thread.searchId)?.lead?.notes : undefined);
function waitLabel(iso) {
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (minutes < 1) return 'Ahora';
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h`;
  return `${Math.floor(minutes / 1440)} d`;
}
const waitTone = (iso) => { const minutes = (Date.now() - Date.parse(iso)) / 60000; return minutes >= 60 ? 'late' : minutes >= 15 ? 'soon' : ''; };
const boardThreads = (snapshot = data) => [...snapshot.social, ...snapshot.intake,
  ...(session?.demo ? snapshot.simulationThreads ?? [] : [])];
const getThread = (id) => boardThreads().find((thread) => thread.id === id);
const routeParams = () => new URLSearchParams(location.hash.split('?')[1]);
const simulationTarget = () => routeParams().get('sim');
const selectedView = (choices) => {
  const selected = routeParams().get('vista');
  return Object.hasOwn(choices, selected) ? selected : 'todas';
};
const stageOf = (thread) => thread.stage;
const stageLabel = (thread) => stages.find(([key]) => key === stageOf(thread))?.[1] ?? title(thread.status);
const canManageThread = (item) => item.status !== 'assigned' || item.owner === session.operator || session.role === 'admin';
const allowedStages = (thread) => canManageThread(thread) ? thread.allowedStages : [];
const threadName = (thread) => thread.contactId ? person(thread.contactId) : 'Identidad pendiente';
const stageOrigin = { manychat:'Traspaso de Manychat', kapso:'Traspaso de Kapso' };
const simulationChannel = { app: 'In App', whatsapp: 'WhatsApp de prueba', social: 'RRSS' };
const threadChannel = (thread) => thread.simulation ? `demo_${thread.mode}` : thread.channel;
const reviewReason = (thread) => {
  if (thread.channel !== 'whatsapp' || thread.simulation || stageOf(thread) === 'resolved') return '';
  if (!thread.contactId) return 'Identidad pendiente';
  if (!thread.searchId) return 'Búsqueda por registrar';
  return '';
};

function inboxSubset(threads, scope) {
  if (scope === 'revision') return threads.filter(reviewReason);
  if (scope === 'mias') return threads.filter((thread) => thread.owner === session.operator && stageOf(thread) !== 'resolved');
  if (scope === 'sin_asignar') return threads.filter((thread) => !thread.owner && stageOf(thread) !== 'resolved');
  return threads;
}

function filtered(rows, summary, { status = (item) => item.state ?? item.status, channel = (item) => item.channel, owner = (item) => item.owner } = {}) {
  const filters = listState().filters;
  const text = fold(filters.text?.trim());
  return rows.filter((item) => (!filters.status || filters.status === status(item))
    && (!filters.channel || filters.channel === channel(item))
    && (!filters.owner || filters.owner === (owner(item) ?? 'none'))
    && (!text || fold(summary(item)).includes(text)));
}

function grid(label,columns,source,summary,action,empty,accessors) {
  const rows = filtered(source,summary,accessors);
  return recordGrid({label,columns,rows,total:source.length,preferences:listState(),empty,action});
}

function socialCard(item) {
  const name = threadName(item);
  const needsReview = reviewReason(item);
  const known = find('contacts',item.contactId)?.name;
  const initials = known ? name.split(/\s+/).slice(0,2).map((word) => word[0]).join('') : !known ? '?' : name[0];
  const search = item.searchId && find('searches',item.searchId);
  const location = search && zoneLabel(search);
  let quickAction = item.caseId ? button('case-detail','Ver caso',item.caseId) : '';
  if (needsReview && item.contactId) {
    quickAction = button('open-intake','Registrar búsqueda',item.id);
  } else if (allowedStages(item).length) {
    if (stageOf(item) === 'pending') quickAction = button('confirm-social','Confirmar turno',item.id);
    else if (!['assigned','resolved'].includes(item.status)) quickAction = button('board-assign','Asignar',item.id);
  }
  return `<article class="conversation-card${item.simulation && item.id === simulationTarget() ? ' conversation-highlight' : ''}" data-thread="${e(item.id)}">
    <div class="conversation-top">
      <span class="avatar avatar-${e(item.channel)}" aria-hidden="true">${e(initials)}</span>
      <div>${link('social-detail',name,item.id)}<p>${item.simulation ? simulationChannel[item.mode] ?? 'Chat de prueba' : e(title(item.channel))}${location ? ' · '+e(location) : ''}</p></div>
      ${allowedStages(item).length ? `<button type="button" class="board-grip" data-action="choose-stage" data-id="${e(item.id)}" aria-label="Mover a ${e(name)}" title="Arrastra o elige una etapa"><span aria-hidden="true">⠿</span></button>` : ''}
    </div>
    ${lastClientText(item) ? `<p class="conversation-preview">${e(lastClientText(item).slice(0,110))}${lastClientText(item).length > 110 ? '…' : ''}</p>` : ''}
    <dl class="conversation-meta">
      <div><dt>Asesor</dt><dd>${e(personName(item.owner) ?? 'Sin asignar')}</dd></div>
      ${stageOf(item) === 'resolved' ? `<div><dt>Última entrada</dt><dd>${e(timeLabel(item.latestAt))}</dd></div>`
        : `<div><dt>Espera</dt><dd><span class="wait ${waitTone(waitingSince(item))}" title="${e(timeLabel(waitingSince(item)))}">${e(waitLabel(waitingSince(item)))}</span></dd></div>`}
      ${needsReview && selectedView(inboxViews) === 'revision' ? `<div><dt>Por revisar</dt><dd>${e(needsReview)}</dd></div>` : ''}
      ${stageOrigin[item.stageSource] ? `<div><dt>Etapa actual</dt><dd>${stageOrigin[item.stageSource]}</dd></div>` : ''}
    </dl>
    <footer><span>${e(item.count)} ${item.count === 1 ? 'mensaje' : 'mensajes'}${item.sourceRef ? ' · Meta Ads' : ''}</span>${quickAction}</footer>
  </article>`;
}

// Casos sin hilo en el tablero, como los traspasos de Manychat sin ID de Instagram verificado.
function standaloneCases(linked, scope) {
  const cases = data.cases.filter((item) => !linked.has(item.id) && item.state !== 'resolved'
    && (scope !== 'mias' || item.owner === session.operator) && (scope !== 'sin_asignar' || !item.owner));
  const rows = filtered(cases,(item) => `${rowSearchName(item.searchId)} ${personName(item.owner) ?? ''} ${item.id}`,{
    channel:(item) => find('searches',item.searchId)?.channel
  });
  if (!rows.length && scope !== 'revision') return '';
  const said = (item) => find('searches',item.searchId)?.lead?.notes ?? '';
  return `<section class="stack">${table('Casos sin conversación vinculada',['Búsqueda','Lo que contó','Estado','Responsable',''],rows.map((item) => [
    link('search-detail',rowSearchName(item.searchId),item.searchId),e(said(item).length > 90 ? said(item).slice(0,90) + '…' : said(item) || '—'),
    chip(item.state),e(personName(item.owner) ?? 'Sin asignar'),
    button('case-detail','Abrir caso',item.id)
  ]),'No hay casos por revisar.')}
  ${scope === 'revision' ? '<div class="actions"><a class="button secondary" href="#entradas">Ver entradas de WhatsApp</a><a class="button secondary" href="#casos">Ver todos los casos</a></div>' : ''}</section>`;
}

const lists = {
  mensajes() {
    const threads = boardThreads();
    const scope = selectedView(inboxViews);
    const rows = filtered(inboxSubset(threads,scope),(item) => `${threadName(item)} ${personName(item.owner) ?? ''} ${item.sourceRef ?? ''} ${item.threadRef ?? ''} ${zoneLabel(item.searchId && find('searches',item.searchId)) ?? ''}`,{status:stageOf,channel:threadChannel})
      // Primero quien más espera; las resueltas, de la más reciente a la más antigua.
      .sort((a,b) => stageOf(a) === 'resolved' ? b.latestAt.localeCompare(a.latestAt) : waitingSince(a).localeCompare(waitingSince(b)));
    const linkedCases = new Set(threads.map(({caseId}) => caseId));
    const board = `
    ${!threads.length ? '<p class="notice">Las conversaciones aparecerán aquí al recibirlas.</p>' : ''}
    ${rows.some((item) => allowedStages(item).length) ? '<p class="board-help">Arrastra desde el asa o úsala para elegir una etapa.</p>' : ''}
    <section class="board" aria-label="Tablero de conversaciones" role="region" tabindex="0">${stages.map(([key,label,tone,help]) => {
      const cards = rows.filter((item) => stageOf(item) === key);
      return `<section class="board-column lane-${tone}" aria-label="${label}" data-stage="${key}">
        <header title="${e(help)}"><div><h2>${label}</h2><p class="lane-help">${e(help)}</p></div><span>${cards.length}</span></header>
        <div class="board-cards">${cards.map(socialCard).join('') || '<p class="lane-empty">Sin conversaciones</p>'}</div>
      </section>`;
    }).join('')}</section>`;
    return `<div class="stack">${board}${standaloneCases(linkedCases,scope)}</div>`;
  },
  entradas() {
    return grid('Conversaciones de WhatsApp',[
      col('person','Contacto',(item) => threadName(item),{render:(item) => item.contactId ? contactLink(item.contactId) : 'Identidad pendiente'}),
      field('threadRef','Referencia'),dateColumn('latestAt','Última entrada',(item) => item.latestAt),
      field('count','Mensajes'),col('sourceRef','Origen',(item) => item.sourceRef ? `Meta Ads · ${item.sourceRef}` : 'Desconocido'),
      col('linked','Seguimiento',(item) => item.searchId ? 'Vinculada' : item.contactId ? 'Por registrar' : 'Identidad pendiente'),
      field('account','Cuenta',true)
    ], data.intake,(item) => `${threadName(item)} ${item.threadRef} ${item.account} ${item.sourceRef ?? ''}`,(item) =>
      item.searchId ? button('search-detail','Ver búsqueda',item.searchId) : item.contactId ? button('open-intake','Registrar búsqueda',item.id) : '—',
    'Aún no hay conversaciones de Kapso.');
  },
  casos() {
    return grid('Cola de atención',[
      col('contact','Contacto',(item) => personForSearch(item.searchId),{render:(item) => contactCell(item.searchId)}),
      statusColumn('state','Estado',(item) => item.state),ownerColumn('owner','Responsable',(item) => item.owner),
      col('channel','Canal',(item) => title(find('searches',item.searchId)?.channel)),
      dateColumn('handoffAt','Traspaso',(item) => item.handoffAt),
      dateColumn('firstUsefulReplyAt','Primera respuesta útil',(item) => item.firstUsefulReplyAt),
      field('usefulReplyEvidence','Evidencia',true),col('reference','Referencia',(item) => shortId(item.id),{extra:true})
    ],data.cases,(item) => `${rowSearchName(item.searchId)} ${personName(item.owner) ?? ''} ${item.id}`,
    (item) => button('case-detail','Abrir',item.id),'No hay casos con estos filtros.',{channel:(item) => find('searches',item.searchId)?.channel});
  },
  contactos() {
    return grid('Contactos',[
      col('name','Contacto',contactName,{render:(item) => contactLink(item.id,contactName(item))}),
      col('roles','Perfil',(item) => item.roles?.map(title).join(' · ')),
      field('email','Correo'),field('phone','Teléfono'),
      ownerColumn('owner','Responsable',(item) => item.owner),field('organization','Empresa o inmobiliaria',true),
      col('searches','Búsquedas',(item) => data.searches.filter(({contactId}) => contactId === item.id).length),
      col('active','Búsquedas activas',(item) => data.searches.filter(({contactId,state}) => contactId === item.id && state === 'active').length),
      col('reference','Referencia',(item) => shortId(item.id),{extra:true})
    ],data.contacts,(item) => `${contactName(item)} ${item.email ?? ''} ${item.phone ?? ''} ${item.organization ?? ''} ${personName(item.owner) ?? ''} ${item.roles?.map(title).join(' ') ?? ''} ${item.id}`,
    (item) => contactLink(item.id,'Ver ficha','button secondary'),'No hay contactos con estos filtros.');
  },
  busquedas() {
    return grid('Registro de búsquedas',[
      col('contact','Contacto',(item) => person(item.contactId),{render:(item) => contactLink(item.contactId)}),
      col('zone','Zona',zoneLabel),col('operation','Operación',(item) => title(item.criteria.operation)),
      col('propertyType','Tipo',(item) => humanZone(item.criteria.propertyType)),
      col('budget','Presupuesto',(item) => item.criteria.budgetMax != null || item.criteria.budgetMin != null ? Number(item.criteria.budgetMax ?? item.criteria.budgetMin) : undefined,{render:(item) => e(budget(item))}),
      col('channel','Canal',(item) => title(item.channel)),statusColumn('state','Estado',(item) => item.state),
      ownerColumn('owner','Responsable',(item) => find('cases',item.caseId)?.owner),
      col('source','Origen',(item) => title(item.source),{extra:true}),field('sourceRef','Ref. del anuncio',true),
      dateColumn('openedAt','Creada',(item) => item.openedAt,{extra:true}),
      dateColumn('qualifiedAt','Calificada',(item) => item.qualifiedAt,{extra:true}),
      dateColumn('lastActivity','Última actividad',(item) => item.lastActivity,{extra:true}),
      col('requirements','Requisitos',(item) => item.criteria.requirements?.join(', '),{extra:true}),
      col('reference','Referencia',(item) => shortId(item.id),{extra:true})
    ],data.searches,(item) => `${searchName(item)} ${zoneLabel(item) ?? ''} ${item.criteria.propertyType ?? ''} ${item.sourceRef ?? ''} ${item.id}`,
    (item) => button('search-detail','Abrir',item.id),'No hay búsquedas con estos filtros.',{owner:(item) => find('cases',item.caseId)?.owner});
  },
  inventario() {
    return grid('Fichas registradas',[
      field('propertyId','Inmueble'),col('zone','Zona',(item) => humanZone(item.zone)),
      col('operation','Operación',(item) => title(item.operation)),col('propertyType','Tipo',(item) => humanZone(item.propertyType)),
      col('price','Precio',(item) => Number(item.price),{render:(item) => e(`${item.currency} ${number.format(item.price)}`)}),
      col('period','Período',(item) => title(item.period)),statusColumn('status','Disponibilidad',listingStatus),
      dateColumn('verifiedUntil','Vigencia hasta',(item) => item.verifiedUntil),
      col('requirements','Requisitos',(item) => item.requirements?.join(', '),{extra:true}),
      col('reference','Referencia de ficha',(item) => shortId(item.id),{extra:true})
    ],data.listings,(item) => `${item.propertyId} ${humanZone(item.zone) ?? ''} ${item.propertyType}`,
    (item) => button('listing-form','Editar',item.id),'No hay fichas con estos filtros.',{status:listingStatus});
  },
  agenda() {
    const advisors = session.role === 'admin' ? data.advisors : [session.operator];
    const scope = selectedView(visitViews);
    const now = Date.now();
    const visits = data.visits.filter((item) => {
      if (scope === 'solicitudes') return item.status === 'requested';
      if (scope === 'proximas') return item.status === 'scheduled' && Date.parse(item.scheduledFor) > now;
      if (scope === 'resultado') return item.status === 'scheduled' && Date.parse(item.scheduledFor) <= now;
      return true;
    }).sort((a,b) => (a.scheduledFor ?? '').localeCompare(b.scheduledFor ?? ''));
    return `<div class="stack">
      ${grid('Visitas',[
        col('contact','Cliente',(item) => personForSearch(item.searchId),{render:(item) => contactCell(item.searchId)}),
        field('propertyId','Inmueble'),col('zone','Zona',(item) => zoneLabel(find('searches',item.searchId))),
        dateColumn('scheduledFor','Fecha y hora · Caracas',(item) => item.scheduledFor),
        col('duration','Duración',(item) => item.scheduledFor ? item.durationMinutes ?? 30 : undefined,
          {render:(item) => item.scheduledFor ? `${e(item.durationMinutes ?? 30)} min` : '—'}),
        statusColumn('status','Estado',(item) => item.status),ownerColumn('owner','Responsable',(item) => item.owner),
        col('calendar','Calendario',calendarLabel),col('booking','Enlace',(item) => bookingLinkLabel(item.id)),
        col('channel','Canal',(item) => title(find('searches',item.searchId)?.channel),{extra:true}),
        col('method','Método de reserva',(item) => !item.scheduledFor ? undefined : item.bookedByClient ? 'Cliente' : 'Equipo',{extra:true}),
        dateColumn('completedAt','Hora efectiva',(item) => item.completedAt,{extra:true}),
        field('evidence','Evidencia',true),col('reference','Referencia',(item) => shortId(item.id),{extra:true})
      ],visits,(item) => `${rowSearchName(item.searchId)} ${zoneLabel(find('searches',item.searchId)) ?? ''} ${item.propertyId} ${personName(item.owner) ?? ''} ${item.id}`,
      (item) => button('visit-detail','Abrir',item.id),'No hay visitas con estos filtros.',{channel:(item) => find('searches',item.searchId)?.channel})}
      <details class="card agenda-settings"><summary>Disponibilidad y calendarios</summary>
        <p class="muted">${data.calendarOwners.length ? 'Google Calendar: '+e(data.calendarOwners.map(personName).join(', ')) : 'Disponibilidad local e invitación .ics'}</p>
        <div class="actions">${advisors.map((owner) => button('availability-form',personName(owner),owner)).join('')}</div>
      </details></div>`;
  }
};

const statuses = {
  mensajes: stages.map(([key,label]) => [key,label]), entradas: [], casos: ['queued','assigned','resolved'], contactos: [],
  busquedas: ['active','paused','closed'], inventario: ['available','unverified','withdrawn'],
  agenda: ['requested','scheduled','completed','cancelled','no_show']
};
const primaryActions = {
  resumen: ['search-form','Nueva búsqueda'], contactos: ['contact-form','Nuevo contacto'],
  busquedas: ['search-form','Nueva búsqueda'], inventario: ['listing-form','Nueva ficha'], agenda: ['visit-form','Solicitar visita'],
  automatizaciones: ['rules-form','Configurar reglas'], mensajes: ['refresh-inbox','Actualizar']
};

function filters() {
  const selected = listState().filters;
  const hasChannel = ['mensajes','casos','busquedas','agenda'].includes(view);
  const canOwn = hasChannel;
  const owners = [...new Set([
    ...data.advisors, ...(view === 'agenda' ? data.visits : data.cases).map(({owner}) => owner).filter(Boolean)
  ])].map((id) => [id,personName(id)]).sort((a,b) => a[1].localeCompare(b[1],'es'));
  const inboxChannels = ['instagram','messenger','whatsapp','manual',...(session.demo ? Object.entries(simulationChannel).map(([mode,label]) => [`demo_${mode}`,label]) : [])];
  return `<div class="filters list-filters">
    <label>Buscar<input id="filter-text" data-filter="text" type="search" maxlength="120" placeholder="Nombre, referencia o zona" value="${e(selected.text)}"></label>
    ${statuses[view].length ? listSelect('status', view === 'mensajes' ? 'Etapa' : 'Estado',statuses[view],selected.status) : ''}
    ${hasChannel ? listSelect('channel','Canal',view === 'mensajes' ? inboxChannels : ['instagram','messenger','whatsapp','manual'],selected.channel) : ''}
    ${canOwn && !(view === 'mensajes' && ['mias','sin_asignar'].includes(selectedView(inboxViews))) ? listSelect('owner',view === 'mensajes' ? 'Asesor' : 'Responsable',[['none','Sin asignar'],...owners],selected.owner) : ''}
    ${button('reset-filters','Limpiar filtros')}
    </div>${view === 'mensajes' ? `<div id="board-updates" class="board-updates" role="status" hidden><span></span>${button('apply-board-updates','Mostrar','', 'primary')}</div>` : ''}<div id="results">${lists[view]()}</div>`;
}

function listSelect(key,label,items,selected) {
  return `<label>${e(label)}<select id="filter-${key}" data-filter="${key}" aria-label="${e(label)}"><option value="">Todos</option>
    ${items.map((item) => {
      const [value,text] = Array.isArray(item) ? item : [item,title(item)];
      return `<option value="${e(value)}" ${value === selected ? 'selected' : ''}>${e(text)}</option>`;
    }).join('')}</select></label>`;
}

function updateResults({ selector } = {}) {
  const results = $('#results');
  if (!results) return;
  const scroll = results.querySelector('.records-scroll,.board')?.scrollLeft ?? 0;
  const menuOpen = $('#columns-menu')?.open;
  results.innerHTML = lists[view]();
  boardUpdates(0);
  const scroller = results.querySelector('.records-scroll,.board');
  if (scroller) scroller.scrollLeft = scroll;
  if (menuOpen && $('#columns-menu')) $('#columns-menu').open = true;
  if (selector) results.querySelector(selector)?.focus({preventScroll:true});
}

function overview() {
  const queued = data.cases.filter(({state}) => state === 'queued');
  const upcoming = data.visits.filter(({ status, scheduledFor }) => status === 'scheduled' && new Date(scheduledFor) > new Date())
    .sort((a,b) => a.scheduledFor.localeCompare(b.scheduledFor));
  const next = upcoming.slice(0,5);
  return `<div class="stack"><div class="metrics">
    ${metric('Visitas realizadas',data.visits.filter(({status}) => status === 'completed').length,'Confirmadas con evidencia','featured')}
    ${metric('Búsquedas activas',data.searches.filter(({state}) => state === 'active').length,'En seguimiento','tinted')}
    ${metric('Casos sin responsable',queued.length,'Requieren asignación')}
    ${metric('Visitas agendadas',upcoming.length,'Pendientes de realizar')}
    </div>
    ${table('Casos por asignar', ['Búsqueda','Recibido',''], queued.slice(0,6).map((item) => [link('search-detail',rowSearchName(item.searchId),item.searchId),e(timeLabel(item.handoffAt)),button('case-detail','Asignar',item.id)]),'La cola está al día.')}
    ${table('Próximas visitas', ['Búsqueda','Inmueble','Hora · Caracas',''],next.map((item) => [link('search-detail',rowSearchName(item.searchId),item.searchId),e(item.propertyId),e(timeLabel(item.scheduledFor)),button('visit-detail','Abrir',item.id)]),'No hay visitas próximas.')}</div>`;
}

// Referencia legible de la búsqueda, el caso o la visita a la que apunta una tarea.
function decisionTarget(id) {
  if (find('searches',id)) return searchName(find('searches',id));
  if (find('cases',id)) return rowSearchName(find('cases',id).searchId);
  const visit = find('visits',id);
  if (visit) return `Visita ${visit.propertyId} · ${personForSearch(visit.searchId)}`;
  return shortId(id);
}

const dispatchLabels = {
  pending: 'Pendiente de aprobación', cancelled: 'Retirado', sending: 'Enviando · revisa si no cambia',
  blocked: 'Bloqueado', accepted: 'Aceptado por el proveedor', rejected: 'Rechazado', uncertain: 'Sin confirmar · revisar con el proveedor',
  sent: 'Enviado', delivered: 'Entregado', read: 'Leído', failed: 'Falló la entrega',
  duplicate_visit_time: 'Esa hora ya se procesó', wrong_account: 'Cuenta distinta', unverified_recipient: 'Destinatario sin evidencia', provider_rejected: 'Proveedor rechazó',
  transport_uncertain: 'Envío sin confirmar', unconfirmed_receipt: 'Acuse incompleto'
};
function automation() {
  const decisions = preview ?? data.decisions;
  const dispatch = new Map(data.outbox.map((item) => [item.id,item]));
  return `<div class="stack"><div class="notice">${data.dispatchEnabled
    ? 'Cada recordatorio por WhatsApp necesita que un administrador lo revise y apruebe antes de enviarse.'
    : 'Los avisos a clientes están desactivados en esta instalación. Puedes ver qué se haría y preparar recordatorios de visita por WhatsApp.'}</div>
    <section class="card"><div class="card-head"><div><h2>Reglas de seguimiento</h2><p>Versión ${data.rules.version} · ${data.rules.paused ? 'Avisos en pausa' : 'Reglas activas'}</p></div></div>
    <p class="muted">Las reglas crean tareas para el equipo (asignar casos, retomar búsquedas inactivas, registrar el resultado de una visita) y preparan avisos para clientes.</p>
    <div class="actions">${button('simulate','Ver qué se haría ahora')}${session.role === 'admin' ? button('evaluate','Aplicar y registrar tareas',undefined,'primary') : ''}${preview ? button('clear-preview','Volver al registro') : ''}</div></section>
    ${table(preview ? 'Vista previa · nada se ha registrado' : 'Tareas y avisos registrados',['Tipo','Para','Qué hace','Estado','Motivo',''],
    decisions.map((item) => [e(title(item.kind)),e(decisionTarget(item.entityId)),item.action === 'internal_task' ? 'Tarea para el equipo' : 'Aviso al cliente (simulado)',
      chip(item.status),e(title(item.reason === 'paused' ? 'paused_rule' : item.reason)),
      session.role === 'admin' && item.channel === 'whatsapp' && item.kind === 'reminder' && item.status === 'eligible' && (!dispatch.has(item.id) || ['blocked','cancelled'].includes(dispatch.get(item.id).status))
        ? button('prepare','Preparar recordatorio',item.id) : '']), 'Todavía no hay tareas ni avisos.')}
    ${table('Cola de recordatorios',['Búsqueda','Visita · Caracas','Estado','Entrega','Motivo',''],
      data.outbox.map((item) => [
        link('search-detail',rowSearchName(item.searchId),item.searchId),e(timeLabel(item.scheduledFor)),
        e(dispatchLabels[item.status]),e(dispatchLabels[item.delivery] ?? '—'),e(dispatchLabels[item.reason] ?? title(item.reason)),
        session.role === 'admin' && item.status === 'pending'
          ? `<div class="actions">${data.dispatchEnabled ? button('send-reminder','Revisar envío',item.id) : ''}${button('cancel-reminder','Retirar',item.id)}</div>` : ''
      ]), 'Aún no hay recordatorios preparados.')}</div>`;
}

function presetsView() {
  return presets ? table('Respuestas de Instagram',['Respuesta','Uso',''],presets.map((item, index) => [
    `<div class="preset-text">${e(item.text)}</div>`,`<div class="preset-text">${e(item.usage)}</div>`,button('copy-preset','Copiar',index)
  ]),'No hay respuestas guardadas.') : '<p class="notice" role="status">Cargando respuestas…</p>';
}

const metrics = [
  ['searches','Búsquedas recibidas'],['qualifiedSearches','Búsquedas calificadas'],['attributedSearches','Origen conocido'],
  ['unattributedSearches','Origen desconocido'],['completedVisits','Visitas realizadas'],['searchesWithCompletedVisit','Búsquedas con visita'],
  ['firstUsefulReplies','Respuestas humanas útiles'],['scheduledWithoutOutcome','Visitas sin resultado'],
  ['openCasesWithoutOwnerAtCutoff','Casos sin responsable al corte']
];
function isoDay(date) {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Caracas',dateStyle:'short'}).format(date);
}
const funnelSteps = [
  ['conversations','Conversaciones recibidas','Primer mensaje dentro del período'],
  ['searches','Búsquedas registradas','Abiertas dentro del período'],
  ['offered','Con opción ofrecida','Búsquedas que recibieron al menos un inmueble'],
  ['requested','Con visita solicitada','Búsquedas con una solicitud de visita'],
  ['scheduled','Con visita agendada','Búsquedas con fecha y responsable'],
  ['completed','Con visita realizada','Confirmada con evidencia']
];
const dayOffset = (iso, days) => isoDay(new Date(Date.parse(iso + 'T12:00:00-04:00') + days * 86400000));
function quickRanges() {
  const today = isoDay(new Date());
  const monthStart = today.slice(0,8) + '01';
  const previousEnd = dayOffset(monthStart,-1);
  return [['7d','Últimos 7 días',dayOffset(today,-6),today],['30d','Últimos 30 días',dayOffset(today,-29),today],
    ['mes','Este mes',monthStart,today],['anterior','Mes anterior',previousEnd.slice(0,8) + '01',previousEnd]];
}

function funnelView() {
  const funnel = report.funnel;
  if (!funnel) return '<p class="notice">El embudo estará disponible cuando se actualice el servicio del CRM.</p>';
  const top = Math.max(1, ...funnelSteps.map(([key]) => funnel[key] ?? 0));
  return `<section class="card funnel" aria-labelledby="funnel-title"><div class="card-head"><div><h2 id="funnel-title">Embudo del período</h2>
    <p>Las conversaciones se cuentan por su primer mensaje. Desde «Búsquedas», cada paso cuenta las búsquedas abiertas en el período que llegaron al menos hasta ese punto.</p></div></div>
    <ol class="funnel-steps">${funnelSteps.map(([key,label,help],index) => {
      const amount = funnel[key] ?? 0;
      const previous = index ? funnel[funnelSteps[index - 1][0]] ?? 0 : undefined;
      const rate = index > 1 && previous ? Math.round(amount / previous * 100) : undefined;
      return `<li><div class="funnel-label"><strong>${e(label)}</strong><small>${e(help)}</small></div>
        <div class="funnel-bar" aria-hidden="true"><span style="width:${Math.max(amount ? 3 : 0, amount / top * 100)}%"></span></div>
        <div class="funnel-value"><strong>${number.format(amount)}</strong>${rate === undefined ? '' : `<small>${rate} % del paso anterior</small>`}</div></li>`;
    }).join('')}</ol></section>`;
}

function reportView() {
  reportRange ??= { since: isoDay(new Date(Date.now() - 6 * 86400000)), until: isoDay(new Date()) };
  const ranges = quickRanges();
  return `<form id="report-form" class="filters report-filters">
    <div class="report-ranges" role="group" aria-label="Períodos rápidos">${ranges.map(([key,label,since,until]) =>
      `<button type="button" class="button secondary" data-action="report-range" data-id="${key}" aria-pressed="${reportRange.since === since && reportRange.until === until}">${e(label)}</button>`).join('')}</div>
    ${control('since','Desde',reportRange.since,{required:true,type:'date'})}
    ${control('until','Hasta (incluido)',reportRange.until,{required:true,type:'date'})}<button class="button primary">Consultar</button>
    ${report ? button('download-report','Exportar CSV') : ''}</form>
    ${report ? `<div class="stack">${funnelView()}${table('Otros indicadores',['Indicador','Total'],metrics.map(([key,label]) => [e(label),e(report[key])]),'',
      'Fechas en hora de Caracas. Ambos días se incluyen.')}</div>` : '<p class="notice" role="status">Calculando resultados…</p>'}`;
}

async function loadReport(range = reportRange) {
  const params = new URLSearchParams({start:rangeStart(range.since),end:rangeStart(dayOffset(range.until,1))});
  report = await api(`/api/report?${params}`);
  reportRange = range;
  if (view === 'reportes') render();
}

function renderNavigation() {
  const section = navigationSection[view] ?? view;
  const counts = session.role === 'analyst' || !data?.visits ? {} : pendingCounts();
  const linkTo = (key) => {
    const [count, hint] = counts[key] ?? [];
    return `<a class="nav-link" href="#${key}" ${key === section ? `aria-current="${key === view ? 'page' : 'location'}"` : ''}>
      <span>${pages[key][0]}</span>${count ? `<span class="nav-count" title="${e(count + ' ' + hint)}"><span class="visually-hidden">, </span>${count}<span class="visually-hidden"> ${e(hint)}</span></span>` : ''}</a>`;
  };
  if (session.role === 'analyst') {
    $('#nav').innerHTML = linkTo('reportes');
    return;
  }
  $('#nav').innerHTML = `${mainNavigation.map(linkTo).join('')}
    <details class="nav-more" ${moreNavigation.includes(view) ? 'open' : ''}>
      <summary class="nav-link">Más</summary>
      <div class="nav-more-links">${moreNavigation.map(linkTo).join('')}
      ${session.demo && !cloudDemo ? '<a class="nav-link" href="/simulacion" target="_blank" rel="noopener">Simulación de chat ↗</a>' : ''}</div>
    </details>`;
}

// Pendientes visibles en la navegación: conversaciones sin asesor, visitas por confirmar
// o por registrar resultado, y fichas cuya vigencia venció.
function pendingCounts() {
  const now = Date.now();
  const inbox = boardThreads().filter((item) => ['unassigned','queued'].includes(stageOf(item))).length;
  const visits = data.visits.filter((item) => item.status === 'requested'
    || item.status === 'scheduled' && Date.parse(item.scheduledFor) <= now).length;
  const listings = data.listings.filter((item) => listingStatus(item) === 'unverified').length;
  return { mensajes:[inbox,'sin asesor'], agenda:[visits,'por confirmar o registrar'], inventario:[listings,'por verificar'] };
}

function viewLinks(label, items) {
  return `<nav class="view-links" aria-label="${label}">${items.map(([href,text,active]) =>
    `<a href="${e(href)}" ${active ? 'aria-current="page"' : ''}>${text}</a>`).join('')}</nav>`;
}

function viewSwitcher() {
  const section = navigationSection[view] ?? view;
  if (section === 'contactos') return viewLinks('Contactos y búsquedas',[
    ['#contactos','Directorio',view === 'contactos'],['#busquedas','Búsquedas',view === 'busquedas']
  ]);
  if (!['mensajes','agenda'].includes(section)) return '';
  const inbox = section === 'mensajes';
  const views = inbox ? inboxViews : visitViews;
  const active = selectedView(views);
  const sim = inbox ? simulationTarget() : null;
  const items = Object.entries(views).map(([key,text]) => {
    const params = new URLSearchParams();
    if (key !== 'todas') params.set('vista',key);
    if (sim) params.set('sim',sim);
    return [`#${section}${params.size ? '?'+params : ''}`,text,view === section && key === active];
  });
  if (inbox && view !== section) items.push([`#${view}`,pages[view][0],true]);
  return viewLinks(inbox ? 'Vistas de Bandeja' : 'Vistas de Visitas',items);
}

function renderList() {
  return viewSwitcher() + filters();
}

function render() {
  if (!data) return;
  const slug = location.hash.slice(1).split('?')[0];
  const profile = session.role === 'analyst' ? undefined : contactRoute(slug);
  view = session.role === 'analyst' ? 'reportes' : profile ? 'contactos' : Object.hasOwn(pages,slug) ? slug : 'mensajes';
  const [name, description] = pages[view];
  $('#page-title').textContent = name;
  $('#page-desc').textContent = description;
  $('#breadcrumb').textContent = name;
  const record = profile && find('contacts',profile.id);
  document.title = record ? `${contactName(record)} · Suelo CRM` : 'Suelo CRM';
  $('#page-intro').hidden = !!profile;
  if (profile) {
    const directory = document.createElement('a');
    directory.href = '#contactos';
    directory.textContent = 'Contactos';
    const separator = document.createElement('span');
    separator.className = 'breadcrumb-separator';
    separator.setAttribute('aria-hidden','true');
    separator.textContent = '›';
    $('#breadcrumb').replaceChildren(directory,separator,document.createTextNode(record ? contactName(record) : 'Ficha'));
  }
  renderNavigation();
  $('#back-to-pilot').hidden = !(session.demo && session.role !== 'analyst');
  const linkedSimulation = view === 'mensajes' && simulationTarget();
  $('#back-to-pilot').href = linkedSimulation && /^[a-f0-9-]{36}$/.test(linkedSimulation)
    ? pilotPage + '?retomar=' + encodeURIComponent(linkedSimulation) : pilotPage;
  $('#actions').innerHTML = primaryActions[view] && (view !== 'automatizaciones' || session.role === 'admin') ? button(...primaryActions[view], undefined, 'primary') : '';
  const content = { resumen: overview, automatizaciones: automation, respuestas: presetsView, reportes: reportView };
  $('#view').innerHTML = profile ? contactProfile(data,profile.id,profile.section,{button,chip,table,stageLabel,zoneLabel,budget})
    : lists[view] ? renderList() : viewSwitcher() + content[view]();
}

// Panel lateral con historial: «Volver» regresa al detalle anterior sin perder el contexto.
let panelStack = [];
let panelCurrent;
let pendingEntry;
const sameEntry = (a, b) => a && b && a.action === b.action && a.id === b.id;

function dialog(title, html) {
  const modal = $('#dialog');
  const entry = pendingEntry;
  pendingEntry = undefined;
  if (!modal.open) panelStack = [];
  if (entry) {
    if (modal.open && panelCurrent && !sameEntry(panelCurrent, entry)) panelStack.push(panelCurrent);
    panelCurrent = entry;
  }
  const back = panelStack.length ? `<button type="button" class="button secondary panel-back" data-action="panel-back">‹ Volver</button>` : '';
  $('#dialog-content').innerHTML = `<header class="dialog-head">${back}<h2 id="dialog-title" tabindex="-1">${e(title)}</h2>
    <button type="button" class="button secondary icon-close" data-action="close" aria-label="Cerrar panel">×</button></header><div class="dialog-body">${html}</div>`;
  if (!modal.open) modal.showModal();
  (modal.querySelector('[data-action=panel-back]') ?? modal.querySelector('#dialog-title')).focus?.();
}
$('#dialog').addEventListener('close', () => { panelStack = []; panelCurrent = undefined; });

// Una acción principal visible; el resto en «Más acciones» y los accesos a otras fichas aparte.
function actionBar(primary, more = [], links = []) {
  const others = more.filter(Boolean);
  const related = links.filter(Boolean);
  return `<div class="panel-actions">${primary || ''}${others.length ? `<details class="more-actions"><summary class="button secondary">Más acciones</summary>
    <div class="more-menu">${others.join('')}</div></details>` : ''}</div>
    ${related.length ? `<nav class="related-links" aria-label="Fichas relacionadas">${related.join('')}</nav>` : ''}`;
}
const relatedLink = (action, label, id) => `<button type="button" class="link" data-action="${action}" data-id="${e(id)}">${e(label)}</button>`;
const relatedContact = (id) => id ? contactLink(id,'Ficha del cliente') : '';

function details(rows) {
  return `<div class="detail-grid">${rows.map(([key,val]) => `<div><small>${e(key)}</small><span>${e(val ?? '—')}</span></div>`).join('')}</div>`;
}

// Requisitos, deseables y consideraciones que llegan desde Manychat.
function leadSection(item) {
  const requirements = item.criteria.requirements ?? [];
  const lead = item.lead ?? {};
  if (item.simulation || !(requirements.length || lead.preferences?.length || lead.notes)) return '';
  return `<section><h3>Lo que contó en el chat</h3>${details([
    ['Requisitos', requirements.map(humanCode).join(', ') || undefined],
    ['Le gustaría', lead.preferences?.join(', ')],
    ['Consideraciones', lead.notes]
  ])}</section>`;
}

function searchDetail(id) {
  const item = find('searches', id);
  if (!item) return dialog('Búsqueda pendiente', '<p class="notice">El caso llegó antes de que se registraran los datos de la búsqueda.</p>');
  const linked = find('cases',item.caseId);
  const related = data.visits.filter(({ searchId }) => searchId === id);
  const timeline = Object.hasOwn(data.timeline,id) ? data.timeline[id] : [];
  const notes = data.notes.filter(({ searchId }) => searchId === id).toReversed();
  const preferences = data.preferences.filter((entry) => entry.searchId === id || entry.searchId === '*' &&
    entry.contactId === item.contactId && entry.channel === item.channel && entry.account === item.account);
  const chat = item.simulation;
  const optionEvents = { opcion_preparada: 'Mostrada', interes_expresado: 'Le interesa',
    opcion_descartada: 'Descartada', motivo_descarte: 'Motivo de descarte', visita_solicitada: 'Visita solicitada' };
  dialog(searchName(item), `${details([
    ['Operación',title(item.criteria.operation ?? chat?.operation)],['Tipo',humanZone(item.criteria.propertyType) ?? chat?.values.tipo],['Estado',title(item.state)],
    ['Presupuesto',budget(item)],['Zona',zoneLabel(item) ?? '—'],
    ['Origen',title(item.source)],['Referencia de origen',item.sourceRef],['Calificada',timeLabel(item.qualifiedAt)]
  ])}
  ${leadSection(item)}
  ${chat ? `<section><h3>Captura del chat de prueba</h3>${details([
    ['Zona',chat.values.zona],['Requisitos',chat.values.requisitos],['Preferencias',chat.values.preferencias],
    ['Gestión',chat.values.gestion],['Asesor',chat.values.asesor],['Organización',chat.values.organizacion],
    ['Horario propuesto',chat.values.horarioPreferido],['Confirmada por el cliente',timeLabel(chat.confirmedAt)]
  ])}
  ${chat.outcomes.filter(({ type }) => Object.hasOwn(optionEvents,type)).map(({ type, listingId, reason }) =>
    `<p class="note">${e(listingId)} · ${e(optionEvents[type])}${reason ? ' · ' + e(title(reason)) : ''}</p>`).join('')}</section>` : ''}
  ${actionBar(item.state === 'active' ? button('visit-form','Solicitar visita',id,'primary') : button('search-form','Editar criterios',id,'primary'), [
    item.state === 'active' ? button('search-form','Editar criterios',id) : '',
    item.state === 'active' && !item.qualifiedAt ? button('qualify-form','Calificar',id) : '',
    linked ? '' : button('queue','Enviar a bandeja',id),
    button('interest-form','Registrar interés',id), button('preference-form','Preferencias',id), button('activity','Registrar actividad',id)
  ], [relatedContact(item.contactId), linked ? relatedLink('case-detail','Caso de atención',linked.id) : ''])}
  <section><h3>Visitas</h3>${related.length ? related.map((item) => `<p class="note">${link('visit-detail',`${item.propertyId} · ${title(item.status)}`,item.id)}</p>`).join('') : '<p class="muted">Sin visitas registradas.</p>'}</section>
  <section><h3>Preferencias</h3>${preferences.length ? preferences.map((item) => `<p class="note">${e(title(item.purpose))} · ${chip(item.status)}</p>`).join('') : '<p class="muted">Sin preferencias registradas.</p>'}</section>
  <section><div class="card-head"><h3>Notas internas</h3>${button('note-form','Añadir nota',id)}</div>
  ${notes.map((item) => `<p class="note">${e(item.body)}<br><small class="muted">${e(timeLabel(item.at))}</small></p>`).join('') || '<p class="muted">Sin notas.</p>'}</section>
  <section><h3>Historial de cambios</h3>${timeline.map((item) => `<p class="note">${e(timelineLabels[item.type])}
    ${item.status ? chip(item.status) : ''}<br><small class="muted">${e(timeLabel(item.at))}</small></p>`).join('')}</section>`);
}

function savedRepliesAction() {
  return `${button('show-presets','Respuestas guardadas')}
    <section id="conversation-presets" class="full" aria-label="Respuestas guardadas" hidden></section>`;
}

function listingButtons(propertyIds) {
  return data.listings.filter(({propertyId}) => propertyIds.has(propertyId))
    .map((item) => relatedLink('listing-detail',`Inmueble ${item.propertyId}`,item.id)).join('');
}

function conversationListings(searchId) {
  if (!searchId) return '';
  const search = find('searches',searchId);
  const ids = new Set([...data.visits,...data.interests].filter((item) => item.searchId === searchId).map(({propertyId}) => propertyId));
  for (const {listingId} of search?.simulation?.outcomes ?? []) ids.add(listingId);
  return listingButtons(ids);
}

function listingDetail(id) {
  const item = find('listings',id);
  if (!item) return;
  dialog(`Ficha ${item.propertyId}`, `${details([
    ['Zona',humanZone(item.zone)],['Operación',title(item.operation)],['Tipo',humanZone(item.propertyType)],
    ['Precio',`${item.currency} ${number.format(item.price)} · ${title(item.period)}`],
    ['Disponibilidad',title(listingStatus(item))],['Vigencia hasta',timeLabel(item.verifiedUntil)]
  ])}${actionBar(button('listing-form','Editar ficha',id,'primary'))}`);
}

async function socialDetail(id, before) {
  const thread = getThread(id);
  if (!thread) return;
  const inventory = conversationListings(thread.searchId);
  if (thread.simulation) {
    dialog('Chat de prueba · ' + threadName(thread), `
      ${details([['Etapa',stageLabel(thread)],['Responsable',personName(thread.owner)],['Última interacción',timeLabel(thread.latestAt)]])}
      ${actionBar(thread.searchId ? button('search-detail','Ver búsqueda',thread.searchId,'primary') : '', [], [
        relatedContact(thread.contactId), thread.caseId ? relatedLink('case-detail','Caso de atención',thread.caseId) : '', inventory])}
      <div class="dialog-tools">${savedRepliesAction()}</div>
      <section class="stack"><h3>Mensajes recientes de prueba</h3>
      ${thread.messages.map((message) => `<article class="social-message ${message.direction === 'outbound' ? 'echo' : ''}">
        <small>${message.direction === 'outbound' ? 'Asistente de Suelo' : 'Contacto'} · ${e(timeLabel(message.at))}</small><p>${e(message.text)}</p>
      </article>`).join('') || '<p class="muted">Sin mensajes disponibles.</p>'}</section>`);
    return;
  }
  const whatsapp = thread.channel === 'whatsapp';
  const query = new URLSearchParams({ thread:id });
  if (before) query.set('before',before);
  const { messages, before: older } = whatsapp ? { messages:[] } : await api(`/api/social/messages?${query}`);
  const canMove = allowedStages(thread);
  dialog(`${title(thread.channel)} · ${threadName(thread)}`,`
    ${details([['Etapa',stageLabel(thread)],['Asesor',personName(thread.owner)],['Origen',thread.sourceRef ? `Meta Ads · ${thread.sourceRef}` : 'Desconocido'],
      ['Turno en el canal',thread.providerPause === 'confirmed' ? 'Confirmado por un operador' : thread.stage === 'pending' ? 'Pendiente de confirmar' : 'Pendiente de asignación'],
      ...(whatsapp ? [['Referencia de Kapso',thread.threadRef],['Última entrada',timeLabel(thread.latestAt)]] : [])])}
    ${(() => {
      const intake = whatsapp && thread.contactId && !thread.searchId && reviewReason(thread);
      const primary = canMove.includes('pending') ? button('board-assign','Asignar a un asesor',id,'primary')
        : canMove.includes('assigned') ? button('confirm-social','Confirmar turno en el canal',id,'primary')
          : intake ? button('open-intake','Registrar búsqueda',id,'primary') : '';
      return actionBar(primary, [
        canMove.includes('pending') && canMove.includes('assigned') ? button('confirm-social','Confirmar turno en el canal',id) : '',
        !whatsapp && thread.status === 'assigned' && canMove.length ? button('social-form','Reasignar asesor',id) : '',
        canMove.length ? button('choose-stage','Mover de etapa',id) : '', button('social-detail','Actualizar',id)
      ], [relatedContact(thread.contactId), thread.searchId ? relatedLink('search-detail','Búsqueda',thread.searchId) : '',
        thread.caseId ? relatedLink('case-detail','Caso de atención',thread.caseId) : '', inventory]);
    })()}
    <div class="dialog-tools">${savedRepliesAction()}</div>
    ${whatsapp ? '<p class="note">El historial de mensajes de WhatsApp se consulta en Kapso.</p>' : `<section class="stack"><h3>Mensajes recibidos por webhook</h3>
      ${messages.length ? messages.map((message) => `<article class="social-message ${message.direction === 'outbound' ? 'echo' : ''}">
        <small>${message.direction === 'outbound' ? 'Eco del canal' : 'Contacto'} · ${e(timeLabel(message.occurredAt))}</small>
        <p>${e(message.removed ? 'Mensaje retirado' : message.text ?? (message.hasAttachment ? 'Adjunto · revisar en la bandeja del canal' : 'Contenido sin vista previa'))}</p>
      </article>`).join('') : '<p class="muted">Sin mensajes en esta página.</p>'}
      ${older ? button('older-social','Ver mensajes anteriores',`${id}:${older}`) : ''}
      ${before ? button('social-detail','Volver a los recientes',id) : ''}
    </section>`}
    <p class="notice">El CRM registra el traspaso. Verifica el turno y, si hay automatización, su pausa en la bandeja del canal antes de continuar.</p>`);
}

function caseDetail(id) {
  const item = find('cases',id);
  if (!item) return;
  const conversation = boardThreads().find((entry) => entry.caseId === id);
  const thread = conversation?.simulation ? undefined : conversation;
  const contactId = contactForSearch(item.searchId) ?? conversation?.contactId;
  const canManage = !thread || canManageThread(thread);
  dialog('Caso de atención', `${details([['Búsqueda',rowSearchName(item.searchId)],['Estado',title(item.state)],['Responsable',personName(item.owner)],
    ['Traspaso',timeLabel(item.handoffAt)],['Primera respuesta útil',timeLabel(item.firstUsefulReplyAt)]])}
    ${(() => {
      const options = [
        item.state === 'queued' ? button(thread ? 'board-assign' : 'assign-form','Asignar caso',thread?.id ?? id) : '',
        thread && allowedStages(thread).includes('assigned') ? button('confirm-social','Confirmar turno',thread.id) : '',
        item.state === 'assigned' && canManage && !item.firstUsefulReplyAt && (!thread || item.providerPause === 'confirmed') ? button('reply-form','Registrar respuesta útil',id) : '',
        canManage && (thread ? allowedStages(thread).includes('resolved') : item.state !== 'resolved') ? button('resolve','Resolver caso',id) : '',
        canManage && (thread ? allowedStages(thread).includes('queued') : item.state !== 'queued') ? button('requeue','Volver a la cola',id) : ''
      ].filter(Boolean);
      const primary = options.shift()?.replace('class="button secondary"','class="button primary"');
      return actionBar(primary, options, [relatedContact(contactId), relatedLink('search-detail','Búsqueda',item.searchId),
        conversation ? relatedLink('social-detail','Conversación',conversation.id) : '']);
    })()}`);
}

function calendarLabel(item) {
  if (!data.calendarOwners.includes(item.owner) || !item.scheduledFor) return '—';
  const sync = data.calendarSync.find((entry) => entry.visitId === item.id && entry.owner === item.owner);
  const revision = `${item.version}:${item.status === 'cancelled' ? 'remove' : 'update'}`;
  return sync?.revision === revision && sync.status === 'synced' ? 'Sincronizado' : 'Pendiente';
}

function bookingLinkLabel(id) {
  const link = data.bookingLinks.find((item) => item.visitId === id);
  if (!link) return 'Sin enlace';
  if (link.revoked) return 'Revocado';
  return new Date(link.expiresAt) > new Date() ? 'Vigente' : 'Vencido';
}

function visitDetail(id) {
  const item = find('visits',id);
  if (!item) return;
  const shared = data.bookingLinks.find((link) => link.visitId === id && !link.revoked && new Date(link.expiresAt) > new Date());
  const contactId = contactForSearch(item.searchId);
  dialog('Detalle de visita', `${details([['Inmueble',item.propertyId],['Estado',title(item.status)],['Hora · Caracas',timeLabel(item.scheduledFor)],
   ['Responsable',personName(item.owner)],['Referencia de resultado',item.evidence],['Hora efectiva',timeLabel(item.completedAt)],['Calendario',calendarLabel(item)],['Enlace',shared ? 'Vigente hasta '+timeLabel(shared.expiresAt) : '—']])}${(() => {
     const due = item.status === 'scheduled' && new Date(item.scheduledFor) <= new Date();
     const open = ['requested','scheduled'].includes(item.status);
     const primary = due ? button('outcome-form','Registrar resultado',id,'primary')
       : open ? button('schedule-form',item.status === 'scheduled' ? 'Reagendar visita' : 'Agendar visita',id,'primary') : '';
     return actionBar(primary, [
       due ? button('schedule-form','Reagendar visita',id) : '',
       data.bookingEnabled && open ? button('booking-link',shared ? 'Renovar enlace de reserva' : 'Crear enlace de reserva',id) : '',
       shared ? button('revoke-link','Revocar enlace',id) : '', open ? button('cancel-visit','Cancelar visita',id) : ''
     ], [relatedContact(contactId), relatedLink('search-detail','Búsqueda',item.searchId), listingButtons(new Set([item.propertyId]))]);
   })()}`);
}

const formCollections = {
  social:'social',
  contact:'contacts','contact-note':'contacts',search:'searches',listing:'listings',schedule:'visits',outcome:'visits',
  qualify:'searches',assign:'cases',reply:'cases',note:'searches',interest:'searches',preference:'searches'
};
function showForm(kind, id, contactId) {
  if (kind === 'search' && !id && !data.contacts.length) {
    notify('Crea un contacto para registrar su búsqueda.');
    return showForm('contact');
  }
  if ((kind === 'visit' || kind === 'interest') && !data.listings.length) {
    return notify('Registra una ficha antes de continuar.',true);
  }
  if (kind === 'visit' && !data.searches.some((item) => item.state === 'active')) {
    return notify('Registra una búsqueda activa antes de solicitar una visita.',true);
  }
  const current = kind === 'availability' ? data.availability.find((item) => item.owner === id) ?? {owner:id}
    : kind === 'rules' ? data.rules : id && formCollections[kind] ? find(formCollections[kind],id) : undefined;
  const [name,type,controls,parse] = formSpec(kind,{ data,contactId,contactName,searchName,searchId:kind === 'visit' ? id : undefined },current);
  const commandId = crypto.randomUUID();
  dialogAction = (form) => {
    const input = parse(new FormData(form));
    // Las altas conservan el identificador de entidad después de una respuesta incierta.
    if (input.expectedVersion === 0 && !current && ['contact','search','listing','visit'].includes(kind)) {
      if (input.id) input.id = commandId;
      if (input.conversationId) input.conversationId = commandId;
    }
    return { type, input, commandId };
  };
  dialog(name,`<form id="edit-form"><div class="form-grid">${controls.join('')}</div>
    <div class="actions"><button class="button primary">Guardar</button></div><p class="feedback" role="alert"></p></form>`);
  if (kind === 'social') $('#edit-form').afterSave = () => socialDetail(id);
  if (kind === 'contact' && !current) $('#edit-form').afterSave = () => {
    $('#dialog').close();
    location.hash = contactHref(commandId);
  };
}

async function save(command, after) {
  const boardScroll = $('.board')?.scrollLeft;
  await api('/api/commands',command);
  preview = undefined;
  await load();
  if (view === 'mensajes' && $('.board')) {
    updateResults();
    if (boardScroll !== undefined && $('.board')) $('.board').scrollLeft = boardScroll;
  } else render();
  // Tras guardar, el panel vuelve al detalle desde el que se abrió el formulario.
  const parent = panelStack.pop();
  if (after) {
    panelCurrent = parent ?? panelCurrent;
    await after();
  } else if (parent && $('#dialog').open) {
    panelCurrent = undefined;
    pendingEntry = parent;
    await runAction(parent.action, parent.id);
  } else if ($('#dialog').open) $('#dialog').close();
  notify('Cambios guardados.');
}

function confirmAction(title,text,type,input,after,submit) {
  const commandId = crypto.randomUUID();
  dialogAction = () => ({ type, input, commandId });
  dialog(title,`<form id="edit-form"><p>${e(text)}</p><div class="actions"><button class="button primary">Confirmar</button></div><p class="feedback" role="alert"></p></form>`);
  $('#edit-form').afterSave = after;
  $('#edit-form').runAction = submit;
}

function chooseStage(id) {
  const thread = getThread(id);
  if (!thread || !allowedStages(thread).length) return;
  dialog(`Mover a ${threadName(thread)}`,`
    <p>Etapa actual · ${e(stageLabel(thread))}</p>
    <div class="actions">${stages.filter(([stage]) => allowedStages(thread).includes(stage))
      .map(([stage,label]) => button('move-stage',label,`${id}:${stage}`)).join('')}</div>`);
}

let boardSaving = false;
async function moveStage(id, stage, expectedVersion, after) {
  const thread = getThread(id);
  if (!thread || boardSaving) return;
  if (expectedVersion !== undefined && expectedVersion !== thread.version) return notify(message(new ApiError(409,'version_conflict')),true);
  if (!allowedStages(thread).includes(stage)) return notify(message(new ApiError(409,'invalid_board_transition')),true);
  const input = { threadId:id, expectedVersion:thread.version, stage };
  const type = 'conversation.move';
  if (stage === 'pending') {
    const commandId = crypto.randomUUID();
    dialog('Asignar a un asesor',`<form id="edit-form"><div class="form-grid">
      ${control('owner','Asesor',session.operator,{required:true,items:advisorItems(data.advisors)})}
      </div><div class="actions"><button class="button primary">Asignar</button></div><p class="feedback" role="alert"></p></form>`);
    dialogAction = (form) => ({ type, commandId, input:{ ...input, owner:new FormData(form).get('owner') } });
    $('#edit-form').afterSave = after;
    return;
  }
  if (stage === 'assigned') {
    return confirmAction('Confirmar turno','Confirma que revisaste el turno en la bandeja del canal y que la automatización está en pausa si estaba activa.',type,input,after);
  }
  if (stage === 'resolved') return confirmAction('Resolver conversación','Confirma que la conversación ya quedó atendida.',type,input,after);
  boardSaving = true;
  try { await save({ commandId:crypto.randomUUID(), type, input }, after); }
  catch (error) {
    if (error.status === 409) { await load(); if (view === 'mensajes') updateResults(); }
    throw error;
  } finally { boardSaving = false; }
}

let boardDrag;
let boardClickAfterDrag;
const laneAt = (x,y) => document.elementFromPoint(x,y)?.closest('[data-stage]');

function paintBoardDrag(drag) {
  const lane = laneAt(drag.x,drag.y);
  drag.board.querySelectorAll('.drop-target').forEach((column) => column.classList.remove('drop-target'));
  if (lane && drag.stages.includes(lane.dataset.stage)) lane.classList.add('drop-target');
  drag.ghost.style.transform = `translate(${drag.x + 12}px,${drag.y + 12}px)`;
}

function scrollBoardDrag() {
  const drag = boardDrag;
  if (!drag?.ghost) return;
  const { left,right,top,bottom } = drag.board.getBoundingClientRect();
  if (drag.y >= top && drag.y <= bottom && drag.x >= left && drag.x <= right) {
    const speed = drag.x < left + 40 ? -12 : drag.x > right - 40 ? 12 : 0;
    if (speed) {
      drag.board.scrollLeft += speed;
      paintBoardDrag(drag);
    }
  }
  drag.frame = requestAnimationFrame(scrollBoardDrag);
}

const boardView = $('#view');
boardView.addEventListener('pointerdown',(event) => {
  if (boardDrag) return;
  boardClickAfterDrag = undefined;
  const grip = event.target.closest('.board-grip');
  if (!grip || !event.isPrimary || event.button !== 0 || boardSaving) return;
  const thread = getThread(grip.dataset.id);
  grip.setPointerCapture(event.pointerId);
  boardDrag = { grip, pointer:event.pointerId, thread, stages:allowedStages(thread),
    board:grip.closest('.board'), card:grip.closest('.conversation-card'), startX:event.clientX, startY:event.clientY };
});
boardView.addEventListener('pointermove',(event) => {
  const drag = boardDrag;
  if (drag?.pointer !== event.pointerId) return;
  drag.x = event.clientX;
  drag.y = event.clientY;
  if (!drag.ghost) {
    if (Math.hypot(drag.x-drag.startX,drag.y-drag.startY) < 7) return;
    drag.ghost = document.createElement('div');
    drag.ghost.className = 'board-ghost';
    drag.ghost.textContent = threadName(drag.thread);
    drag.ghost.setAttribute('aria-hidden','true');
    document.body.append(drag.ghost);
    drag.card.classList.add('dragging');
    drag.board.classList.add('board-dragging');
    drag.board.querySelectorAll('[data-stage]').forEach((lane) => {
      if (drag.stages.includes(lane.dataset.stage)) lane.classList.add('drop-available');
    });
    drag.frame = requestAnimationFrame(scrollBoardDrag);
  }
  paintBoardDrag(drag);
});

function finishBoardDrag(event) {
  const drag = boardDrag;
  if (drag?.pointer !== event.pointerId) return;
  boardDrag = undefined;
  if (!drag.ghost) return;
  boardClickAfterDrag = drag.grip;
  const stage = event.type === 'pointerup' ? laneAt(event.clientX,event.clientY)?.dataset.stage : undefined;
  cancelAnimationFrame(drag.frame);
  drag.ghost.remove();
  drag.card.classList.remove('dragging');
  drag.board.classList.remove('board-dragging');
  drag.board.querySelectorAll('[data-stage]').forEach((lane) => lane.classList.remove('drop-available','drop-target'));
  if (stage && drag.stages.includes(stage)) void safely(moveStage)(drag.thread.id,stage,drag.thread.version);
}
for (const event of ['pointerup','pointercancel','lostpointercapture']) boardView.addEventListener(event,finishBoardDrag);
boardView.addEventListener('click',(event) => {
  if (event.detail && event.target.closest('.board-grip') === boardClickAfterDrag) event.stopPropagation();
  boardClickAfterDrag = undefined;
},true);

async function refreshBoard(force = false) {
  if (view !== 'mensajes' || !data || boardDrag || boardSaving) return;
  const previous = data;
  const snapshot = await fetchSnapshot(force ? undefined : data.head);
  if (!snapshot || view !== 'mensajes' || previous !== data || boardDrag || boardSaving || $('#dialog').open) return;
  useSnapshot(snapshot);
  const changes = boardChanges(previous, snapshot);
  if (force) {
    const focused = $('#view').contains(document.activeElement) && document.activeElement.dataset;
    const focusId = document.activeElement.id;
    const selector = focused?.id ? `[data-action="${CSS.escape(focused.action)}"][data-id="${CSS.escape(focused.id)}"]` : undefined;
    updateResults({ selector });
    if (focusId && document.activeElement === document.body) document.getElementById(focusId)?.focus({preventScroll:true});
  } else if (changes) boardUpdates(changes + pendingBoardChanges);
}

// Conversaciones nuevas o que cambiaron de etapa, asesor o actividad desde la última vista.
function boardChanges(previous, snapshot) {
  const before = new Map(boardThreads(previous).map((item) => [item.id, `${item.stage}|${item.owner}|${item.latestAt}|${item.caseId}`]));
  return boardThreads(snapshot).filter((item) => before.get(item.id) !== `${item.stage}|${item.owner}|${item.latestAt}|${item.caseId}`).length
    + boardThreads(previous).filter((item) => !boardThreads(snapshot).some(({ id }) => id === item.id)).length;
}

// Aviso «N cambios · Mostrar»: el tablero no se mueve bajo el cursor hasta que la persona lo pide.
let pendingBoardChanges = 0;
function boardUpdates(count) {
  pendingBoardChanges = count;
  const banner = $('#board-updates');
  if (!banner) return;
  banner.hidden = !count;
  banner.querySelector('span').textContent = count === 1 ? '1 conversación nueva o actualizada' : `${count} conversaciones nuevas o actualizadas`;
}
setInterval(() => {
  if (!document.hidden && !$('#dialog').open) void refreshBoard().catch(() => {});
},15000);

if ('BroadcastChannel' in window) {
  const simulationUpdates = new BroadcastChannel('suelo-crm-simulation');
  simulationUpdates.addEventListener('message', () => {
    if (!session?.demo || session.role === 'analyst' || $('#dialog').open || boardDrag || boardSaving) return;
    void refreshRoute().catch(() => {});
  });
}

const actions = {
  'reset-filters': () => {
    listState().filters = {};
    $('#view').innerHTML = renderList();
    $('#filter-text').focus();
  },
  'sort-grid': (id) => {
    const preferences = listState();
    preferences.direction = preferences.sort === id && preferences.direction === 'ascending' ? 'descending' : 'ascending';
    preferences.sort = id;
    updateResults({selector:`[data-action="sort-grid"][data-id="${id}"]`});
  },
  'apply-board-updates': () => updateResults(),
  'panel-back': () => {
    const previous = panelStack.pop();
    if (!previous) return;
    panelCurrent = undefined;
    pendingEntry = previous;
    return runAction(previous.action, previous.id);
  },
  'refresh-inbox': async () => {
    await refreshBoard(true);
    if (view === 'mensajes') notify('Conversaciones actualizadas.');
  },
  'close': () => $('#dialog').close(),
  'booking-link': (id) => {
    const visit = find('visits',id);
    const advisors = data.advisors.filter((owner) => (!visit.owner || owner === visit.owner)
      && (session.role === 'admin' || owner === session.operator));
    if (!advisors.length) return notify('Solo el asesor asignado o un administrador puede compartir esta visita.',true);
    dialog('Enlace de reserva',`<form id="edit-form" class="stack">
      <p class="muted">Comparte el enlace solo con el cliente. Generar otro enlace revoca el anterior.</p>
      ${control('owner','Asesor',visit.owner ?? session.operator,{items:advisorItems(advisors),required:true})}
      <div class="actions"><button class="button primary">Generar enlace</button></div><p class="feedback" role="alert"></p></form>`);
    $('#edit-form').runAction = async () => {
      const owner = new FormData($('#edit-form')).get('owner');
      const result = await api('/api/agenda/link',{visitId:id,owner});
      await load(); render();
      dialog('Compartir enlace',`${control('booking-url','Enlace privado',result.url,{max:500,full:true})}
        <div class="actions"><button class="button secondary" type="button" data-action="copy-link">Copiar enlace</button></div>
        <p id="copy-result" class="muted" role="status">Vence el ${e(timeLabel(result.expiresAt))}.</p>`);
      $('#dialog [name=booking-url]').readOnly = true;
    };
  },
  'copy-link': async () => {
    const field = $('#dialog [name=booking-url]');
    try { await navigator.clipboard.writeText(field.value); $('#copy-result').textContent='Enlace copiado.'; }
    catch { field.select(); $('#copy-result').textContent='Copia el enlace seleccionado.'; }
  },
  'revoke-link': (id) => confirmAction('Revocar enlace','El cliente necesitará un enlace nuevo para gestionar la reserva.',
    undefined,undefined,undefined,async () => {
      await api('/api/agenda/link',{visitId:id,revoke:true});
      await load(); render(); visitDetail(id); notify('Enlace revocado.');
    }),
  'social-detail': (id) => socialDetail(id),
  'older-social': (ref) => socialDetail(...ref.split(':')),
  'choose-stage': chooseStage,
  'move-stage': (ref) => moveStage(...ref.split(':')),
  'board-assign': (id) => moveStage(id,'pending',undefined,() => socialDetail(id)),
  'confirm-social': (id) => moveStage(id,'assigned',undefined,() => socialDetail(id)),
  'search-detail': searchDetail, 'case-detail': caseDetail, 'visit-detail': visitDetail, 'listing-detail': listingDetail,
  'open-intake': (id) => {
    const searchId = crypto.randomUUID();
    confirmAction('Registrar búsqueda','Asocia esta conversación a una búsqueda y colócala en la bandeja.',
      'intake.open',{ conversationId:id,searchId },() => searchDetail(searchId));
  },
  prepare: async (id) => {
    await api('/api/dispatch/prepare',{id});
    await load(); render();
    notify('Recordatorio preparado para revisión.');
  },
  'cancel-reminder': (id) => {
    const item = find('outbox',id);
    confirmAction('Retirar recordatorio','El recordatorio se retirará de la cola de envío.',
    undefined,undefined,undefined,async () => {
      await api('/api/dispatch/cancel',{id,version:item.version});
      await load(); render(); $('#dialog').close();
      notify('Recordatorio retirado.');
    });
  },
  'send-reminder': (id) => {
    const item = find('outbox',id);
    confirmAction('Enviar recordatorio por WhatsApp',`Visita del ${timeLabel(item.scheduledFor)}. Confirma el envío al contacto verificado de esta búsqueda.`,
      undefined,undefined,undefined,async () => {
        const { status } = await api('/api/dispatch/send',{id,version:item.version});
        await load(); render(); $('#dialog').close();
        notify(dispatchLabels[status],status !== 'accepted');
      });
  },
  'contact-search': (id) => showForm('search',undefined,id),
  'queue': (id) => confirmAction('Enviar a la bandeja','El caso quedará disponible para asignación.','case.transition',
    { searchId:id,expectedVersion:0,status:'queued' },() => searchDetail(id)),
  activity: (id) => confirmAction('Registrar actividad','El seguimiento por inactividad se recalculará.',
    'activity.record',{ searchId:id },() => searchDetail(id)),
  resolve: (id) => caseChange(id,'resolved'),
  requeue: (id) => caseChange(id,'queued'),
  'cancel-visit': (id) => {
    const item = find('visits',id);
    confirmAction('Cancelar visita','Se retirarán los recordatorios pendientes al evaluar.','visit.transition',
      { ...visitBase(item),status:'cancelled' },() => visitDetail(id));
  },
  simulate: async () => { preview = await api('/api/automation/evaluate',{persist:false}); if (view === 'automatizaciones') render(); },
  evaluate: async () => {
    const result = await api('/api/automation/evaluate',{persist:true});
    preview = undefined;
    await load(); render();
    notify(result.changed ? `Reglas aplicadas: ${result.changed} ${result.changed === 1 ? 'cambio registrado' : 'cambios registrados'}.` : 'Reglas aplicadas: no hubo cambios.');
  },
  'clear-preview': () => { preview = undefined; render(); },
  'show-presets': async () => {
    const panel = $('#conversation-presets');
    if (!panel) return;
    panel.hidden = false;
    panel.innerHTML = presetsView();
    if (!presets) {
      try { presets = await api('/api/presets'); }
      catch (error) {
        if (error.status === 401) throw error;
        panel.textContent = message(error);
        return;
      }
      panel.innerHTML = presetsView();
    }
    panel.insertAdjacentHTML('afterbegin','<p class="feedback" data-preset-feedback role="status" hidden></p>');
  },
  'copy-preset': async (id) => {
    const preset = presets[Number(id)];
    const feedback = $('[data-preset-feedback]');
    try {
      await navigator.clipboard.writeText(preset.text);
      if (feedback) {
        feedback.hidden = false;
        feedback.textContent = 'Respuesta copiada.';
      } else notify('Respuesta copiada.');
    } catch {
      if (!feedback) return dialog('Copiar respuesta',control('preset','Texto',preset.text,{type:'textarea',max:1000,full:true}));
      feedback.hidden = false;
      feedback.innerHTML = control('preset','Copia el texto seleccionado',preset.text,{type:'textarea',max:1000,full:true});
      feedback.querySelector('textarea').select();
    }
  },
  'report-range': (key) => {
    const [,,since,until] = quickRanges().find(([id]) => id === key);
    return loadReport({ since, until });
  },
  'download-report': () => {
    const csv = ['Indicador,Total', ...funnelSteps.filter(([key]) => report.funnel?.[key] !== undefined).map(([key,label]) => `${label},${report.funnel[key]}`),
      ...metrics.map(([key,label]) => `${label},${report[key]}`)].join('\r\n');
    const blob = URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = blob;
    link.download = `suelo-crm-${reportRange.since}-a-${reportRange.until}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(blob),1000);
  }
};
function caseChange(id,status) {
  const item = find('cases',id);
  const thread = boardThreads().find((entry) => !entry.simulation && entry.caseId === id);
  if (thread) return moveStage(thread.id,status,undefined,() => caseDetail(id));
  confirmAction(status === 'resolved' ? 'Resolver caso' : 'Volver a la cola','Confirma el cambio de estado.','case.transition',
    { searchId:item.searchId,expectedVersion:item.version ?? 0,status },() => caseDetail(id));
}

async function runAction(action, id) {
  if (Object.hasOwn(actions,action)) await actions[action](id);
  else if (action.endsWith('-form')) showForm(action.slice(0,-5),id);
}

const transient = new Set(['close','panel-back','sort-grid','reset-filters','apply-board-updates','refresh-inbox','copy-link','copy-preset','show-presets','download-report','move-stage','report-range','simulate','evaluate','clear-preview']);
document.addEventListener('click',safely(async (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const { action,id } = el.dataset;
  el.closest('details.more-actions')?.removeAttribute('open');
  if (!transient.has(action)) pendingEntry = { action, id };
  try { await runAction(action, id); }
  finally { if (pendingEntry?.action === action) pendingEntry = undefined; }
}));

// Errores junto al campo que los causa.
const fieldOf = {
  invalid_budget:'budgetMax', incompatible_period:'period', invalid_phone:'phone', invalid_email:'email',
  expired_listing_verification:'verifiedUntil', attribution_evidence_required:'sourceRef', unknown_source_with_reference:'source',
  invalid_schedule:'scheduledFor', visit_evidence_required:'outcomeAt', unknown_advisor:'owner', slot_unavailable:'scheduledFor',
  invalid_currency:'currency', invalid_availability:'durationMinutes', invalid_weekdays:'day1', invalid_amount:'budgetMax'
};
function clearFieldErrors(form) {
  form.querySelectorAll('.field-error').forEach((node) => node.remove());
  form.querySelectorAll('[aria-invalid]').forEach((node) => node.removeAttribute('aria-invalid'));
}
function showFieldError(form, field, text) {
  const label = field && form.querySelector(`[data-field="${CSS.escape(field)}"]`);
  if (!label) return false;
  const input = label.querySelector('input,select,textarea');
  const note = document.createElement('small');
  note.className = 'field-error';
  note.id = 'error-' + field;
  note.textContent = text;
  label.append(note);
  input?.setAttribute('aria-invalid','true');
  input?.setAttribute('aria-errormessage', note.id);
  input?.focus();
  return true;
}

// Compra usa período Total; alquiler, Mensual por defecto.
document.addEventListener('change',(event) => {
  if (event.target.name !== 'operation' || !event.target.form) return;
  const period = event.target.form.querySelector('[name=period]');
  if (!period) return;
  if (event.target.value === 'compra') period.value = 'total';
  else if (event.target.value === 'alquiler' && ['','total'].includes(period.value)) period.value = 'mes';
});

document.addEventListener('submit',async (event) => {
  const form = event.target;
  if (!['login-form','edit-form','report-form'].includes(form.id)) return;
  event.preventDefault();
  const submit = form.querySelector('button:not([type=button])');
  if (submit.disabled) return;
  submit.disabled = true;
  const fields = new FormData(form);
  const feedback = form.querySelector('.feedback');
  if (feedback) feedback.textContent = '';
  clearFieldErrors(form);
  try {
    if (form.id === 'login-form') {
      await api('/api/login',{ token: fields.get('token'), ...(cloudDemo ? { email: fields.get('email') } : {}) });
      form.reset();
      await refreshRoute();
    } else if (form.id === 'edit-form') {
      if (form.runAction) await form.runAction();
      else await save(dialogAction(form),form.afterSave);
    } else {
      await loadReport({since:fields.get('since'),until:fields.get('until')});
    }
  } catch (error) {
    if (error.message === 'version_conflict') {
      try { await load(); render(); } catch { /* conservar el formulario para recuperar los cambios */ }
    }
    const field = error instanceof FieldError ? error.field : fieldOf[error.message];
    if (!showFieldError(form, field, message(error))) {
      if (feedback) feedback.textContent = message(error);
      else notify(message(error),true);
    }
    if (error.status === 401 && form.id !== 'login-form') loginMode();
  } finally { submit.disabled = false; }
});

$('#view').addEventListener('input',(event) => {
  const { filter,column } = event.target.dataset;
  if (filter && lists[view]) {
    listState().filters[filter] = event.target.value;
    updateResults();
  } else if (column && lists[view]) {
    listState().columns.set(column,event.target.checked);
    updateResults({selector:`[data-column="${column}"]`});
  }
});
$('#menu').addEventListener('click',() => {
  $('#menu').setAttribute('aria-expanded',String($('#sidebar').classList.toggle('open')));
});
$('#logout').addEventListener('click',safely(async () => { await api('/api/logout',{}); loginMode(); }));
// Si se cierra la sesión en otra pestaña, esta vuelve al acceso.
window.addEventListener('storage',(event) => {
  if (cloudDemo && event.key === 'suelo-crm-supabase-session' && !event.newValue && session) loginMode();
});

async function loadPresets() {
  if (view === 'respuestas' && !presets) {
    presets = await api('/api/presets');
    if (view === 'respuestas') render();
  }
}

async function refreshRoute() {
  await load();
  if (session.demo && session.role !== 'analyst' && new URLSearchParams(location.search).get('next') === 'pilot') {
    location.replace(pilotPage);
    return;
  }
  render();
  await loadPresets();
  if (view === 'reportes' && !report) await loadReport();
}

// Al cambiar de sección se muestra el registro en memoria y se revisa en segundo plano si cambió.
async function revalidate() {
  if (!data || session.role === 'analyst' || Date.now() - loadedAt < 10000) return;
  const previous = data;
  const snapshot = await fetchSnapshot(data.head);
  if (!snapshot) loadedAt = Date.now();
  if (!snapshot || previous !== data || boardDrag || boardSaving || $('#dialog').open) return;
  useSnapshot(snapshot);
  const editing = $('#view').contains(document.activeElement) && document.activeElement.matches('input,select,textarea');
  if (lists[view] && $('#results')) updateResults();
  else if (!editing) render();
}

window.addEventListener('hashchange',safely(async () => {
  $('#sidebar').classList.remove('open');
  $('#menu').setAttribute('aria-expanded','false');
  if (!data) return;
  if ($('#dialog').open) $('#dialog').close();
  notify('');
  render();
  window.scrollTo(0,0);
  $('#main').focus({preventScroll:true});
  await loadPresets();
  if (view === 'reportes' && !report) await loadReport();
  await revalidate();
}));
try { await refreshRoute(); }
catch (error) {
  loginMode();
  if (error.status !== 401) $('#login-form .feedback').textContent = message(error);
}
