import { crmPage, crmRequest } from '../crm-pilot/pilot-api.mjs';
import { inspectListingMessage } from '../crm-pilot/entrada-conversacion.mjs';
import { currentPermission } from '../crm-pilot/perfil-growth.mjs';
import { listingPrice } from '../crm-pilot/canales-piloto.mjs';

const get = (id) => document.getElementById(id);
const transcript = get('transcript');
const choices = get('choices');
const form = get('composer');
const input = get('message');
const tabs = [...document.querySelectorAll('[role="tab"]')];
const channels = {
  app: {
    label: 'In App', heading: 'Asistente de Suelo', guide: 'Dentro de Suelo',
    detail: 'Afina tus criterios y compara las fichas con el contexto de tu búsqueda.',
    examples: [
      ['Comparar opciones en Chacao', 'Quiero comprar un apartamento en Chacao hasta 150 mil dólares con dos habitaciones y terraza si se puede'],
      ['Alquilar · Mascotas y estacionamiento', 'Busco alquilar un apartamento en Chacao hasta 650 dólares al mes con gato y estacionamiento si se puede'],
      ['Publicar mi inmueble', 'Quiero publicar mi apartamento en Valencia'],
      ['Incorporar mi cartera', 'Soy agente y quiero publicar mi cartera']
    ]
  },
  whatsapp: {
    label: 'WhatsApp', heading: 'Suelo', subtitle: 'Atención inmobiliaria · Demo', guide: 'De la consulta a la visita',
    detail: 'Completa lo indispensable, abre fichas en suelo.casa o pide ayuda a un asesor.',
    examples: [
      ['Comprar · Presupuesto abreviado', 'Quiero comprar un apartamento en Chacao hasta 150 mil'],
      ['Alquilar · Período por confirmar', 'Busco alquilar un apartamento en Chacao hasta 650 dólares'],
      ['Publicar un inmueble', 'Quiero publicar mi apartamento en Valencia'],
      ['Incorporar mi cartera', 'Soy agente y quiero publicar mi cartera']
    ]
  },
  social: {
    label: 'Instagram DM', heading: '@suelo.casa', subtitle: 'Suelo · Conversación de prueba', guide: 'Instagram y TikTok',
    detail: 'Consulta disponibilidad y prueba cómo seguir en la app o por WhatsApp.',
    examples: [
      ['Comprobar disponibilidad', '¿Sigue disponible la ficha DEMO-01?'],
      ['Probar una ficha sin confirmar', '¿Sigue disponible la ficha DEMO-99?'],
      ['Buscar en Chacao', 'Busco comprar un apartamento en Chacao'],
      ['Consultar como agente', 'Soy agente y quiero incorporar mi cartera']
    ]
  }
};
const fields = {
  zona: 'Zona', tipo: 'Tipo de inmueble', presupuesto: 'Presupuesto',
  requisitos: 'Requisitos', preferencias: 'Preferencias', asesor: 'Asesor',
  gestion: 'Gestión', organizacion: 'Organización', fichaReferencia: 'Ficha',
  horarioPreferido: 'Horario propuesto', superficieMinima: 'Superficie mínima',
  zonasAlternativas: 'Zonas alternativas', uso: 'Uso', plazo: 'Plazo',
  topeFlexible: 'Presupuesto flexible'
};
const permissionLabels = { granted: 'Permiso otorgado', declined: 'Permiso rechazado', revoked: 'Permiso retirado' };
const optionLabels = {
  opcion_preparada: 'Mostrada en la demo', interes_expresado: 'Le interesa',
  opcion_descartada: 'Descartada', visita_solicitada: 'Visita solicitada'
};
const sessions = new Map();
const clock = new Intl.DateTimeFormat('es-VE', { hour: 'numeric', minute: '2-digit' });
const storageKey = 'suelo-piloto-sesiones';
let saved = {};
try { saved = JSON.parse(sessionStorage.getItem(storageKey) ?? '{}') ?? {}; }
catch { /* El piloto puede abrirse sin almacenamiento del navegador. */ }
let channel = 'app';
let busy = false;
const session = () => sessions.get(channel);

function saveNavigation() {
  const ids = Object.fromEntries(Object.keys(channels).flatMap((mode) => {
    const current = sessions.get(mode);
    const id = current ? (current.revision ? current.id : undefined) : saved.ids?.[mode];
    return id ? [[mode, id]] : [];
  }));
  saved = { channel, ids };
  try { sessionStorage.setItem(storageKey, JSON.stringify(saved)); }
  catch { /* Los mensajes ya están guardados en el CRM. */ }
}

async function api(path, payload) {
  const response = await crmRequest(path, payload);
  if (response.status === 401) {
    location.replace(crmPage + '?next=pilot');
    throw new Error('session_expired');
  }
  if (!response.ok) throw Object.assign(new Error('server_error'), { status: response.status });
  return response.json();
}

function mountTranscript() {
  transcript.replaceChildren();
  if (channel === 'social') transcript.append(get('social-profile').content.cloneNode(true));
  if (channel === 'app') return;
  const date = document.createElement('p');
  date.className = 'chat-date';
  date.textContent = channel === 'social' ? 'Hoy · ' + clock.format(session().startedAt) : 'Hoy';
  transcript.append(date);
}

function addBubble(text, author, topic, time) {
  const paragraph = document.createElement('p');
  paragraph.className = topic === 'handoff' ? 'bubble context' : author === 'Tú' ? 'bubble user' : 'bubble';
  paragraph.setAttribute('aria-label', author);
  paragraph.append(text);
  if (time && topic !== 'handoff' && channel === 'whatsapp') {
    const timestamp = document.createElement('time');
    timestamp.className = 'bubble-time';
    timestamp.dateTime = time.toISOString();
    timestamp.textContent = clock.format(time);
    paragraph.append(timestamp);
  }
  const preserveProfile = channel === 'social' && transcript.scrollTop === 0 && transcript.children.length <= 2;
  transcript.append(paragraph);
  if (!preserveProfile) transcript.scrollTop = transcript.scrollHeight;
}

function remember(text, author, topic) {
  const message = [text, author, topic, new Date()];
  session().messages.push(message);
  addBubble(...message);
}

function renderReply(message) {
  choices.replaceChildren();
  if (!message) return;
  const actions = message.choices.filter(([action]) => channel !== 'whatsapp' || action !== 'afinar');
  for (const [action, label] of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => action.startsWith('demo:') ? switchFromSocial(action) : turn({ action }, label));
    choices.append(button);
  }
  for (const { label, url } of message.links) {
    const link = document.createElement('a');
    link.textContent = label;
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    choices.append(link);
  }
}

function activeRequest(state) {
  return state?.requests?.find(({ id }) => id === state.activeId);
}

function recommend(listing, criteria) {
  const preferred = criteria?.preferred?.amenities ?? [];
  const matched = preferred.filter((feature) => listing.features.includes(feature));
  const missing = preferred.filter((feature) => !listing.features.includes(feature));
  const notes = [];
  notes.push(criteria?.zone === listing.zone ? 'Coincide con la zona principal.' : 'Está en una zona alternativa.');
  if (criteria?.budget?.max !== undefined) notes.push('Dentro del presupuesto confirmado.');
  if (matched.length) notes.push('Incluye ' + matched.join(', ').replaceAll('_', ' ') + '.');
  if (missing.length) notes.push('Preferencia por cubrir: ' + missing.join(', ').replaceAll('_', ' ') + '.');
  return notes.join(' ');
}

function renderProperties() {
  const container = get('properties');
  const { state, preview } = session();
  const request = activeRequest(state);
  const listings = session().properties?.length ? session().properties : preview ? [preview] : [];
  container.hidden = !listings.length || channel === 'social';
  container.replaceChildren();
  if (container.hidden) return;
  for (const listing of listings) {
    const card = document.createElement('article');
    card.className = 'property';
    const title = document.createElement('h3');
    title.textContent = listing.type + ' en ' + listing.label;
    const detail = document.createElement('p');
    detail.textContent = listingPrice(listing) + ' · ' + listing.rooms + ' hab. · ' + listing.area + ' m²';
    const note = document.createElement('p');
    note.className = 'property-note';
    note.textContent = channel === 'app' && request?.criteria
      ? recommend(listing, request.criteria) : listing.id.toUpperCase() + ' · Ficha ficticia';
    card.append(title, detail, note);
    container.append(card);
  }
}

function renderSummary() {
  const { state } = session();
  const request = activeRequest(state) ?? state.requests?.at(-1);
  const summary = get('summary');
  const entries = [];
  summary.replaceChildren();
  get('summary-status').textContent = 'Aún no hay una consulta.';
  if (channel === 'social' && state.availability) {
    get('summary-status').textContent = state.availability;
    if (state.reference) entries.push(['Ficha', state.reference]);
  }
  if (request) {
    get('summary-status').textContent = {
      draft: 'En captura', confirmed: 'Confirmada', waiting_for_team: 'En atención del equipo', closed: 'Cerrada'
    }[request.status];
    for (const [field, label] of Object.entries(fields)) {
      if (request.values[field] != null) entries.push([label, request.values[field]]);
    }
    if (request.role === 'comprador') {
      const permission = currentPermission(state, request.id, channel);
      entries.push(['Avisos', permissionLabels[permission] ?? 'Sin decisión']);
    }
    const outcomes = new Map();
    for (const event of request.activity ?? []) {
      if (event.listingId && optionLabels[event.type]) outcomes.set(event.listingId, optionLabels[event.type]);
    }
    entries.push(...outcomes);
  }
  summary.hidden = !entries.length;
  for (const [label, value] of entries) {
    const name = document.createElement('dt');
    const detail = document.createElement('dd');
    name.textContent = label;
    detail.textContent = value;
    summary.append(name, detail);
  }
}

function renderState() {
  const { state, simulatedCase } = session();
  const paused = state.step === 'human';
  get('status').textContent = paused ? 'En atención del equipo' : channels[channel].subtitle ?? 'Entorno de prueba';
  get('team').hidden = !paused;
  get('team-context').textContent = paused ? 'Cola de ' + simulatedCase.queue + '. Cierra el caso para retomar el chat.' : '';
  input.disabled = paused || busy || Boolean(session().pending);
  get('send').disabled = input.disabled;
  get('close-case').disabled = busy || Boolean(session().pending);
  get('reset').disabled = busy;
  get('open-crm').disabled = busy;
  get('retry-crm').hidden = busy || !session().pending;
  for (const tab of tabs) tab.disabled = busy;
  for (const choice of choices.querySelectorAll('button')) choice.disabled = busy || Boolean(session().pending);
  const exampleButtons = get('examples').querySelectorAll('button');
  for (const example of exampleButtons) example.disabled = input.disabled || (channel !== 'social' && state.step !== 'menu');
  renderProperties();
  renderSummary();
}

async function turn(event, display) {
  if (busy) return false;
  const current = session();
  current.pending ??= { payload: { id: current.id, revision: current.revision, mode: channel,
    turnId: crypto.randomUUID(), ...event }, display };
  const turn = current.pending;
  busy = true;
  get('crm-feedback').hidden = true;
  renderState();
  try {
    const result = await api('/api/simulation/turn', turn.payload);
    current.pending = undefined;
    current.revision = result.revision;
    saveNavigation();
    current.state = result.state;
    current.reply = result.message;
    current.simulatedCase = result.case;
    current.properties = result.properties;
    if (turn.display) {
      const inspected = turn.payload.text && inspectListingMessage(turn.payload.text);
      remember(inspected && !inspected.clean ? 'Mensaje omitido de la vista de prueba.' : turn.display, 'Tú');
      if (turn.payload.text) input.value = '';
      current.preview = undefined;
    }
    if (result.transfer?.reference) {
      remember('Referencia desde RRSS · ' + result.transfer.reference, 'Suelo', 'handoff');
      current.preview = result.transfer.listing;
      if (channel === 'whatsapp' && current.state.step === 'menu') {
        input.value = '¿Sigue disponible la ficha ' + result.transfer.reference + '?';
      }
    } else if (result.transfer?.search && current.state.step === 'menu') input.value = result.transfer.search;
    if (result.message && (!turn.payload.from || turn.payload.revision === 0)) remember(result.message.text, 'Asistente de Suelo');
    renderReply(result.message);
    crmUpdates?.postMessage('turn');
    return true;
  } catch (error) {
    if (error.status && error.status < 500 && error.status !== 429) current.pending = undefined;
    get('crm-feedback').textContent = current.pending
      ? 'El CRM aún no confirmó el turno. Puedes reintentarlo.'
      : 'No se pudo guardar este turno. Puedes reiniciar la prueba.';
    get('crm-feedback').hidden = false;
    return false;
  } finally {
    busy = false;
    renderState();
    if (turn.display && !current.pending) (current.simulatedCase ? get('close-case') : input).focus({ preventScroll: true });
  }
}

function reset(event = {}) {
  if (busy) return;
  sessions.set(channel, { id: crypto.randomUUID(), revision: 0, messages: [], draft: '', state: {}, startedAt: new Date() });
  saveNavigation();
  input.value = '';
  mountTranscript();
  renderReply(null);
  return turn(event);
}

async function resume(mode, id = saved.ids?.[mode]) {
  if (!id) return;
  const result = await api('/api/simulation/conversation?id=' + encodeURIComponent(id));
  if (!Object.hasOwn(channels, result.mode) || (mode && result.mode !== mode)) return;
  const messages = result.messages.map(({ direction, at, text }) => {
    if (direction === 'inbound' && text.startsWith('Consulta desde RRSS')) {
      return [text.replace('Consulta desde RRSS', 'Referencia desde RRSS'), 'Suelo', 'handoff', new Date(at)];
    }
    return [text, direction === 'inbound' ? 'Tú' : 'Asistente de Suelo', undefined, new Date(at)];
  });
  const draft = result.mode === 'whatsapp' && result.transfer?.reference
    ? '¿Sigue disponible la ficha ' + result.transfer.reference + '?' : result.transfer?.search ?? '';
  sessions.set(result.mode, { id, revision: result.revision, messages, state: result.state, reply: result.message,
    simulatedCase: result.case, properties: result.properties, preview: result.transfer?.listing, draft,
    startedAt: messages[0]?.[3] ?? new Date() });
  return result.mode;
}

async function activate(next, event) {
  if (busy) return;
  if (session()) session().draft = input.value;
  channel = next;
  const config = channels[next];
  const panel = get('channel-panel');
  panel.dataset.channel = next;
  panel.setAttribute('aria-labelledby', 'tab-' + next);
  for (const tab of tabs) {
    const active = tab.dataset.channel === next;
    tab.tabIndex = active ? 0 : -1;
    tab.setAttribute('aria-selected', String(active));
  }
  get('channel-name').textContent = config.label;
  get('chat-heading').textContent = config.heading;
  get('guide-title').textContent = config.guide;
  get('guide-detail').textContent = config.detail;
  const examples = get('examples');
  examples.replaceChildren();
  for (const [label, text] of config.examples) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => { input.value = text; input.focus(); });
    examples.append(button);
  }
  if (!session() && saved.ids?.[next]) {
    busy = true;
    for (const tab of tabs) tab.disabled = true;
    get('open-crm').disabled = true;
    get('reset').disabled = true;
    get('status').textContent = 'Recuperando conversación…';
    choices.replaceChildren();
    try { await resume(next); }
    catch (error) {
      if (error.status !== 404) {
        get('crm-feedback').textContent = 'El CRM aún no confirmó la recuperación. Vuelve a seleccionar el canal para reintentar.';
        get('crm-feedback').hidden = false;
        input.disabled = true;
        get('send').disabled = true;
        for (const tab of tabs) tab.disabled = false;
        return;
      }
    } finally { busy = false; }
  }
  if (!session()) return reset(event);
  get('crm-feedback').hidden = true;
  saveNavigation();
  input.value = session().draft;
  mountTranscript();
  for (const message of session().messages) addBubble(...message);
  renderReply(session().reply);
  renderState();
  if (event) await turn(event);
}

async function switchFromSocial(action) {
  if (busy || session().pending) return;
  const target = action === 'demo:app' ? 'app' : 'whatsapp';
  await activate(target, { from: session().id });
  if (input.disabled) get('tab-' + target).focus();
  else input.focus();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  if (!session().pending) void turn({ text }, text);
});
for (const tab of tabs) {
  tab.addEventListener('click', () => activate(tab.dataset.channel));
  tab.addEventListener('keydown', (event) => {
    const index = tabs.indexOf(tab);
    const target = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length,
      Home: 0, End: tabs.length - 1
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    activate(tabs[target].dataset.channel);
    tabs[target].focus();
  });
}
get('close-case').addEventListener('click', () => { void turn({ close: true }); });
get('retry-crm').addEventListener('click', () => { if (session().pending) void turn({}); });
get('reset').addEventListener('click', () => { void reset(); });
get('open-crm').addEventListener('click', () => {
  const current = session();
  const destination = crmPage + (current?.revision > 1 ? '#mensajes?sim=' + encodeURIComponent(current.id) : '#mensajes');
  saveNavigation();
  location.assign(destination);
});
const crmUpdates = typeof BroadcastChannel === 'function' ? new BroadcastChannel('suelo-crm-simulation') : null;

try {
  const account = await api('/api/session');
  if (!account.demo || account.role === 'analyst') throw new Error('demo_only');
  get('open-crm').disabled = false;
  const linked = new URLSearchParams(location.search).get('retomar');
  const existing = Object.keys(channels).find((mode) => linked && saved.ids?.[mode] === linked);
  const restored = !existing && linked && /^[a-f0-9-]{36}$/.test(linked)
    ? await resume(undefined, linked).catch(() => undefined) : undefined;
  await activate(existing ?? restored ?? (Object.hasOwn(channels, saved.channel) ? saved.channel : channel));
} catch {
  get('status').textContent = 'Abre el CRM de prueba para iniciar sesión.';
  for (const tab of tabs) tab.disabled = true;
}
