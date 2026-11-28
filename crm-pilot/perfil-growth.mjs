import { normalizeText, parseBudget, parsePropertyFeatures } from './entrada-conversacion.mjs';

export const REFINEMENTS = [
  ['plazo', 'Plazo', '¿Cuándo te gustaría comprar o mudarte? Puedes indicar «este mes», «en 3 meses» o una fecha.'],
  ['zonasAlternativas', 'Zonas alternativas', '¿Qué otras zonas considerarías? Puedes indicar hasta tres, separadas por comas.'],
  ['topeFlexible', 'Presupuesto flexible', '¿Hasta qué monto podrías considerar como alternativa? Incluye moneda y, si alquilas, el período.'],
  ['uso', 'Uso del inmueble', '¿Lo buscas para vivienda propia, inversión, negocio u otro uso?'],
  ['superficieMinima', 'Superficie mínima', '¿Cuál es la superficie mínima que necesitas en metros cuadrados?']
];

export const ALERTS_VERSION = 'avisos-inmuebles-v1';
export const ALERTS_SCOPE = 'listing_alerts';
export const ALERTS_TEXT = '¿Quieres recibir por este mismo chat avisos de inmuebles vigentes que coincidan con esta búsqueda? Puedes dejar de recibirlos cuando quieras.';
export const REJECTION_REASONS = [
  ['precio', 'Precio'], ['zona', 'Zona'], ['distribucion', 'Tamaño o distribución'],
  ['requisitos', 'Falta un requisito'], ['plazo', 'Plazo'], ['otro', 'Otro motivo']
];

export function searchProfile(request) {
  const values = request.values;
  const zone = normalizeText(values.zona) || null;
  const budget = parseBudget(values.presupuesto, request.operation);
  const flexible = parseBudget(values.topeFlexible, request.operation);
  return {
    zone,
    alternativeZones: normalizeText(values.zonasAlternativas).split(' y ').filter((alternative) => alternative && alternative !== zone),
    propertyType: normalizeText(values.tipo) || null,
    budget,
    flexibleBudget: flexible?.max && budget?.max && flexible.currency === budget.currency
      && flexible.period === budget.period && flexible.max >= budget.max ? flexible : null,
    timeline: values.plazo ? normalizeText(values.plazo) : null,
    intendedUse: values.uso ?? null,
    minAreaM2: values.superficieMinima ?? null,
    required: parsePropertyFeatures(values.requisitos),
    preferred: parsePropertyFeatures(values.preferencias)
  };
}

export function recordActivity(request, type, at, details = {}) {
  const activity = request.activity ??= [];
  const last = activity.at(-1);
  const { listingId, caseId, reason, revision } = details;
  if (type === 'opcion_preparada' && activity.some((event) =>
    event.type === type && event.listingId === listingId && event.revision === revision)) return;
  if (last?.type === type && last.listingId === listingId && last.caseId === caseId && last.reason === reason && last.revision === revision) return;
  activity.push({ type, at, ...details });
}

export function recordPermission(state, searchId, status, at, evidence, channel) {
  const history = state.profile.contactPermissions ??= [];
  const last = [...history].reverse().find((event) => event.channel === channel
    && (searchId === null || event.searchId === searchId || event.searchId === null));
  if (last?.searchId === searchId && last.status === status) return;
  const source = typeof evidence === 'string' && /^[a-z0-9:_-]{1,100}$/i.test(evidence) ? evidence : null;
  history.push({ searchId, status, at, channel, scope: ALERTS_SCOPE, textVersion: ALERTS_VERSION, evidence: source });
}

export function currentPermission(state, searchId, channel) {
  return [...(state.profile.contactPermissions ?? [])].reverse().find((event) =>
    event.channel === channel && (event.searchId === searchId || event.searchId === null))?.status ?? null;
}

export function exportGrowthRows(states, channel = 'telegram') {
  const rows = { schemaVersion: 1, mode: 'test', contacts: [], requests: [], activity: [], contactPermissions: [] };
  for (const state of states) {
    const contactId = state.profile?.growthId;
    if (!contactId) continue;
    const requests = state.requests ?? [];
    const offer = state.profile.appOffer;
    rows.contacts.push({ contactId, channel, roles: [...new Set(requests.map(({ role }) => role))],
      appOffer: offer ? { status: offer.status, offeredAt: offer.offeredAt, answeredAt: offer.answeredAt } : null });
    for (const request of requests) {
      const { zona, tipo, asesor, gestion, organizacion } = request.values;
      const confirmedFields = request.confirmedAt && request.role !== 'comprador'
        ? { zona, tipo, asesor, gestion, organizacion } : null;
      rows.requests.push({ contactId, requestId: request.id, role: request.role, operation: request.operation,
        status: request.status, createdAt: request.createdAt, confirmedAt: request.confirmedAt ?? null,
        revision: request.revision ?? null, criteria: request.criteria ?? confirmedFields, origin: 'unknown',
        onBehalfOfClient: request.onBehalfOfClient ?? false });
      for (const event of request.activity ?? []) rows.activity.push({ contactId, requestId: request.id, ...event });
    }
    for (const event of state.profile.contactPermissions ?? []) {
      const { evidence, ...rest } = event;
      rows.contactPermissions.push({ contactId, channel, ...rest, hasEvidence: Boolean(evidence) });
    }
  }
  return rows;
}
