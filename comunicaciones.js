(() => {
  const { groups, examples, prompts, checks } = window.SueloCommunicationsContent;
  const tabs = [
    ['lineamientos', 'Lineamientos'],
    ['flujos', 'Flujos conversacionales'],
    ['biblioteca', 'Biblioteca de respuestas'],
    ['activacion', 'Bot y validación'],
  ];
  const pageSize = 12;
  const routes = [
    {
      title: 'Compradores e inquilinos',
      goal: 'Encontrar una opción pertinente y avanzar hacia una visita.',
      steps: [
        ['Entender la intención', 'Conservar anuncio, zona o ficha. Si es una búsqueda, confirmar compra o alquiler.'],
        ['Elegir cómo continuar', 'Ofrecer una búsqueda web probada para explorar o pedir solo los criterios faltantes para recibir ayuda.'],
        ['Atender la ficha', 'Confirmar vigencia, precio y condiciones con Comercial. Si pide visita, registrar su horario preferido y asignar el caso.'],
      ],
      tags: ['Lead_Cliente', 'Cliente_Web'],
    },
    {
      title: 'Propietarios',
      goal: 'Orientar a quien quiere vender, alquilar o actualizar su publicación.',
      steps: [
        ['Identificar qué quiere hacer', 'Distinguir vender, alquilar, corregir una publicación o revisar su titularidad.'],
        ['Explicar cómo funciona', 'Orientar sobre la publicación con un agente. Oferta y Aliados confirma requisitos, costos y condiciones vigentes.'],
        ['Conectar con el equipo', 'Conservar ciudad, zona, tipo y referencia si existe. Pedir un canal alternativo solo si facilita continuar y la persona lo elige.'],
      ],
      tags: ['Lead_Propietario'],
    },
    {
      title: 'Asesores e inmobiliarias',
      goal: 'Distinguir incorporación y soporte para llegar al equipo adecuado.',
      steps: [
        ['Identificar el estado', 'Preguntar si quiere incorporarse o si ya usa Suelo y necesita soporte.'],
        ['Incorporación', 'Confirmar si trabaja de forma independiente o con una inmobiliaria y qué zonas atiende. Compartir la ruta de registro probada.'],
        ['Soporte', 'Ubicar la ficha, cuenta o pantalla afectada. Conservar el problema y asignar al equipo correspondiente.'],
      ],
      tags: ['Lead_Asesor', 'Soporte_Asesor'],
    },
  ];

  const escape = (value) => String(value).replace(/[&<>"']/g, (char) =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
  const normalize = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const plain = (value) => value.replace(/\[([^\]]+)\]\(https?:\/\/[^\s)]+\)/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');
  const cases = groups.flatMap(({ name, columns, cases }, group) => cases.map(([question, ...answers]) => ({
    name, columns, question, answers, group,
    searchable: normalize([name, question, ...answers].join(' ')),
  })));

  function guidelines() {
    return `<div class="stack">
      <section class="card comms-banner">
        <div><h2>Ayuda a la persona a dar el siguiente paso</h2>
        <p>Suelo reúne inmuebles en venta y alquiler en Venezuela. La conversación ayuda a encontrar opciones, entender sus condiciones y coordinar con la persona que puede confirmarlas.</p></div>
        <button type="button" class="button secondary" data-comms-open="biblioteca">Buscar una respuesta</button>
      </section>
      <div class="comms-columns">
        <section class="card comms-card">
          <h2>Voz de Suelo</h2>
          <ul class="comms-list">
            <li><strong>Habla de tú, en español claro.</strong> Usa frases breves y conserva los términos que usó la persona.</li>
            <li><strong>Responde primero a la pregunta.</strong> Usa el menú para un saludo sin contexto. Si la persona ya dio zona, ficha u horario, retómalos.</li>
            <li><strong>Pide solo el dato que desbloquea el caso.</strong> Si hay varias preguntas sobre una ficha, resuelve juntas las que puedas y reúne lo pendiente en una sola derivación.</li>
            <li><strong>Cierra con un siguiente paso concreto.</strong> Explorar una búsqueda, confirmar un detalle, solicitar una visita o continuar con el equipo.</li>
          </ul>
        </section>
        <section class="card comms-card">
          <h2>Qué puede afirmar Suelo</h2>
          <ul class="comms-list">
            <li><strong>Cobertura.</strong> El catálogo reúne publicaciones en distintas ciudades de Venezuela. La disponibilidad y la coordinación se confirman por ficha.</li>
            <li><strong>Precio, vigencia y pagos.</strong> Confirma moneda, período y requisitos con el asesor. Las formas de pago dependen del propietario y de quien lleva la operación.</li>
            <li><strong>Visitas y Entrada en cuotas.</strong> Comunica una cita cuando el asesor la confirme. Explica el servicio en general y pasa cada evaluación al equipo del programa.</li>
            <li><strong>Promesas por validar.</strong> Verificación universal, ausencia de listados fantasma, historial por ficha, costos de publicación y acceso al contacto requieren respaldo antes de usarse en automatizaciones.</li>
          </ul>
        </section>
      </div>
      <section class="card comms-card">
        <h2>Continuidad entre canales</h2>
        <dl class="comms-channels">
          <div><dt>Comentarios públicos</dt><dd>Resuelve dudas generales. Lleva a privado visitas, pagos, reclamos y consultas específicas conservando la publicación de origen.</dd></div>
          <div><dt>Instagram y Messenger</dt><dd>Usa una sola bienvenida por entrada. Retoma el contexto del anuncio o la historia y continúa en la misma bandeja si es posible.</dd></div>
          <div><dt>WhatsApp</dt><dd>Ofrece el canal oficial probado si facilita avanzar. Conserva ficha o búsqueda. Kapso atiende WhatsApp.</dd></div>
        </dl>
      </section>
    </div>`;
  }

  function workflows() {
    return `<div class="stack">
      <section class="card comms-card">
        <div class="card-head"><div><h2>Cómo entra una conversación</h2><p class="card-note">Un DM, una historia o un anuncio pueden aportar contexto desde el primer mensaje.</p></div></div>
        <ol class="comms-sequence">
          <li><strong>Leer el motivo</strong><span>Si ya hay pregunta o ficha, ir directo al caso. Con un saludo, ofrecer opciones.</span></li>
          <li><strong>Elegir una ruta</strong><span>El piloto distingue buscar opciones, consultar ficha y hablar con el equipo. Identificar propietario o asesor cuando corresponda.</span></li>
          <li><strong>Resolver o derivar</strong><span>Ofrecer la acción siguiente y conservar los datos confirmados, la referencia y el origen disponible.</span></li>
        </ol>
      </section>
      <div class="comms-routes">${routes.map((route) => `<section class="card comms-card">
        <h2>${route.title}</h2><p class="card-note">${route.goal}</p>
        <ol class="comms-route-steps">${route.steps.map(([title, detail]) =>
          `<li><strong>${title}</strong><span>${detail}</span></li>`).join('')}</ol>
        <div class="comms-tags" aria-label="Etiquetas propuestas">${route.tags.map((tag) => `<code>${tag}</code>`).join('')}</div>
      </section>`).join('')}</div>
      <div class="comms-columns">
        <section class="card comms-card">
          <h2>Traspaso a una persona</h2>
          <ul class="comms-list">
            <li>Derivar visitas, atención humana, reclamos, bajas, cobros sospechosos y datos decisivos que falten confirmar.</li>
            <li>Entregar conversación, contexto, ficha o búsqueda, datos confirmados, pendientes y origen. Identificar al titular o suplente y el siguiente paso.</li>
            <li>Pausar el bot mientras el asesor atiende. El texto libre puede completar la búsqueda. La pausa depende del turno y la ventana de envío se verifica por separado.</li>
          </ul>
        </section>
        <section class="card comms-card">
          <h2>Qué debe quedar registrado</h2>
          <ul class="comms-list">
            <li>Conservar el ID de la búsqueda y la consulta recibida. Guardar la referencia de anuncio cuando exista, y usar UTM en enlaces probados.</li>
            <li>Medir por separado clic, conversación, búsqueda pertinente, opción vigente, solicitud, cita confirmada y visita realizada.</li>
            <li>Marcar el origen como desconocido si falta evidencia. Las etiquetas indican la ruta y el CRM confirma el avance comercial.</li>
          </ul>
        </section>
      </div>
      <section class="card comms-card">
        <h2>Comentarios que abren un DM</h2>
        <p>Propuesta de segunda fase. Probar «INFO» o «PRECIO» en una publicación con ficha vigente. El mensaje privado empieza por la ficha del comentario y ofrece un siguiente paso comprobado.</p>
      </section>
    </div>`;
  }

  function library() {
    return `<div class="stack">
      <section class="card comms-card">
        <h2>Respuestas listas para adaptar</h2>
        <p class="card-note">Completa los datos entre corchetes. Si algo falta o discrepa, usa la variante de validación.</p>
        <div class="comms-filters">
          <label>Buscar por pregunta o respuesta<input id="comms-query" type="search" placeholder="Ej. transferencia, Valencia, visita"></label>
          <label>Categoría<select id="comms-group"><option value="">Todas las categorías</option>${groups.map(({name}, index) =>
            `<option value="${index}">${escape(name)}</option>`).join('')}</select></label>
        </div>
        <p id="comms-count" class="card-note" role="status"></p>
        <div id="comms-results" class="comms-results"></div>
        <button type="button" class="button secondary comms-more" hidden>Mostrar más respuestas</button>
      </section>
      <section class="card comms-card">
        <h2>Conversaciones completas</h2>
        <div class="comms-results">${examples.map(({title, turns}) => `<details class="comms-detail">
          <summary>${escape(title)}</summary>
          <ol class="comms-transcript">${turns.map(([role, text]) => `<li><strong>${escape(role)}</strong><p>${escape(text)}</p></li>`).join('')}</ol>
        </details>`).join('')}</div>
      </section>
    </div>`;
  }

  function results(panel, limit) {
    const words = normalize(panel.querySelector('#comms-query').value.trim()).split(/\s+/).filter(Boolean);
    const group = panel.querySelector('#comms-group').value;
    const visible = cases.filter((entry) => (group === '' || entry.group === Number(group)) &&
      words.every((word) => entry.searchable.includes(word)));
    const displayed = visible.slice(0, limit);
    const total = visible.length === 1 ? '1 respuesta' : `${visible.length} respuestas`;
    const shown = displayed.length === 1 ? '1 visible' : `${displayed.length} visibles`;
    panel.querySelector('#comms-count').textContent = `${total} · ${shown}`;
    panel.querySelector('.comms-more').hidden = displayed.length === visible.length;
    panel.querySelector('#comms-results').innerHTML = displayed.map(({ question, name, columns, answers }) =>
      `<details class="comms-detail" name="comms-answers">
        <summary><span>${escape(plain(question))}</span><small>${escape(name)}</small></summary>
        <div class="comms-answers">${answers.map((answer, index) => {
          const label = columns[index];
          return `<div class="comms-answer">
            <strong>${escape(label)}</strong><p data-comms-copy-text>${escape(plain(answer))}</p>
            ${/respuesta|mensaje/i.test(label) ? '<button type="button" class="button secondary" data-comms-copy>Copiar respuesta</button>' : ''}
          </div>`;
        }).join('')}</div>
      </details>`).join('') || '<p class="empty">No se encontraron respuestas. Prueba otro término o categoría.</p>';
  }

  function activation() {
    return `<div class="stack">
      <section class="card comms-card">
        <div class="card-head"><div><h2>Piloto de Instagram en Manychat</h2><p class="card-note">La validación con la cuenta de Suelo está pendiente.</p></div></div>
        <div class="comms-columns">
          <div class="comms-answer"><h3>AI Step · búsqueda</h3><p>Probar con <strong>SUELOPRUEBA</strong> por DM. Pedir un dato por turno, confirmar el resumen y enviar al CRM los campos validados.</p></div>
          <div class="comms-answer"><h3>AI Replies · preguntas abiertas</h3><p>Usar conocimiento aprobado y pasar al equipo cuando falte una respuesta. Probar en Playground antes de activar la función en la cuenta.</p></div>
        </div>
      </section>
      <section class="card comms-card">
        <h2>Prompts para Manychat</h2>
        <div class="comms-results">${prompts.map(({ title, text }) => `<details class="comms-detail">
          <summary>${escape(title)}</summary>
          <div class="comms-answer"><p class="comms-prompt" data-comms-copy-text>${escape(text)}</p>
          <button type="button" class="button secondary" data-comms-copy>Copiar texto</button></div>
        </details>`).join('')}</div>
      </section>
      <section class="card comms-card">
        <h2>Antes de pautar a Instagram</h2>
        <ol class="comms-list">
          <li>Autorizar el Instagram profesional, confirmar el plan y revisar quién controla la conversación por entrada.</li>
          <li>Probar la captura y el traspaso con una cuenta externa, titular, suplente y receptor HTTPS de pruebas.</li>
          <li>Enlazar el flujo desde un anuncio en borrador y validar bienvenida, origen, continuidad y pausa. Mantener el destino en borrador hasta aprobar las pruebas críticas.</li>
        </ol>
        <details class="comms-detail">
          <summary>Consultar las ${checks.length} pruebas del piloto</summary>
          <dl class="comms-checks">${checks.map(([title, condition]) => `<div>
            <dt>${escape(title)}</dt><dd>${escape(plain(condition))}</dd></div>`).join('')}</dl>
        </details>
      </section>
    </div>`;
  }

  function mount(host, toast) {
    const panels = [guidelines, workflows, library, activation];
    host.innerHTML = `<div class="stack comms">
      <div class="comms-tabs" role="tablist" aria-label="Comunicaciones">
        ${tabs.map(([id, label], index) => `<button type="button" role="tab" id="comms-tab-${id}"
            aria-controls="comms-panel-${id}" aria-selected="${index === 0}" tabindex="${index ? -1 : 0}">${label}</button>`).join('')}
      </div>
      ${tabs.map(([id], index) => `<div id="comms-panel-${id}" role="tabpanel"
        aria-labelledby="comms-tab-${id}" tabindex="0"${index ? ' hidden' : ''}>${panels[index]()}</div>`).join('')}
    </div>`;
    const root = host.firstElementChild;
    const tabButtons = [...root.querySelectorAll('[role="tab"]')];
    const libraryPanel = root.querySelector('#comms-panel-biblioteca');
    let limit = pageSize;
    let active = 0;
    function select(index, focus) {
      active = index;
      tabButtons.forEach((button, position) => {
        const selected = index === position;
        button.setAttribute('aria-selected', String(selected));
        button.tabIndex = selected ? 0 : -1;
        root.querySelector('#' + button.getAttribute('aria-controls')).hidden = !selected;
      });
      if (focus) tabButtons[index].focus();
    }

    root.querySelector('.comms-tabs').addEventListener('keydown', (event) => {
      const positions = { ArrowRight:(active + 1) % tabs.length, ArrowLeft:(active + tabs.length - 1) % tabs.length, Home:0, End:tabs.length - 1 };
      if (!Object.hasOwn(positions, event.key)) return;
      event.preventDefault();
      select(positions[event.key], true);
    });
    tabButtons.forEach((button, index) => button.addEventListener('click', () => select(index, false)));
    root.querySelector('[data-comms-open]').addEventListener('click', () => select(2, true));
    const resetResults = () => { limit = pageSize; results(libraryPanel, limit); };
    libraryPanel.querySelector('#comms-query').addEventListener('input', resetResults);
    libraryPanel.querySelector('#comms-group').addEventListener('change', resetResults);
    libraryPanel.querySelector('.comms-more').addEventListener('click', () => {
      const previousLimit = limit;
      limit += pageSize;
      results(libraryPanel, limit);
      libraryPanel.querySelectorAll('#comms-results summary')[previousLimit]?.focus();
    });
    resetResults();
    root.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-comms-copy]');
      if (!button) return;
      const message = button.parentElement.querySelector('[data-comms-copy-text]');
      try {
        await navigator.clipboard.writeText(message.textContent);
        toast('Texto copiado');
      } catch {
        const range = document.createRange();
        range.selectNodeContents(message);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        toast('Texto seleccionado para copiar');
      }
    });
  }

  window.SueloCommunications = { mount };
})();
