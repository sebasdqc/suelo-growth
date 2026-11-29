(() => {
  const strategy = window.SueloStrategy;
  const channels = [
    { id:'meta', name:'Meta Ads', initials:'M', color:'#4e64fa', route:'WhatsApp → Kapso → Comercial',
      audience:'Personas que buscan apartamentos en alquiler en el segmento aprobado.',
      task:'Preparar una prueba con dos anuncios. Una pieza ofrece ayuda para buscar por zona y la otra abre la consulta sobre una ficha vigente.',
      acceptance:'Una consulta de prueba llega una sola vez, con su contexto y responsable. Comercial confirma inventario y cobertura antes de activar.',
      owner:'Growth, Operaciones y Comercial' },
    { id:'search', name:'Google Search', initials:'G', color:'#e48243', route:'Búsqueda → listado móvil → consulta',
      audience:'Personas con intención de alquilar en la zona elegida.',
      task:'Preparar la campaña sin marca con términos de alquiler y un destino móvil con oferta del segmento.',
      acceptance:'El listado, la ficha y el contacto coinciden con el anuncio. El asesor recibe la referencia correcta.',
      owner:'Growth, Producto y Tecnología' },
    { id:'organic', name:'Contenido orgánico', initials:'O', color:'#16967d', route:'Redes → ficha, listado o conversación',
      audience:'Personas que buscan alquilar, propietarios y agentes con oferta apta.',
      task:'Preparar guías, un Reel, historias y una pieza de captación de oferta. Acordar la cobertura de fin de año.',
      acceptance:'Cada pieza tiene audiencia, llamada a la acción, destino revisado, responsable y fecha.',
      owner:'Growth y Comercial' },
  ];
  const calendar = [
    ['01–06 dic', 'Definir el segmento', 'Comparar demanda, oferta vigente y capacidad de atención.', 'Acta del segmento, inventario apto, responsables y turnos.'],
    ['07–13 dic', 'Preparar y probar', 'Terminar anuncios, revisar el destino móvil y probar las bandejas.', 'Piezas de Meta, borrador de Search, enlaces y matriz de pruebas.'],
    ['14–20 dic', 'Probar el primer tramo', 'Activar solo las rutas aprobadas con cobertura y tope de gasto.', 'Corte por anuncio, búsquedas pertinentes y tiempos de atención.'],
    ['21–27 dic', 'Ajustar por cobertura', 'Revisar pérdidas, términos activos, vigencia de fichas y agenda.', 'Decisión de mantener, reducir o pausar por destino.'],
    ['28–31 dic', 'Cerrar y decidir', 'Conciliar gasto y visitas realizadas de cada cohorte.', 'Informe de diciembre y decisión de enero por destino.'],
  ];

  function mount(host) {
    host.innerHTML = `<div class="stack campaign-plan">
      <section class="campaign-hero" data-strategy="campaign:december-2026" data-strategy-title="Campaña de diciembre">
        <div>
          <p class="campaign-period">1–31 diciembre 2026 · Propuesta</p>
          <h2 data-strategy-field="title">Encuentra tu próximo alquiler con Suelo</h2>
          <p data-strategy-field="objective">Comprobar si Suelo puede captar búsquedas de alquiler, ofrecer inmuebles vigentes y convertirlas en visitas realizadas y confirmadas.</p>
          <p class="campaign-message" data-strategy-field="message">«Cuéntanos qué estás buscando y te ayudamos a revisar opciones».</p>
          <div class="campaign-hero-actions">${strategy.button()}<a class="link-button" href="campana-growth-diciembre-2026.txt" target="_blank" rel="noopener">Ver documento de referencia</a></div>
        </div>
        <dl class="campaign-focus">
          <div><dt>Segmento provisional</dt><dd data-strategy-field="audience">Apartamentos en alquiler en Chacao</dd></div>
          <div><dt>Resultado principal</dt><dd data-strategy-field="metric">Visitas realizadas y confirmadas</dd></div>
          <div><dt>Condición de lanzamiento</dt><dd data-strategy-field="decision">Ruta probada, cobertura comercial y tope aprobado por Dirección</dd></div>
        </dl>
      </section>
      <section aria-labelledby="campaign-channels-title">
        <div class="card-head"><h2 id="campaign-channels-title">Estrategia por canal</h2><a class="link-button" href="#pauta">Consultar pauta real</a></div>
        <div class="campaign-grid">${channels.map((channel) => `<article class="card campaign-tile" style="--source:${channel.color}" data-strategy="campaign:december-2026:${channel.id}" data-strategy-title="${channel.name} · Diciembre">
          <header class="campaign-tile-heading"><span class="source-logo">${channel.initials}</span><div><h3>${channel.name}</h3><p class="card-note" data-strategy-field="approach">${channel.route}</p></div></header>
          <p data-strategy-field="task">${channel.task}</p>
          <dl class="campaign-brief">
            <div><dt>Audiencia</dt><dd data-strategy-field="audience">${channel.audience}</dd></div>
            <div><dt>Responsable</dt><dd data-strategy-field="owner">${channel.owner}</dd></div>
            <div><dt>Listo para avanzar cuando</dt><dd data-strategy-field="acceptance">${channel.acceptance}</dd></div>
          </dl>
          ${strategy.button()}
        </article>`).join('')}</div>
      </section>
      <section class="card campaign-calendar" aria-labelledby="campaign-calendar-title">
        <h2 id="campaign-calendar-title">Calendario y entregables</h2>
        <ol>${calendar.map(([period,title,task,output], index) => `<li data-strategy="campaign:december-2026:week-${index + 1}" data-strategy-title="${period} · ${title}">
          <span class="campaign-date">${period}</span>
          <div><h3 data-strategy-field="title">${title}</h3><p data-strategy-field="task">${task}</p></div>
          <div class="campaign-output"><strong>Entregable</strong><p data-strategy-field="acceptance">${output}</p></div>
          ${strategy.button()}
        </li>`).join('')}</ol>
      </section>
    </div>`;
  }

  window.SueloCampaignPlan = { mount };
})();
