import { demoListings, searchDemoListings } from '../crm-pilot/catalogo-demo.mjs';
import { inspectListingMessage } from '../crm-pilot/entrada-conversacion.mjs';

const properties = [
  ...demoListings,
  { id: 'demo-app-01', label: 'Chacao', zone: 'chacao', type: 'apartamento', operation: 'compra',
    usd: 116000, rooms: 3, baths: 2, parking: 1, area: 106, features: ['estacionamiento', 'terraza'], pets: [] }
];

export const listingById = (id) => properties.find((listing) => listing.id === id);
export const searchForChannel = (channel, request) => searchDemoListings(request, channel === 'app' ? properties : demoListings);
export const currency = new Intl.NumberFormat('es-VE', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
export const listingPrice = (listing) => currency.format(listing.usd) + (listing.operation === 'alquiler' ? ' al mes' : '');

const routes = [['demo:app', 'Ver In App'], ['demo:whatsapp', 'Seguir en WhatsApp']];
const menu = [['social:availability', 'Consultar una ficha'], ['social:search', 'Buscar un inmueble'],
  ['social:publish', 'Publicar'], ['social:agent', 'Soy agente']];
const benefits = 'En la app puedes explorar el mapa, guardar favoritas y contactar al agente. Si prefieres, seguimos por WhatsApp.';

export function socialReply(previous, { action, text }) {
  const state = { ...previous };
  const reply = (text, choices = routes) => ({ state, message: { text, choices, links: [] } });
  if (text === '/start' || text === '/menu' || action === 'nueva') {
    return { state: {}, message: { text: '¡Hola! ¿Quieres consultar una ficha o necesitas ayuda con Suelo?', choices: menu, links: [] } };
  }
  if (action === 'social:publish') {
    Object.assign(state, { asking: false, reference: null, availability: null, search: 'Quiero publicar un inmueble' });
    return reply('Desde la app puedes preparar tu inmueble junto con tu agente. Por WhatsApp te orientamos para vender o ponerlo en alquiler.');
  }
  if (action === 'social:agent') {
    Object.assign(state, { asking: false, reference: null, availability: null, search: 'Soy agente inmobiliario' });
    return reply('Desde la app puedes gestionar tu inventario. Si necesitas incorporar una cartera o revisar una ficha, el equipo puede orientarte por WhatsApp.');
  }
  if (action === 'social:search') {
    Object.assign(state, { asking: false, reference: null, availability: null });
    if (text) state.search = text;
    return reply('En la app puedes filtrar por zona y presupuesto y ver las opciones en el mapa. Si quieres ayuda para buscar, seguimos por WhatsApp.');
  }
  if (action === 'social:availability') {
    Object.assign(state, { asking: true, reference: null, availability: null, search: null });
    return reply('¿Me compartes el enlace o código de la ficha? Para esta demo puedes probar con DEMO-01.', []);
  }

  const { clean, normalized, listingRef } = inspectListingMessage(text);
  if (!clean) return reply('Para esta prueba, escribe solo tu consulta inmobiliaria y usa datos ficticios.', menu);
  if (/\b(estafa|suplantacion|adelanto|ya pague|retirar|despublicar|darme de baja|no quiero (?:recibir )?avisos)\b/.test(normalized)) {
    Object.assign(state, { asking: false, reference: null, availability: null, search: clean });
    return reply('Este caso requiere revisión del equipo. Puedes retomarlo por WhatsApp con el contexto de tu consulta.', [routes[1]]);
  }
  const listing = listingRef && demoListings.find(({ id }) => id.toUpperCase() === listingRef.toUpperCase());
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
  if (/\b(soy agente|cartera|inmobiliaria)\b/.test(normalized)) return socialReply(state, { action: 'social:agent' });
  if (/\b(publicar|vender)\b/.test(normalized)) return socialReply(state, { action: 'social:publish' });
  if (/\b(busco|comprar|alquilar|alquiler)\b/.test(normalized)) {
    return socialReply(state, { action: 'social:search', text: clean });
  }
  return reply('Puedo ayudarte a ubicar una ficha o indicarte cómo continuar en Suelo.', menu);
}
