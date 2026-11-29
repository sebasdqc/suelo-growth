import { demoListings } from './catalogo-demo.mjs';
import { agentIntent, criteriaFromText, inspectListingMessage, operationFromText, placeInSearch, SUGGESTED_ZONES, titleCase, unknownPlace, ZONES } from './entrada-conversacion.mjs';

export const pilotListings = [
  ...demoListings,
  { id: 'demo-app-01', label: 'Chacao', zone: 'chacao', type: 'apartamento', operation: 'compra',
    usd: 116000, rooms: 3, baths: 2, parking: 1, area: 106, features: ['estacionamiento', 'terraza'], pets: [] }
];

export const currency = new Intl.NumberFormat('es-VE', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
export const listingPrice = (listing) => currency.format(listing.usd) + (listing.operation === 'alquiler' ? ' al mes' : '');

const routes = [['demo:app', 'Ver In App'], ['demo:whatsapp', 'Seguir en WhatsApp']];
const menu = [['social:availability', 'Consultar una ficha'], ['social:search', 'Buscar un inmueble'],
  ['social:publish', 'Publicar'], ['social:agent', 'Soy agente']];
const searchNext = 'En la app puedes filtrar por zona y presupuesto y ver las opciones en el mapa. Si quieres ayuda para buscar, seguimos por WhatsApp con estos datos.';
const benefits = 'En la app puedes explorar el mapa, guardar favoritas y contactar al agente. Si prefieres, seguimos por WhatsApp.';

const zoneChoices = SUGGESTED_ZONES.map((zone) => [`social:zona:${zone}`, titleCase(zone)]);
const coverageText = `Por ejemplo, puedes buscar en ${SUGGESTED_ZONES.map(titleCase).join(', ')}.`;
const SEARCH_EXAMPLE = 'Cuéntame qué buscas en una frase, por ejemplo «apartamento en Chacao para comprar».';

// Texto natural que WhatsApp puede reutilizar como primer mensaje: el motor lo vuelve a leer sin repetir preguntas.
export function criteriaText(criteria) {
  if (!criteria) return null;
  const { operation, tipo, zona, outOfCoverage, presupuesto } = criteria;
  const place = zona ?? outOfCoverage;
  if (!tipo && !place && !presupuesto) return null;
  return [operation === 'alquiler' ? 'Busco alquilar' : operation === 'compra' ? 'Quiero comprar' : 'Busco',
    tipo ?? 'un inmueble', place && `en ${place}`, presupuesto].filter(Boolean).join(' ');
}

const criteriaSummary = ({ operation, tipo, zona, presupuesto }) => [operation, tipo, zona && titleCase(zona), presupuesto].filter(Boolean).join(' · ');

// Una sola pregunta como máximo (la zona); el resto de criterios se toma del texto libre.
function searchReply(state, raw, reply) {
  const normalized = raw.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const found = criteriaFromText(normalized);
  const criteria = { ...state.criteria };
  const operation = operationFromText(normalized);
  for (const [key, value] of Object.entries({ operation, tipo: found.tipo, zona: found.zona, presupuesto: found.presupuesto })) {
    if (value) criteria[key] = value;
  }
  const place = !criteria.zona && placeInSearch(normalized);
  if (place) criteria.outOfCoverage = place;
  else if (criteria.zona) delete criteria.outOfCoverage;
  state.criteria = criteria;
  state.search = criteriaText(criteria) ?? raw;
  state.awaiting = null;
  if (place) return outOfCoverage(state, place, reply);
  if (!criteria.zona) {
    state.awaiting = 'zona';
    return reply('¿En qué zona lo buscas? Con eso te digo cómo seguir.', zoneChoices);
  }
  return reply(`Anoté tu búsqueda: ${criteriaSummary(criteria)}.\n\n${searchNext}`);
}

function outOfCoverage(state, place, reply) {
  state.awaiting = 'zona';
  state.criteria = { ...state.criteria, outOfCoverage: place };
  state.search = criteriaText(state.criteria) ?? place;
  return reply(`Todavía no tenemos cobertura en ${titleCase(place)}. ${coverageText}\n\nElige una zona, o sigue por WhatsApp para dejar tu interés y que el equipo te avise.`, [...zoneChoices, routes[1]]);
}

export function socialReply(previous, { action, text }, listings = demoListings) {
  const state = { ...previous };
  const reply = (text, choices = routes) => ({ state, message: { text, choices, links: [] } });
  if (text === '/start' || text === '/menu' || action === 'nueva') {
    return { state: {}, message: { text: '¡Hola! ¿Quieres consultar una ficha o necesitas ayuda con Suelo?', choices: menu, links: [] } };
  }
  if (action === 'social:publish') {
    Object.assign(state, { asking: false, reference: null, availability: null, awaiting: null, criteria: null, search: 'Quiero publicar un inmueble' });
    return reply('Desde la app puedes preparar tu inmueble junto con tu agente. Por WhatsApp te orientamos para vender o ponerlo en alquiler.');
  }
  if (action === 'social:agent') {
    Object.assign(state, { asking: false, reference: null, availability: null, awaiting: null, criteria: null, search: 'Soy agente inmobiliario' });
    return reply('Desde la app puedes gestionar tu inventario. Si necesitas incorporar una cartera o revisar una ficha, el equipo puede orientarte por WhatsApp.');
  }
  if (action === 'social:search') {
    Object.assign(state, { asking: false, reference: null, availability: null, awaiting: null, criteria: null, search: null });
    if (!text) {
      state.awaiting = 'search';
      return reply(SEARCH_EXAMPLE, []);
    }
    return searchReply(state, text, reply);
  }
  if (action === 'social:availability') {
    Object.assign(state, { asking: true, reference: null, availability: null, awaiting: null, criteria: null, search: null });
    return reply('¿Me compartes el enlace o código de la ficha? Para esta demo puedes probar con DEMO-01.', []);
  }
  const zoneAnswer = action?.startsWith('social:zona:') ? action.slice(12) : null;
  if (zoneAnswer && ZONES.includes(zoneAnswer) && previous.awaiting === 'zona') {
    return searchReply(state, `en ${zoneAnswer}`, reply);
  }

  const { clean, normalized, listingRef } = inspectListingMessage(text);
  if (!clean) return reply('Para esta prueba, escribe solo tu consulta inmobiliaria y usa datos ficticios.', menu);
  if (/\b(estafa|suplantacion|adelanto|ya pague|retirar|despublicar|darme de baja|no quiero (?:recibir )?avisos)\b/.test(normalized)) {
    Object.assign(state, { asking: false, reference: null, availability: null, search: clean });
    return reply('Este caso requiere revisión del equipo. Puedes retomarlo por WhatsApp con el contexto de tu consulta.', [routes[1]]);
  }
  if (previous.awaiting) {
    const other = /\b(publicar|vender|ficha|disponible|hola|menu|ayuda)\b/.test(normalized) || agentIntent(normalized);
    const place = normalized.replace(/[.!?]+$/, '').replace(/^(?:en |zona de |por )/, '');
    if (!other && previous.awaiting === 'search') return searchReply(state, clean, reply);
    if (!other && previous.awaiting === 'zona') {
      if (criteriaFromText(`en ${normalized}`).zona) return searchReply(state, `en ${clean}`, reply);
      if (unknownPlace(place)) return outOfCoverage(state, unknownPlace(place), reply);
    }
    state.awaiting = null;
  }
  const listing = listingRef && listings.find(({ id }) => id.toUpperCase() === listingRef.toUpperCase());
  if (listing || listingRef || state.asking || /\b(disponible|disponibilidad|ficha|precio|sigue en venta)\b/.test(normalized)) {
    if (!listingRef && !state.asking) {
      Object.assign(state, { asking: true, reference: null, availability: null, search: null });
      return reply('¿Me compartes el enlace o código de la ficha? Para esta demo puedes probar con DEMO-01.', []);
    }
    state.asking = false;
    state.search = null;
    state.reference = listing ? listing.id.toUpperCase() : listingRef ?? null;
    state.availability = listing ? 'Disponible en la demo' : 'Por verificar';
    return reply(listing
      ? `La ficha ficticia ${state.reference} está disponible en este escenario. Es un ${listing.type} en ${listing.label} por ${listingPrice(listing)}.\n\n${benefits}`
      : 'La disponibilidad queda por verificar. Podemos revisar la referencia por WhatsApp.', listing ? routes : [routes[1]]);
  }
  if (agentIntent(normalized) || /\b(soy agente|cartera|inmobiliaria)\b/.test(normalized)) return socialReply(state, { action: 'social:agent' });
  if (/\b(publicar|vender)\b/.test(normalized)) return socialReply(state, { action: 'social:publish' });
  if (/\b(busco|buscando|necesito|quisiera|comprar|alquilar|alquiler|arrendar)\b/.test(normalized)) {
    return socialReply(state, { action: 'social:search', text: clean });
  }
  return reply('Puedo ayudarte a ubicar una ficha o indicarte cómo continuar en Suelo.', menu);
}
