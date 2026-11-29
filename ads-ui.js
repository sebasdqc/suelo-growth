(() => {
  const strategy = window.SueloStrategy;
  const sources = ['meta', 'google'];
  const names = { meta: 'Meta Ads', google: 'Google Ads' };
  const labels = {
    pending: 'Pendiente de acceso', connected: 'Datos de la API', imported: 'Archivo de Ads Manager',
    error: 'Error de consulta', loading: 'Consultando', offline: 'Servidor local pendiente',
    preview: 'Sin conexión en esta vista',
  };
  const number = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 });
  const countryNames = new Intl.DisplayNames(['es'], {type:'region'});
  const fmt = (value) => typeof value === 'number' && Number.isFinite(value) ? number.format(value) : '—';
  const money = (value, currency) => value === null || value === undefined ? '—' : (currency || '') + ' ' + fmt(value);
  const esc = (value) => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const currentDate = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Caracas', year:'numeric', month:'2-digit', day:'2-digit'});
  const todayParts = Object.fromEntries(currentDate.formatToParts(new Date()).map(({type,value}) => [type,value]));
  const today = Date.parse([todayParts.year,todayParts.month,todayParts.day].join('-'));
  const day = 864e5;
  const iso = (time) => new Date(time).toISOString().slice(0,10);
  let range = { start:iso(today - 7 * day), end:iso(today - day) };
  let reports = {};
  let imported;
  let run = 0;
  let liveHost;

  function statusReport(source, status) {
    return { source, status };
  }

  function table(title, cols, rows, empty) {
    const header = cols.map((label) => `<th scope="col">${esc(label)}</th>`).join('');
    const body = rows.map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('');
    return `<details class="ads-detail"><summary>${esc(title)}</summary><div class="table-wrap" tabindex="0" role="region" aria-label="${esc(title)}"><table><thead><tr>${header}</tr></thead><tbody>${body || `<tr><td colspan="${cols.length}">${esc(empty)}</td></tr>`}</tbody></table></div></details>`;
  }

  function available(source) {
    const result = reports[source] || statusReport(source, 'offline');
    return source === 'meta' && imported?.start === range.start && imported?.end === range.end && result.status !== 'connected'
      ? { ...imported, status:'imported', source } : result;
  }

  function showReport(source) {
    const report = available(source);
    const ok = ['connected','imported'].includes(report.status);
    const codes = {
      access:'Revisa los permisos de lectura, el ID de cuenta y la autorización del proyecto o la app.',
      quota:'La plataforma aplicó su límite de consultas. Puedes reintentar en unos minutos.',
      request:'Revisa la configuración y vuelve a consultar. La plataforma no devolvió un informe válido.',
    };
    const statusText = {
      error:codes[report.reason] || codes.request,
      pending:'Configura las credenciales de esta fuente en el servidor.',
      loading:'Solicitando el informe a la plataforma.',
      offline:'Inicia el servidor de integración con node dashboard/server.mjs y abre la URL local.',
      preview:'Los informes de esta fuente estarán disponibles en el panel conectado.',
    };
    const head = `<div class="card-head"><div><h2>${names[source]}</h2>${ok ? `<p class="card-note">${esc(report.currency)}${report.timezone ? ' · ' + esc(report.timezone) : ''}</p>` : ''}</div><span class="chip ${ok ? 'green' : 'amber'}">${labels[report.status]}</span></div>`;
    if (!ok) {
      return `<section class="card">${head}<p class="empty">${esc(statusText[report.status])}${report.code ? ' (' + esc(report.code) + ')' : ''}</p></section>`;
    }

    const totals = report.totals;
    const cpc = (stats) => stats.clicks && stats.spend !== null ? money(stats.spend / stats.clicks, report.currency) : '—';
    const ctr = (stats) => stats.impressions && stats.clicks !== null ? fmt(100 * stats.clicks / stats.impressions) + ' %' : '—';
    const values = [['Inversión',money(totals.spend, report.currency)], ['Impresiones',fmt(totals.impressions)], ['Clics totales',fmt(totals.clicks)], ['CPC',cpc(totals)], ['CTR',ctr(totals)]];
    if (source === 'meta') values.push(['Alcance de cuenta', fmt(totals.reach)]);
    else values.push(['Conversiones de Google', fmt(totals.conversions)]);

    const main = `<div class="ads-stats">${values.map(([label, value]) => `<div><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('')}</div>`;
    const campaigns = `<details class="ads-detail ads-campaigns"><summary>Campañas · ${report.campaigns.length}</summary>
      <div class="ads-campaign-list">${report.campaigns.map((row) => `<article class="card campaign-tile" style="--source:${source === 'meta' ? '#4e64fa' : '#e48243'}"
        data-strategy="ads:${source}:${esc(row.id)}" data-strategy-title="${esc(row.name)}">
        <header><h3>${esc(row.name)}</h3><p class="card-note">ID ${esc(row.id)}</p></header>
        <dl class="campaign-metrics">
          ${[['Inversión', money(row.spend, report.currency)], ['Impresiones', fmt(row.impressions)], ['Clics', fmt(row.clicks)],
            ['CPC', cpc(row)], [source === 'meta' ? 'Alcance' : 'Conversiones', fmt(source === 'meta' ? row.reach : row.conversions)]]
            .map(([label,value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}
        </dl>
        ${strategy.brief(['objective','owner','next','considerations'])}
        ${strategy.button()}
      </article>`).join('') || '<p class="empty">Sin filas de campañas para este período.</p>'}</div>
    </details>`;
    const actions = source === 'meta' && report.status === 'connected'
      ? table('Acciones reportadas por Meta', ['Tipo de acción', 'Total'], totals.actions.map((action) => [action.name, fmt(action.value)]), 'Meta no devolvió acciones para este período.') : '';
    const sections = report.status === 'connected' ? [
      ['Edad agregada', report.age, false], ['País de la audiencia', report.geo, true],
    ].map(([title, section, country]) => {
      const label = (value) => country && /^[A-Z]{2}$/.test(value) ? countryNames.of(value) : value;
      return table(title, ['Segmento', 'Impresiones', 'Clics', 'Importe'],
        section.rows.map((row) => [label(row.label), fmt(row.impressions), fmt(row.clicks), money(row.spend,report.currency)]),
        section.status === 'ok' ? 'La plataforma no devolvió desgloses para el período.' : 'Desglose no disponible para esta consulta.');
    }).join('') : '';

    return `<section class="card">${head}${report.status === 'imported' ? '<p class="notice">Carga manual. El alcance por campaña está disponible si venía en el CSV. Para obtener el alcance de cuenta se necesita el agregado de Meta.</p>' : ''}
      ${main}${campaigns}${actions}${sections}</section>`;
  }

  function update() {
    liveHost?.querySelector('#ads-reports')?.replaceChildren();
    const target = liveHost?.querySelector('#ads-reports');
    if (target) target.innerHTML = sources.map(showReport).join('');
  }

  async function load() {
    const attempt = ++run;
    const query = '?' + new URLSearchParams(range);
    reports = Object.fromEntries(sources.map((source) => [source, statusReport(source, location.protocol === 'file:' ? 'offline' : 'loading')]));
    update();
    if (location.protocol === 'file:') return;
    await Promise.all(sources.map(async (source) => {
      let result;
      try {
        const response = await fetch('/api/ads/' + source + query);
        if (!response.ok) throw new Error();
        result = await response.json();
        if (result.source !== source || !labels[result.status]) throw new Error();
      } catch {
        result = statusReport(source, 'offline');
      }
      if (run !== attempt) return;
      reports[source] = result;
      update();
    }));
  }

  function splitCsv(input) {
    const text = input.replace(/^\uFEFF/, '');
    const first = text.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, '');
    const separator = first.includes(';') ? ';' : ',';
    const rows = [];
    let row = [], field = '', quoted = false;
    for (let i = 0; i < text.length; i += 1) {
      const char = text[i];
      if (char === '"') {
        if (quoted && text[i + 1] === '"') { field += '"'; i += 1; }
        else quoted = !quoted;
      } else if (!quoted && char === separator) {
        row.push(field.trim()); field = '';
      } else if (!quoted && char === '\n') {
        row.push(field.trim()); rows.push(row); row = []; field = '';
      } else field += char;
    }
    if (quoted) throw new Error('El CSV tiene una comilla sin cerrar.');
    row.push(field.trim()); rows.push(row);
    return rows.filter((entry) => entry.some(Boolean));
  }

  function readMetaCsv(text) {
    const [head = [], ...body] = splitCsv(text);
    const headers = head.map((name) => name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
    const idx = (...names) => names.map((name) => headers.indexOf(name)).find((index) => index >= 0);
    const fields = {
      id:idx('campaign id','id de la campana','identificador de la campana'),
      name:idx('campaign name','nombre de la campana'),
      start:idx('reporting starts','inicio del informe','inicio del reporte'),
      end:idx('reporting ends','fin del informe','fin del reporte'),
      impressions:idx('impressions','impresiones'),
      clicks:idx('clicks (all)','clics (todos)'),
      reach:idx('reach','alcance'),
      spend:headers.findIndex((key) => /^(amount spent|importe gastado) \([a-z]{3}\)$/.test(key)),
    };
    if (!body.length || ['id','name','start','end','impressions','clicks','spend'].some((key) => fields[key] === undefined || fields[key] < 0)) {
      throw new Error('Incluye ID y nombre de campaña, inicio y fin, importe con moneda, impresiones y clics (todos).');
    }
    const metric = (value) => {
      if (!/^\d+(?:\.\d+)?$/.test(value || '')) throw new Error('Usa valores numéricos sin separadores de miles y con punto decimal.');
      return Number(value);
    };
    const seen = new Set();
    const start = body[0][fields.start], end = body[0][fields.end];
    if (start !== range.start || end !== range.end) throw new Error('El período del CSV debe coincidir con las fechas seleccionadas.');
    const campaigns = body.map((row) => {
      const id = row[fields.id];
      if (row[fields.start] !== start || row[fields.end] !== end || !/^\d+$/.test(id || '') || seen.has(id)) {
        throw new Error('Exporta una fila por campaña, para un solo período y sin desgloses.');
      }
      seen.add(id);
      return {
        id, name:row[fields.name], spend:metric(row[fields.spend]), impressions:metric(row[fields.impressions]),
        clicks:metric(row[fields.clicks]), reach:row[fields.reach] ? metric(row[fields.reach]) : null,
      };
    });
    const currency = headers[fields.spend].match(/\(([a-z]{3})\)$/)[1].toUpperCase();
    const totals = Object.fromEntries(['spend','impressions','clicks'].map((key) => [key, campaigns.reduce((sum,row) => sum + row[key],0)]));
    return { start,end,currency, campaigns, totals };
  }

  function mount(host) {
    liveHost = host;
    if (document.querySelector('meta[name="suelo-static-preview"]')) {
      reports = Object.fromEntries(sources.map((source) => [source, statusReport(source, 'preview')]));
      host.innerHTML = `<div class="stack">
        <div class="notice">Vista de demostración. Las integraciones de pauta están pendientes.</div>
        <div class="stack" id="ads-reports"></div>
      </div>`;
      update();
      return;
    }

    host.innerHTML = `<div class="stack">
      <div class="notice">Pauta en cuentas reales. Los resultados comerciales y el CAC se validarán con el registro de Suelo. Cada plataforma conserva la moneda, fecha y atribución de su cuenta.</div>
      <form class="ads-controls" id="ads-range">
        <label>Desde <input type="date" name="start" value="${range.start}" required></label>
        <label>Hasta <input type="date" name="end" value="${range.end}" required></label>
        <button class="button secondary" type="submit">Consultar fuentes</button>
      </form>
      <div id="ads-feedback" role="status"></div>
      <div class="stack" id="ads-reports"></div>
      <section class="card">
        <h2>Cargar reporte de Meta</h2>
        <p class="card-note">Exporta los resultados a nivel campaña, sin desgloses, para el mismo rango y en CSV. El archivo se lee en este navegador durante la sesión.</p>
        <label class="ads-file">Reporte CSV de Ads Manager <input id="ads-file" type="file" accept=".csv,text/csv"></label>
      </section>
    </div>`;
    host.querySelector('#ads-range').addEventListener('submit', (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const next = { start:form.get('start'), end:form.get('end') };
      const span = (Date.parse(next.end) - Date.parse(next.start)) / day;
      const feedback = host.querySelector('#ads-feedback');
      if (!(span >= 0 && span < 90)) {
        feedback.textContent = 'Elige un rango válido de hasta 90 días.';
        return;
      }
      range = next;
      feedback.textContent = '';
      load();
    });
    host.querySelector('#ads-file').addEventListener('change', async (event) => {
      const input = event.target;
      const [file] = input.files;
      if (!file) return;
      const feedback = host.querySelector('#ads-feedback');
      try {
        if (file.size > 5 * 1024 * 1024) throw new Error('El reporte debe ocupar hasta 5 MB.');
        imported = readMetaCsv(await file.text());
        feedback.textContent = 'Reporte de Meta cargado para el período.';
        update();
      } catch (error) {
        feedback.textContent = error.message;
      } finally {
        input.value = '';
      }
    });
    load();
  }
  window.SueloAds = { mount };
})();
