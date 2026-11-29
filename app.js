(() => {
  const strategy = window.SueloStrategy;
  const { sources, cities, ages, date, rows, stages, integrationList, seoPages, aggregate } = window.SueloData;
  const { entries:kpiEntries, byId:kpis } = window.SueloKpis;
  const $ = (selector) => document.querySelector(selector);
  const number = new Intl.NumberFormat('es-VE');
  const decimal = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 });
  const calendar = new Intl.DateTimeFormat('es-VE', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const dayMs = 864e5;
  const end = Date.parse(date);
  const pages = {
    resumen: ['Resumen', 'Resumen de Growth', 'Rendimiento de adquisición y actividad del marketplace.', 'grid'],
    direccion: ['Dirección (CEO)', 'Resumen ejecutivo semanal', 'Cifras clave, ciclo semanal con Dirección, bloqueos y decisiones abiertas.', 'briefcase'],
    adquisicion: ['Adquisición', 'Adquisición', 'Origen, inversión, costo por etapa y umbrales de pausa por campaña.', 'trend'],
    campanas: ['Campañas', 'Campañas de Growth', 'Objetivos, canales y calendario de lanzamiento.', 'target'],
    pauta: ['Pauta real', 'Pauta real', 'Informes de Meta Ads y Google Ads de solo lectura.', 'coin'],
    audiencias: ['Audiencias', 'Audiencias', 'Edad, origen y mercados de búsqueda en Venezuela.', 'users'],
    control: ['Control operativo', 'Control operativo', 'SLA de atención, semáforo de destinos, calidad de atribución y post-visita.', 'activity'],
    oferta: ['Oferta e inventario', 'Oferta e inventario', 'Vigencia de fichas, brecha demanda-oferta, rendimiento por fuente y captación.', 'home'],
    embudos: ['Embudos', 'Embudos de conversión', 'Acciones, tiempos entre etapas y resultados comerciales de clientes y agentes.', 'funnel'],
    revision: ['Revisión semanal', 'Revisión semanal', 'Detecta pérdidas, compara mercados y registra decisiones.', 'clock'],
    comunicaciones: ['Comunicaciones', 'Comunicaciones', 'Voz de Suelo, flujos de atención y respuestas para redes sociales.', 'message'],
    contenido: ['Contenido y video', 'Contenido y video', 'Calendario editorial y estudio de video corto (Grok Imagine).', 'video'],
    plan: ['Plan de Growth', 'Plan de Growth', 'Diciembre de 2026 a septiembre de 2027.', 'calendar'],
    experimentos: ['Experimentos', 'Experimentos de Growth', 'Registra pruebas y decide qué cambios adoptar.', 'experiment'],
    seo: ['SEO', 'Rendimiento orgánico', 'Consultas, páginas y visibilidad en Google Search.', 'search'],
    integraciones: ['Integraciones', 'Salud e integraciones', 'Estado de canales, fuentes, responsables y datos disponibles para conectar.', 'plug'],
    gobierno: ['Gobierno y alertas', 'Gobierno y alertas', 'Alertas críticas, reportes programados, roles y registro de auditoría.', 'shield'],
  };
  const navGroups = [
    ['Rendimiento', ['resumen','direccion','adquisicion','pauta','seo','audiencias']],
    ['Operación', ['control','oferta','plan','campanas','embudos','revision','comunicaciones','contenido','experimentos']],
    ['Configuración', ['integraciones','gobierno']],
  ];
  const path = {
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
    experiment: '<path d="M9 3h6m-5 0v7l-6 9a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3M7 15h10"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    home: '<path d="m3 10.5 9-7 9 7V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.4 8.5 8 9.5 4.6-1 8-4.5 8-9.5V6z"/>',
    trend: '<path d="M3 19V5m0 14h18M7 14l4-4 4 2 5-6"/>',
    funnel: '<path d="M3 5h18l-7 8v5l-4 2v-7z"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m1-15a3 3 0 0 1 0 6m5 9v-2a5 5 0 0 0-4-5"/>',
    search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    plug: '<path d="M8 3v5m8-5v5M6 8h12v3a6 6 0 0 1-12 0zm6 9v4"/>',
    building: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h1m4 0h1m-6 4h1m4 0h1m-6 4h1m4 0h1m-5 5v-2h4v2"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    layers: '<path d="m12 3 10 5-10 5L2 8zm-9 10 9 5 9-5M3 18l9 5 9-5"/>',
    pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
    cursor: '<path d="m4 4 16 8-7 1-2 7z"/>',
    eye: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 6v12m3-9h-5a1.5 1.5 0 0 0 0 3h4a1.5 1.5 0 0 1 0 3H9"/>',
    edit: '<path d="m4 20 4-1L20 7l-4-4L4 15zm10-15 4 4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    message: '<path d="M4 5h16v11H9l-5 4zM8 9h8m-8 3h6"/>',
  };

  function icon(name) {
    return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${path[name] || ''}</svg>`;
  }

  const state = { segment:'clientes', period:28, channel:'todos', city:'todas', metric:'leads', demography:'meta', compare:false, campaignQuery:'', campaignSort:'leads', campaignLayout:'cards' };
  const defaultGoals = { clientes:[2750, 900, 90], agentes:[950, 620, 95] };
  const actionStates = { pendiente:'Pendiente', curso:'En curso', resuelta:'Resuelta' };
  const growth = window.SueloGrowthStore;
  growth.register('decisions', [], 'suelo-growth-actions', Array.isArray);
  growth.register('goals', defaultGoals, 'suelo-growth-goals', undefined, (saved) =>
    Object.fromEntries(Object.entries(defaultGoals).map(([segment, fallback]) => {
      const targets = saved[segment];
      const valid = Array.isArray(targets) && targets.length === 3 && targets.every((value) => Number.isFinite(value) && value > 0);
      return [segment, valid ? targets : [...fallback]];
    }))
  );

  const currentPage = () => Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'resumen';
  const usd = (value) => value === null ? '—' : `US$ ${decimal.format(value)}`;
  const fmt = (value) => value === null ? '—' : number.format(value);
  const pct = (value) => value === null ? '—' : `${decimal.format(value)} %`;
  const divide = (value, by) => by ? value / by : null;
  const rate = (value, by) => by ? 100 * value / by : null;
  const sumField = (list, field) => list.reduce((sum,row) => sum + row[field], 0);
  const escapeHtml = (value) => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const agent = () => state.segment === 'agentes';
  const resultLabel = () => agent() ? 'Agentes activados' : 'Visitas realizadas';
  const dateAt = (offset) => calendar.format(end - offset * dayMs).replace('.', '');
  const rangeLabel = (offset = 0) => `${dateAt(offset + state.period - 1)} – ${dateAt(offset)} ${date.slice(0, 4)}`;
  const filterLabel = () => `${state.channel === 'todos' ? 'Todos los orígenes' : sources[state.channel].name} · ${state.city === 'todas' ? 'Todos los mercados' : state.city}`;

  function filterRows(offset = 0) {
    return rows.filter((row) => row.segment === state.segment
      && row.day >= offset && row.day < offset + state.period
      && (state.channel === 'todos' || row.channel === state.channel)
      && (state.city === 'todas' || row.city === state.city));
  }

  function channelTotals(list) {
    return Object.entries(sources).map(([id, source]) => ({
      id, ...source, ...aggregate(list.filter((row) => row.channel === id)),
    })).filter((row) => row.sessions || row.impressions);
  }

  function summary(list) {
    const total = aggregate(list);
    const paid = aggregate(list.filter((row) => sources[row.channel].paid));
    // Fixture for Meta unique reach in the selected scope. The production feed supplies an already deduplicated value.
    const meta = aggregate(list.filter((row) => row.channel === 'meta'));
    const reach = meta.impressions && state.city === 'todas' ? Math.round(meta.impressions / (1.34 + state.period / 55)) : null;
    return {
      total, paid, reach, frequency: divide(meta.impressions, reach),
      cpc: divide(paid.spend, paid.clicks),
      cpl: divide(paid.spend, paid.leads),
      costQualified: divide(paid.spend, paid.qualified),
      costResult: divide(paid.spend, paid.result),
      cpm: paid.impressions ? 1000 * paid.spend / paid.impressions : null,
      cpa: divide(paid.spend, paid.paidConversions),
      cac: divide(paid.spend, agent() ? paid.result : paid.acquired),
      ctr: rate(paid.clicks, paid.impressions),
      sla: rate(total.humanOnTime, total.human),
      unknown: state.channel === 'todos' ? rate(sumField(list.filter((row) => row.channel === 'unknown'), 'leads'), total.leads) : null,
    };
  }

  function card(title, subtitle, content, action = '', className = '') {
    return `<section class="card ${className}"><div class="card-head"><div><h2>${title}</h2>${subtitle ? `<p class="card-note">${subtitle}</p>` : ''}</div>${action}</div>${content}</section>`;
  }

  function table(title, cols, content, bottom = '', action = '') {
    return `<section class="table-card"><div class="card-head table-head"><h2>${title}</h2>${action}</div><div class="table-wrap" tabindex="0" role="region" aria-label="${title}"><table><thead><tr>${cols.map((col) => `<th scope="col">${col}</th>`).join('')}</tr></thead><tbody>${content || `<tr><td colspan="${cols.length}">Sin datos para esta selección</td></tr>`}</tbody></table></div>${bottom ? `<p class="table-footer">${bottom}</p>` : ''}</section>`;
  }

  function metric(label, current, previous, symbol, format, note, variant = '', lowerIsBetter = false) {
    const change = current === null || previous === null ? null : rate(current - previous, previous);
    const good = change !== null && (lowerIsBetter ? change <= 0 : change >= 0);
    const aliases = {
      'Visitas realizadas':'visits', 'CAC de cliente':'cac', 'CAC de agente':'activationCost',
      'Costo por visita realizada':'visitCost', 'Respuesta útil en plazo':'sla',
    };
    const definition = aliases[label] || kpiEntries.find((entry) => entry.title === label)?.id;
    return `<section class="metric ${variant}"><div class="metric-top"><i class="metric-icon">${icon(symbol)}</i><span>${label}</span>${definition ? `<button class="kpi-info" type="button" data-kpi="${definition}" aria-label="Cómo se calcula ${label}">${icon('info')}</button>` : ''}</div><div class="metric-value">${format(current)}</div><div class="metric-meta">${change === null ? '' : `<span class="delta ${good ? '' : 'down'}">${change > 0 ? '+' : ''}${pct(change)}</span>`}<span>${note}</span></div></section>`;
  }

  function pilotMetrics(now, before) {
    const operational = [
      [kpis.sla.title, now.sla, before.sla, 'clock', pct, `${fmt(now.total.humanOnTime)} de ${fmt(now.total.human)} casos en la muestra`],
      [kpis.overdue.title, null, null, 'users', fmt, 'Pendiente de registrar vencimientos'],
      [kpis.unattributed.title, now.unknown, before.unknown, 'layers', pct, state.channel === 'todos' ? 'Casos con origen desconocido' : 'Selecciona todos los orígenes', '', true],
    ];
    const items = agent() ? [
      [kpis.activated.title, now.total.result, before.total.result, 'building', fmt, 'En el período seleccionado', 'featured'],
      [kpis.firstListingRate.title, rate(now.total.scheduled, now.total.matched), rate(before.total.scheduled, before.total.matched), 'target', pct, 'Altas con oferta atendible', 'tinted'],
      [kpis.activationCost.title, now.costResult, before.costResult, 'coin', usd, 'Solo costo de medios', '', true],
      ...operational,
    ] : [
      [kpis.visits.title, now.total.result, before.total.result, 'calendar', fmt, `${decimal.format(now.total.result * 7 / state.period)} por semana en promedio`, 'featured'],
      [kpis.firstVisit.title, null, null, 'target', pct, 'Pendiente de vincular búsquedas y visitas'],
      [kpis.match.title, rate(now.total.matched, now.total.qualified), rate(before.total.matched, before.total.qualified), 'target', pct, 'Entre búsquedas pertinentes', 'tinted'],
      [kpis.visitCost.title, now.costResult, before.costResult, 'coin', usd, 'Solo costo de medios', '', true],
      ...operational,
      [kpis.visitCoverage.title, null, null, 'calendar', pct, 'Pendiente de registrar estados finales'],
    ];
    return `<section class="stack pilot-metrics" aria-labelledby="pilot-title"><div><h2 id="pilot-title">KPIs del piloto</h2><p class="card-note">Variaciones frente al período anterior de igual duración.</p></div><div class="metrics">${items.map((entry) => metric(...entry)).join('')}</div></section>`;
  }

  function definition(entry) {
    return `<dl class="kpi-definition"><div><dt>Cómo se calcula</dt><dd>${entry.formula}</dd></div><div><dt>Fuente prevista</dt><dd>${entry.source}</dd></div>${entry.note ? `<div><dt>Alcance</dt><dd>${entry.note}</dd></div>` : ''}</dl>`;
  }

  function acquisitionMetrics(now, before) {
    const core = [
      ['Consultas recibidas', now.total.leads, before.total.leads, 'users', fmt, 'vs. período anterior', 'featured'],
      [resultLabel(), now.total.result, before.total.result, agent() ? 'building' : 'calendar', fmt, 'vs. período anterior', 'tinted'],
      ['Inversión en pauta', now.paid.impressions ? now.paid.spend : null, before.paid.impressions ? before.paid.spend : null, 'coin', usd, 'Meta y Google Ads'],
      [agent() ? 'CAC de agente' : 'CAC de cliente', now.cac, before.cac, 'target', usd, 'Solo costo de medios', '', true],
    ];
    const media = [
      ['Impresiones de pauta', now.paid.impressions || null, before.paid.impressions || null, 'eye', fmt, 'Meta y Google Ads'],
      ['Alcance de Meta', now.reach, before.reach, 'users', fmt, 'Único en el período'],
      ['CPC medio', now.cpc, before.cpc, 'cursor', usd, 'Gasto ÷ clics', '', true],
      ['CTR de pauta', now.ctr, before.ctr, 'trend', pct, 'Clics ÷ impresiones'],
    ];
    const extra = [
      ['Clics de anuncios', now.paid.clicks || null, before.paid.clicks || null, 'cursor', fmt, 'Meta y Google Ads'],
      ['CPM', now.cpm, before.cpm, 'eye', usd, 'Por mil impresiones', '', true],
      ['Costo por consulta', now.cpl, before.cpl, 'coin', usd, 'Consultas atribuidas', '', true],
      ['Frecuencia de Meta', now.frequency, before.frequency, 'layers', (v) => v === null ? '—' : `${decimal.format(v)}×`, 'Impresiones ÷ alcance'],
      ['Costo por caso calificado', now.costQualified, before.costQualified, 'target', usd, 'Gasto ÷ casos calificados de pauta', '', true],
      ...(!agent() ? [['Costo por visita realizada', now.costResult, before.costResult, 'calendar', usd, 'Gasto ÷ visitas atribuidas', '', true]] : []),
    ];
    const selected = [...media, ...core, ...extra];
    return `<div class="metrics">${selected.map((entry) => metric(...entry)).join('')}</div>`;
  }

  function bar(label, value, max, color = '#6e81fa', display = fmt(value)) {
    const width = max > 0 ? Math.min(value / max * 100, 100) : 0;
    return `<div class="bar-row"><span>${label}</span><strong>${display}</strong><div class="bar-track" aria-hidden="true"><span style="width:${width}%;--bar:${color}"></span></div></div>`;
  }

  function chart(list, beforeList) {
    const opts = { leads:'Consultas', impressions:'Impresiones', clicks:'Clics', result:resultLabel(), spend:'Inversión' };
    const field = state.metric;
    const series = state.compare ? [
      {name:'Período actual', color:'#4e64fa'}, {name:'Período anterior', color:'#75829b', dashed:true},
    ] : channelTotals(list).filter((source) => source[field] > 0);
    const controls = `<div class="chart-controls"><button type="button" class="button secondary" id="chart-compare" data-action="compare" aria-pressed="${state.compare}">Comparar períodos</button><select id="chart-metric" aria-label="Métrica del gráfico" class="chart-choice">${Object.entries(opts).map(([key, title]) => `<option value="${key}" ${key === field ? 'selected' : ''}>${title}</option>`).join('')}</select></div>`;
    const title = state.compare ? 'Evolución por período' : 'Evolución por origen';
    const total = sumField(list, field);
    if (!series.length || (state.compare && !total && !sumField(beforeList, field))) {
      return card(title, '', '<p class="empty">Sin datos para este indicador y filtro.</p>', controls);
    }
    const groups = state.period === 90 ? 5 : 7;
    const width = 670;
    const left = 43;
    const right = 644;
    const top = 14;
    const bottom = 194;
    const points = Array.from({ length: groups }, (_, index) => {
      const oldest = state.period - 1 - Math.floor(index * state.period / groups);
      const newest = state.period - Math.floor((index + 1) * state.period / groups);
      const subset = list.filter((row) => row.day >= newest && row.day <= oldest);
      const periodFor = (offset) => oldest === newest ? dateAt(oldest + offset) : `${dateAt(oldest + offset)} – ${dateAt(newest + offset)}`;
      return {
        label: dateAt(oldest),
        period: periodFor(0),
        previousPeriod: periodFor(state.period),
        values: state.compare
          ? [sumField(subset, field), sumField(beforeList.filter((row) => row.day >= newest + state.period && row.day <= oldest + state.period), field)]
          : series.map((source) => sumField(subset.filter((row) => row.channel === source.id), field)),
      };
    });
    const high = Math.max(1, ...points.flatMap((p) => p.values));
    const scale = 10 ** Math.floor(Math.log10(high));
    const max = Math.ceil(high / scale) * scale;
    const x = (index) => left + index / Math.max(points.length - 1, 1) * (right - left);
    const y = (value) => bottom - value * (bottom - top) / max;
    const grid = [0, .25, .5, .75, 1].map((factor) => `<line class="grid" x1="${left}" y1="${y(max * factor)}" x2="${right}" y2="${y(max * factor)}"/><text x="${left - 8}" y="${y(max * factor) + 4}" text-anchor="end">${max >= 1000 ? `${decimal.format(max * factor / 1000)}k` : fmt(Math.round(max * factor))}</text>`).join('');
    const lines = series.map((source, sIndex) => {
      const positions = points.map((point, index) => `${x(index)},${y(point.values[sIndex])}`).join(' ');
      const tint = sIndex === 0 ? `<polygon fill="${source.color}" fill-opacity=".08" points="${left},${bottom} ${positions} ${right},${bottom}"/>` : '';
      return `${tint}<polyline fill="none" stroke="${source.color}" stroke-width="2.4" ${source.dashed ? 'stroke-dasharray="5 5"' : ''} stroke-linecap="round" stroke-linejoin="round" points="${positions}"/>${points.map((point, index) => `<circle cx="${x(index)}" cy="${y(point.values[sIndex])}" r="3.3" fill="white" stroke="${source.color}" stroke-width="2"/>`).join('')}`;
    }).join('');
    const dates = points.map((point, index) => `<text class="${index % 2 === 1 && index < points.length - 1 ? 'plot-minor-date' : ''}" x="${x(index)}" y="219" text-anchor="middle">${point.label}</text>`).join('');
    const format = field === 'spend' ? usd : fmt;
    const targets = points.map((point, index) => {
      const position = x(index);
      const start = index === 0 ? 0 : (x(index - 1) + position) / 2;
      const end = index === points.length - 1 ? width : (position + x(index + 1)) / 2;
      const edge = index < 2 ? 'left' : index >= points.length - 2 ? 'right' : '';
      const items = series.map((source, i) => ({ ...source, name:source.dashed ? point.previousPeriod : state.compare ? point.period : source.name, value: format(point.values[i]) }));
      const description = [point.period, opts[field], ...items.map((item) => `${item.name} ${item.value}`)].join(', ');
      return `<button class="plot-target ${edge}" type="button" aria-label="${description}" style="left:${100 * start / width}%;width:${100 * (end - start) / width}%;--guide:${100 * (position - start) / (end - start)}%">
        <span class="plot-tooltip" aria-hidden="true"><strong>${point.period} · ${opts[field]}</strong>
        ${items.map((item) => `<span class="plot-tooltip-row"><i class="row-dot" style="--dot:${item.color}"></i><span>${item.name}</span><b>${item.value}</b></span>`).join('')}</span>
      </button>`;
    }).join('');
    return card(title, '', `<div class="chart-summary"><strong>${format(total)}</strong><span>${opts[field]}</span></div><div class="legend">${series.map((source) => `<span><i class="${source.dashed ? 'dash-key' : ''}" style="--dot:${source.color}"></i>${source.name}</span>`).join('')}</div><div class="plot"><svg viewBox="0 0 ${width} 228" role="img" aria-label="${opts[field]} durante ${rangeLabel()}">${grid}${lines}${dates}</svg><div role="group" aria-label="Valores por período">${targets}</div></div>`, controls, 'chart-card');
  }

  function audience(list) {
    const available = state.channel === 'todos' ? ['meta','google'] : [state.channel].filter((id) => sources[id].paid);
    const id = available.includes(state.demography) ? state.demography : available[0];
    const total = id ? aggregate(list.filter((row) => row.channel === id)).impressions : 0;
    const selected = id ? `<select aria-label="Fuente de edad" id="demography" class="chart-choice">${available.map((key) => `<option value="${key}" ${key === id ? 'selected' : ''}>${sources[key].name}</option>`).join('')}</select>` : '';
    const counts = (id === 'google' ? [10,23,24,16,8,4,15] : [11,29,25,15,7,3,10]);
    const content = total && state.city === 'todas'
      ? `<div class="bar-list">${ages.map((age, index) => bar(age, counts[index], 36, index === 6 ? '#a7afc3' : '#697ef7', pct(counts[index]))).join('')}</div>`
      : '<p class="empty">El desglose agregado de edad no está disponible para esta combinación.</p>';
    return card('Edad de la audiencia', 'Distribución de impresiones · agregada por fuente', content, selected);
  }

  function geography(list) {
    const total = aggregate(list).leads;
    const records = cities.map((city) => [city, aggregate(list.filter((row) => row.city === city)).leads]).filter(([,value]) => value).sort((a,b) => b[1] - a[1]);
    return card('Ubicación de interés', 'Mercado del inmueble · consultas recibidas', `<div class="bar-list">${records.map(([city, value]) => bar(city, value, records[0][1], '#209a87', `${fmt(value)} · ${pct(rate(value,total))}`)).join('')}</div>`);
  }

  function adGeography(list) {
    const breakdown = state.city === 'todas' ? channelTotals(list) : [];
    const content = breakdown.filter((source) => source.paid && source.impressions)
      .map((source) => `<tr><td>Venezuela</td><td>${source.name}</td><td>${fmt(source.impressions)}</td><td>100 %</td></tr>`).join('');
    return table('Ubicación de la audiencia publicitaria', ['País', 'Origen', 'Impresiones', '% de la fuente'], content, 'La muestra de pauta corresponde a Venezuela. La tabla de mercados muestra la zona de interés del inmueble.');
  }

  function origins(list) {
    const records = channelTotals(list).sort((a,b) => b.leads - a.leads);
    const total = aggregate(list).leads;
    return card('Origen de las consultas', 'Atribución comercial del período', `<div class="bar-list">${records.map((source) => bar(source.name, source.leads, records[0].leads, source.color, `${fmt(source.leads)} · ${pct(rate(source.leads,total))}`)).join('')}</div>`);
  }

  function funnel(now) {
    const content = stages[state.segment].map(([key, label], index) => {
      const value = now.total[key];
      const previous = index ? now.total[stages[state.segment][index - 1][0]] : value;
      return bar(label, value, now.total.sessions, index === stages[state.segment].length - 1 ? '#159682' : '#697ef7', `${fmt(value)} · ${pct(rate(value,previous))}`);
    }).join('');
    return card('Embudo de acciones', 'Volumen y conversión frente a la etapa anterior · muestra secuencial', `<div class="funnel">${content}</div>`);
  }

  function funnelTimingTable() {
    const timings = window.SueloData.stageTiming?.[state.segment] || [];
    const content = timings.map(([transition, duration]) => `<tr><td>${transition}</td><td>${duration}</td></tr>`).join('');
    return table('Tiempo mediano entre etapas', ['Transición', 'Tiempo mediano'], content,
      'Muestra de referencia para detectar cuellos de botella entre calificación, oferta y visita.');
  }

  function funnelByChannelTable(list) {
    const rowsByChannel = channelTotals(list).sort((a, b) => b.leads - a.leads);
    const content = rowsByChannel.map((row) => `<tr>
      <td><span class="source-name"><i class="source-logo" style="--source:${row.color}">${row.initials}</i>${row.name}</span></td>
      <td>${fmt(row.contact)}</td>
      <td>${fmt(row.leads)}</td>
      <td>${fmt(row.qualified)}</td>
      <td>${fmt(row.matched)}</td>
      <td>${fmt(row.scheduled)}</td>
      <td>${fmt(row.result)}</td>
      <td>${pct(rate(row.result, row.leads))}</td>
    </tr>`).join('');
    return table('Embudo de punta a punta por canal', ['Canal', 'Clic contacto', 'Consultas', 'Pertinentes', 'Opción vigente', 'Agendadas', resultLabel(), '% Consulta → resultado'], content,
      'Cruza las etapas del embudo por origen para comparar calidad real más allá del volumen de clics.');
  }

  function campaignRows(list) {
    const groups = new Map();
    for (const row of list) {
      if (!groups.has(row.campaign)) groups.set(row.campaign, []);
      groups.get(row.campaign).push(row);
    }
    return [...groups].map(([name, matching]) => ({ name, channel: matching[0].channel, ...aggregate(matching) }))
      .sort((a,b) => b.leads - a.leads);
  }

  function visibleCampaigns(records) {
    const query = state.campaignQuery.trim().toLocaleLowerCase('es');
    return records.filter((row) => (row.name + ' ' + sources[row.channel].name).toLocaleLowerCase('es').includes(query))
      .sort((a,b) => b[state.campaignSort] - a[state.campaignSort]);
  }

  const campaignScope = (record) => 'demo:' + state.segment + ':' + record.channel + ':' + strategy.key(record.name);

  function campaignCard(record, index) {
    const source = sources[record.channel];
    return `<article class="card campaign-tile" style="--source:${source.color}" data-strategy="${campaignScope(record)}" data-strategy-title="${escapeHtml(record.name)}">
      <header class="campaign-tile-heading"><span class="source-logo">${source.initials}</span><div>
        <p class="card-note">${source.name}</p><h3><button type="button" class="table-button" data-campaign="${index}">${escapeHtml(record.name)}</button></h3>
      </div></header>
      <dl class="campaign-metrics">
        <div><dt>Consultas</dt><dd>${fmt(record.leads)}</dd></div>
        <div><dt>${resultLabel()}</dt><dd>${fmt(record.result)}</dd></div>
        <div><dt>Inversión</dt><dd>${source.paid ? usd(record.spend) : '—'}</dd></div>
      </dl>
      ${strategy.brief(['objective','owner','next','considerations'])}
      ${strategy.button()}
    </article>`;
  }

  function campaignTable(list, compact = false) {
    const records = campaignRows(list);
    const shown = compact ? records.slice(0, 5) : visibleCampaigns(records);
    const columns = compact
      ? ['Campaña u origen', 'Inversión', 'Consultas', resultLabel(), 'CAC de medios']
      : ['Campaña u origen', 'Inversión', 'Impresiones', 'Clics', 'CTR', 'CPC', 'Conv. de pauta', 'Consultas', resultLabel(), 'CAC de medios'];
    const content = shown.map((record) => {
      const source = sources[record.channel];
      const cells = compact
        ? [source.paid ? usd(record.spend) : '—', fmt(record.leads), fmt(record.result)]
        : [source.paid ? usd(record.spend) : '—', record.impressions ? fmt(record.impressions) : '—', record.impressions ? fmt(record.clicks) : '—', pct(rate(record.clicks,record.impressions)), source.paid ? usd(divide(record.spend,record.clicks)) : '—', source.paid ? fmt(record.paidConversions) : '—', fmt(record.leads), fmt(record.result)];
      cells.push(source.paid ? usd(divide(record.spend,agent() ? record.result : record.acquired)) : '—');
      return `<tr><td><button class="table-button" data-campaign="${records.indexOf(record)}" type="button"><span class="source-name"><i class="source-logo" style="--source:${source.color}">${source.initials}</i>${record.name}</span></button></td>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`;
    }).join('');
    const sorts = { leads:'Consultas', spend:'Inversión', impressions:'Impresiones', clicks:'Clics', result:resultLabel() };
    const controls = compact ? '<a href="#adquisicion" class="link-button">Ver campañas</a>'
      : `<div class="campaign-controls"><label>${icon('search')}<input id="campaign-query" type="search" aria-label="Buscar campañas" placeholder="Buscar campañas" value="${escapeHtml(state.campaignQuery)}"></label><select id="campaign-sort" aria-label="Ordenar campañas">${Object.entries(sorts).map(([field,label]) => `<option value="${field}" ${field === state.campaignSort ? 'selected' : ''}>${label}</option>`).join('')}</select>
        <div class="segments campaign-layout" role="group" aria-label="Presentación de campañas">
          <button type="button" data-campaign-layout="cards" aria-pressed="${state.campaignLayout === 'cards'}">Tarjetas</button>
          <button type="button" data-campaign-layout="table" aria-pressed="${state.campaignLayout === 'table'}">Tabla</button>
        </div></div>`;
    if (!compact && state.campaignLayout === 'cards') {
      return `<section class="campaign-results" aria-labelledby="campaign-results-title">
        <div class="card-head"><h2 id="campaign-results-title">Rendimiento por campaña</h2>${controls}</div>
        <div class="campaign-grid">${shown.map((record) => campaignCard(record, records.indexOf(record))).join('')}</div>
        <p class="campaign-results-count">${shown.length ? `${shown.length} de ${records.length} campañas u orígenes` : 'Sin campañas con estos filtros.'}</p>
      </section>`;
    }
    return table('Rendimiento por campaña', columns, content, compact ? '' : `${shown.length} de ${records.length} campañas u orígenes`, controls);
  }

  function channelOverview(list) {
    const total = aggregate(list).leads;
    const rowsByChannel = channelTotals(list).sort((a,b) => b.leads - a.leads);
    const details = rowsByChannel.map((row) => `<button class="channel-row" type="button" data-channel="${row.id}" aria-pressed="${state.channel === row.id}">
      <span class="source-name"><i class="source-logo" style="--source:${row.color}">${row.initials}</i>${row.name}</span>
      <strong>${fmt(row.leads)}</strong><small>${pct(rate(row.leads,total))}</small>
    </button>`).join('');
    return card('Consultas por origen', 'Selecciona un origen para filtrar el informe.', details, '<a href="#adquisicion" class="link-button">Adquisición</a>');
  }

  function seoRows(total) {
    if (!total.impressions) return [];
    return seoPages[state.segment].map(([query, page, share, position]) => {
      const impressions = Math.round(total.impressions * share);
      const clicks = Math.round(total.clicks * share);
      return {query, page, impressions, clicks, position, ctr:rate(clicks, impressions)};
    });
  }

  function seo(list) {
    if (state.city !== 'todas') {
      return '<div class="notice">El filtro de mercado corresponde a la zona del inmueble. Selecciona «Todos los mercados» para ver los desgloses de Search Console de esta muestra.</div>';
    }
    const total = aggregate(list);
    const content = seoRows(total).map((row) => `<tr><td>${row.query}</td><td>${row.page}</td><td>${fmt(row.clicks)}</td><td>${fmt(row.impressions)}</td><td>${pct(row.ctr)}</td><td>${decimal.format(row.position)}</td></tr>`).join('');
    const position = total.impressions ? seoPages[state.segment].reduce((sum, item) => sum + item[2] * item[3], 0) : null;
    return `<div class="stack"><div class="metrics">${metric('Clics orgánicos',total.impressions ? total.clicks : null,null,'cursor',fmt,'Search Console','featured')}${metric('Impresiones orgánicas',total.impressions || null,null,'eye',fmt,'Search Console','tinted')}${metric('CTR orgánico',rate(total.clicks,total.impressions),null,'trend',pct,'Clics ÷ impresiones')}${metric('Posición media',position,null,'target',(value) => value === null ? '—' : decimal.format(value),'Ponderada por impresiones')}</div>${table('Consultas y páginas', ['Consulta', 'Página', 'Clics', 'Impresiones', 'CTR', 'Posición media'], content, 'Search Console puede omitir consultas de bajo volumen.')}</div>`;
  }

  function goalItems(now) {
    return [
      { label:'Consultas recibidas', actual:now.total.leads, target:growth.state.goals[state.segment][0], unit:'count' },
      { label:resultLabel(), actual:now.total.result, target:growth.state.goals[state.segment][1], unit:'count' },
      { label:'Respuesta útil en plazo', actual:now.sla, target:growth.state.goals[state.segment][2], unit:'percent' },
    ];
  }

  function goalCard(now) {
    const applicable = state.period === 28 && state.channel === 'todos' && state.city === 'todas';
    const content = applicable ? goalItems(now).map((goal) => {
      const format = goal.unit === 'count' ? fmt : pct;
      const ratio = goal.actual === null ? null : rate(goal.actual,goal.target);
      const width = Math.min(ratio || 0, 100);
      return `<div class="goal"><div class="goal-header"><span>${goal.label}</span><span class="chip ${ratio >= 100 ? 'green' : ''}">${pct(ratio)}</span></div><div class="bar-track"><span style="width:${width}%"></span></div><div class="goal-caption"><span>${format(goal.actual)}</span><span>Meta ${format(goal.target)}</span></div></div>`;
    }).join('') : '<p class="empty">Estas metas se aplican al total de los últimos 28 días.</p>';
    const canEdit = growth.mode === 'local' ? growth.canWrite() : growth.isAdmin();
    return card('Metas del piloto', 'Seguimiento de 28 días', content, `<button type="button" class="icon-button" data-action="goals" ${canEdit ? '' : 'disabled'} aria-label="Editar metas">${icon('edit')}</button>`);
  }

  function operations(now) {
    const store = window.SueloGrowthStore;
    const activeAlerts = store ? store.evaluateAlerts(now, campaignRows(filterRows())).filter((a) => a.status === 'activa').length : 0;
    return card('Operación comercial', 'Consultas que necesitan seguimiento', `<div class="status-grid"><a class="status-tile" href="#control"><span><strong>Casos sin responsable</strong><small>Asignación pendiente · SLA</small></span><span class="chip amber">${fmt(now.total.unassigned)}</span></a><a class="status-tile" href="#control"><span><strong>Respuesta en plazo</strong><small>De consultas que requieren humano</small></span><span class="chip">${pct(now.sla)}</span></a><a class="status-tile" href="#gobierno"><span><strong>Alertas activas</strong><small>Destinos, pauta y operación</small></span><span class="chip ${activeAlerts > 0 ? 'red' : 'green'}">${fmt(activeAlerts)}</span></a></div>`);
  }

  function salesLosses(now) {
    const steps = stages[state.segment];
    return steps.slice(3).map(([field, label], index) => {
      const [previous, origin] = steps[index + 2];
      return {
        origin, label, base: now.total[previous], volume: now.total[field],
        loss: now.total[previous] - now.total[field],
      };
    }).filter((step) => step.base > 0).sort((a,b) => b.loss - a.loss);
  }

  function reviewMetrics(list, now, before) {
    const unattributed = (records) => aggregate(records.filter((row) => row.channel === 'unknown')).leads;
    return `<div class="metrics">${[
      metric('Casos sin responsable', now.total.unassigned, before.total.unassigned, 'users', fmt, 'Asignación pendiente', 'featured', true),
      metric('Respuesta útil en plazo', now.sla, before.sla, 'clock', pct, `${fmt(now.total.humanOnTime)} de ${fmt(now.total.human)} casos humanos`, 'tinted'),
      metric('Consultas sin atribución', now.unknown, before.unknown, 'layers', pct, state.channel === 'todos' ? `${fmt(unattributed(list))} consultas` : 'Selecciona todos los orígenes', '', true),
      metric(agent() ? 'Altas con primera publicación' : 'Búsquedas con opción vigente',
        agent() ? rate(now.total.scheduled,now.total.matched) : rate(now.total.matched,now.total.qualified),
        agent() ? rate(before.total.scheduled,before.total.matched) : rate(before.total.matched,before.total.qualified),
        'target', pct, agent() ? 'Primera publicación ÷ altas' : 'Coincidencias ÷ búsquedas pertinentes'),
    ].join('')}</div>`;
  }

  function lossTable(now) {
    const content = salesLosses(now).map((step) => `<tr><td>${step.origin} → ${step.label}</td><td>${fmt(step.base)}</td><td>${fmt(step.volume)}</td><td>${fmt(step.loss)}</td><td>${pct(rate(step.volume,step.base))}</td></tr>`).join('');
    return table('Pérdidas por etapa comercial', ['Transición', 'Al inicio', 'Avanzaron', 'Sin avance registrado', 'Conversión'], content,
      'Ordenadas por volumen sin avance dentro de la muestra. Incluye casos que todavía pueden avanzar.');
  }

  function reviewShortcut(now) {
    const largest = salesLosses(now)[0];
    const pending = growth.state.decisions.filter((action) => action.segment === state.segment && action.status !== 'resuelta').length;
    const detail = largest?.loss > 0
      ? `<p class="card-note">Mayor caída por volumen</p><p class="review-transition">${largest.origin} → ${largest.label}</p><p class="card-note">${fmt(largest.loss)} sin avance registrado</p>`
      : '<p class="card-note">Sin caídas registradas en esta selección.</p>';
    return card('Revisión semanal', '', detail + `<p class="card-note review-pending">${fmt(pending)} acciones abiertas</p>`, '<a class="link-button" href="#revision">Ver revisión</a>');
  }

  function marketRows(list) {
    return cities.map((city) => {
      const market = list.filter((row) => row.city === city);
      if (!market.length) return null;
      const values = aggregate(market);
      const paid = aggregate(market.filter((row) => sources[row.channel].paid));
      return {
        city, leads:values.leads, qualified:values.qualified, result:values.result,
        conversion:rate(values.result,values.leads), sla:rate(values.humanOnTime,values.human),
        cost:divide(paid.spend,paid.result),
      };
    }).filter(Boolean).sort((a,b) => b.result - a.result);
  }

  function marketsTable(list) {
    const content = marketRows(list).map((row) => `<tr><td>${row.city}</td><td>${fmt(row.leads)}</td><td>${fmt(row.qualified)}</td><td>${fmt(row.result)}</td><td>${pct(row.conversion)}</td><td>${pct(row.sla)}</td><td>${usd(row.cost)}</td></tr>`).join('');
    return table('Comparación por mercado', ['Mercado','Consultas','Casos calificados',resultLabel(),'% Consulta a resultado','% Respuesta en plazo','Costo por resultado'],
      content, 'El costo por resultado usa solo gasto y resultados atribuidos a pauta.');
  }

  function actionList() {
    const records = growth.state.decisions.filter((action) => action.segment === state.segment);
    const content = records.map((action) => {
      const id = escapeHtml(action.id);
      return `<tr><td><button class="table-button" type="button" data-edit-action="${id}">${escapeHtml(action.title)}</button></td><td>${escapeHtml(action.owner)}</td><td>${escapeHtml(action.due || '—')}</td><td><span class="chip ${action.status === 'resuelta' ? 'green' : 'amber'}">${actionStates[action.status] || actionStates.pendiente}</span></td></tr>`;
    }).join('');
    return table('Decisiones y acciones', ['Acción', 'Responsable', 'Fecha objetivo', 'Estado'], content,
      'Acciones de la vista Clientes o Agentes.',
      '<button class="button secondary" type="button" data-action="new-review">Registrar acción</button>');
  }

  function review(list, now, before) {
    return `<div class="stack"><div class="review-dates"><span><strong>Período</strong> ${rangeLabel()}</span><span><strong>Comparación</strong> ${rangeLabel(state.period)}</span></div>${reviewMetrics(list,now,before)}${lossTable(now)}${marketsTable(list)}${actionList()}</div>`;
  }

  function integrations() {
    const health = window.SueloGrowthGovernance ? window.SueloGrowthGovernance.renderIntegrationHealth() : '';
    return `<div class="stack"><div class="notice">Datos de demostración. Las fuentes esperan credenciales de lectura y validación de sus datos.</div>${health}<div class="integration-grid">${integrationList.map((item) => `<section class="card"><span class="chip amber">Pendiente de conexión</span><h2>${item.title}</h2><p>${item.fields}</p><p><strong>Responsable</strong> · ${item.owner}</p><button class="button secondary" type="button" data-source="${item.key}">Ver configuración</button></section>`).join('')}</div></div>`;
  }

  function render() {
    if (['#kpis', '#metas'].includes(location.hash)) history.replaceState(null, '', '#resumen');
    const store = window.SueloGrowthStore;
    const page = currentPage();
    const [label, title, description] = pages[page];
    const list = filterRows();
    const now = summary(list);
    const beforeList = filterRows(state.period);
    const before = summary(beforeList);
    const campaignsNow = campaignRows(list);
    const roleInfo = store ? store.getRoleInfo() : { id: 'admin', short: 'Admin', canWrite: true };
    const excludeTests = store ? store.state.excludeTestEvents : true;
    $('#breadcrumb').textContent = label;
    $('#page-title').textContent = title;
    $('#page-desc').textContent = description;
    const roleBadge = $('#role-badge');
    if (roleBadge) {
      roleBadge.textContent = `Rol: ${roleInfo.short}`;
      roleBadge.classList.toggle('amber', roleInfo.id === 'operator');
      roleBadge.classList.toggle('green', roleInfo.id === 'admin');
    }
    const testFilterBtn = $('#test-filter');
    if (testFilterBtn) {
      testFilterBtn.disabled = !growth.canSetExcludeTestEvents();
      testFilterBtn.setAttribute('aria-pressed', String(excludeTests));
      testFilterBtn.textContent = excludeTests ? 'Pruebas excluidas' : 'Pruebas visibles';
    }
    const showFilters = !['integraciones', 'pauta', 'experimentos', 'plan', 'comunicaciones', 'contenido', 'gobierno', 'oferta', 'campanas'].includes(page);
    $('#filters').hidden = !showFilters;
    $('#report-scope').hidden = !showFilters;
    $('#report-scope').textContent = rangeLabel() + ' · Comparación con ' + rangeLabel(state.period) + (excludeTests ? ' · Eventos de prueba excluidos' : ' · Incluyendo eventos de prueba (modo auditoría)');
    $('#period').value = state.period;
    $('#city').value = state.city;
    $('.filter-reset').hidden = state.period === 28 && state.channel === 'todos' && state.city === 'todas' && state.segment === 'clientes' && excludeTests;
    const canExport = showFilters || ['oferta', 'contenido', 'gobierno'].includes(page);
    $('#export').hidden = !canExport || (page === 'seo' && state.city !== 'todas');
    const exportLabel = page === 'revision' ? 'Exportar mercados'
      : page === 'seo' ? 'Exportar consultas'
        : page === 'direccion' ? 'Exportar resumen CEO'
          : page === 'gobierno' ? 'Exportar auditoría'
            : page === 'oferta' ? 'Exportar brecha oferta'
              : 'Exportar CSV';
    $('#export span').textContent = exportLabel;
    $('#export').setAttribute('aria-label', exportLabel);
    $('.demo-badge').hidden = ['pauta', 'experimentos', 'plan', 'comunicaciones', 'contenido', 'gobierno', 'campanas'].includes(page);
    if (page === 'seo') $('#channel').value = 'seo';
    else $('#channel').value = state.channel;
    $('#channel').disabled = page === 'seo';
    for (const link of $('#nav').querySelectorAll('a')) link.removeAttribute('aria-current');
    $('#nav').querySelector(`[href="#${page}"]`).setAttribute('aria-current','page');
    document.querySelectorAll('[data-segment]').forEach((btn) => btn.setAttribute('aria-pressed', btn.dataset.segment === state.segment));
    const ctx = {
      summaryNow: now,
      period: state.period,
      campaigns: campaignsNow,
      showDialog,
      toast,
      getOpenActions: () => growth.state.decisions.filter((a) => a.status !== 'resuelta'),
      onRoleChange: render,
    };
    const testWarning = !excludeTests
      ? '<div class="notice notice-warn"><strong>Eventos de prueba visibles:</strong> en operación comercial real mantener activo «Pruebas excluidas» para no contaminar tasas ni costos.</div>'
      : '';
    const section = {
      resumen: () => `<div class="stack overview">${testWarning}${pilotMetrics(now,before)}<div class="overview-grid">${chart(list,beforeList)}${channelOverview(list)}</div><div class="overview-operations">${goalCard(now)}${operations(now)}${reviewShortcut(now)}</div>${campaignTable(list,true)}<div class="two-up">${audience(list)}${geography(list)}</div></div>`,
      adquisicion: () => `<div class="stack">${testWarning}${acquisitionMetrics(now,before)}${chart(list,beforeList)}<div id="campaign-report">${campaignTable(list)}</div>${window.SueloGrowthOps ? window.SueloGrowthOps.renderCampaignGuardrails(campaignsNow, now, ctx) : ''}<div class="notice">Alcance y frecuencia corresponden a Meta para la consulta agregada. El CAC de medios usa adquisiciones atribuidas en el registro comercial.</div></div>`,
      audiencias: () => `<div class="stack">${testWarning}<div class="two-up">${audience(list)}${geography(list)}</div>${adGeography(list)}${origins(list)}<div class="notice">Edad agregada por plataforma. Los proveedores pueden limitar los desgloses. El mercado indica dónde se busca o publica el inmueble.</div></div>`,
      embudos: () => `<div class="stack">${testWarning}<div class="two-up">${funnel(now)}${funnelTimingTable()}</div>${funnelByChannelTable(list)}<div class="two-up">${origins(list)}${operations(now)}</div>${agent() ? card('Oferta activada','Inventario publicado por agentes activados',`<strong>${fmt(now.total.liveListings)} fichas publicadas</strong>`) : ''}</div>`,
      revision: () => review(list,now,before),
      seo: () => seo(rows.filter((row) => row.segment === state.segment && row.channel === 'seo' && row.day < state.period && (state.city === 'todas' || row.city === state.city))),
      integraciones: () => integrations(),
    };
    if (page === 'campanas') {
      window.SueloCampaignPlan.mount($('#view'));
      return;
    }
    if (page === 'pauta') {
      window.SueloAds.mount($('#view'));
      return;
    }
    if (page === 'experimentos') {
      window.SueloExperiments.mount($('#view'), showDialog, toast);
      return;
    }
    if (page === 'plan') {
      window.SueloGrowthPlan.mount($('#view'));
      return;
    }
    if (page === 'comunicaciones') {
      window.SueloCommunications.mount($('#view'), toast);
      return;
    }
    if (page === 'direccion' && window.SueloGrowthGovernance) {
      window.SueloGrowthGovernance.mountCeo($('#view'), ctx);
      return;
    }
    if (page === 'control' && window.SueloGrowthOps) {
      window.SueloGrowthOps.mountControl($('#view'), ctx);
      return;
    }
    if (page === 'oferta' && window.SueloGrowthOps) {
      window.SueloGrowthOps.mountSupply($('#view'), ctx);
      return;
    }
    if (page === 'contenido' && window.SueloGrowthContent) {
      window.SueloGrowthContent.mount($('#view'), ctx);
      return;
    }
    if (page === 'gobierno' && window.SueloGrowthGovernance) {
      window.SueloGrowthGovernance.mountGovernance($('#view'), ctx);
      return;
    }
    $('#view').innerHTML = section[page]();
  }

  function showDialog(markup) {
    $('#dialog-content').innerHTML = markup;
    $('#dialog-content h2').id = 'dialog-title';
    $('#dialog').showModal();
    return $('#dialog');
  }

  function closeButton() {
    return '<div class="dialog-actions"><button class="button secondary" type="button" data-action="close">Cerrar</button></div>';
  }

  function showKpi(id) {
    const entry = kpis[id];
    if (!entry || !Object.hasOwn(kpis, id)) return;
    showDialog(`<h2>${entry.title}</h2>${definition(entry)}${closeButton()}`);
  }

  function showGoals() {
    if (!growth.isAdmin() && growth.mode !== 'local') {
      toast('Solo el rol Administrador puede editar metas.');
      return;
    }
    if (!growth.canWrite()) return;
    const items = goalItems(summary(filterRows()));
    showDialog(`<form id="goal-form" class="dialog-form"><h2>Editar metas de ${state.segment}</h2><p class="card-note">Total de los últimos 28 días</p>${items.map((item, index) => `<label>${item.label}${item.unit === 'percent' ? ' (%)' : ''}<input name="goal-${index}" type="number" min="1" ${item.unit === 'percent' ? 'max="100"' : ''} required value="${item.target}"></label>`).join('')}<div class="dialog-actions"><button class="button secondary" type="button" data-action="close">Cancelar</button><button class="button" type="submit">Guardar metas</button></div></form>`);
  }

  function showReviewAction(id) {
    if (window.SueloGrowthStore && !window.SueloGrowthStore.canWrite()) {
      toast('Tu rol actual (Analista) es de solo lectura.');
      return;
    }
    const record = growth.state.decisions.find((action) => action.id === id && action.segment === state.segment);
    const field = (key) => escapeHtml(record?.[key]);
    showDialog(`<form id="review-form" class="dialog-form">
      <h2>${record ? 'Editar acción' : 'Registrar acción'}</h2>
      <p class="card-note">${agent() ? 'Agentes' : 'Clientes'} · Revisión semanal</p>
      <input type="hidden" name="id" value="${field('id')}">
      <label>Acción <input name="title" maxlength="160" value="${field('title')}" required></label>
      <label>Responsable <input name="owner" maxlength="80" value="${field('owner')}" required></label>
      <label>Fecha objetivo <input type="date" name="due" value="${field('due')}"></label>
      <label>Estado <select name="status">${Object.entries(actionStates).map(([key,label]) => `<option value="${key}" ${record?.status === key ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
      <div class="dialog-actions"><button class="button secondary" type="button" data-action="close">Cancelar</button><button class="button" type="submit">Guardar acción</button></div>
    </form>`);
  }

  async function saveReviewAction(form) {
    if (window.SueloGrowthStore && !window.SueloGrowthStore.canWrite()) {
      toast('Tu rol actual (Analista) es de solo lectura.');
      return;
    }
    const id = form.get('id');
    const index = growth.state.decisions.findIndex((action) => action.id === id && action.segment === state.segment);
    const record = {
      id: index < 0 ? crypto.randomUUID() : id, segment:state.segment,
      title:form.get('title').trim(), owner:form.get('owner').trim(), due:form.get('due'), status:form.get('status'),
    };
    if (!record.title || !record.owner) {
      toast('Escribe una acción y un responsable.');
      return;
    }
    const next = [...growth.state.decisions];
    if (index < 0) next.unshift(record);
    else next[index] = record;
    if (!await growth.saveCollection('decisions', next, 'Revisión semanal',
      index < 0 ? 'Acción creada' : 'Acción editada', `${record.title} (${record.owner} · ${record.status}).`)) return;
    $('#dialog').close();
    render();
    toast('Acción guardada');
  }

  function showSource(key) {
    const item = integrationList.find((source) => source.key === key);
    if (!item) return;
    const paid = key === 'meta' || key === 'google';
    showDialog(`<div class="stack"><h2>${item.title}</h2><div class="notice">Responsable · ${item.owner}</div><p>${item.fields}</p><p>${item.setup}</p>${paid ? '<a href="#pauta" class="link-button" data-ads-link>Consultar estado en Pauta real</a>' : ''}${item.link ? `<a class="link-button" href="${item.link}" target="_blank" rel="noopener noreferrer">Documentación de la fuente</a>` : ''}</div>${closeButton()}`);
    $('#dialog').querySelector('[data-ads-link]')?.addEventListener('click', () => $('#dialog').close());
  }

  function showCampaign(index) {
    const record = campaignRows(filterRows())[index];
    if (!record) return;
    const source = sources[record.channel];
    const content = [
      ['Impresiones', record.impressions ? fmt(record.impressions) : '—'],
      ['Consultas recibidas', fmt(record.leads)], [resultLabel(), fmt(record.result)],
      ['Inversión', source.paid ? usd(record.spend) : '—'],
      ['Costo por conversión de pauta', source.paid ? usd(divide(record.spend, record.paidConversions)) : '—'],
    ];
    showDialog(`<div class="stack" data-strategy="${campaignScope(record)}" data-strategy-title="${escapeHtml(record.name)}"><h2>${escapeHtml(record.name)}</h2><div class="notice">${source.name} · ${rangeLabel()} · ${state.segment}</div><div>${content.map(([label, value]) => `<div class="source-line"><span>${label}</span><strong>${value}</strong></div>`).join('')}</div>${strategy.brief(['objective','owner','next','considerations'])}${strategy.button()}</div>${closeButton()}`);
  }

  let toastTimer;
  function toast(message) {
    const element = $('#toast');
    element.textContent = message;
    element.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { element.hidden = true; }, 2500);
  }

  function exportCSV() {
    const page = currentPage();
    const isSeo = page === 'seo';
    const list = isSeo
      ? rows.filter((row) => row.segment === state.segment && row.channel === 'seo' && row.day < state.period && (state.city === 'todas' || row.city === state.city))
      : filterRows();
    const data = page === 'direccion' && window.SueloGrowthGovernance
      ? window.SueloGrowthGovernance.exportCeoCsv({ summaryNow: summary(list), period: state.period })
      : page === 'control' && window.SueloGrowthOps
        ? window.SueloGrowthOps.exportControlCsv()
        : page === 'oferta' && window.SueloGrowthOps
          ? window.SueloGrowthOps.exportSupplyCsv()
          : page === 'contenido' && window.SueloGrowthContent
            ? window.SueloGrowthContent.exportCsv()
            : page === 'gobierno' && window.SueloGrowthStore
              ? window.SueloGrowthStore.exportAuditRows()
              : isSeo ? [
                ['Datos','Público','Período','Consulta','Página','Clics','Impresiones','CTR %','Posición media'],
                ...seoRows(aggregate(list)).map((row) => ['Demostración',state.segment,rangeLabel(),row.query,row.page,row.clicks,row.impressions,row.ctr?.toFixed(2),row.position]),
              ] : page === 'revision' ? [
                ['Datos','Público','Período','Filtro','Mercado','Consultas','Casos calificados',resultLabel(),'% Consulta a resultado','% Respuesta en plazo','Costo por resultado USD'],
                ...marketRows(list).map((row) => ['Demostración',state.segment,rangeLabel(),filterLabel(),row.city,row.leads,row.qualified,row.result,row.conversion?.toFixed(2),row.sla?.toFixed(2),row.cost?.toFixed(2)]),
              ] : [
                ['Datos', 'Público', 'Inicio', 'Fin', 'Filtro', 'Origen', 'Campaña', 'Gasto USD', 'Impresiones', 'Clics', 'CPC USD', 'Consultas', 'Pertinentes', resultLabel(), 'CAC medios USD'],
                ...(page === 'adquisicion' ? visibleCampaigns(campaignRows(list)) : campaignRows(list)).map((record) => {
                  const source = sources[record.channel];
                  return ['Demostración', state.segment, new Date(end - (state.period - 1) * dayMs).toISOString().slice(0,10), date, filterLabel(), source.name, record.name,
                    source.paid ? record.spend.toFixed(2) : '', record.impressions || '', record.impressions ? record.clicks : '',
                    source.paid ? divide(record.spend,record.clicks)?.toFixed(2) : '', record.leads, record.qualified,
                    record.result, source.paid ? divide(record.spend,agent() ? record.result : record.acquired)?.toFixed(2) : ''];
                }),
              ];
    const csv = data.map((record) => record.map((value) => {
      const cell = typeof value === 'string' && /^[\s\uFEFF]*[=+@-]/.test(value) ? "'" + value : String(value ?? '');
      return `"${cell.replaceAll('"', '""')}"`;
    }).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type:'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `suelo-growth-${state.segment}-${currentPage()}-demo.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    window.SueloGrowthStore?.recordAudit('Exportación', 'CSV generado', `Vista ${currentPage()} (${state.segment}).`);
    toast('CSV de demostración exportado');
  }

  function toggleMenu(force) {
    const open = $('#sidebar').classList.toggle('open', force);
    $('#menu').setAttribute('aria-expanded', String(open));
  }

  $('#nav').innerHTML = navGroups.map(([name, ids]) => `<div class="nav-group"><p class="nav-label">${name}</p>${ids.map((id) => {
    const [label,,,symbol] = pages[id];
    return `<a class="nav-link" href="#${id}">${icon(symbol)}${label}</a>`;
  }).join('')}</div>`).join('');
  document.querySelectorAll('[data-icon]').forEach((element) => { element.innerHTML = icon(element.dataset.icon); });
  $('#channel').innerHTML = `<option value="todos">Todos los orígenes</option>${Object.entries(sources).map(([key, source]) => `<option value="${key}">${source.name}</option>`).join('')}`;
  $('#city').innerHTML = `<option value="todas">Todos los mercados</option>${cities.map((city) => `<option>${city}</option>`).join('')}`;
  $('#source-shortcut').addEventListener('click', () => { location.hash = 'integraciones'; toggleMenu(false); });
  $('#menu').addEventListener('click', () => toggleMenu(!$('#sidebar').classList.contains('open')));
  $('.skip').addEventListener('click', (event) => {
    event.preventDefault();
    $('#main').focus();
  });
  $('#export').addEventListener('click', exportCSV);
  window.addEventListener('hashchange', () => { toggleMenu(false); render(); window.scrollTo(0,0); });
  document.addEventListener('input', (event) => {
    if (event.target.id !== 'campaign-query' || event.isComposing) return;
    state.campaignQuery = event.target.value;
    const position = event.target.selectionStart;
    $('#campaign-report').innerHTML = campaignTable(filterRows());
    $('#campaign-query').focus();
    $('#campaign-query').setSelectionRange(position, position);
  });
  document.addEventListener('change', (event) => {
    const id = event.target.id;
    if (id === 'campaign-sort') {
      state.campaignSort = event.target.value;
      $('#campaign-report').innerHTML = campaignTable(filterRows());
      $('#campaign-sort').focus();
    }
    if (['period','channel','city','demography','chart-metric'].includes(id)) {
      state[id === 'chart-metric' ? 'metric' : id] = id === 'period' ? Number(event.target.value) : event.target.value;
      render();
      if (id === 'demography' || id === 'chart-metric') document.getElementById(id)?.focus();
    }
  });
  document.addEventListener('click', async (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.segment) { state.segment = button.dataset.segment; render(); }
    if (button.dataset.channel) {
      state.channel = state.channel === button.dataset.channel ? 'todos' : button.dataset.channel;
      render();
      $(`[data-channel="${button.dataset.channel}"]`)?.focus();
    }
    if (button.dataset.action === 'reset-filters') {
      Object.assign(state, { segment:'clientes', period:28, channel:'todos', city:'todas', campaignQuery:'', campaignSort:'leads' });
      if (growth.canSetExcludeTestEvents() && !growth.state.excludeTestEvents) {
        await growth.setExcludeTestEvents(true);
      }
      render();
      $('#period').focus();
    }
    if (button.dataset.action === 'toggle-tests' && growth.canSetExcludeTestEvents()) {
      await growth.setExcludeTestEvents(!growth.state.excludeTestEvents);
      render();
      $('#test-filter')?.focus();
    }
    if (button.dataset.action === 'open-roles') {
      location.hash = 'gobierno';
      toggleMenu(false);
    }
    if (button.dataset.action === 'edit-thresholds' && window.SueloGrowthOps) {
      window.SueloGrowthOps.openThresholdsDialog(showDialog, toast, render);
    }
    if (button.dataset.action === 'compare') {
      state.compare = !state.compare;
      render();
      $('#chart-compare').focus();
    }
    if (button.dataset.action === 'goals') showGoals();
    if (button.dataset.kpi) showKpi(button.dataset.kpi);
    if (button.dataset.action === 'new-review') showReviewAction();
    if (button.dataset.editAction) showReviewAction(button.dataset.editAction);
    if (button.dataset.action === 'close') $('#dialog').close();
    if (button.dataset.source) showSource(button.dataset.source);
    if (button.dataset.campaignLayout) {
      state.campaignLayout = button.dataset.campaignLayout;
      $('#campaign-report').innerHTML = campaignTable(filterRows());
      $(`[data-campaign-layout="${state.campaignLayout}"]`).focus();
    }
    if (button.dataset.campaign !== undefined) showCampaign(Number(button.dataset.campaign));
  });
  $('#dialog').addEventListener('submit', async (event) => {
    if (event.target.matches('#review-form')) {
      event.preventDefault();
      await saveReviewAction(new FormData(event.target));
      return;
    }
    if (event.target.id !== 'goal-form') return;
    event.preventDefault();
    const form = new FormData(event.target);
    if (!growth.canWrite() || (growth.mode !== 'local' && !growth.isAdmin())) return;
    const targets = [0, 1, 2].map((index) => Number(form.get(`goal-${index}`)));
    const next = { ...growth.state.goals, [state.segment]: targets };
    if (!await growth.saveCollection('goals', next, 'Metas', 'Metas actualizadas',
      `${state.segment}: ${targets.join(' / ')}.`)) return;
    $('#dialog').close();
    render();
    toast('Metas actualizadas');
  });
  window.addEventListener('growth-session-change', () => {
    $('#dialog').close();
    $('#dialog-content').replaceChildren();
    render();
  });
  render();
})();
