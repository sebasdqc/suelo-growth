import { agentIntent, completeBudget, criteriaFromText, fieldValue, inspectListingMessage, inspectText, normalizeText as normal, parseBudget, readBudget, SUGGESTED_ZONES, titleCase, unknownPlace } from './entrada-conversacion.mjs';
import { ALERTS_TEXT, REFINEMENTS, REJECTION_REASONS, currentPermission, recordActivity, recordPermission, searchProfile } from './perfil-growth.mjs';

const APP_LINKS = [
  { label: 'App Store', url: 'https://apps.apple.com/app/id6830245745' },
  { label: 'Google Play', url: 'https://play.google.com/store/apps/details?id=casa.suelo.app' }
];
const WEB_SEARCH = { label: 'Explorar inmuebles en suelo.casa', url: 'https://suelo.casa/search' };

const MENU = [
  ['buscar', 'Comprar o alquilar inmueble'], ['publicar', 'Quiero publicar un inmueble'],
  ['agente', 'Soy agente'], ['otro', 'Otro']
];
const ROUTES = {
  buscar: [['compra', 'Comprar'], ['alquiler', 'Alquilar']],
  publicar: [['venta', 'Vender'], ['propietario_alquila', 'Poner en alquiler']]
};
const OPERATIONS = [...ROUTES.buscar, ...ROUTES.publicar, MENU[2]];
const BACK_TO_MENU = ['/menu', 'Volver al menú'];
const QUESTIONS = {
  comprador: [
    ['zona', '¿En qué ciudad o zona quieres buscar?'],
    ['tipo', '¿Qué tipo de inmueble buscas?'],
    ['presupuesto', '¿Cuál es tu presupuesto de compra? Puedes escribir «150 mil dólares».'],
    ['requisitos', '¿Hay algún requisito indispensable, como dos habitaciones o que acepten mascotas?'],
    ['preferencias', '¿Qué te gustaría que tuviera, si se puede?']
  ],
  propietario: [
    ['zona', '¿En qué ciudad o zona está tu inmueble?'],
    ['tipo', '¿Qué tipo de inmueble es?'],
    ['asesor', '¿Ya trabajas con un asesor o necesitas orientación para encontrar uno?']
  ],
  agente: [
    ['gestion', '¿Quieres incorporarte, publicar una cartera, gestionar una ficha o pedir soporte?'],
    ['organizacion', '¿Trabajas por tu cuenta o con una inmobiliaria?'],
    ['zona', '¿En qué zonas trabajas?']
  ]
};

const reply = (text, choices = [], links = []) => ({ text, choices, links });
const finish = (state, message = null, handoff = null) => ({ state, message, handoff });
const isSupport = (request) => request?.role === 'agente' && /soporte|error|acceso|no puedo/.test(normal(request.values.gestion));
const questionsFor = (request) => isSupport(request)
  ? [QUESTIONS.agente[0], ['detalle', '¿En qué pantalla ocurre el problema y qué mensaje te aparece?']]
  : QUESTIONS[request.role];
const correctionChoices = (request) => questionsFor(request).map(([field]) => [`campo:${field}`, field]);

function intent(text) {
  if (/\bno (?:quiero|busco|necesito)\b/.test(text)) return null;
  const realEstate = /\b(inmueble|propiedad|apartamento|apto|casa|terreno|local|oficina|galpon|inmobiliaria)\b/.test(text);
  if (/\bpara (un|mi) cliente\b/.test(text) && /\b(busco|comprar|alquilar)\b/.test(text)) {
    if (!realEstate) return null;
    return /\balquilar|en alquiler\b/.test(text) ? 'alquiler' : 'compra';
  }
  if (agentIntent(text) || /^(?:soy agente|soy corredor)(?: y (?:quiero publicar mi cartera|(?:ya estoy registrado y )?(?:el portal no abre|no puedo entrar)))?[.!]?$/.test(text)) return 'agente';
  if (!realEstate) return null;
  if (/\b(vender|vendo|venderlo)\b/.test(text) || /\b(?:tengo|poseo)\b.*\b(?:en venta|a la venta)\b/.test(text)) return 'venta';
  if (/\b(comprar|compro|compra|adquirir)\b/.test(text)) return 'compra';
  if (/\b(?:alquilar|arrendar|rentar) (?:mi|el mio|la mia)\b|\bpublicar mi inmueble en alquiler\b|\bponer en alquiler\b|\b(?:tengo|poseo)\b.*\b(?:para|en) (?:alquilar|alquiler|arrendar|renta)\b/.test(text)) return 'propietario_alquila';
  if (/\b(publicar|publicacion)\b/.test(text)) return 'publicar';
  if (/\b(?:busco|buscando|necesito|quiero|quisiera|me gustaria) (?:.+ )?(?:alquilar|alquiler|arrendar|rentar)\b|\b(?:alquilar|arrendar|rentar)\b/.test(text)) return 'alquiler';
  // Quiere encontrar algo pero no dice si comprar o alquilar: se pregunta en el menú de búsqueda.
  if (/\b(busco|buscando|necesito|quisiera|me interesa|me gustaria)\b/.test(text)) return 'buscar';
  return null;
}

function generalAnswer(text) {
  if (/^¿?(?:que es suelo|como funciona suelo|que hace suelo)[?.!]*$/.test(text)) {
    return reply('Suelo reúne propiedades en venta y alquiler en Venezuela. Puedes explorar opciones, consultar una ficha o pedir orientación para publicar.',
      [['continuar', 'Continuar por aquí']], [{ label: 'Ver Suelo', url: 'https://suelo.casa/' }]);
  }
  if (/^¿?(?:como funciona (?:el )?avance de alquiler|que es entrada en cuotas)[?.!]*$/.test(text)) {
    return reply('El avance de alquiler ayuda con costos iniciales y está sujeto a verificación y aprobación. El equipo del programa evalúa cada caso.',
      [['continuar', 'Continuar por aquí']], [{ label: 'Información de Suelo', url: 'https://suelo.casa/' }]);
  }
  if (/^¿?(?:como contacto (?:a )?suelo|donde pido soporte|como pido soporte)[?.!]*$/.test(text)) {
    return reply('Puedes consultar al equipo de Suelo desde su página de ayuda.',
      [['continuar', 'Continuar por aquí']], [{ label: 'Soporte de Suelo', url: 'https://suelo.casa/soporte' }]);
  }
  return null;
}

const fromText = criteriaFromText;

function begin(state, selection, text, id, now, earlier = '') {
  const role = ['compra', 'alquiler'].includes(selection) ? 'comprador'
    : selection === 'agente' ? 'agente' : 'propietario';
  const operation = selection === 'propietario_alquila' ? 'alquiler' : selection;
  const gathered = role === 'agente' ? {} : { ...fromText(earlier), ...fromText(text) };
  const allowedFields = [...QUESTIONS[role], ...(role === 'comprador' ? REFINEMENTS : [])].map(([name]) => name);
  const values = {};
  for (const field of allowedFields) {
    if (gathered[field] == null) continue;
    const value = fieldValue(field, gathered[field], { role, operation, values });
    if (value !== null) values[field] = value;
  }
  if (role === 'propietario' && /\bya (tengo|trabajo con) (un )?asesor\b/.test(text)) values.asesor = 'Ya trabaja con asesor';
  if (role === 'agente') {
    if (/soporte|error|no puedo entrar|no abre/.test(text)) {
      values.gestion = 'Soporte técnico';
      if (fieldValue('detalle', text, { role, operation })) values.detalle = text;
    }
    else if (/cartera/.test(text)) values.gestion = 'Publicar cartera';
    else if (/incorpor|registr/.test(text)) values.gestion = 'Incorporación';
    if (/independiente|por mi cuenta/.test(text)) values.organizacion = 'Independiente';
  }
  const budgetDraft = role === 'comprador' && !values.presupuesto && readBudget(gathered.presupuesto, operation);
  state.requests.push({ id, role, operation, values, createdAt: now, status: 'draft',
    ...(budgetDraft ? { budgetDraft } : {}),
    ...(/\bpara (un|mi) cliente\b/.test(text) ? { onBehalfOfClient: true } : {}) });
  state.activeId = id;
  state.step = 'capture';
}

function summary(request) {
  const title = request.role === 'propietario' && request.operation === 'alquiler' ? 'Alquilar mi inmueble'
    : OPERATIONS.find(([key]) => key === request.operation)?.[1] ?? request.operation;
  const labels = { gestion: 'gestión', organizacion: 'organización', horarioPreferido: 'horario preferido',
    ...Object.fromEntries(REFINEMENTS.map(([field, label]) => [field, label])) };
  return [title, ...Object.entries(request.values).filter(([, value]) => value)
    .map(([field, value]) => `${labels[field] ?? field}: ${value}`)].join('\n');
}

function prompt(state, request) {
  const question = questionsFor(request).find(([field]) => !Object.hasOwn(request.values, field));
  if (question) {
    state.step = 'capture';
    const choices = [['omitir', 'Omitir'], ['equipo', 'Hablar con el equipo']];
    const draft = question[0] === 'presupuesto' ? request.budgetDraft : null;
    if (draft) {
      if (!draft.currency) return reply('¿Ese monto es en dólares o en bolívares?', [
        ['moneda:USD', 'Dólares (USD)'], ['moneda:VES', 'Bolívares (VES)'], ...choices
      ]);
      return reply('¿Ese monto es por mes o por día?', [
        ['periodo:al mes', 'Por mes'], ['periodo:al día', 'Por día'], ...choices
      ]);
    }
    const text = question[0] === 'presupuesto' && request.operation === 'alquiler'
      ? '¿Cuál es tu presupuesto de alquiler? Por ejemplo, 650 dólares al mes.' : question[1];
    return reply(text, choices);
  }
  state.step = 'confirm';
  return reply(`Esto es lo que anoté:\n${summary(request)}\n\n¿Está bien?`, [
    ['confirmar', 'Confirmar'], ['corregir', 'Corregir'], ['equipo', 'Hablar con el equipo']
  ]);
}

function handoff(state, request, reason, id, now, note = '') {
  const queue = ['reporte', 'baja', 'soporte'].includes(reason) || !request ? 'Operaciones'
    : reason === 'verificar_ficha' || request.role === 'comprador' ? 'Comercial' : 'Oferta y Aliados';
  delete state.pending;
  state.step = 'human';
  state.caseId = id;
  if (request) {
    request.status = 'waiting_for_team';
    recordActivity(request, reason === 'visita' ? 'visita_solicitada' : 'traspaso', now, {
      caseId: id, ...(request.listingId ? { listingId: request.listingId } : {}), reason, revision: request.revision
    });
  }
  const details = request ? { requestId: request.id, role: request.role, operation: request.operation,
    values: Object.fromEntries(Object.entries(request.values).filter(([, value]) => value)), listingId: request.listingId,
    confirmedAt: request.confirmedAt ?? null, budget: request.budget ?? null, criteria: request.criteria ?? null,
    revision: request.revision ?? null,
    onBehalfOfClient: request.onBehalfOfClient ?? false } : {};
  const messages = {
    visita: 'Dejé tu solicitud para el equipo de prueba. El horario queda pendiente de confirmación.',
    baja: 'Registré tu solicitud de dejar de recibir avisos para que la revise el equipo de prueba.',
    verificar_ficha: 'Dejé la consulta con Comercial. El equipo verificará la ficha y los datos pendientes.',
    retirar_publicacion: 'Dejé la solicitud con Oferta y Aliados. El equipo verificará la titularidad y los permisos antes de retirar la publicación.',
    sin_cobertura: 'Dejé tu interés con Comercial para avisarte cuando tengamos opciones en esa zona.',
    reporte: 'Dejé un reporte prioritario con Operaciones. El equipo revisará el caso. Evita enviar comprobantes o datos bancarios por aquí.'
  };
  const text = messages[reason] ?? 'Dejé la consulta en la cola del equipo de prueba con el contexto que compartiste.';
  return finish(state, reply(`${text}\nReferencia: ${id}`), {
    id, queue, reason, status: 'open', createdAt: now, details, note,
    ...(reason === 'reporte' ? { priority: 'high' } : {})
  });
}

function zoneOutOfCoverage(request, place, now) {
  request.outOfCoverage = place;
  recordActivity(request, 'zona_sin_cobertura', now, { zone: place, revision: request.revision });
  const buyer = request.role === 'comprador';
  return reply(`Todavía no tenemos cobertura en ${titleCase(place)}. Por ejemplo, puedes buscar en ${SUGGESTED_ZONES.map(titleCase).join(', ')}.`
    + (buyer ? '\n\nElige una zona o deja tu interés y el equipo te avisa cuando haya opciones.' : '\n\nElige una zona o pide ayuda al equipo.'), [
    ...SUGGESTED_ZONES.map((zone) => [`zona:${zone}`, titleCase(zone)]),
    ...(buyer ? [['lista_espera', 'Avisarme cuando haya']] : [['equipo', 'Hablar con el equipo']])
  ]);
}

function pendingPrompt(pending) {
  if (pending.kind === 'alquiler') {
    return reply('¿Buscas un inmueble en alquiler o quieres publicar el tuyo?', [
      ['alquiler', 'Busco alquilar'], ['propietario_alquila', 'Alquilar mi inmueble'], ['cancelar_aclaracion', 'Volver']
    ]);
  }
  if (pending.kind === 'reporte') {
    return reply('¿El adelanto está relacionado con un inmueble o con alguien que dice representar a Suelo? Evita compartir comprobantes o datos bancarios por aquí.', [
      ['reporte_suelo', 'Sí, está relacionado'], ['cancelar_aclaracion', 'No está relacionado']
    ]);
  }
  return reply('¿Me compartes el enlace de Suelo o el código de la ficha? Si no lo tienes, puedo pasar la consulta con el contexto que ya diste.', [
    ['ficha_sin_referencia', 'No tengo el código'], ['cancelar_aclaracion', 'Volver']
  ]);
}

function listingHandoff(state, pending, listingRef, makeId, now) {
  const request = {
    id: makeId(), role: pending.role, operation: pending.kind,
    values: { ...pending.values, ...(listingRef ? { fichaReferencia: listingRef } : { referenciaPendiente: true }) },
    createdAt: now, status: 'draft'
  };
  state.requests.push(request);
  state.activeId = request.id;
  return handoff(state, request, pending.kind, makeId(), now);
}

function listingIntent(text, listingRef) {
  const listing = /\b(?:ficha|publicacion|anuncio|inmueble|propiedad|apartamento|apto|casa|terreno|local|oficina)\b/.test(text);
  if (/\bno (?:quiero|necesito|voy a) (?:retirar|eliminar|borrar|quitar|despublicar|dar de baja)\b/.test(text)) return null;
  if ((listing || listingRef) && /\b(?:retirar|eliminar|borrar|quitar|despublicar|dar de baja)\b/.test(text)) return 'retirar_publicacion';
  if (listingRef || listing && /\b(?:disponible|disponibilidad|precio|cuesta|transferencia|mensual|condiciones|requisitos|mascotas)\b/.test(text)
    && /[?¿]|\b(?:consulta|quisiera saber|quiero saber)\b/.test(text)) return 'verificar_ficha';
  return null;
}

function result(state, request, searchListings, now) {
  state.step = 'result';
  if (request.role === 'comprador') {
    const complete = request.values.zona && request.values.tipo;
    let matches;
    try {
      matches = complete ? searchListings(request) : [];
      if (!Array.isArray(matches)) throw new TypeError('invalid_catalog');
      matches = matches.slice(0, 3);
      if (matches.some((item) => typeof item?.id !== 'string' || !/^[a-z0-9_-]{1,32}$/i.test(item.id)
        || !inspectText(item.label).clean || item.label.length > 45 || !inspectText(item.description).clean)) {
        throw new TypeError('invalid_listing');
      }
    } catch {
      request.resultListingIds = [];
      recordActivity(request, 'catalogo_error', now, { revision: request.revision });
      return reply('Por ahora no pude consultar el catálogo de prueba. Puedes reintentar o pedir ayuda al equipo.',
        [['continuar', 'Reintentar'], ['equipo', 'Hablar con el equipo'], ['nueva', 'Nueva consulta']]);
    }
    request.resultListingIds = matches.map(({ id }) => id);
    // Generation is known here; acceptance and delivery belong to the transport.
    for (const [index, { id }] of matches.entries()) {
      recordActivity(request, 'opcion_preparada', now, { listingId: id, revision: request.revision, rank: index + 1 });
    }
    if (!matches.length) recordActivity(request, complete ? 'sin_coincidencias' : 'criterios_incompletos', now, { revision: request.revision });
    const text = matches.length
      ? 'Opciones ficticias para esta prueba:\n' + matches.map(({ description }) => description).join('\n')
      : complete ? 'En el catálogo ficticio no encontré una opción que coincida con los datos confirmados. Puedes corregir un criterio o pedir ayuda.'
      : 'Para revisar opciones necesito la zona y el tipo de inmueble. Puedes completar esos criterios o pedir ayuda.';
    const message = reply(text, [...matches.map(({ id, label }) => [`visita:${id}`, `Solicitar visita · ${label}`]),
      ...(matches.length ? [['evaluar', 'Evaluar una opción']] : []),
      ['afinar', 'Afinar búsqueda'], ['avisos', 'Avisos de esta búsqueda'],
      ['corregir', 'Corregir búsqueda'], ['equipo', 'Hablar con el equipo'], ['nueva', 'Nueva consulta']], [WEB_SEARCH]);
    return matches.length ? { ...message, listingExposure: {
      requestId: request.id, revision: request.revision, listingIds: request.resultListingIds
    } } : message;
  }
  const owner = request.role === 'propietario';
  const text = owner
    ? 'Puedes preparar tu inmueble en un borrador privado. Tu asesor publica con tu autorización.'
    : 'Puedes revisar la incorporación, cartera y herramientas para agentes en el portal de Suelo.';
  return reply(text, [['equipo', 'Pedir ayuda al equipo'], ['nueva', 'Nueva consulta']], [
    owner ? { label: 'Portal de propietarios', url: 'https://suelo.casa/propietarios' }
      : { label: 'Portal de agentes', url: 'https://suelo.casa/agentes' }
  ]);
}

function growthStep(state, request, action, raw, event, now) {
  if (!request || request.role !== 'comprador' || !['compra', 'alquiler'].includes(request.operation)) return null;
  const channel = event.channel ?? 'test';
  const back = ['volver_resultado', 'Volver'];
  if (action === 'volver_resultado' && ['alerts', 'refine', 'refine_value', 'option_select', 'option_feedback', 'option_rejection'].includes(state.step)) {
    delete state.refineField;
    delete state.feedbackListingId;
    state.step = 'result';
    return 'resume';
  }
  if (request.confirmedAt && ['result', 'alerts'].includes(state.step) && ['avisos', '/avisos'].includes(action)) {
    const granted = currentPermission(state, request.id, channel) === 'granted';
    state.step = 'alerts';
    return reply(granted ? 'Los avisos para esta búsqueda están autorizados.' : ALERTS_TEXT, [
      granted ? ['avisos_no', 'Retirar permiso'] : ['avisos_si', 'Sí, quiero avisos'],
      ...(granted ? [] : [['avisos_no', 'No, gracias']]), back
    ]);
  }
  if (state.step === 'alerts') {
    if (!['avisos_si', 'avisos_no'].includes(action)) return reply('Usa una de las opciones para cambiar tus avisos.', [
      ['avisos', 'Ver opciones'], back
    ]);
    const status = action === 'avisos_si' ? 'granted' : currentPermission(state, request.id, channel) === 'granted' ? 'revoked' : 'declined';
    recordPermission(state, request.id, status, now, event.evidence, channel);
    state.step = 'result';
    return reply(status === 'granted' ? 'Guardé tu permiso para esta búsqueda. En esta prueba no se envían avisos automáticos.'
      : 'Esta búsqueda queda sin permiso para recibir avisos.', [['continuar', 'Seguir con la búsqueda']]);
  }
  if ((state.step === 'result' && action === 'afinar') || state.step === 'refine') {
    const field = REFINEMENTS.find(([name]) => action === `afinar:${name}`);
    if (state.step === 'refine' && field) {
      state.refineField = field[0];
      state.step = 'refine_value';
      return reply(field[2], [['afinar_omitir', 'Omitir'], back]);
    }
    state.step = 'refine';
    return reply('¿Qué quieres precisar? Puedes saltar este paso.', [
      ...REFINEMENTS.map(([name, label]) => [`afinar:${name}`, label]), back
    ]);
  }
  if (state.step === 'refine_value') {
    const field = REFINEMENTS.find(([name]) => name === state.refineField);
    if (!field || action === 'afinar_omitir') {
      delete state.refineField;
      state.step = 'refine';
      return growthStep(state, request, '', '', event, now);
    }
    const value = !event.action && raw ? fieldValue(field[0], raw, request) : null;
    if (value === null) return reply(field[2], [['afinar_omitir', 'Omitir'], back]);
    request.values[field[0]] = value;
    delete state.refineField;
    delete request.confirmedAt;
    request.status = 'draft';
    return prompt(state, request);
  }
  if ((state.step === 'result' && action === 'evaluar') || state.step === 'option_select') {
    const id = action.startsWith('opcion:') ? action.slice(7) : null;
    if (state.step === 'option_select' && request.resultListingIds?.includes(id)) {
      state.feedbackListingId = id;
      state.step = 'option_feedback';
      return reply(`¿Qué te pareció la opción ${id}?`, [['interesa', 'Me interesa'], ['descartar', 'Descartar'], back]);
    }
    state.step = 'option_select';
    return reply('¿Sobre cuál opción quieres opinar?', [
      ...(request.resultListingIds ?? []).map((listingId) => [`opcion:${listingId}`, listingId]), back
    ]);
  }
  const listingId = state.feedbackListingId;
  if (!request.resultListingIds?.includes(listingId)) return null;
  if (state.step === 'option_feedback') {
    if (action === 'interesa') {
      recordActivity(request, 'interes_expresado', now, { listingId, revision: request.revision });
      state.step = 'result';
      return reply('Anoté que esta opción te interesa.', [[`visita:${listingId}`, 'Solicitar visita'], ['continuar', 'Volver a las opciones']]);
    }
    if (action !== 'descartar') return reply(`¿Qué te pareció la opción ${listingId}?`, [['interesa', 'Me interesa'], ['descartar', 'Descartar'], back]);
    recordActivity(request, 'opcion_descartada', now, { listingId, revision: request.revision });
    state.step = 'option_rejection';
    return reply('¿Qué hizo que esta opción no encajara?', [...REJECTION_REASONS.map(([id, label]) => [`motivo:${id}`, label]),
      ['descartar_omitir', 'Prefiero omitir'], back]);
  }
  if (state.step === 'option_rejection') {
    const reason = REJECTION_REASONS.find(([id]) => action === `motivo:${id}`)?.[0];
    if (!reason && action !== 'descartar_omitir') return reply('Elige el motivo o puedes omitirlo.', [
      ...REJECTION_REASONS.map(([id, label]) => [`motivo:${id}`, label]), ['descartar_omitir', 'Prefiero omitir'], back
    ]);
    if (reason) recordActivity(request, 'motivo_descarte', now, { listingId, revision: request.revision, reason });
    state.step = 'result';
    return reply('Gracias. Guardé tu respuesta para esta opción.', [['continuar', 'Volver a las opciones']]);
  }
  return null;
}

function appOffer(state, request, message, now) {
  if (state.profile.appOffer || !message) return message;
  state.profile.appOffer = { status: 'offered', offeredAt: now };
  const purpose = {
    comprador: 'seguir explorando inmuebles',
    propietario: 'preparar tu inmueble desde el teléfono',
    agente: 'consultar las herramientas para agentes'
  };
  return { ...message, text: message.text + `\n\nSi quieres, puedes descargar la app de Suelo para ${purpose[request.role]}.`,
    choices: [...message.choices, ['app', 'Ver app para mi equipo'], ['sin_app', 'Seguir sin descargar']] };
}

export function resumeAfterHandoff(state, caseId) {
  if (!state || state.caseId !== caseId || state.step !== 'human') return state;
  const next = { ...state, step: 'menu', activeId: null, caseId: null };
  next.requests = state.requests.map((request) => request.id === state.activeId
    ? { ...request, status: 'closed' } : request);
  return next;
}

// Entrada y salida normalizadas. El transporte y la persistencia se resuelven fuera del flujo.
export function converse(previous, event, { searchListings, makeId = () => globalThis.crypto.randomUUID(), now = new Date().toISOString(), offerApp = true }) {
  const state = structuredClone(previous ?? { profile: {}, requests: [], activeId: null, step: 'menu' });
  state.profile.growthId ??= globalThis.crypto.randomUUID();
  const { clean: raw = '', normalized: text = '', rejected, listingRef } = inspectListingMessage(event.text);
  const typed = ['/start', '/menu', '/app', '/avisos', 'confirmar', 'si', 'correcto', 'corregir', 'corregir busqueda', 'omitir', 'ver app', 'descargar la app'];
  const action = typeof event.action === 'string' ? event.action : typed.includes(text) ? text : '';
  const request = state.requests.find(({ id }) => id === state.activeId);
  if (/\b(dejen de enviarme|no quiero (recibir )?avisos|darme de baja)\b/.test(text)) {
    state.profile.alerts = { status: 'revoked', at: now };
    recordPermission(state, null, 'revoked', now, event.evidence, event.channel ?? 'test');
    if (state.step === 'human') return finish(state);
    return handoff(state, request, 'baja', makeId(), now);
  }
  if (state.step === 'human') {
    if (action === '/start' || action === '/menu') {
      return finish(state, reply('Tu consulta está en manos del equipo. El asistente volverá a estar disponible cuando el equipo cierre el caso.'));
    }
    return finish(state);
  }
  if (!event.action && rejected && rejected !== 'vacío') {
    const text = rejected === 'privado'
      ? 'Para esta prueba usa datos ficticios. Evita enviar documentos, claves, datos de pago o enlaces por aquí.'
      : 'Puedo ayudarte con búsquedas, publicación, agentes o soporte de Suelo. ¿Quieres continuar con tu consulta?';
    if (state.pending) {
      const prompt = pendingPrompt(state.pending);
      return finish(state, { ...prompt, text: `${text}\n\n${prompt.text}` });
    }
    return finish(state, reply(text, [['continuar', 'Continuar por aquí'], ['nueva', 'Nueva consulta']]));
  }
  const explicitReport = /^(?:ya pague|estafa|suplantacion)[.!]?$/.test(text);
  const advanceReport = /\bme (?:pidieron|piden|cobraron) (?:(?:un|el) )?(?:pago|deposito|adelanto)\b/;
  const paymentReport = !/\bno me (?:pidieron|piden|cobraron)\b/.test(text)
    && (advanceReport.test(text) || /\b(?:ya pague|estafa|suplantacion)\b/.test(text));
  const declined = /^(?:no|volver|no esta relacionado)[.!]?$|^no[, ]+(?:es|esta|tiene que ver)\b/.test(text);
  const relatedToSuelo = !declined && (Boolean(listingRef) || /\b(suelo|ficha|inmueble|alquiler|apartamento|propiedad|publicacion|asesor)\b/.test(text));
  if (explicitReport || paymentReport && relatedToSuelo) {
    return handoff(state, request, 'reporte', makeId(), now, listingRef ? `Posible cobro vinculado a la ficha ${listingRef}.` : 'La persona reportó un posible cobro vinculado a Suelo o a un inmueble.');
  }
  if (state.pending && (action === 'cancelar_aclaracion' || declined)) {
    delete state.pending;
    return converse(state, { action: 'continuar' }, { searchListings, makeId, now, offerApp });
  }
  if (paymentReport && /^me (?:pidieron|piden|cobraron) (?:(?:un|el) )?(?:pago|deposito|adelanto)[.!]?$/.test(text)) {
    state.pending = { kind: 'reporte' };
    return finish(state, pendingPrompt(state.pending));
  }
  if (state.pending && !['nueva', '/start', '/menu'].includes(action)) {
    const pending = state.pending;
    if (pending.kind === 'reporte' && (action === 'reporte_suelo' || /^(?:si|si,? esta relacionado)[.!]?$/.test(text) || relatedToSuelo)) {
      return handoff(state, request, 'reporte', makeId(), now, listingRef
        ? `La persona vinculó el adelanto a la ficha ${listingRef}.`
        : 'La persona confirmó que el adelanto está relacionado con un inmueble o con Suelo.');
    }
    if (pending.kind === 'alquiler') {
      let selection = ['alquiler', 'propietario_alquila'].includes(action) ? action : intent(text);
      if (!selection && /^busco(?:\s|$)/.test(text)) selection = 'alquiler';
      if (!selection && /^(?:quiero publicar el mio|alquilar mi inmueble)[.!]?$/.test(text)) selection = 'propietario_alquila';
      if (['alquiler', 'propietario_alquila'].includes(selection)) {
        delete state.pending;
        begin(state, selection, text, makeId(), now, pending.context);
        return finish(state, prompt(state, state.requests.at(-1)));
      }
    } else if (pending.kind !== 'reporte' && (listingRef || action === 'ficha_sin_referencia' || action === 'equipo'
      || /^(?:no tengo (?:el )?(?:enlace|codigo)|no lo tengo)[.!]?$/.test(text))) {
      return listingHandoff(state, pending, listingRef, makeId, now);
    }
    if (action !== 'equipo') return finish(state, pendingPrompt(pending));
  }
  const ambiguousRental = /^¿?(?:quiero alquilar|necesito alquilar|alquiler)(?: (?:un |una )?(?:apartamento|casa|inmueble)(?: en [a-z ]{2,50})?)?[?.!]*$/.test(text);
  if (ambiguousRental && state.step !== 'buscar' && state.step !== 'publicar') {
    state.pending = { kind: 'alquiler', context: text };
    return finish(state, pendingPrompt(state.pending));
  }
  const directListing = listingIntent(text, listingRef);
  if (directListing) {
    const role = directListing === 'verificar_ficha' ? 'comprador'
      : /\b(?:agente|asesor|inmobiliaria)\b/.test(text) || request?.role === 'agente' ? 'agente' : 'propietario';
    const { zona, tipo } = fromText(text);
    const values = { detalleConsulta: raw, ...(zona ? { zona } : {}), ...(tipo ? { tipo } : {}) };
    state.pending = { kind: directListing, role, values };
    return listingRef ? listingHandoff(state, state.pending, listingRef, makeId, now) : finish(state, pendingPrompt(state.pending));
  }
  if (action === 'equipo' || /\b(hablar con (alguien|una persona|el equipo|un asesor)|atencion humana|pedir ayuda al equipo)\b/.test(text)) {
    return handoff(state, request, isSupport(request) ? 'soporte' : 'humano', makeId(), now);
  }
  const answer = generalAnswer(text);
  if (answer) return finish(state, answer);
  if (['app', '/app', 'ver app', 'descargar la app'].includes(action)) {
    state.profile.appOffer = { ...state.profile.appOffer, status: 'links_requested', answeredAt: now };
    return finish(state, reply('Elige la tienda de tu teléfono. Puedes seguir por este chat cuando quieras.',
      [['continuar', 'Continuar por aquí']], APP_LINKS));
  }
  if (action === 'sin_app') {
    state.profile.appOffer = { ...state.profile.appOffer, status: 'declined', answeredAt: now };
    return finish(state, reply(request?.role === 'comprador'
      ? 'Podemos seguir por aquí. Puedes volver a tus opciones de prueba o explorar el catálogo público de Suelo desde el navegador.'
      : 'Claro, podemos seguir por aquí.', [['continuar', 'Continuar por aquí']], request?.role === 'comprador' ? [WEB_SEARCH] : []));
  }
  if (action === 'nueva' || action === '/start' || action === '/menu') {
    delete state.pending;
    delete state.refineField;
    delete state.feedbackListingId;
    delete state.menuContext;
    state.activeId = null;
    state.step = 'menu';
    return finish(state, reply('Soy el asistente de prueba de Suelo. ¿Qué necesitas hacer?', MENU));
  }
  if (state.step === 'menu' || !request) {
    state.activeId = null;
    const group = ROUTES[state.step] ? state.step : null;
    const routeText = text.replace(/^(?:quiero|busco) /, '').replace(/[.!?]+$/, '');
    const selectedRoute = ROUTES[group]?.find(([key, label]) => key === action || normal(label) === routeText)?.[0]
      ?? (ambiguousRental && group ? group === 'buscar' ? 'alquiler' : 'propietario_alquila' : null);
    const selection = selectedRoute ?? MENU.find(([key, label]) => key === action || normal(label) === text)?.[0]
      ?? OPERATIONS.find(([key]) => key === action)?.[0] ?? intent(text);
    const next = selection ?? group;
    if (next === 'buscar' || next === 'publicar') {
      state.step = next;
      if (selection && text && !MENU.some(([, label]) => normal(label) === text)) state.menuContext = text;
      return finish(state, reply(next === 'buscar' ? '¿Quieres comprar o alquilar?' : '¿Quieres vender o poner tu inmueble en alquiler?',
        [...ROUTES[next], BACK_TO_MENU]));
    }
    if (next === 'otro' || (!next && state.step === 'otro')) {
      state.step = 'otro';
      return finish(state, reply('Cuéntame qué necesitas. Puedo orientarte sobre una ficha o sobre cómo usar Suelo.',
        [['equipo', 'Hablar con el equipo'], BACK_TO_MENU]));
    }
    if (!next) {
      state.step = 'menu';
      return finish(state, reply('¿Qué necesitas hacer? Puedes elegir una opción o contármelo en un mensaje.', MENU));
    }
    begin(state, next, text, makeId(), now, state.menuContext);
    delete state.menuContext;
    return finish(state, prompt(state, state.requests.at(-1)));
  }
  const growth = growthStep(state, request, action, raw, event, now);
  if (growth) return finish(state, growth === 'resume' ? result(state, request, searchListings, now) : growth);
  if (action === 'continuar') {
    if (state.step === 'result') return finish(state, result(state, request, searchListings, now));
    if (state.step === 'visit') return finish(state, reply('¿Qué día y horario te funcionan para la visita de prueba?', [['omitir', 'Aún no sé']]));
    if (state.step === 'correct') return finish(state, reply('Elige qué te gustaría corregir.', correctionChoices(request)));
    return finish(state, prompt(state, request));
  }
  if (state.step === 'capture') {
    const field = questionsFor(request).find(([key]) => !Object.hasOwn(request.values, key))?.[0];
    if (!field) return finish(state, prompt(state, request));
    if (action === 'lista_espera' && request.outOfCoverage && request.role === 'comprador') {
      request.values.zonaSolicitada = request.outOfCoverage;
      return handoff(state, request, 'sin_cobertura', makeId(), now, `Interés en una zona sin cobertura: ${request.outOfCoverage}.`);
    } else if (action === 'omitir') {
      request.values[field] = null;
      if (field === 'presupuesto') delete request.budgetDraft;
    } else if (field === 'zona' && action.startsWith('zona:') && fieldValue('zona', action.slice(5), request)) {
      request.values.zona = fieldValue('zona', action.slice(5), request);
      delete request.outOfCoverage;
    } else if (field === 'presupuesto' && request.budgetDraft &&
      ['moneda:USD', 'moneda:VES', 'periodo:al mes', 'periodo:al día'].includes(action)) {
      return converse(state, { ...event, action: undefined, text: action.split(':')[1] }, { searchListings, makeId, now, offerApp });
    } else if (!event.action && raw) {
      let value = fieldValue(field, raw, request);
      if (field === 'presupuesto' && value === null) {
        const budget = readBudget(raw, request.operation) ?? (request.budgetDraft && completeBudget(request.budgetDraft, raw));
        if (budget) {
          if (!budget.currency || !budget.period) {
            request.budgetDraft = budget;
            return finish(state, prompt(state, request));
          }
          const amount = budget.min === null ? budget.max : `${budget.min} a ${budget.max}`;
          value = `${amount} ${budget.currency}${budget.period === 'total' ? '' : ` al ${budget.period === 'mes' ? 'mes' : 'día'}`}`;
        }
      }
      const place = field === 'zona' && value === null ? unknownPlace(raw) : null;
      if (place) return finish(state, zoneOutOfCoverage(request, place, now));
      if (value === null) {
        const message = prompt(state, request);
        const hint = field === 'zona' ? 'Puedes probar con Chacao, Valencia o Baruta. Si quieres usar otra zona, pide ayuda al equipo.'
          : field === 'presupuesto' ? 'Puedes escribir el presupuesto con palabras o cifras.'
          : 'Ese mensaje no completa este dato. Puedes responder la pregunta, omitirla o pedir ayuda.';
        return finish(state, { ...message, text: `${hint}\n\n${message.text}` });
      }
      request.values[field] = value;
      if (field === 'zona') delete request.outOfCoverage;
      if (field === 'presupuesto') delete request.budgetDraft;
    }
    return finish(state, prompt(state, request));
  }
  if (['confirm', 'result'].includes(state.step) && ['corregir', 'corregir busqueda'].includes(action)) {
    state.step = 'correct';
    return finish(state, reply('Elige qué te gustaría corregir.', correctionChoices(request)));
  }
  if (state.step === 'correct') {
    const field = questionsFor(request).find(([key]) => action === `campo:${key}` || action === key)?.[0];
    if (!field) return finish(state, reply('Elige uno de los criterios.', correctionChoices(request)));
    delete request.values[field];
    delete request.confirmedAt;
    delete request.budget;
    if (field === 'presupuesto') delete request.budgetDraft;
    request.status = 'draft';
    return finish(state, prompt(state, request));
  }
  if (state.step === 'confirm' && ['confirmar', 'si', 'correcto'].includes(action)) {
    request.status = 'confirmed';
    request.confirmedAt = now;
    request.revision = (request.revision ?? 0) + 1;
    if (request.values.presupuesto) request.budget = parseBudget(request.values.presupuesto, request.operation);
    if (request.role === 'comprador') {
      request.criteria = searchProfile(request);
      recordActivity(request, 'perfil_confirmado', now, { revision: request.revision, criteria: request.criteria });
    }
    if (isSupport(request)) return handoff(state, request, 'soporte', makeId(), now);
    const message = result(state, request, searchListings, now);
    return finish(state, offerApp ? appOffer(state, request, message, now) : message);
  }
  if (state.step === 'result' && event.action && action.startsWith('visita:')) {
    const id = action.slice(7);
    if (request.resultListingIds?.includes(id)) {
      request.listingId = id;
      state.step = 'visit';
      return finish(state, reply('¿Qué día y horario te funcionan para la visita de prueba?', [['omitir', 'Aún no sé']]));
    }
  }
  if (state.step === 'visit') {
    if ((!event.action && raw) || action === 'omitir') {
      if (action !== 'omitir') {
        const value = fieldValue('horarioPreferido', raw, request);
        if (value === null) return finish(state, reply('Indica un día u horario para la visita, por ejemplo «viernes a las 4 pm». Si aún no lo sabes, puedes omitirlo.', [['omitir', 'Aún no sé'], ['equipo', 'Hablar con el equipo']]));
        request.values.horarioPreferido = value;
      }
      return handoff(state, request, 'visita', makeId(), now);
    }
    return finish(state, reply('¿Qué día y horario te funcionan para la visita de prueba?', [['omitir', 'Aún no sé']]));
  }
  if (state.step === 'result') return finish(state, reply('Puedo ayudarte con esta consulta, con otra solicitud de Suelo o conectarte con el equipo.',
    [['continuar', 'Ver la consulta'], ['nueva', 'Nueva consulta'], ['equipo', 'Hablar con el equipo']]));
  return finish(state, prompt(state, request));
}
