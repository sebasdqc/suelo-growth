import { converse, resumeAfterHandoff } from '../crm-pilot/conversacion-suelo.mjs';
import { searchDemoListings } from '../crm-pilot/catalogo-demo.mjs';
import { inspectListingMessage } from '../crm-pilot/entrada-conversacion.mjs';
import { currentPermission } from '../crm-pilot/perfil-growth.mjs';

const get = (id) => document.getElementById(id);
const transcript = get('transcript');
const choices = get('choices');
const form = get('composer');
const input = get('message');
const examples = [...get('examples').querySelectorAll('button')];

const fields = {
  zona: 'Zona', tipo: 'Tipo de inmueble', presupuesto: 'Presupuesto',
  requisitos: 'Requisitos', preferencias: 'Preferencias', asesor: 'Asesor',
  gestion: 'Gestión', organizacion: 'Organización', fichaReferencia: 'Ficha',
  horarioPreferido: 'Horario propuesto', plazo: 'Plazo', uso: 'Uso',
  superficieMinima: 'Superficie mínima', zonasAlternativas: 'Zonas alternativas',
  topeFlexible: 'Presupuesto flexible'
};
const permissionLabels = { granted: 'Permiso otorgado', declined: 'Permiso rechazado', revoked: 'Permiso retirado' };
const optionLabels = {
  opcion_preparada: 'Mostrada en la demo', interes_expresado: 'Le interesa',
  opcion_descartada: 'Descartada', visita_solicitada: 'Visita solicitada'
};
const channel = 'web-piloto';
let state;
let simulatedCase;
let eventNumber = 0;

function bubble(text, isUser = false) {
  const paragraph = document.createElement('p');
  paragraph.className = isUser ? 'bubble user' : 'bubble';
  paragraph.setAttribute('aria-label', isUser ? 'Tú' : 'Asistente de Suelo');
  paragraph.textContent = text;
  transcript.append(paragraph);
  transcript.scrollTop = transcript.scrollHeight;
}

function renderReply(message) {
  choices.replaceChildren();
  if (!message) return;
  bubble(message.text);
  for (const [action, label] of message.choices) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => turn({ action }, label));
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

function renderSummary() {
  const request = state.requests.find(({ id }) => id === state.activeId) ?? state.requests.at(-1);
  const summary = get('summary');
  summary.replaceChildren();
  summary.hidden = !request;
  get('summary-status').textContent = request
    ? { draft: 'En captura', confirmed: 'Confirmada', waiting_for_team: 'En atención del equipo', closed: 'Cerrada' }[request.status] ?? 'En captura'
    : 'Aún no hay una consulta.';
  if (!request) return;

  const entries = Object.entries(fields)
    .filter(([field]) => request.values[field] != null)
    .map(([field, label]) => [label, request.values[field]]);
  const permission = currentPermission(state, request.id, channel);
  if (request.role === 'comprador') entries.push(['Avisos', permissionLabels[permission] ?? 'Sin decisión']);
  const outcomes = new Map();
  for (const event of request.activity ?? []) {
    if (event.listingId && optionLabels[event.type]) outcomes.set(event.listingId, optionLabels[event.type]);
  }
  for (const entry of outcomes) entries.push(entry);
  for (const [label, value] of entries) {
    const name = document.createElement('dt');
    const detail = document.createElement('dd');
    name.textContent = label;
    detail.textContent = value;
    summary.append(name, detail);
  }
}

function renderState() {
  const paused = state.step === 'human';
  get('status').textContent = paused ? 'En atención del equipo' : 'Entorno de prueba';
  get('team').hidden = !paused;
  get('team-context').textContent = paused
    ? `Cola de ${simulatedCase.queue}. Puedes cerrar el caso aquí para probar la reanudación.` : '';
  input.disabled = paused;
  get('send').disabled = paused;
  for (const example of examples) example.disabled = state.step !== 'menu';
  renderSummary();
}

function turn(event, display) {
  const result = converse(state, { ...event, channel, evidence: `web-piloto:turno:${++eventNumber}` }, {
    searchListings: searchDemoListings
  });
  state = result.state;
  if (result.handoff) simulatedCase = result.handoff;
  if (display) {
    const inspected = event.text && inspectListingMessage(event.text);
    bubble(inspected && !inspected.clean ? 'Mensaje omitido de la vista de prueba.' : display, true);
  }
  renderReply(result.message);
  renderState();
  if (display) (result.handoff ? get('close-case') : input).focus({ preventScroll: true });
}

function reset() {
  state = undefined;
  simulatedCase = undefined;
  eventNumber = 0;
  input.value = '';
  transcript.replaceChildren();
  turn({ text: '/start' });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  turn({ text }, text);
});

for (const example of examples) {
  example.addEventListener('click', () => {
    input.value = example.dataset.example;
    input.focus();
  });
}

get('close-case').addEventListener('click', () => {
  if (!simulatedCase) return;
  state = resumeAfterHandoff(state, simulatedCase.id);
  simulatedCase = undefined;
  turn({ text: '/start' });
  input.focus({ preventScroll: true });
});
get('reset').addEventListener('click', reset);

if (typeof globalThis.crypto?.randomUUID === 'function') {
  get('reset').disabled = false;
  reset();
} else {
  get('status').textContent = 'Abre el enlace HTTPS de la demo para iniciar la prueba.';
}
