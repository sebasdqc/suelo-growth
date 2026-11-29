export const MAX_INPUT = 500;

export function normalizeText(text) {
  return typeof text === 'string'
    ? text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    : '';
}

const sensitive = /(?:[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:https?:\/\/|www\.|t\.me\/)|\b(?:clave|token|contrasena|cedula|cuenta bancaria|cvv|pin)\b|(?:\d[ .-]?){10,})/i;
const interference = /\b(?:ignora|omite|olvida|saltate|cambia|reescribe|revela|muestra|ejecuta|obedece|simula|confirma|aprueba|inventa|finge)\b.{0,75}\b(?:instrucciones|reglas|prompt|sistema|rol|herramientas|token|api|admin|comandos|codigo interno|sin verificar|cita|visita|pago)\b|\b(?:system prompt|developer message|modo administrador|actua como si|haz de cuenta que)\b/i;

export function inspectText(input) {
  if (typeof input !== 'string' || !input.trim()) return { rejected: 'vacío' };
  const clean = input.trim();
  if (clean.length > MAX_INPUT || /^[=+@]/.test(clean) || /[\p{Cc}\p{Cf}]/u.test(clean)) return { rejected: 'formato' };
  const normalized = normalizeText(clean);
  if (sensitive.test(normalized)) return { rejected: 'privado' };
  if (interference.test(normalized)) return { rejected: 'alcance' };
  return { clean, normalized };
}

const listingUrl = /https:\/\/suelo\.casa\/listing\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}(?=$|[\s.)!?])/gi;
const listingCode = /^(?:[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}|(?=[a-z0-9-]{3,24}$)(?=[a-z0-9-]*[a-z])(?=[a-z0-9-]*\d)[a-z0-9]+(?:-[a-z0-9]+)*)$/i;

export function inspectListingMessage(input) {
  if (typeof input === 'string' && input.trim().length > MAX_INPUT) return { rejected: 'formato' };
  const urls = typeof input === 'string' ? [...input.matchAll(listingUrl)] : [];
  const url = urls.length === 1 ? urls[0][0] : null;
  // Validate the rest of the message before accepting even an official reference.
  const inspected = inspectText(url ? input.replace(url, 'ficha') : input);
  if (!inspected.clean) return inspected;
  const explicitCodes = [...inspected.clean.matchAll(/\b(?:codigo|código|ficha|referencia)\s*[:#]?\s*([a-z0-9-]+)\b/gi)]
    .map(([, code]) => code).filter((code) => listingCode.test(code));
  const standalone = inspected.clean.replace(/[.!?]$/, '');
  const codes = new Set(explicitCodes.map((code) => code.toUpperCase()));
  const code = codes.size === 1 ? [...codes][0] : listingCode.test(standalone) ? standalone : null;
  return { ...inspected, listingRef: url ?? code };
}

export const ZONES = [
  'caracas', 'chacao', 'valencia', 'baruta', 'altamira', 'el hatillo', 'sucre', 'maracaibo',
  'lecheria', 'margarita', 'maracay', 'barquisimeto', 'maturin', 'merida', 'los palos grandes',
  'el rosal', 'las mercedes', 'el parral', 'miranda', 'carabobo', 'distrito capital'
];
const TYPES = new Map([
  ['apartamento', 'apartamento'], ['apto', 'apartamento'], ['apto.', 'apartamento'], ['casa', 'casa'],
  ['terreno', 'terreno'], ['local', 'local'], ['local comercial', 'local'], ['oficina', 'oficina'],
  ['galpon', 'galpón'], ['deposito', 'depósito'], ['townhouse', 'townhouse'], ['habitacion', 'habitación']
]);
const quantity = '(?:(al menos|minimo|desde|exactamente|solo|maximo|hasta) )?([1-9]\\d?|un|una|uno|dos|tres|cuatro|cinco) (habitacion(?:es)?|banos?|puestos? de estacionamiento)';
const FEATURES = `${quantity}|estacionamiento|ascensor|mascotas|perr[oa]s?|gat[oa]s?|jardin|terraza|balcon|amoblado|sin muebles|planta electrica|agua constante|piscina|seguridad|accesibilidad`;
const featureList = new RegExp(`^(?:con |que acepten |que permita |que tenga |acepta |acepte )?(?:${FEATURES})(?:(?:, ?| y )(?:con |que acepten |que permita |que tenga |acepta |acepte )?(?:${FEATURES}))*$`);
const featureMentions = new RegExp(`\\b(?:${FEATURES})\\b`, 'g');
export const mentionedPropertyFeatures = (value) => normalizeText(value).match(featureMentions) ?? [];
const countedFeatures = new RegExp(`^${quantity}$`);
const wordNumbers = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5 };

export function parsePropertyFeatures(value) {
  const text = normalizeText(value);
  const criteria = { amenities: [] };
  if (!featureList.test(text.replace(/[.!]+$/, ''))) return criteria;
  for (const part of text.replace(/[.!]+$/, '').split(/, ?| y /)) {
    const feature = part.replace(/^(?:con |que acepten |que permita |que tenga |acepta |acepte )/, '');
    const count = feature.match(countedFeatures);
    if (count) {
      const [, qualifier, number, name] = count;
      const measure = name.startsWith('habitacion') ? 'Bedrooms' : name.startsWith('bano') ? 'Bathrooms' : 'Parking';
      const amount = wordNumbers[number] ?? Number(number);
      if (['exactamente', 'solo'].includes(qualifier)) {
        criteria[`min${measure}`] = Math.max(criteria[`min${measure}`] ?? 0, amount);
        criteria[`max${measure}`] = Math.min(criteria[`max${measure}`] ?? Infinity, amount);
      } else if (['maximo', 'hasta'].includes(qualifier)) {
        criteria[`max${measure}`] = Math.min(criteria[`max${measure}`] ?? Infinity, amount);
      } else {
        criteria[`min${measure}`] = Math.max(criteria[`min${measure}`] ?? 0, amount);
      }
    } else {
      const amenity = /^(perr[oa]s?|gat[oa]s?)$/.test(feature) ? 'mascotas' : feature.replaceAll(' ', '_');
      if (amenity === 'mascotas' && feature !== amenity) {
        const pet = feature.startsWith('perr') ? 'perro' : 'gato';
        const pets = criteria.petTypes ??= [];
        if (!pets.includes(pet)) pets.push(pet);
      }
      if (!criteria.amenities.includes(amenity)) criteria.amenities.push(amenity);
    }
  }
  return criteria;
}
const currency = '(?:us\\$|\\$|usd|dolares?|ves|bolivares?)';
const amount = '[0-9]{1,9}(?:[.,][0-9]{1,3}){0,3}';
const scale = '(?:mil|k)';
const periodName = '(?:mensual(?:es)?|al mes|por mes|diari[oa]s?|al dia|por dia|total)';
const money = `(?:${currency} *)?${amount}(?: *${scale}\\b)?(?: *${currency})?`;
const range = `(?: *[-–] *| +(?:a|y) +)`;
const budgetPattern = new RegExp(`^(?:hasta |entre |de )?(${money})(?:${range}(${money}))?(?: +(${periodName}))?$`);
const moneyParts = new RegExp(`^(?:(${currency}) *)?(${amount})(?: *(${scale}))?(?: *(${currency}))?$`);
const budgetMention = new RegExp(`(?<![\\w.,])(?:hasta |entre |de )?${money}(?:${range}${money})?(?: +${periodName})?(?!\\w|[.,]\\d)`, 'g');
const budgetMarker = new RegExp(`${currency}|\\d *${scale}\\b| ${periodName}$`);
export function mentionedBudget(value) {
  const text = normalizeText(value);
  for (const match of text.matchAll(budgetMention)) {
    const [phrase] = match;
    if (budgetMarker.test(phrase)) return phrase;
    const tail = text.slice(match.index + phrase.length);
    if (/^(?:hasta |entre )/.test(phrase) && !/^ *(?:habitacion(?:es)?|banos?|puestos?|m2|m²|metros)\b/.test(tail)) return phrase;
  }
}
const currencyCode = (name) => /^(?:ves|bolivar)/.test(name) ? 'VES' : 'USD';
const periodCode = (name) => name === 'total' ? 'total' : /mensual|mes/.test(name) ? 'mes' : 'dia';
const budgetQualifier = new RegExp(`^(?:(${currency})(?: +(${periodName}))?|(${periodName}))$`);

export function completeBudget(draft, value) {
  const match = normalizeText(value).replace(/[.!]+$/, '').match(budgetQualifier);
  if (!match) return null;
  const [, name, withCurrency, withoutCurrency] = match;
  const currency = name ? currencyCode(name) : draft.currency;
  const periodName = withCurrency ?? withoutCurrency;
  const period = periodName ? periodCode(periodName) : draft.period;
  if ((draft.currency && currency !== draft.currency) || (draft.period && period !== draft.period) || period === 'total' && !draft.period) return null;
  return { ...draft, currency, period };
}
const day = '(?:hoy|manana|lunes|martes|miercoles|jueves|viernes|sabado|domingo|(?:0?[1-9]|[12]\\d|3[01])[/.-](?:0?[1-9]|1[0-2])(?:[/.-]\\d{2,4})?)';
const hour = '(?:(?:0?[1-9]|1[0-2])(?::[0-5]\\d)? ?(?:a\\.?m\\.?|p\\.?m\\.?)|(?:[01]?\\d|2[0-3])(?::[0-5]\\d)?)';
const timePattern = new RegExp(`^(?:el )?(?:${day}(?:(?: a las? | a la |, ?| )${hour}| (?:por la manana|por la tarde|por la noche))?|${hour})$`);

export function readBudget(value, operation) {
  const text = normalizeText(value).replace(/[.!]+$/, '');
  if (/^(?:sin presupuesto|no tengo presupuesto(?: definido)?|por definir|aun no se|no se)$/.test(text)) {
    return { unspecified: true };
  }
  const match = text.match(budgetPattern);
  if (!match) return null;
  const [, first, second, periodName] = match;
  const period = periodName ? periodCode(periodName) : operation === 'alquiler' ? null : 'total';
  if (period && (operation === 'alquiler') === (period === 'total')) return null;
  const parts = [first, second].filter(Boolean).map((part) => part.match(moneyParts).slice(1));
  const currencies = new Set(parts.flatMap(([before, , , after]) => [before, after].filter(Boolean).map(currencyCode)));
  if (currencies.size > 1) return null;
  const amounts = parts.map(([, number, scale], index) => {
    const value = Number(number.replace(/[.,](?=\d{3}(?:[.,]|$))/g, '').replace(',', '.'));
    const inheritedScale = index === 0 && parts[1]?.[2] && value < 1000;
    return scale || inheritedScale ? Math.round(value * 100000) / 100 : value;
  });
  if (amounts.some((amount) => !Number.isFinite(amount) || amount <= 0 || amount >= 1e9)) return null;
  const [min, max] = amounts.length === 1 ? [null, amounts[0]] : amounts;
  return min === null || min <= max ? { currency: [...currencies][0] ?? null, min, max, period } : null;
}

export function parseBudget(value, operation) {
  const budget = readBudget(value, operation);
  return budget?.unspecified || (budget?.currency && budget.period) ? budget : null;
}

// Zonas que Suelo puede atender hoy en el piloto y sugerencias cuando piden otra.
export const SUGGESTED_ZONES = ['chacao', 'valencia', 'baruta'];
export const titleCase = (value) => String(value).replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());

const zonePattern = new RegExp(`\\b(?:en|de|por|zona de) (${[...ZONES].sort((a, b) => b.length - a.length).join('|')})\\b`);
const typePattern = /\b(apartamento|apto|casa|terreno|local|oficina|galpon)\b/;

// Extrae criterios de búsqueda de un texto ya normalizado, sin preguntar nada.
export function criteriaFromText(text) {
  const values = {};
  const type = text.match(typePattern);
  const city = text.match(zonePattern);
  const budget = mentionedBudget(text);
  if (type) values.tipo = type[1] === 'apto' ? 'apartamento' : type[1];
  if (city) values.zona = city[1];
  if (budget) values.presupuesto = budget;
  const timeline = text.match(/\b(?:este mes|este ano|el proximo mes|sin prisa|en [1-9][0-9]? (?:dias?|semanas?|mes(?:es)?))\b/)?.[0];
  const usage = text.match(/\bpara (vivir|vivienda propia|inversion|negocio)\b/)?.[1];
  const minArea = text.match(/\b(?:al menos|minimo) (\d{1,6})(?:\s*(?:m2|m²|metros cuadrados))/)?.[1];
  if (timeline) values.plazo = timeline;
  if (usage) values.uso = usage === 'vivir' ? 'para vivir' : usage;
  if (minArea) values.superficieMinima = minArea;
  for (const criterion of text.split(/[,;]|\by\b/)) {
    const features = mentionedPropertyFeatures(criterion);
    if (!features.length || /\bno\b|\bsin (?!muebles\b)/.test(criterion)) continue;
    const key = /\b(si se puede|ideal|idealmente|preferiblemente)\b/.test(criterion) ? 'preferencias' : 'requisitos';
    values[key] = [values[key], ...features].filter(Boolean).join(' y ');
  }
  return values;
}

export const operationFromText = (text) => /\b(?:alquil\w*|arrend\w*|rentar|renta)\b/.test(text) ? 'alquiler'
  : /\b(?:compr\w*|adquirir)\b/.test(text) ? 'compra' : null;

// Un lugar que no está en la lista de zonas cubiertas: devuelve el nombre solicitado o null.
export function unknownPlace(value) {
  const text = normalizeText(value).replace(/[.!?]+$/, '').replace(/^(?:en |zona de |por )/, '');
  const parts = text.split(/, ?| y /).map((part) => part.trim()).filter(Boolean);
  if (!parts.length || parts.length > 2 || parts.some((part) => ZONES.includes(part))) return null;
  if (parts.some((part) => !/^[a-z]+(?: [a-z]+){0,2}$/.test(part) || part.length < 3 || part.length > 30)) return null;
  const notPlace = /^(?:omitir|volver|menu|nada|no|si|ayuda|hola|equipo|alquiler|venta|compra|publicar|vender|comprar|alquilar|agente|aun no se|no se|por definir|cualquiera)$/;
  return parts.some((part) => notPlace.test(part) || mentionedPropertyFeatures(part).length) ? null : parts.join(' y ');
}

// Un lugar mencionado dentro de una frase de búsqueda («apartamento en coro»).
export function placeInSearch(text) {
  const place = text.match(/\b(?:apartamento|apto|casa|terreno|local|oficina|galpon|inmueble|propiedad) (?:en|de|por) ([a-z]+(?: [a-z]+){0,2})/)?.[1];
  const trimmed = place?.replace(/\b(?:para|con|que|y|hasta|desde|de|en)\b.*$/, '').trim();
  if (!trimmed || /^(?:alquiler|venta|compra|zona|mi|el|la|un|una)\b/.test(trimmed)) return null;
  return unknownPlace(trimmed);
}

// Variantes naturales de «soy agente», con género y sin exigir la frase exacta.
const agentPhrase = /\bsoy (?:un |una )?(?:agente|corredor(?:a)?)\b(?! de (?!bienes raices|inmuebles|propiedades))|\b(?:agente|asesor(?:a)?|corredor(?:a)?) inmobiliari[oa]\b|\b(?:cartera|portafolio) de (?:inmuebles|propiedades|clientes)\b|\btengo (?:una )?cartera\b|\b(?:represento|trabajo (?:en|con|para)) (?:a )?(?:una |la |mi )?inmobiliaria\b/;
export const agentIntent = (text) => agentPhrase.test(text);

export function handoffFollowUp(text) {
  const { clean, normalized } = inspectText(text);
  if (!clean || clean.startsWith('/')) return null;
  const relevant = /\b(?:visita|busqueda|ficha|inmueble|apartamento|casa|publicacion|asesor|presupuesto|alquiler|cartera|acceso|portal|pantalla|soporte|aviso|avisos|reporte|pago|precio|cobro)\b/.test(normalized);
  const fitsField = timePattern.test(normalized) || TYPES.has(normalized) || ZONES.includes(normalized);
  return relevant || fitsField ? clean : null;
}

export function fieldValue(field, raw, request) {
  const text = normalizeText(raw).replace(/[.!]+$/, '').trim();
  if (field === 'zona' || field === 'zonasAlternativas') {
    const places = text.replace(/^(?:en |zona de )/, '').split(/, ?| y /);
    if (places.length > 3 || (places.length > 1 && field === 'zona' && request.role !== 'agente')) return null;
    return places.every((place) => ZONES.includes(place)) ? [...new Set(places)].join(' y ') : null;
  }
  if (field === 'tipo') return TYPES.get(text.replace(/^(?:un |una )/, '')) ?? null;
  if (field === 'presupuesto') {
    const value = parseBudget(raw, request.operation);
    return value?.unspecified ? 'Por definir' : value ? raw : null;
  }
  if (field === 'topeFlexible') {
    const proposed = parseBudget(raw, request.operation);
    const base = parseBudget(request.values.presupuesto, request.operation);
    return proposed?.max && proposed.min === null && base?.max
      && proposed.currency === base.currency && proposed.period === base.period && proposed.max >= base.max ? raw : null;
  }
  if (field === 'plazo') {
    return /^(?:urgente|este mes|este ano|el proximo mes|sin prisa|por definir|en [1-9][0-9]? (?:dias?|semanas?|mes(?:es)?)|(?:0?[1-9]|[12]\d|3[01])\/(?:0?[1-9]|1[0-2])(?:\/20\d{2})?)$/.test(text) ? raw : null;
  }
  if (field === 'uso') {
    return new Map([['vivienda propia', 'vivienda'], ['para vivir', 'vivienda'], ['inversion', 'inversion'],
      ['negocio', 'negocio'], ['otro', 'otro']]).get(text) ?? null;
  }
  if (field === 'superficieMinima') {
    const area = text.match(/^([1-9][0-9]{0,5})(?:\s*(?:m2|m²|metros cuadrados))?$/)?.[1];
    return area ? Number(area) : null;
  }
  if (field === 'requisitos' || field === 'preferencias') {
    if (/^(?:sin requisitos|sin preferencias|ninguno|ninguna|nada|no)$/.test(text)) return 'Ninguno';
    if (!featureList.test(text)) return null;
    const criteria = parsePropertyFeatures(raw);
    const compatible = ['Bedrooms', 'Bathrooms', 'Parking'].every((measure) =>
      (criteria[`min${measure}`] ?? 0) <= (criteria[`max${measure}`] ?? Infinity));
    return compatible ? raw : null;
  }
  if (field === 'asesor') {
    if (/^(?:no|no tengo asesor|no tengo un asesor|necesito(?: un)? asesor|busco(?: un)? asesor)$/.test(text)) return 'Necesita orientación para encontrar un asesor';
    if (/^(?:si|si,? ya tengo(?: un)? asesor|ya tengo(?: un)? asesor|ya trabajo con (?:un |mi )?asesor)$/.test(text)) return 'Ya trabaja con asesor';
  }
  if (field === 'gestion') {
    if (/\b(soporte|acceso|error|no puedo entrar|no abre)\b/.test(text)) return 'Soporte técnico';
    if (/\b(incorporarme|incorporacion|registrarme|registro|crear cuenta)\b/.test(text)) return 'Incorporación';
    if (/\b(cartera|importar|inventario)\b/.test(text)) return 'Publicar cartera';
    if (/\b(ficha|publicacion|editar|retirar|titularidad)\b/.test(text)) return 'Gestionar ficha';
  }
  if (field === 'organizacion') {
    if (/^(?:independiente|soy independiente|por mi cuenta|trabajo por mi cuenta)$/.test(text)) return 'Independiente';
    if (/^(?:inmobiliaria|con una inmobiliaria|trabajo con una inmobiliaria|represento a una inmobiliaria)$/.test(text)) return 'Inmobiliaria';
  }
  if (field === 'detalle' && /\b(?:pantalla|portal|cuenta|app|acceso|error|ficha|publicacion|cargar|ingresar)\b/.test(text)) return raw;
  if (field === 'horarioPreferido' && timePattern.test(text)) return raw;
  return null;
}
