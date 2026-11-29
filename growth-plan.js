(() => {
  const strategy = window.SueloStrategy;
  const scenarios = ['Conservador', 'Esperado', 'Sobre expectativas'];
  const phases = [
    {
      period:'Diciembre 2026', name:'Preparar y medir',
      goal:'Dejar listo el primer piloto de Suelo y comprobar que podemos seguir una consulta hasta una visita registrada.',
      decision:'Cuándo activar la pauta', route:'Ruta del piloto',
      gate:'Activar solo el destino que supere la prueba completa, con inmuebles vigentes, un responsable y un suplente.',
      steps:[
        ['Elegir el segmento','Growth y Comercial','Un segmento acordado y una lista de inmuebles confirmados para anunciar.','Cruzar búsquedas recientes con el inventario vigente. Confirmar zona, operación, tipo, rango de precio y quién puede atender.'],
        ['Probar la ruta','Producto, Tecnología y Operaciones','Una consulta registrada una sola vez, con contexto y resultado de la visita de prueba.','Probar Meta a WhatsApp y Search a web por separado. Simular una consulta en móvil, el traspaso a un asesor y la atención fuera de horario.'],
        ['Autorizar el primer tramo','Dirección y Growth','Un acta con tope de gasto, turnos, criterio de pausa y fecha de revisión.','Elegir el destino que ya funciona, confirmar los días de atención y acordar quién actualizará cada visita.'],
      ],
      options:[
        [0.50,45,8,1.20,'Operar una sola ruta con cobertura. Usar captura manual conciliada si hace falta.'],
        [0.75,60,12,1.00,'Lanzar un tramo pequeño en Meta a WhatsApp. Activar Search cuando su destino pase la prueba.'],
        [1.00,70,16,0.90,'Completar las dos pruebas y usar el volumen adicional para corroborar oferta y atención.'],
      ],
    },
    {
      period:'Q1 2027', name:'Validar un segmento',
      goal:'Comprobar que las búsquedas pertinentes reciben opciones vigentes y llegan a una primera visita confirmada.',
      decision:'Cuándo pasar a la siguiente prueba', route:'Ruta de validación',
      gate:'Al menos dos cohortes maduras comparables con volumen mínimo, trazabilidad, respuesta y costo dentro de los acuerdos del piloto.',
      steps:[
        ['Conciliar la línea base','Growth y Comercial','Dos cohortes maduras con denominadores, casos pendientes y origen desconocido visibles.','Cruzar búsquedas, oferta vigente y visitas con gasto y origen. Revisar qué consultas cumplieron los criterios y en qué etapa se perdieron las demás.'],
        ['Corregir la fuga principal','Growth, Comercial y Operaciones','Una mejora con línea base, criterio de éxito y decisión registrada.','Elegir una pérdida por ciclo. Si la fuga está en el perfilado de WhatsApp y hay muestra, comparar pedir los filtros juntos con pedirlos por turno.'],
        ['Validar los KPIs del piloto','Tecnología y Growth','Indicadores conciliados y listos para incorporarse al dashboard de Suelo.','Unir búsqueda y visita por ID. Verificar duplicados, reagendamientos, casos vencidos y consultas cuyo origen sigue desconocido.'],
      ],
      options:[
        [0.75,50,10,1.20,'Concentrar recursos en la ruta mejor atendida. Corregir una fuga por ciclo y mantener el segmento.'],
        [1.25,65,15,1.00,'Validar el circuito en dos cohortes. Incorporar los indicadores comprobados al dashboard de Suelo.'],
        [1.75,75,21,0.90,'Preparar inventario y atención de un segmento adyacente. Lanzar solo al cumplir su condición de entrada.'],
      ],
    },
    {
      period:'Q2 2027', name:'Repetir y comparar',
      goal:'Comprobar si el proceso funciona en un segundo segmento y decidir dónde enfocar el esfuerzo.',
      decision:'Cuándo abrir otro mercado', route:'Ruta de repetición',
      gate:'Mercado base estable. Nuevo segmento con inventario propio, capacidad de atención, prueba completa y presupuesto separado.',
      steps:[
        ['Preparar el segundo segmento','Comercial y Operaciones','Inventario vigente, prueba de atención, agenda y suplencia propios.','Validar inmuebles y aliados antes de captar demanda. Registrar la primera publicación vigente y la primera consulta atendida por cada aliado nuevo.'],
        ['Comparar los dos mercados','Growth y Finanzas','Cohortes de ventanas iguales y gasto, carga y resultados por mercado.','Ejecutar una prueba acotada. Comparar opciones vigentes, primeras visitas y costo. Revisar diferencias de precio, canal y capacidad de atención.'],
        ['Invertir en la próxima mejora','Producto y Growth','Una mejora con responsable, etapa del embudo y criterio de éxito.','Priorizar catálogo, páginas locales, distribución por aliados o seguimiento según la pérdida que muestre la comparación.'],
      ],
      options:[
        [1.00,55,12,1.25,'Profundizar el primer mercado. Preparar el segundo sin añadir tráfico pagado.'],
        [1.75,70,18,1.05,'Ejecutar una prueba acotada en un segundo segmento, con su propia agenda y criterio de pausa.'],
        [2.50,80,25,0.95,'Aumentar en tramos el mejor mercado y probar el adyacente con margen operativo explícito.'],
      ],
    },
    {
      period:'Q3 2027', name:'Expandir con control',
      goal:'Asignar presupuesto por visitas, costo marginal, cobertura de oferta y capacidad de atención.',
      decision:'Cuándo aumentar la inversión', route:'Ruta de expansión',
      gate:'Tramos sucesivos dentro del techo de costo marginal y con calidad y capacidad sostenidas. Cada nuevo mercado vuelve a pasar sus pruebas.',
      steps:[
        ['Asegurar oferta y atención','Operaciones y Comercial','Cobertura por turno y pruebas de suplencia, actualización y recuperación.','Consolidar el alta de aliados y la revisión de vigencia. Comprobar que el mercado base tiene margen de atención y agenda.'],
        ['Asignar inversión por tramo','Dirección, Growth y Finanzas','Una decisión de inversión por mercado respaldada por resultados maduros y capacidad disponible.','Comparar el costo de las visitas adicionales con el tramo anterior. Revisar concentración de oferta y dependencia de canales.'],
        ['Decidir la siguiente apuesta','Dirección, Producto y Finanzas','Un alcance acotado con presupuesto, equipo y criterio de éxito.','Decidir si conviene abrir una zona, profundizar en el mercado actual, automatizar una tarea validada o probar monetización con aliados.'],
      ],
      options:[
        [1.15,55,13,1.30,'Mantener mercados atendibles y reducir tramos cuyo costo supere el techo aprobado.'],
        [2.40,72,21,1.10,'Escalar en tramos los mercados repetibles y medir el costo operativo de la expansión.'],
        [3.50,82,28,1.00,'Abrir nuevos tramos solo conforme pasen los criterios. Proteger capacidad, inventario y calidad del mercado base.'],
      ],
    },
  ];

  const defaults = { base:40, cost:4, paid:50, capacity:null, visitSlots:null, budget:null };
  let input = { ...defaults };
  let phaseIndex = 0;
  let scenarioIndex = 1;
  const integer = new Intl.NumberFormat('es-VE', { maximumFractionDigits:0 });
  const decimal = new Intl.NumberFormat('es-VE', { maximumFractionDigits:2 });

  function project([volume, offerRate, firstVisitRate, costFactor]) {
    const potential = input.base * volume;
    const paidPotential = potential * input.paid / 100;
    const otherOrigins = potential - paidPotential;
    const limit = input.capacity ?? Infinity;
    const cost = input.cost * costFactor;
    const paidByBudget = input.budget !== null && cost > 0 ? input.budget / cost : Infinity;
    const paidServed = Math.min(paidPotential, Math.max(0, limit - otherOrigins), paidByBudget);
    const qualified = Math.min(otherOrigins, limit) + paidServed;
    const unconstrainedVisits = qualified * firstVisitRate / 100;
    const firstVisits = Math.min(unconstrainedVisits, input.visitSlots ?? Infinity);
    const limits = [];
    if (paidByBudget < Math.min(paidPotential, Math.max(0, limit - otherOrigins))) limits.push('el techo de medios reduce la captación pagada');
    if (otherOrigins + Math.min(paidPotential, paidByBudget) > limit) limits.push('la demanda supera la capacidad de atención');
    if (firstVisits < unconstrainedVisits) limits.push('los cupos de visita son menores que la demanda proyectada');
    return {
      potential, qualified, firstVisits, limits,
      options:qualified * offerRate / 100,
      spend:paidServed * cost,
    };
  }

  function projectionRow(option, index) {
    const [volume, offerRate, firstVisitRate, costFactor] = option;
    const value = project(option);
    return `<tr class="${index === scenarioIndex ? 'plan-selected' : ''}">
      <th scope="row">${scenarios[index]}</th>
      <td>${decimal.format(volume)}×</td><td>${offerRate} %</td><td>${firstVisitRate} %</td><td>${decimal.format(costFactor)}×</td>
      <td>${integer.format(value.qualified)}</td><td>${integer.format(value.options)}</td>
      <td>${integer.format(value.firstVisits)}</td><td>US$ ${decimal.format(value.spend)}</td>
    </tr>`;
  }

  function phaseScope(index = phaseIndex) {
    return 'plan:' + strategy.key(phases[index].period);
  }

  function execution(phase) {
    return `<section class="stack" id="plan-stage" aria-labelledby="plan-stage-title">
        <article class="card plan-intro" data-strategy="${phaseScope()}" data-strategy-title="${phase.period}">
          <div class="plan-intro-main">
            <p class="plan-date">${phase.period}</p>
            <h2 id="plan-stage-title" data-strategy-field="title">${phase.name}</h2>
            <p class="plan-goal" data-strategy-field="objective">${phase.goal}</p>
            ${strategy.button()}
          </div>
          <aside class="plan-launch"><h3>${phase.decision}</h3><p data-strategy-field="decision">${phase.gate}</p></aside>
        </article>
        <section class="card plan-sequence" aria-labelledby="plan-sequence-title">
          <div class="card-head"><h2 id="plan-sequence-title">${phase.route}</h2><button class="link-button" type="button" data-plan-scroll>Ver escenarios</button></div>
          <ol class="plan-step-list" role="list">${phase.steps.map(([name,owner,acceptance,task], index) => `<li class="plan-step">
            <span class="plan-step-number" aria-hidden="true">${index + 1}</span>
            <div class="plan-step-body" data-strategy="${phaseScope()}:step-${index + 1}" data-strategy-title="${phase.period} · ${name}">
              <div><h3 data-strategy-field="title">${name}</h3><p class="card-note" data-strategy-field="owner">${owner}</p></div>
              <p data-strategy-field="task">${task}</p>
              <div class="plan-step-output"><strong>Listo cuando tengamos</strong><p data-strategy-field="acceptance">${acceptance}</p></div>
              ${strategy.button()}
            </div>
          </li>`).join('')}</ol>
        </section>
      </section>`;
  }

  function forecast(phase) {
    const selected = project(phase.options[scenarioIndex]);
    const risk = selected.limits.length ? `<p class="notice plan-limit" role="status"><strong>Restricciones del escenario.</strong> ${selected.limits.join('. ')}. Demanda potencial ${integer.format(selected.potential)} y búsquedas atendibles ${integer.format(selected.qualified)} por semana.</p>` : '';
    return `<section class="card plan-forecast" aria-labelledby="plan-forecast-title">
        <div class="card-head"><div><h2 id="plan-forecast-title" tabindex="-1">Escenarios por semana</h2><p class="card-note">Resultados ilustrativos con los supuestos ingresados.</p></div>
          <label class="plan-scenario">Escenario para la decisión<select id="plan-scenario">${scenarios.map((scenario,index) => `<option value="${index}" ${index === scenarioIndex ? 'selected' : ''}>${scenario}</option>`).join('')}</select></label>
        </div>
        <div class="plan-stats" aria-label="Proyección semanal de ${scenarios[scenarioIndex]}">
          <div><span>Búsquedas pertinentes atendibles</span><strong>${integer.format(selected.qualified)}</strong></div>
          <div><span>Con opción vigente</span><strong>${integer.format(selected.options)}</strong></div>
          <div><span>Con primera visita</span><strong>${integer.format(selected.firstVisits)}</strong></div>
          <div><span>Medios estimados</span><strong>US$ ${decimal.format(selected.spend)}</strong></div>
        </div>
        ${risk}
        <div class="plan-decision" data-strategy="${phaseScope()}:scenario-${scenarioIndex + 1}" data-strategy-title="${phase.period} · ${scenarios[scenarioIndex]}">
          <strong>Decisión con este escenario</strong>
          <p data-strategy-field="decision">${phase.options[scenarioIndex][4]}</p>
          ${strategy.button()}
        </div>
        <div class="table-wrap" tabindex="0" role="region" aria-label="Comparación de escenarios semanales"><table>
          <thead><tr><th scope="col">Escenario</th><th scope="col">Volumen vs. base</th><th scope="col">Opción vigente</th><th scope="col">Primera visita</th><th scope="col">Costo vs. base</th><th scope="col">Búsquedas atendibles</th><th scope="col">Con opción</th><th scope="col">Con visita</th><th scope="col">Medios</th></tr></thead>
          <tbody>${phase.options.map(projectionRow).join('')}</tbody>
        </table></div>
        <p class="card-note plan-formula">El cálculo reserva atención para otros orígenes y limita la pauta por capacidad y presupuesto. Las primeras visitas se limitan por agenda. Se redondea únicamente para mostrar.</p>
    </section>`;
  }

  function mount(host) {
    const planDocument = document.querySelector('meta[name="suelo-static-preview"]') ? 'plan-growth-2027.html' : 'plan-growth-2027.md';
    host.innerHTML = `<div class="stack growth-plan">
      <section class="plan-overview" data-strategy="plan:general" data-strategy-title="Plan de Growth">
        <div>
          <h2>De la primera visita a la expansión</h2>
          <p data-strategy-field="approach">Las fechas ordenan el trabajo. La cobertura, la medición y el costo determinan cuándo se libera el siguiente tramo.</p>
        </div>
        ${strategy.button('Comentar o editar el plan')}
      </section>
      <div class="plan-phases" role="group" aria-label="Ventana de planificación">
        ${phases.map((phase,index) => `<button type="button" class="button secondary" data-plan-phase="${index}" data-strategy="${phaseScope(index)}" aria-pressed="${index === phaseIndex}"><span>${phase.period}</span><strong data-strategy-field="title">${phase.name}</strong></button>`).join('')}
      </div>
      <div id="plan-execution"></div>
      <section class="card" data-strategy="plan:assumptions" data-strategy-title="Supuestos de referencia">
        <div class="card-head"><div><h2>Supuestos de referencia</h2><p class="card-note" data-strategy-field="guidelines">Sustituye los ejemplos por la línea base real de Suelo. El monto de medios es una estimación de planificación.</p></div><a class="link-button" href="${planDocument}" target="_blank" rel="noopener">Plan completo</a></div>
        <form class="plan-inputs">
          <label>Búsquedas pertinentes por semana<input name="base" type="number" min="0" max="1000000" step="1" value="${input.base}" required></label>
          <label>Costo por búsqueda de pauta · US$<input name="cost" type="number" min="0" max="10000" step="0.01" value="${input.cost}" required></label>
          <label>Proporción atribuida a pauta · %<input name="paid" type="number" min="0" max="100" step="1" value="${input.paid}" required></label>
          <label>Capacidad semanal de búsquedas<input name="capacity" type="number" min="0" max="1000000" step="1" placeholder="Opcional" value="${input.capacity ?? ''}"></label>
          <label>Cupos semanales de primera visita<input name="visitSlots" type="number" min="0" max="1000000" step="1" placeholder="Opcional" value="${input.visitSlots ?? ''}"></label>
          <label>Tope semanal de medios · US$<input name="budget" type="number" min="0" max="10000000" step="0.01" placeholder="Opcional" value="${input.budget ?? ''}"></label>
          <button type="submit" class="button">Actualizar escenarios</button>
        </form>
        ${strategy.brief(['considerations'])}
        ${strategy.button()}
      </section>
      <div id="plan-content"></div>
      <section class="card plan-guardrails" data-strategy="plan:review" data-strategy-title="Revisión y capacidad">
        <h2>Revisión y capacidad</h2>
        <ul><li data-strategy-field="daily">Durante el lanzamiento, revisar gasto, recepción, inventario y cola a diario.</li>
        <li data-strategy-field="capacity">Con cobertura o evidencia insuficiente, operar en el escenario conservador. Considerar el superior cuando volumen, opciones y primeras visitas alcanzan su referencia y el costo y la capacidad se sostienen.</li>
        <li data-strategy-field="release">Para liberar un tramo, revisar al menos dos cohortes maduras y los mínimos acordados de cobertura, respuesta y atribución.</li>
        <li data-strategy-field="pause">Pausar el destino afectado si falla la recepción, queda oferta vencida en pauta o se excede la capacidad de atención.</li>
        <li data-strategy-field="quarter">Al cerrar cada trimestre, documentar la etapa real, el presupuesto siguiente y los responsables.</li></ul>
        <details class="kpi-entry plan-diagnostics">
          <summary>Qué revisar cuando el embudo se frena</summary>
          <dl class="plan-work">
            <div><dt>Entrega y recepción</dt><dd>Si hay clics sin consultas, revisar destino, recepción, traspaso y duplicados antes de repetir la pauta.</dd></div>
            <div><dt>Pertinencia y oferta</dt><dd>Si llegan casos fuera de alcance, revisar términos, anuncio y rango. Si llegan búsquedas pertinentes sin opciones, inspeccionar vigencia y profundidad de catálogo.</dd></div>
            <div><dt>Agenda y asistencia</dt><dd>Si hay solicitudes sin cita, revisar asignación y cupos. Si hay citas sin resultado, conciliar estados y confirmar asistencia antes de medir el costo final.</dd></div>
            <div><dt>Costo y capacidad</dt><dd>Si empeora el tramo incremental, volver al último volumen atendible y recalibrar después de madurar las cohortes.</dd></div>
          </dl>
        </details>
        ${strategy.button()}
      </section>
    </div>`;
    const content = host.querySelector('#plan-content');
    function paintForecast() {
      content.innerHTML = forecast(phases[phaseIndex]);
      content.querySelector('#plan-scenario').onchange = (event) => {
        scenarioIndex = Number(event.target.value);
        paintForecast();
        content.querySelector('#plan-scenario').focus();
      };
    }
    function paintStage() {
      const stepContent = host.querySelector('#plan-execution');
      stepContent.innerHTML = execution(phases[phaseIndex]);
      stepContent.querySelector('[data-plan-scroll]')?.addEventListener('click', () => {
        const title = content.querySelector('#plan-forecast-title');
        title.focus({ preventScroll:true });
        title.scrollIntoView({ block:'start' });
      });
      paintForecast();
    }
    const buttons = host.querySelectorAll('[data-plan-phase]');
    for (const button of buttons) {
      button.onclick = () => {
        phaseIndex = Number(button.dataset.planPhase);
        buttons.forEach((item) => item.setAttribute('aria-pressed', Number(item.dataset.planPhase) === phaseIndex));
        paintStage();
      };
    }
    host.querySelector('.plan-inputs').onsubmit = (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      if (!form.reportValidity()) return;
      input = Object.fromEntries([...new FormData(form)].map(([key,value]) => [key, value === '' ? null : Number(value)]));
      paintForecast();
    };
    paintStage();
  }

  window.SueloGrowthPlan = { mount };
})();
