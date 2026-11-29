(() => {
  const { groups, examples, prompts, checks } = window.SueloCommunicationsContent;
  const tabs = [
    ['flujos', 'Flujos conversacionales'],
    ['lineamientos', 'Lineamientos'],
    ['biblioteca', 'Biblioteca de respuestas'],
    ['activacion', 'Bot y validación'],
  ];
  const pageSize = 12;
  const routes = [
    {
      id: 'compra', title: 'Quiero comprar',
      summary: 'Búsqueda, ficha y visita',
      decision: '¿Ya eligió un inmueble?',
      branches: [
        ['Busca opciones', 'Conservar compra y preguntar solo por el criterio que falte. Distinguir requisitos indispensables de preferencias flexibles.', [
          ['Confirmar y registrar la búsqueda', 'Guardar los filtros confirmados en el registro privado. Comercial revisa el catálogo y comprueba la vigencia.'],
          ['Hay coincidencias', 'Enviar opciones con precio, moneda y enlace. Si elige una ficha, continuar por esa consulta.'],
          ['Sin coincidencias confirmadas', 'Proponer un ajuste concreto. Revisar de nuevo si la persona lo acepta.'],
        ]],
        ['Ya tiene una ficha', 'Identificar la publicación, responder los datos confirmados y reunir lo pendiente para Comercial.', [
          ['Solicita visita', 'Conservar ficha y horario preferido. El asesor debe confirmar fecha, hora y modalidad.'],
          ['El horario no está disponible', 'Proponer otro horario y conservar la misma solicitud.'],
          ['Visita confirmada', 'Comunicar la cita. Después de la fecha, verificar si se realizó y registrar el resultado.'],
        ]],
      ],
      note: 'En el piloto, Comercial revisa y envía las opciones. Manychat podrá mostrarlas cuando se valide el catálogo integrado.',
    },
    {
      id: 'venta', title: 'Quiero vender',
      summary: 'Preparación y publicación del inmueble',
      decision: '¿Quiere publicar o ya tiene una ficha?',
      branches: [
        ['Quiere publicar', 'Explicar el borrador privado y la publicación con un asesor.', [
          ['Prefiere empezar por su cuenta', 'Compartir el portal de propietarios.'],
          ['Pide ayuda', 'Recoger zona y tipo si faltan. Registrar el objetivo del propietario y si ya trabaja con un asesor.'],
          ['Oferta y Aliados', 'Recibe el contexto y orienta sobre el siguiente paso.'],
        ]],
        ['Ya tiene una ficha', 'Conservar el enlace y el cambio solicitado.', [
          ['Editar, retirar o reclamar', 'Oferta y Aliados valida los permisos y comunica el resultado.'],
        ]],
      ],
    },
    {
      id: 'agente', title: 'Soy agente',
      summary: 'Registro, cartera y soporte',
      decision: '¿Qué necesita hacer el agente?',
      branches: [
        ['Incorporarse o publicar cartera', 'Compartir el portal de agentes. Si pide ayuda, registrar su tipo de agente y las zonas de trabajo.', [
          ['Oferta y Aliados', 'Orienta sobre registro, publicación o importación de cartera.'],
        ]],
        ['Ya usa Suelo', 'Distinguir una gestión de publicación de un problema técnico.', [
          ['Edición, retiro o titularidad', 'Oferta y Aliados recibe la ficha y la solicitud.'],
          ['Acceso o falla del portal', 'Operaciones recibe el problema y la pantalla afectada.'],
        ]],
        ['Busca para un cliente', 'Ir a búsqueda con los criterios que el agente ya compartió.', []],
      ],
    },
  ];

  const otherWorkflows = [
    {
      title: 'Entrada y decisión inicial',
      decision: '¿La intención está clara?',
      intro: 'En un DM, historia, anuncio o comentario que pasa a privado, conservar la referencia disponible.',
      branches: [
        ['Consulta concreta', 'Entrar directamente a la ruta correspondiente y aprovechar los datos que la persona ya dio.', []],
        ['Saludo sin contexto', 'Mostrar Quiero comprar, Quiero vender, Soy agente y Otra consulta. Mantener una sola bienvenida.', []],
        ['Mensaje ambiguo', 'Pedir una aclaración breve. Si sigue sin resolverse, pasar a Operaciones con el mensaje original.', []],
      ],
    },
    {
      title: 'Otra consulta',
      decision: '¿Con qué podemos ayudar?',
      branches: [
        ['Alquiler', 'Distinguir si busca un inmueble o quiere publicar el suyo. En búsqueda, confirmar moneda y período.', []],
        ['Consulta por una ficha', 'Pedir enlace o código solo si falta y derivar la validación a Comercial.', []],
        ['Avance de alquiler', 'Explicar el servicio y enviar la evaluación al equipo del programa.', []],
        ['Horario, contacto, app o cobertura', 'Responder con información general aprobada.', []],
        ['Atención humana, soporte o reclamo', 'Conservar el contexto y pasar a Operaciones.', []],
        ['Cobro reportado', 'Dar prioridad al caso en Operaciones. Indicar el canal autorizado si necesitan revisar un comprobante.', []],
        ['Baja de avisos', 'Detener los avisos correspondientes y confirmar la baja tras verificar el cambio.', []],
      ],
    },
    {
      title: 'Perfil del cliente y registro',
      decision: '¿Qué datos confirmó la persona?',
      intro: 'Responder primero a la consulta. Aprovechar los datos ya compartidos y preguntar por un criterio faltante cuando ayude a avanzar.',
      branches: [
        ['Contacto', 'Relacionar sus conversaciones por el identificador de cuenta y canal. Una persona puede tener varios intereses al mismo tiempo.', []],
        ['Búsqueda o solicitud', 'Guardar una fila por interés. En búsquedas, distinguir requisitos indispensables, preferencias flexibles y datos pendientes.', [
          ['Confirma o corrige', 'Actualizar el mismo interés y conservar la referencia de la conversación.'],
          ['Abre otro interés', 'Crear otra solicitud y vincularla al mismo contacto.'],
        ]],
        ['Preferencia de contacto', 'Registrar por separado si la persona acepta avisos, por qué canal y para qué finalidad. Aplicar las bajas del alcance solicitado.', []],
      ],
      note: 'El registro inicial puede ser una hoja privada de Suelo con Contactos, Solicitudes y Preferencias de contacto. Usar identificadores estables para migrar al CRM.',
    },
    {
      title: 'Traspaso y continuidad',
      decision: '¿Cómo queda el caso?',
      intro: 'Conservar contexto y pendiente, asignar al responsable o suplente, notificar y pausar el bot mientras atiende el equipo.',
      branches: [
        ['Pendiente', 'Anotar qué falta y quién dará la próxima actualización.', []],
        ['Resuelto', 'Comunicar el resultado y registrarlo.', []],
        ['Continúa por WhatsApp', 'Si la persona lo elige, compartir el canal oficial y conservar la referencia.', []],
      ],
      note: 'Registrar búsqueda, oferta vigente, solicitud, cita confirmada y visita realizada por separado. Dejar el origen como desconocido si falta evidencia.',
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
        <div>
          <a class="button secondary" href="piloto-chat/index.html">Probar el asistente</a>
          <button type="button" class="button secondary" data-comms-open="biblioteca">Buscar una respuesta</button>
        </div>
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

  function workflowDiagram({ decision, intro, branches, note }) {
    return `
      ${intro ? `<p class="comms-flow-intro">${escape(intro)}</p>` : ''}
      <div class="comms-flow-decision">${escape(decision)}</div>
      <ul class="comms-flow-branches">
        ${branches.map(([label, detail, steps]) => `<li class="comms-flow-branch">
          <div class="comms-flow-path">
            <h4>${escape(label)}</h4><p>${escape(detail)}</p>
          </div>
          ${steps.length ? `<ul class="comms-flow-steps">${steps.map(([title, detail]) =>
            `<li><strong>${escape(title)}</strong><p>${escape(detail)}</p></li>`).join('')}</ul>` : ''}
        </li>`).join('')}
      </ul>
      ${note ? `<p class="card-note comms-flow-note">${escape(note)}</p>` : ''}`;
  }

  function workflows() {
    return `<div class="stack">
      <section class="card comms-card comms-flow-card" aria-labelledby="comms-flow-heading">
        <h2 id="comms-flow-heading">Rutas principales de Instagram</h2>
        <div class="comms-routes" role="group" aria-label="Elegir ruta conversacional">
          ${routes.map((route, index) => `<button type="button" class="comms-route-choice"
            data-comms-route="${route.id}" aria-pressed="${index === 0}"
            aria-controls="comms-route-${route.id}">
            <span><strong>${escape(route.title)}</strong><small>${escape(route.summary)}</small></span>
          </button>`).join('')}
        </div>
        ${routes.map((route, index) => `<section class="comms-flow-diagram"
          id="comms-route-${route.id}" aria-label="Flujo de ${escape(route.title)}"${index ? ' hidden' : ''}>
          ${workflowDiagram(route)}
        </section>`).join('')}
      </section>
      <section class="card comms-card">
        <h2>Entradas y rutas compartidas</h2>
        ${otherWorkflows.map((flow) => `<details class="comms-detail comms-flow-detail">
          <summary>${escape(flow.title)}</summary>
          ${workflowDiagram(flow)}
        </details>`).join('')}
      </section>
      <section class="card comms-card">
        <h2>Comentarios que abren un DM</h2>
        <p>En una segunda fase, probar «INFO» o «PRECIO» en una publicación con ficha vigente. El mensaje privado empieza por la ficha del comentario y ofrece un siguiente paso comprobado.</p>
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
    const strategy = window.SueloStrategy;
    const panels = [workflows, guidelines, library, activation];
    host.innerHTML = `<div class="stack comms">
      <div class="comms-tabs" role="tablist" aria-label="Comunicaciones">
        ${tabs.map(([id, label], index) => `<button type="button" role="tab" id="comms-tab-${id}"
            aria-controls="comms-panel-${id}" aria-selected="${index === 0}" tabindex="${index ? -1 : 0}">${label}</button>`).join('')}
      </div>
      ${tabs.map(([id, label], index) => `<div id="comms-panel-${id}" role="tabpanel" data-strategy="comms:${id}" data-strategy-title="${escape(label)}"
        aria-labelledby="comms-tab-${id}" tabindex="0"${index ? ' hidden' : ''}>${panels[index]()}<section class="card strategy-support"><h2>Acuerdos de ${escape(label.toLocaleLowerCase('es'))}</h2>${strategy.brief(['guidelines','owner','next','considerations'])}${strategy.button()}</section></div>`).join('')}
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
    const routeButtons = [...root.querySelectorAll('[data-comms-route]')];
    routeButtons.forEach((button) => button.addEventListener('click', () => {
      routeButtons.forEach((routeButton) => {
        const selected = routeButton === button;
        routeButton.setAttribute('aria-pressed', String(selected));
        root.querySelector('#' + routeButton.getAttribute('aria-controls')).hidden = !selected;
      });
    }));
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
