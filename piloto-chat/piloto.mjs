import { converse, resumeAfterHandoff } from '../crm-pilot/conversacion-suelo.mjs';
import { inspectListingMessage } from '../crm-pilot/entrada-conversacion.mjs';
import { currentPermission } from '../crm-pilot/perfil-growth.mjs';
import { listingById, listingPrice, searchForChannel, socialReply } from './canales.mjs';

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
const archived = [];
const clock = new Intl.DateTimeFormat('es-VE', { hour: 'numeric', minute: '2-digit' });
let channel = 'app';
const session = () => sessions.get(channel);
const board = get('crm-board');
const stages = [['new', 'Nuevas'], ['conversation', 'En conversación'], ['queued', 'En cola'], ['resolved', 'Resueltas']];

function crmEntry(mode, current) {
  const received = current.messages.filter(([, author, topic]) => author === 'Tú' || topic === 'handoff');
  if (!received.length) return null;
  const { state, simulatedCase } = current;
  const request = activeRequest(state) ?? state.requests?.at(-1);
  const summary = request?.values;
  const label = summary?.fichaReferencia ?? state.reference ?? [summary?.tipo, summary?.zona].filter(Boolean).join(' en ');
  const stage = simulatedCase ? 'queued' : current.resolved ? 'resolved' : state.step && state.step !== 'menu' || state.availability
    ? 'conversation' : 'new';
  return { mode, stage, received: received.length, label: label || 'Consulta de prueba',
    queue: simulatedCase?.queue, latest: current.messages.at(-1)?.[3], messages: current.messages };
}

function viewCrmThread(entry) {
  get('crm-thread-title').textContent = channels[entry.mode].label + ' · ' + entry.label;
  get('crm-resume').hidden = Boolean(entry.archived);
  get('crm-resume').onclick = () => {
    board.close();
    activate(entry.mode);
    get('tab-' + entry.mode).focus();
  };
  const list = get('crm-messages');
  list.replaceChildren();
  for (const [text, author, , time] of entry.messages) {
    const item = document.createElement('li');
    const meta = document.createElement('strong');
    meta.textContent = author + (time ? ' · ' + clock.format(time) : '');
    const body = document.createElement('p');
    body.textContent = text;
    item.append(meta, body);
    list.append(item);
  }
  get('crm-thread').hidden = false;
  get('crm-thread').scrollIntoView({ block: 'nearest' });
}

function openCrm() {
  const entries = [...sessions].map(([mode, current]) => crmEntry(mode, current)).filter(Boolean).concat(archived)
    .sort((a, b) => b.latest - a.latest);
  get('crm-empty').hidden = Boolean(entries.length);
  get('crm-thread').hidden = true;
  const columns = get('crm-columns');
  columns.replaceChildren();
  for (const [stage, label] of stages) {
    const lane = document.createElement('section');
    lane.className = 'crm-lane';
    const cards = entries.filter((entry) => entry.stage === stage);
    const title = document.createElement('h3');
    title.textContent = label + ' · ' + cards.length;
    lane.append(title);
    for (const entry of cards) {
      const card = document.createElement('article');
      const details = document.createElement('small');
      details.textContent = channels[entry.mode].label + ' · ' + clock.format(entry.latest);
      const name = document.createElement('h4');
      name.textContent = entry.label;
      const summary = document.createElement('p');
      summary.textContent = entry.queue ?? (entry.received + (entry.received === 1 ? ' interacción' : ' interacciones'));
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Ver conversación';
      button.setAttribute('aria-label', 'Ver conversación: ' + channels[entry.mode].label + ' · ' + entry.label);
      button.addEventListener('click', () => viewCrmThread(entry));
      card.append(details, name, summary, button);
      lane.append(card);
    }
    columns.append(lane);
  }
  board.showModal();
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
  const ids = request?.resultListingIds ?? (preview ? [preview] : []);
  const listings = ids.map(listingById).filter(Boolean);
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
  input.disabled = paused;
  get('send').disabled = paused;
  const exampleButtons = get('examples').querySelectorAll('button');
  for (const example of exampleButtons) example.disabled = channel === 'social' ? false : state.step !== 'menu';
  renderProperties();
  renderSummary();
}

function turn(event, display) {
  const current = session();
  const result = channel === 'social' ? socialReply(current.state, event)
    : converse(current.state, { ...event, channel, evidence: 'web-piloto:' + channel + ':' + ++current.eventNumber }, {
      offerApp: channel === 'whatsapp',
      searchListings: (request) => searchForChannel(channel, request)
    });
  current.state = result.state;
  current.reply = result.message;
  if (result.handoff) current.simulatedCase = result.handoff;
  if (display) {
    current.resolved = false;
    const inspected = event.text && inspectListingMessage(event.text);
    remember(inspected && !inspected.clean ? 'Mensaje omitido de la vista de prueba.' : display, 'Tú');
    if (channel !== 'social') current.preview = undefined;
  }
  if (result.message) remember(result.message.text, 'Asistente de Suelo');
  renderReply(result.message);
  renderState();
  if (display) (result.handoff ? get('close-case') : input).focus({ preventScroll: true });
}

function reset() {
  const previous = session();
  const entry = previous && crmEntry(channel, previous);
  if (entry) {
    archived.unshift({ ...entry, archived: true });
    if (archived.length > 12) archived.pop();
  }
  sessions.set(channel, { messages: [], eventNumber: 0, draft: '', startedAt: new Date() });
  input.value = '';
  mountTranscript();
  turn({ text: '/start' });
}

function activate(next) {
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
  if (!session()) return reset();
  input.value = session().draft;
  mountTranscript();
  for (const message of session().messages) addBubble(...message);
  renderReply(session().reply);
  renderState();
}

function switchFromSocial(action) {
  const { reference, search, availability } = session().state;
  const target = action === 'demo:app' ? 'app' : 'whatsapp';
  activate(target);
  if (reference) {
    remember('Referencia desde RRSS · ' + reference, 'Suelo', 'handoff');
    if (availability === 'Disponible en la demo' && session().state.step === 'menu') {
      session().preview = reference.toLowerCase();
      renderProperties();
    }
    if (target === 'whatsapp' && session().state.step === 'menu') input.value = '¿Sigue disponible la ficha ' + reference + '?';
  } else if (search && session().state.step === 'menu') input.value = search;
  if (input.disabled) get('tab-' + target).focus();
  else input.focus();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  turn({ text }, text);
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
get('close-case').addEventListener('click', () => {
  const current = session();
  if (!current.simulatedCase) return;
  current.state = resumeAfterHandoff(current.state, current.simulatedCase.id);
  current.simulatedCase = undefined;
  current.resolved = true;
  turn({ text: '/start' });
  input.focus({ preventScroll: true });
});
get('reset').addEventListener('click', reset);
get('open-crm').addEventListener('click', openCrm);

if (typeof globalThis.crypto?.randomUUID === 'function') {
  get('reset').disabled = false;
  get('open-crm').disabled = false;
  activate(channel);
} else {
  get('status').textContent = 'Abre el enlace HTTPS de la demo para iniciar la prueba.';
  for (const tab of tabs) tab.disabled = true;
}
