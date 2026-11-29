(() => {
  const strategy = window.SueloStrategy;
  const storageKey = 'suelo-growth-experiments';
  const states = {
    borrador: 'Borrador', programado: 'Programado', activo: 'En curso',
    evaluado: 'Evaluado', pausado: 'Pausado',
  };
  const draft = {
    id: 'whatsapp-filtros',
    title: 'Perfilado de búsquedas abiertas en WhatsApp',
    segment: 'Clientes',
    channel: 'WhatsApp',
    owner: '',
    start: '',
    end: '',
    state: 'borrador',
    hypothesis: 'Pedir un dato por turno aumentará la proporción de búsquedas abiertas que recibe una opción pertinente y vigente.',
    control: 'Pedir los filtros principales juntos al inicio.',
    variant: 'Pedir un dato por turno y aprovechar lo que la persona ya indicó.',
    metric: 'Búsquedas que reciben al menos una opción pertinente y vigente',
    criterion: 'Antes de lanzar, acordar la ventana de conversión, el volumen mínimo por grupo y la mejora necesaria para adoptar el cambio.',
    guardrail: 'Revisar abandono por pregunta, tiempo hasta recibir una opción y solicitudes de visita.',
    decision: '',
  };
  const store = window.SueloGrowthStore;
  store.register('experiments', [draft], storageKey, Array.isArray);
  let filter = 'todos';

  const number = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 });
  const escape = (text) => String(text ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

  function result(record, group) {
    const total = record[group + 'Total'];
    const events = record[group + 'Events'];
    if (total === undefined || total === '' || events === undefined || events === '' || Number(total) <= 0) return null;
    return 100 * Number(events) / Number(total);
  }

  function resultMarkup(record) {
    const control = result(record, 'control');
    const variant = result(record, 'variant');
    if (control === null || variant === null) return '';
    const delta = variant - control;
    return `<dl class="experiment-results">
      <div><dt>Control</dt><dd>${number.format(control)} %</dd><small>${escape(record.controlEvents)} de ${escape(record.controlTotal)}</small></div>
      <div><dt>Variante</dt><dd>${number.format(variant)} %</dd><small>${escape(record.variantEvents)} de ${escape(record.variantTotal)}</small></div>
      <div><dt>Diferencia observada</dt><dd>${delta > 0 ? '+' : ''}${number.format(delta)} pp</dd></div>
    </dl>`;
  }

  function card(record) {
    const window = [record.start, record.end].filter(Boolean).join(' → ');
    return `<article class="card experiment-card" data-strategy="experiment:${escape(record.id)}" data-strategy-title="${escape(record.title)}">
      <div class="card-head"><div><h2 data-strategy-field="title">${escape(record.title)}</h2><p class="card-note">${[record.segment, record.channel, record.owner, window].filter(Boolean).map(escape).join(' · ')}</p></div><span class="chip ${record.state === 'evaluado' ? 'green' : ''}">${states[record.state] || states.borrador}</span></div>
      <p class="experiment-hypothesis" data-strategy-field="hypothesis">${escape(record.hypothesis)}</p>
      <dl class="experiment-design"><div><dt>Control</dt><dd data-strategy-field="control">${escape(record.control)}</dd></div><div><dt>Variante</dt><dd data-strategy-field="variant">${escape(record.variant)}</dd></div></dl>
      <p class="card-note"><strong>Métrica principal</strong> · <span data-strategy-field="metric">${escape(record.metric)}</span></p>
      <p class="card-note"><strong>Criterio de éxito</strong> · <span data-strategy-field="acceptance">${escape(record.criterion)}</span></p>
      ${record.guardrail ? `<p class="card-note"><strong>Indicadores a vigilar</strong> · ${escape(record.guardrail)}</p>` : ''}
      ${resultMarkup(record)}
      ${record.decision ? `<p class="experiment-decision"><strong>Decisión</strong> · ${escape(record.decision)}</p>` : ''}
      ${strategy.brief(['considerations'])}
      ${strategy.button()}
      <button class="button secondary" type="button" data-edit-experiment="${escape(record.id)}">Editar registro local</button>
    </article>`;
  }

  function mount(host, showDialog, notify) {
    const canWrite = () => store.canWrite();
    function paint() {
      const shown = store.state.experiments.filter((record) => filter === 'todos' || record.state === filter);
      host.innerHTML = `<div class="stack"><div class="experiment-toolbar">
        <label>Estado <select id="experiment-filter"><option value="todos">Todos los estados</option>${Object.entries(states).map(([key,label]) => `<option value="${key}" ${key === filter ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
        <button class="button" type="button" data-new-experiment ${canWrite() ? '' : 'disabled'}>Nuevo experimento</button>
      </div>
      <div class="stack">${shown.map(card).join('') || '<p class="notice">No hay experimentos para este estado.</p>'}</div>
      <p class="card-note">Las tasas comparan los resultados observados de cada grupo.</p></div>`;
      host.querySelector('#experiment-filter').onchange = (event) => {
        filter = event.target.value;
        paint();
        host.querySelector('#experiment-filter').focus();
      };
      host.querySelector('[data-new-experiment]').onclick = () => edit();
      host.querySelectorAll('[data-edit-experiment]').forEach((button) => {
        if (!canWrite()) button.disabled = true;
        button.onclick = () => edit(store.state.experiments.find((record) => record.id === button.dataset.editExperiment));
      });
    }

    function edit(record = {}) {
      if (!canWrite()) {
        notify('Tu rol actual (Analista) es de solo lectura.');
        return;
      }
      const value = (key) => escape(record[key]);
      const text = (label, key, required = false) => `<label>${label}<textarea name="${key}" rows="2" maxlength="800" ${required ? 'required' : ''}>${value(key)}</textarea></label>`;
      const input = (label, key, type = 'text', attrs = '') => `<label>${label}<input type="${type}" name="${key}" value="${value(key)}" ${attrs}></label>`;
      const counts = (group, title) => `<fieldset><legend>${title}</legend><div class="experiment-fields">${input('Participantes',group + 'Total','number','min="1"')}${input('Eventos de éxito',group + 'Events','number','min="0"')}</div></fieldset>`;

      const dialog = showDialog(`<form id="experiment-form" class="dialog-form">
        <h2>${record.id ? 'Editar experimento' : 'Nuevo experimento'}</h2>
        ${input('Nombre','title','text','required maxlength="140"')}
        <div class="experiment-fields">
          <label>Público<select name="segment">${['Clientes','Agentes','Ambos'].map((name) => `<option ${name === record.segment ? 'selected' : ''}>${name}</option>`).join('')}</select></label>
          ${input('Canal','channel','text','maxlength="80"')}
          ${input('Responsable','owner','text','maxlength="80"')}
          <label>Estado<select name="state">${Object.entries(states).map(([key,label]) => `<option value="${key}" ${key === record.state ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
          ${input('Inicio','start','date')}${input('Cierre previsto','end','date')}
        </div>
        ${text('Hipótesis','hypothesis',true)}
        <div class="experiment-fields">${text('Control','control',true)}${text('Variante','variant',true)}</div>
        ${input('Métrica principal','metric','text','required maxlength="160"')}
        ${text('Criterio de éxito y volumen mínimo','criterion',true)}
        ${text('Indicadores a vigilar','guardrail')}
        ${counts('control','Resultados del control')}${counts('variant','Resultados de la variante')}
        ${text('Decisión y motivo','decision')}
        <p id="experiment-error" class="notice" role="alert" hidden></p>
        <div class="dialog-actions"><button class="button secondary" type="button" data-action="close">Cancelar</button><button class="button" type="submit">Guardar experimento</button></div>
      </form>`);

      dialog.querySelector('#experiment-form').onsubmit = async (event) => {
        event.preventDefault();
        const fields = Object.fromEntries([...new FormData(event.currentTarget)].map(([key, val]) => [key, val.trim()]));
        const error = validate(fields);
        const feedback = dialog.querySelector('#experiment-error');
        feedback.textContent = error || '';
        feedback.hidden = !error;
        if (error) {
          feedback.scrollIntoView({ block:'nearest' });
          return;
        }
        const updated = { id:record.id || crypto.randomUUID(), ...fields };
        const records = store.state.experiments;
        const next = record.id ? records.map((item) => item.id === record.id ? updated : item) : [updated, ...records];
        if (!await store.saveCollection('experiments', next, 'Experimentos',
          record.id ? 'Experimento editado' : 'Experimento creado', `${updated.title} (${states[updated.state] || updated.state}).`)) return;
        if (filter !== 'todos' && filter !== updated.state) filter = updated.state;
        dialog.close();
        paint();
        notify('Experimento guardado');
      };
    }

    paint();
  }

  function validate(fields) {
    const required = ['title', 'hypothesis', 'control', 'variant', 'metric', 'criterion'];
    if (required.some((key) => !fields[key])) return 'Completa el nombre, la hipótesis, los grupos, la métrica y el criterio de éxito.';
    if (fields.start && fields.end && fields.end < fields.start) return 'El cierre previsto debe ser igual o posterior al inicio.';
    for (const group of ['control','variant']) {
      const total = fields[group + 'Total'];
      const events = fields[group + 'Events'];
      if (total === '' && events === '') continue;
      if (total === '' || events === '' || Number(total) < 1 || Number(events) < 0 || Number(events) > Number(total)) {
        return 'Completa ambos conteos del grupo. Los eventos de éxito deben estar entre cero y el total de participantes.';
      }
    }
    if (fields.state === 'evaluado' && !fields.decision) return 'Registra la decisión y su motivo al marcar el experimento como evaluado.';
    return '';
  }

  window.SueloExperiments = { mount };
})();
