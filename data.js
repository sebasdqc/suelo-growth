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

  window.SueloData = { sources, cities, ages, date, rows, stages, integrationList, seoPages, aggregate };
})();
