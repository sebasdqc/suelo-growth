(() => {
  const sources = {
    meta: { name: 'Meta Ads', initials: 'M', color: '#4e64fa', paid: true },
    google: { name: 'Google Ads', initials: 'G', color: '#e48243', paid: true },
    seo: { name: 'SEO', initials: 'S', color: '#16967d' },
    direct: { name: 'Directo y referidos', initials: 'D', color: '#697696' },
    unknown: { name: 'Sin atribución', initials: '?', color: '#a3aabc' },
  };
  const cities = ['Caracas', 'Valencia', 'Maracaibo', 'Maracay'];
  const ages = ['18–24', '25–34', '35–44', '45–54', '55–64', '65+', 'Desconocida'];
  const date = '2026-11-26';

  const campaigns = {
    clientes: {
      meta: ['Alquiler residencial', 'Propiedades en venta'],
      google: ['Search · alquiler', 'Search · compraventa'],
      seo: ['Páginas de ciudad y zona', 'Fichas de inmuebles'],
      direct: ['Referidos y acceso directo'],
      unknown: ['Origen sin identificar'],
    },
    agentes: {
      meta: ['Captación de inmobiliarias', 'Publica tu cartera'],
      google: ['Search · agentes', 'Search · publicar inmuebles'],
      seo: ['Portal para agentes', 'Guías para inmobiliarias'],
      direct: ['Alianzas y referidos'],
      unknown: ['Origen sin identificar'],
    },
  };
  const stages = {
    clientes: [
      ['sessions','Llegadas'], ['contact','Clic de contacto'], ['leads','Consultas recibidas'],
      ['qualified','Búsquedas pertinentes'], ['matched','Con opción vigente'],
      ['requested','Visitas solicitadas'], ['scheduled','Visitas agendadas'],
      ['result','Visitas realizadas'], ['acquired','Nuevos clientes'],
    ],
    agentes: [
      ['sessions','Llegadas'], ['contact','Clic de contacto'], ['leads','Consultas recibidas'],
      ['qualified','Agentes calificados'], ['matched','Altas de agentes'],
      ['scheduled','Primera publicación'], ['result','Agentes activados'],
    ],
  };
  const integrationList = [
    { title: 'Meta Ads', key: 'meta', owner: 'Growth', fields: 'Gasto, impresiones, clics, alcance por consulta, acciones y desgloses elegibles por edad y ubicación.', link: 'https://developers.facebook.com/docs/marketing-api/insights/', setup: 'Verificar cuenta publicitaria, permisos de lectura, zona horaria, moneda, ventanas de atribución y destinos activos.' },
    { title: 'Google Ads', key: 'google', owner: 'Growth', fields: 'Gasto, impresiones, clics, conversiones de plataforma y dimensiones compatibles de campaña, ubicación y edad. Alcance cuando el informe lo permita.', link: 'https://developers.google.com/google-ads/api/fields/v26/overview', setup: 'Habilitar acceso de lectura a la cuenta y probar las consultas de rendimiento y desgloses por separado.' },
    { title: 'Search Console', key: 'seo', owner: 'Growth', fields: 'Clics, impresiones, CTR y posición media por consulta, página, país o dispositivo según la consulta.', link: 'https://developers.google.com/webmaster-tools/v1/searchanalytics/query', setup: 'Confirmar propiedad y acceso, obtener totales agregados además de los desgloses y distinguir datos recientes de consolidados.' },
    { title: 'GA4', key: 'direct', owner: 'Producto', fields: 'Sesiones, origen, eventos web y datos demográficos agregados cuando estén disponibles.', link: 'https://support.google.com/analytics/answer/12948931?hl=es', setup: 'Validar UTMs y eventos de llegada, clic de contacto y búsquedas. Mostrar edad desconocida o limitada cuando corresponda.' },
    { title: 'Kapso', key: 'kapso', owner: 'Operaciones', fields: 'Conversaciones recibidas, entrega, estados y derivaciones a personas.', link: 'https://kapso.com/whatsapp-webhooks', setup: 'Conciliar eventos con la bandeja y conservar identificadores para evitar duplicados. Medir primera respuesta útil por separado.' },
    { title: 'Registro comercial y catálogo', key: 'crm', owner: 'Comercial', fields: 'Búsquedas, vigencia de oferta, visitas, adquisición, altas y activación de agentes.', setup: 'Unir búsquedas y resultados a campañas cuando exista una referencia verificable. Documentar la definición de adquisición y el costo imputable.' },
  ];
  const seoPages = {
    clientes: [
      ['apartamentos en alquiler caracas', '/ve/alquiler/apartamentos/ciudad/caracas', .30, 7.3],
      ['apartamentos en venta caracas', '/ve/venta/apartamentos/ciudad/caracas', .23, 8.6],
      ['alquiler en chacao', '/ve/alquiler/apartamentos/miranda/chacao', .20, 6.7],
      ['inmuebles en valencia', '/ve/ciudad/valencia', .16, 11.2],
      ['casas en venezuela', '/ve', .11, 12.5],
    ],
    agentes: [
      ['publicar inmuebles venezuela', '/agentes', .43, 7.6],
      ['crm inmobiliario venezuela', '/productos/crm', .32, 9.2],
      ['registrarse como agente inmobiliario', '/agentes', .25, 11.1],
    ],
  };

  function count(value, ratio) {
    return Math.max(0, Math.round(value * ratio));
  }

  function buildRow(day, segment, channel, city, campaign, weight, sample) {
    const isAgent = segment === 'agentes';
    const isPaid = sources[channel].paid;
    const impressions = count(channel === 'unknown' || channel === 'direct' ? 0 : isAgent ? 310 : 1430, weight);
    const clicks = count(impressions, channel === 'seo' ? .045 : .039 + sample * .018);
    const sessions = channel === 'unknown' || channel === 'direct'
      ? count(isAgent ? 31 : 95, weight)
      : count(clicks, .76 + sample * .17);
    const contact = count(sessions, isAgent ? .29 : .25);
    const leads = count(contact, .62 + sample * .13);
    const qualified = count(leads, .57 + sample * .20);
    const matched = count(qualified, isAgent ? .56 : .69);
    const requested = count(matched, .57);
    const scheduled = count(isAgent ? matched : requested, .67 + sample * .22);
    const result = Math.floor(scheduled * (.71 + sample * .23) + sample);
    const acquired = Math.floor(result * .18 + sample * .74);
    const paidConversions = isPaid ? count(leads, .72 + sample * .3) : 0;
    const spend = isPaid ? Math.round(clicks * (channel === 'meta' ? .37 : .69) * (90 + sample * 25)) / 100 : 0;
    return {
      day, segment, channel, city, campaign, impressions, clicks, sessions, contact, leads, qualified,
      matched, requested, scheduled, result, acquired, paidConversions, spend,
      onTime: count(leads, .72 + sample * .2),
      human: count(leads, .53 + sample * .10),
      humanOnTime: count(count(leads, .53 + sample * .10), .78 + sample * .13),
      unassigned: Math.min(leads, Math.floor(leads * .08 + sample * .6)),
      liveListings: isAgent ? count(result, 2.8) : 0,
    };
  }

  const rows = [];
  for (let day = 0; day < 180; day += 1) {
    for (const segment of Object.keys(campaigns)) {
      Object.keys(sources).forEach((channel, sourceIndex) => {
        cities.forEach((city, cityIndex) => {
          campaigns[segment][channel].forEach((campaign, campaignIndex) => {
            const seed = day * 131 + sourceIndex * 317 + cityIndex * 137 + campaignIndex * 401 + (segment === 'agentes' ? 593 : 0);
            const sample = (Math.sin(seed + 19) * 43758.5453) % 1;
            const variation = sample < 0 ? sample + 1 : sample;
            const daily = .50 + .46 * (1 - day / 180) + .21 * Math.sin((day + 2) * .63) + .37 * variation;
            const weight = daily * [1, .61, .57, .41, .15][sourceIndex] * [1, .44, .29, .18][cityIndex] * [1, .51][campaignIndex];
            rows.push(buildRow(day, segment, channel, city, campaign, weight, variation));
          });
        });
      });
    }
  }

  const metrics = Object.keys(rows[0]).slice(5);
  function aggregate(list) {
    const totals = Object.fromEntries(metrics.map((key) => [key, 0]));
    for (const row of list) {
      for (const key of metrics) totals[key] += row[key];
    }
    return totals;
  }

  const stageTiming = {
    clientes: [
      ['Llegadas → Clic de contacto', '3 min'],
      ['Clic de contacto → Consulta recibida', '4 min'],
      ['Consulta recibida → Búsqueda pertinente', '12 min'],
      ['Búsqueda pertinente → Opción vigente', '38 min'],
      ['Opción vigente → Visita solicitada', '4,5 h'],
      ['Visita solicitada → Visita agendada', '6,2 h'],
      ['Visita agendada → Visita realizada', '2,4 días'],
      ['Visita realizada → Nuevo cliente', '9,5 días'],
    ],
    agentes: [
      ['Llegadas → Clic de contacto', '5 min'],
      ['Clic de contacto → Consulta recibida', '6 min'],
      ['Consulta recibida → Agente calificado', '3,5 h'],
      ['Agente calificado → Alta de agente', '1,8 días'],
      ['Alta de agente → Primera publicación', '3,2 días'],
      ['Primera publicación → Agente activado', '5,4 días'],
    ],
  };

  const integrationHealth = [
    {
      key: 'kapso', name: 'Kapso (WhatsApp)', channel: 'WhatsApp', status: 'piloto',
      statusLabel: 'Piloto · sin número productivo', webhook: 'Firma HMAC probada (local)',
      failed24h: 0, window24h: 'Regla configurada (reloj piloto)', templates: '1 aprobada · 0 rechazadas (simulación)',
      contingency: 'Operaciones cubre casos manuales y pausas de bot.',
    },
    {
      key: 'meta-inbox', name: 'Meta Business Suite', channel: 'Instagram / Messenger', status: 'pendiente',
      statusLabel: 'Pendiente de cuenta real', webhook: 'Desafío y firma listos en servidor',
      failed24h: 0, window24h: 'Ventana estándar Meta 24 h', templates: 'Respuestas iniciales en revisión',
      contingency: 'Bandeja nativa de Meta atendida por Operaciones.',
    },
    {
      key: 'manychat', name: 'Manychat', channel: 'Instagram DM', status: 'pendiente',
      statusLabel: 'Evaluación en una sola entrada', webhook: 'Token e ingesta probados en test',
      failed24h: 0, window24h: 'Alineado con ventana de Instagram', templates: 'Flujo 4 rutas documentado',
      contingency: 'No activar en paralelo con bienvenida nativa para evitar duplicados.',
    },
    {
      key: 'calendar', name: 'Google Calendar', channel: 'Agenda de visitas', status: 'pendiente',
      statusLabel: 'Pendiente de credenciales', webhook: 'Consulta de ocupación probada en local',
      failed24h: 0, window24h: 'No aplica (sincronización de citas)', templates: 'Recordatorio 24 h y revisión +120 min',
      contingency: 'Confirmación manual de asesor y registro de estado en CRM.',
    },
  ];

  const qualityData = {
    utmCoveragePct: 81.4,
    duplicatesDetected: 19,
    linkedIdentities: 34,
    testEventsIsolated: 27,
    channels: [
      { channel: 'Meta Ads → WhatsApp', utmRate: 92, unknownPct: 4.2, duplicates: 7, linked: 16, status: 'Con evidencia' },
      { channel: 'Google Search → Web', utmRate: 88, unknownPct: 6.8, duplicates: 4, linked: 9, status: 'Revisar móvil' },
      { channel: 'Instagram DM / Comentario', utmRate: 64, unknownPct: 18.5, duplicates: 5, linked: 6, status: 'Vincular ID' },
      { channel: 'Directo / Referidos', utmRate: 41, unknownPct: 24.0, duplicates: 3, linked: 3, status: 'Origen parcial' },
    ],
    consents: [
      { channel: 'WhatsApp (Kapso)', purpose: 'Seguimiento de búsqueda y recordatorio de visita', evidence: 'Opt-in conversacional + ID de mensaje', active: 412, optOut: 14, status: 'Cumple (piloto)' },
      { channel: 'Instagram Direct', purpose: 'Atención de consulta y derivación a WhatsApp/App', evidence: 'Hilo iniciado por usuario (ventana 24 h)', active: 186, optOut: 5, status: 'Cumple (piloto)' },
      { channel: 'Messenger', purpose: 'Consulta inicial y traspaso a asesor', evidence: 'Hilo iniciado por usuario (ventana 24 h)', active: 64, optOut: 2, status: 'Cumple (piloto)' },
      { channel: 'Web / Correo', purpose: 'Resumen de opciones y confirmación de cita', evidence: 'Casilla explícita + fecha UTC', active: 95, optOut: 3, status: 'Pendiente en web' },
    ],
  };

  const postVisitData = {
    outcomes: [
      { label: 'Realizadas y confirmadas', count: 84, share: 62.7, tone: 'green', detail: 'Confirmación bilateral (asesor + cliente)' },
      { label: 'No se presentó (no-show)', count: 19, share: 14.2, tone: 'red', detail: 'Principalmente sin recordatorio 24 h confirmado' },
      { label: 'Reprogramadas', count: 18, share: 13.4, tone: 'amber', detail: 'Conservan el mismo ID de solicitud' },
      { label: 'Canceladas previamente', count: 13, share: 9.7, tone: '', detail: 'Inmueble ya reservado o cambio de presupuesto' },
    ],
    bilateralConfirmedPct: 78.6,
    closuresReported: 14,
    noShowReasons: [
      ['Sin confirmación 24 h antes', 9, 'Activar recordatorio Kapso + botón confirmar/reagendar'],
      ['Cambio de horario del cliente', 5, 'Ofrecer franja alternativa en la misma conversación'],
      ['Inmueble dejó de estar vigente', 3, 'Exigir revalidación de vigencia antes de agendar'],
      ['Dirección o acceso poco claros', 2, 'Enviar ubicación y requisitos 2 h antes'],
    ],
    reactivationSegments: [
      { name: 'Búsqueda sin opción vigente', contacts: 68, eligibleConsent: 59, channel: 'WhatsApp / Web', window: 'Al detectar nueva ficha compatible', action: 'Aviso de disponibilidad (requiere interés previo)' },
      { name: 'Visita realizada sin cierre (7 días)', contacts: 42, eligibleConsent: 37, channel: 'WhatsApp', window: 'Día +7 post-visita', action: 'Encuesta breve + 2 alternativas ajustadas' },
      { name: 'Inactivos 14 días (búsqueda abierta)', contacts: 53, eligibleConsent: 41, channel: 'WhatsApp / Correo', window: 'Día +14 sin respuesta', action: 'Confirmar si sigue buscando o cerrar búsqueda' },
      { name: 'Inactivos 30 días', contacts: 91, eligibleConsent: 54, channel: 'Correo / Plantilla aprobada', window: 'Día +30 (respetando horas silentes)', action: 'Resumen mensual de mercado sin spam' },
    ],
  };

  const supplyData = {
    summary: {
      liveListings: 428,
      expiredListings: 64,
      unclaimedListings: 142,
      priceTypeMismatch: 19,
      staleSources: 2,
      avgFreshnessDays: 11.4,
    },
    gaps: [
      { zone: 'Chacao · Caracas', operation: 'Alquiler', type: 'Apartamento', range: 'US$ 500 – 900/mes', searches: 148, liveOptions: 16, ratio: 0.11, status: 'Déficit alto' },
      { zone: 'Baruta / El Hatillo', operation: 'Alquiler', type: 'Apartamento', range: 'US$ 600 – 1.200/mes', searches: 112, liveOptions: 24, ratio: 0.21, status: 'Déficit medio' },
      { zone: 'Sucre · Caracas', operation: 'Venta', type: 'Apartamento', range: 'US$ 45k – 95k', searches: 89, liveOptions: 41, ratio: 0.46, status: 'Cobertura estable' },
      { zone: 'Valencia Norte', operation: 'Alquiler', type: 'Apartamento', range: 'US$ 350 – 650/mes', searches: 94, liveOptions: 14, ratio: 0.15, status: 'Déficit alto' },
      { zone: 'Valencia · San Diego', operation: 'Venta', type: 'Casa / Townhouse', range: 'US$ 40k – 85k', searches: 67, liveOptions: 29, ratio: 0.43, status: 'Cobertura estable' },
      { zone: 'Maracaibo Norte', operation: 'Alquiler', type: 'Apartamento', range: 'US$ 300 – 600/mes', searches: 58, liveOptions: 11, ratio: 0.19, status: 'Déficit medio' },
    ],
    sourcesPerformance: [
      { source: 'Aliados verificados Suelo', listings: 138, freshnessDays: 4.2, unclaimedPct: 4, offered: 312, accepted: 194, visited: 61, closed: 9, status: 'Saludable' },
      { source: 'Inmobiliarias Caracas (feed)', listings: 164, freshnessDays: 9.8, unclaimedPct: 28, offered: 248, accepted: 121, visited: 34, closed: 4, status: 'Revisar reclamo' },
      { source: 'Portales agregados Valencia', listings: 79, freshnessDays: 16.5, unclaimedPct: 62, offered: 95, accepted: 32, visited: 8, closed: 1, status: 'Vigencia baja' },
      { source: 'Carga manual propietarios', listings: 47, freshnessDays: 19.2, unclaimedPct: 18, offered: 64, accepted: 29, visited: 7, closed: 0, status: 'Actualizar' },
    ],
    topListings: [
      { code: 'SL-CH-104', title: 'Apto 2H Altamira · US$ 750/mes', source: 'Aliados verificados', offered: 28, accepted: 19, visited: 8, closed: 1, validity: 'Vigente' },
      { code: 'SL-CH-118', title: 'Apto 1H Los Palos Grandes · US$ 620/mes', source: 'Aliados verificados', offered: 24, accepted: 16, visited: 6, closed: 1, validity: 'Vigente' },
      { code: 'SL-VL-203', title: 'Apto 3H El Viñedo · US$ 480/mes', source: 'Inmobiliarias Caracas (feed)', offered: 19, accepted: 9, visited: 3, closed: 0, validity: 'Verificar precio' },
      { code: 'SL-CH-091', title: 'Estudio Chacao (tarifa diaria mal etiquetada)', source: 'Portales agregados', offered: 14, accepted: 2, visited: 0, closed: 0, validity: 'Incoherente' },
    ],
    ownerFunnel: [
      ['Propietarios / agentes interesados', 184],
      ['Perfil calificado para piloto', 112],
      ['Alta o borrador confirmado', 74],
      ['Primera ficha vigente y verificada', 49],
      ['Primera consulta pertinente atendida', 31],
    ],
  };

  window.SueloData = {
    sources, cities, ages, date, rows, stages, integrationList, seoPages, aggregate,
    stageTiming, integrationHealth, qualityData, postVisitData, supplyData,
  };
})();
