(() => {
  const sources = {
    comercial:'Registro comercial de Suelo',
    agenda:'Agenda y confirmación de Comercial',
    catalogo:'Catálogo y validación de disponibilidad',
    atencion:'Kapso, bandejas de Meta y registro de Operaciones',
    aliados:'Portal de agentes y CRM de aliados',
    pauta:'Meta Ads Insights y Google Ads',
    meta:'Meta Ads Insights',
    google:'Google Ads',
    seo:'Google Search Console',
    ga:'GA4 y eventos de Producto',
  };
  const labels = {
    piloto:'Piloto y operación', agentes:'Agentes y oferta', adquisicion:'Adquisición y pauta',
    embudo:'Embudo y revisión', audiencia:'Audiencias y SEO', experimentos:'Experimentos',
  };
  const groups = {
    piloto: {
      visits:['Visitas realizadas y confirmadas','Visitas únicas con asistencia confirmada, por fecha efectiva. El Resumen muestra el total del rango y el promedio semanal equivalente.', sources.agenda,'El resultado de la muestra es ilustrativo. En producción, conservar el ID al reagendar y distinguir presencial y virtual.'],
      firstVisit:['Búsquedas con primera visita','Búsquedas pertinentes que obtienen su primera visita confirmada dentro de la ventana ÷ búsquedas pertinentes con ventana completa × 100.', sources.comercial + ' y agenda','Pendiente de enlazar búsqueda, visita y fecha de captación. El total de visitas puede incluir varias por búsqueda.'],
      match:['Búsquedas con opción vigente','Búsquedas pertinentes con al menos una opción pertinente y vigente ofrecida ÷ búsquedas pertinentes elegibles × 100.', sources.comercial + ' y catálogo','En producción, conservar la vigencia al momento de ofrecer la opción y aplicar una ventana común.'],
      sla:['Respuesta humana útil en plazo','Casos con primera respuesta humana útil dentro del plazo ÷ casos que requerían atención humana y cuyo plazo ya puede evaluarse × 100.',sources.atencion,'Acordar el inicio del reloj y la regla fuera de horario. La bienvenida automática se registra por separado.'],
      overdue:['Casos vencidos sin responsable','Casos abiertos que requieren intervención, superaron el plazo de asignación y siguen sin titular al corte.',sources.atencion,'Pendiente de registrar horas y vencimientos por caso.'],
      visitCoverage:['Cobertura del estado de visitas','Citas vencidas con estado final registrado ÷ citas vencidas que debían tener estado × 100.',sources.agenda,'Pendiente de registrar los estados finales. Leer junto con visitas confirmadas y asistencia.'],
      unattributed:['Consultas sin atribución','Casos válidos de origen desconocido ÷ casos válidos del alcance completo × 100.',sources.comercial,'Disponible con todos los orígenes para medir la cobertura de atribución.'],
      visitCost:['Costo de medios por visita realizada','Gasto de pauta del período de captación ÷ visitas confirmadas atribuibles a las búsquedas captadas en ese período, con ventana madura.',sources.pauta + ' y agenda','En la demo, el cociente usa el gasto y las visitas atribuidas de la muestra filtrada.'],
      qualifiedCost:['Costo por caso calificado','Gasto atribuible ÷ casos calificados atribuidos a esa pauta.',sources.pauta + ' y registro comercial','Señal provisional mientras madura el resultado comercial.'],
      unassigned:['Casos sin responsable','Casos abiertos que requieren atención humana y carecen de titular al corte.',sources.atencion,'La muestra incluye un conteo ilustrativo. La antigüedad exige horas por caso.'],
      responseTime:['Tiempo hasta la primera respuesta útil','Minutos desde que el caso requiere atención humana hasta la primera respuesta humana útil. Reportar mediana y percentil 90.',sources.atencion,'Indicador operativo previsto. Leer junto con el cumplimiento del plazo.'],
    },
    agentes: {
      activated:['Agentes activados','Agentes únicos que publican su primera oferta vigente y atendible y atienden su primera consulta pertinente.',sources.aliados + ', catálogo y asignaciones'],
      firstListingRate:['Altas con primera publicación','Altas que alcanzan su primera publicación vigente y atendible dentro de la ventana ÷ altas de la misma cohorte con ventana completa × 100.',sources.aliados + ' y catálogo','En la demo, compara las publicaciones y altas de la muestra filtrada.'],
      activationCost:['Costo de medios por agente activado','Gasto de medios atribuible ÷ agentes activados atribuidos a esa pauta.',sources.pauta + ' y CRM de aliados','Distinguir este costo del CAC integral.'],
      qualifiedAgents:['Agentes calificados','Agentes o inmobiliarias únicos que cumplen el perfil del piloto y tienen oferta o cobertura en el mercado.',sources.aliados],
      agentSignup:['Altas de agentes','Agentes únicos cuya alta fue confirmada en el período.',sources.aliados],
      firstListing:['Primera publicación','Agentes únicos que registran su primera publicación vigente y atendible.',sources.aliados + ' y catálogo'],
      listings:['Fichas publicadas','Fichas distintas publicadas por agentes activados durante el período.',sources.catalogo],
    },
    adquisicion: {
      spend:['Inversión en pauta','Suma del gasto de las campañas del rango. Para sumar cuentas, convertir los importes a una moneda común.',sources.pauta],
      impressions:['Impresiones de pauta','Número de veces que se mostró un anuncio. Incluye exposiciones repetidas.',sources.pauta],
      reach:['Alcance de Meta','Agregado de personas o cuentas únicas expuestas según Meta para el período elegido.',sources.meta,'Pedir el agregado al proveedor. La demo simula este valor.'],
      frequency:['Frecuencia de Meta','Impresiones de Meta ÷ alcance de Meta de la misma consulta.',sources.meta],
      clicks:['Clics de anuncios','Clics contabilizados por cada plataforma en la consulta.',sources.pauta,'Pauta real muestra los clics totales devueltos por la plataforma.'],
      ctr:['CTR de pauta','Clics ÷ impresiones × 100, usando el mismo tipo de clic y alcance.',sources.pauta],
      cpc:['CPC medio','Gasto de pauta ÷ clics del tipo elegido.',sources.pauta],
      cpm:['CPM','Gasto de pauta ÷ impresiones × 1.000.',sources.pauta],
      platformConversions:['Acciones y conversiones de pauta','Meta reporta acciones por tipo. Google devuelve las conversiones de acuerdo con la configuración de su cuenta.',sources.pauta,'Interpretar cada acción con la ventana de atribución de su plataforma.'],
      platformCpa:['Costo por conversión de pauta','Gasto de la plataforma ÷ conversiones de la acción elegida, con el mismo alcance de atribución.',sources.pauta],
      leadCost:['Costo por consulta','Gasto atribuible ÷ consultas únicas recibidas atribuibles a la pauta.',sources.pauta + ' y registro comercial'],
      cac:['CAC de medios de cliente','Gasto de medios atribuible ÷ clientes nuevos que alcanzan el evento de adquisición acordado.',sources.pauta + ', Finanzas y registro comercial','Dirección y Comercial deben definir el evento de adquisición antes de usarlo como meta del piloto.'],
    },
    embudo: {
      sessions:['Llegadas','Sesiones web o app reportadas por GA4. Para entradas directas a mensajería, el primer evento operativo es la consulta recibida.',sources.ga],
      contact:['Clic de contacto','Eventos únicos de contacto en web o app, deduplicados al registrar el evento.',sources.ga],
      leads:['Consultas recibidas','Casos válidos únicos con primera entrada dentro del período. Excluir spam, pruebas y duplicados.',sources.comercial + ', Kapso, bandejas y formularios'],
      qualified:['Búsquedas pertinentes','Búsquedas únicas dentro del alcance del piloto que cumplen los criterios de calificación acordados.',sources.comercial],
      matched:['Con opción vigente','Búsquedas pertinentes únicas que reciben al menos una opción verificada y compatible con sus criterios.',sources.comercial + ' y catálogo'],
      requested:['Visitas solicitadas','Solicitudes únicas para una búsqueda e inmueble. Mantener el ID si cambia de estado.',sources.agenda],
      scheduled:['Visitas agendadas','Citas únicas con fecha y hora confirmadas. Mantener el ID al reagendar.',sources.agenda],
      acquired:['Nuevos clientes','Clientes únicos que alcanzan por primera vez el evento de adquisición aprobado.',sources.comercial + ' y Finanzas'],
      attendance:['Tasa de asistencia','Visitas confirmadas como realizadas ÷ citas vencidas con resultado conocido, excluidas cancelaciones previas y reprogramaciones vigentes × 100.',sources.agenda],
      consultationResult:['Conversión de consulta a resultado','Casos de una cohorte con ventana completa que alcanzan el resultado acordado ÷ casos elegibles de la cohorte × 100.',sources.comercial + ' y agenda','La comparación por mercado de la demo usa resultados y consultas del rango. En producción, enlazar los casos y usar la primera visita o la activación del agente según el público.'],
      marketCost:['Costo por resultado de pauta por mercado','Gasto de medios atribuible al mercado ÷ resultados confirmados atribuidos a esa pauta en cohortes con ventana completa.',sources.pauta + ' y registro comercial','El resultado es una visita realizada para clientes o una activación para agentes.'],
      stepRate:['Conversión y sin avance por etapa','Casos de la etapa anterior que avanzaron ÷ casos elegibles de esa etapa × 100. Sin avance = elegibles menos avanzados.',sources.comercial,'Comparar un mismo tipo de unidad y una cohorte con ventana completa.'],
      goal:['Cumplimiento de meta','Valor observado ÷ meta de igual período, público y alcance × 100.','Metas de Growth y fuente del KPI'],
      delta:['Variación frente al período anterior','Valor actual menos valor anterior, dividido entre el valor anterior × 100. La comparación usa períodos de igual duración.','Fuente del indicador comparado','Con base anterior cero, la variación queda sin calcular.'],
      actions:['Acciones abiertas','Acciones de revisión semanal en estado Pendiente o En curso.','Registro local de Revisión semanal'],
    },
    audiencia: {
      origin:['Participación por origen','Consultas únicas atribuidas al origen ÷ consultas válidas del alcance × 100.',sources.comercial],
      age:['Edad de la audiencia','Impresiones del rango de edad ÷ impresiones cubiertas por el desglose de esa fuente × 100.',sources.pauta,'Solo agregado. Mantener el grupo sin dato si viene informado.'],
      adLocation:['Ubicación publicitaria','Impresiones de la ubicación reportada ÷ impresiones del desglose de esa fuente × 100.',sources.pauta,'El mercado del piloto es Venezuela. La ubicación de la audiencia es distinta de la zona buscada.'],
      market:['Mercado del inmueble','Consultas válidas del mercado de interés ÷ total de consultas válidas del alcance × 100.',sources.comercial + ' y catálogo'],
      seoClicks:['Clics orgánicos','Clics a páginas de Suelo desde los resultados de Google Search.',sources.seo],
      seoImpressions:['Impresiones orgánicas','Apariciones de resultados de Suelo en búsquedas de Google, con el nivel de agregación elegido.',sources.seo],
      seoCtr:['CTR orgánico','Clics orgánicos ÷ impresiones orgánicas × 100.',sources.seo],
      position:['Posición media','Posición media devuelta para la consulta y nivel elegidos. Para totales, consultar la propiedad directamente.',sources.seo,'La muestra pondera por impresiones. Las filas de consultas pueden omitir volumen.'],
    },
    experimentos: {
      testRate:['Tasa del control y la variante','Éxitos únicos ÷ unidades elegibles asignadas al grupo × 100, con la misma ventana para ambos.','Registro del experimento'],
      testDelta:['Diferencia observada','Tasa de la variante menos tasa del control, en puntos porcentuales.','Registro del experimento','Interpretar junto al tamaño de muestra y al criterio de éxito.'],
    },
  };
  const entries = Object.entries(groups).flatMap(([group, metrics]) =>
    Object.entries(metrics).map(([id, [title, formula, source, note]]) => ({ id, group, title, formula, source, note })));
  const byId = Object.fromEntries(entries.map((entry) => [entry.id, entry]));
  window.SueloKpis = { labels, entries, byId };
})();
