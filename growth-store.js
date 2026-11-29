(() => {
  const prefix = 'suelo-growth-v2:';
  const requiresSession = typeof document !== 'undefined' && Boolean(document.querySelector('meta[name="suelo-supabase-url"]'));
  let mode = requiresSession ? 'loading' : 'local';
  let remoteSave;
  let saving = false;
  let revisions = {};
  const remoteDefaults = {};
  const localValues = {};
  const storageKeys = {};
  const adminDocuments = new Set(['pauseThresholds', 'ceoCycle', 'alertConfig', 'goals', 'excludeTestEvents']);

  const roleMatrix = [
    { id: 'admin', label: 'Administrador (Growth / Dirección)', short: 'Admin', canWrite: true, canAdmin: true,
      scope: 'Edita metas, decisiones, experimentos, semáforo de destinos, umbrales de pauta, contenido, ciclo CEO, alertas y roles.' },
    { id: 'operator', label: 'Operador (Operaciones / Comercial)', short: 'Operador', canWrite: true, canAdmin: false,
      scope: 'Gestiona SLA, reasignaciones, semáforo de destinos, decisiones semanales, experimentos y calendario editorial. No cambia umbrales de pauta ni configuración de gobierno.' },
    { id: 'analyst', label: 'Analista (Solo lectura)', short: 'Analista', canWrite: false, canAdmin: false,
      scope: 'Consulta todas las vistas, métricas, auditoría y exportaciones CSV. Sin permisos de escritura.' },
  ];

  const defaultDestinations = [
    {
      id: 'dest-meta-wa',
      name: 'Meta Ads → WhatsApp (Kapso)',
      url: 'https://wa.me/suelo-piloto (Kapso)',
      channel: 'Meta Ads',
      segment: 'Clientes',
      owner: 'Operaciones',
      checkedAt: '2026-11-26',
      checks: { match: true, freshness: true, mobile: true, testLead: true, offHours: false },
      notes: 'Pendiente validar mensaje fuera de horario y pausa del bot al pasar a asesor.',
    },
    {
      id: 'dest-web-chacao',
      name: 'Alquiler apartamentos Chacao',
      url: 'https://suelo.casa/ve/alquiler/apartamentos/miranda/chacao',
      channel: 'Google Search',
      segment: 'Clientes',
      owner: 'Producto / Comercial',
      checkedAt: '2026-11-26',
      checks: { match: false, freshness: false, mobile: true, testLead: false, offHours: false },
      notes: 'Auditoría 26/11: fichas "Sin reclamar", un alquiler diario mostrado como mensual y sin acción pública directa por inmueble.',
    },
    {
      id: 'dest-web-valencia',
      name: 'Listado residencial Valencia',
      url: 'https://suelo.casa/ve/ciudad/valencia',
      channel: 'Google Search',
      segment: 'Clientes',
      owner: 'Comercial',
      checkedAt: '2026-11-26',
      checks: { match: false, freshness: true, mobile: true, testLead: false, offHours: false },
      notes: 'Pendiente corregir clasificación de 2 oficinas listadas como apartamentos y confirmar consulta de prueba.',
    },
    {
      id: 'dest-agentes',
      name: 'Portal de registro de agentes',
      url: 'https://suelo.casa/agentes',
      channel: 'Meta / Search',
      segment: 'Agentes',
      owner: 'Oferta y Aliados',
      checkedAt: '2026-11-26',
      checks: { match: true, freshness: true, mobile: true, testLead: false, offHours: true },
      notes: 'Falta completar prueba de alta controlada con registro de primera publicación vigente.',
    },
  ];

  const defaultPauseThresholds = {
    budgetPeriodUsd: 650,
    maxFrequency: 2.8,
    minCtrPct: 1.5,
    maxCostPerVisitUsd: 18,
    maxUnknownOriginPct: 15,
    minSlaPct: 80,
  };

  const defaultAdvisors = [
    { id: 'adv-1', name: 'Camila Rojas', role: 'Comercial · Caracas', backup: 'Luis Méndez', active: 14, overdue: 1, medianMin: 7, handoffMin: 4, reassignments: 2, mainReason: 'Solicitud de visita', shift: 'En turno' },
    { id: 'adv-2', name: 'Luis Méndez', role: 'Comercial · Caracas / Miranda', backup: 'Camila Rojas', active: 11, overdue: 0, medianMin: 9, handoffMin: 5, reassignments: 1, mainReason: 'Verificar precio y vigencia', shift: 'En turno' },
    { id: 'adv-3', name: 'Andrea Silva', role: 'Operaciones · Contingencia', backup: 'Cola general', active: 9, overdue: 2, medianMin: 14, handoffMin: 8, reassignments: 3, mainReason: 'Fuera de horario / ambiguo', shift: 'Suplencia' },
    { id: 'adv-4', name: 'Carlos Pérez', role: 'Oferta y Aliados · Valencia', backup: 'Andrea Silva', active: 7, overdue: 0, medianMin: 11, handoffMin: 6, reassignments: 0, mainReason: 'Alta de cartera de agente', shift: 'En turno' },
  ];

  const defaultEditorial = [
    {
      id: 'ed-1',
      title: 'Cómo verificar precios reales de alquiler en Chacao sin perder tiempo',
      channel: 'Instagram Reels',
      objective: 'Captar búsquedas pertinentes',
      stage: 'Descubrimiento',
      format: 'Video vertical 10 s',
      owner: 'Marketing & Growth',
      date: '2026-12-01',
      status: 'en_revision',
      kpi: 'Clics a WhatsApp · CTR > 2 %',
      notes: 'Usa inventario vigente confirmado por Comercial; sin promesas de exclusividad.',
    },
    {
      id: 'ed-2',
      title: 'Checklist de 3 filtros clave antes de agendar una visita en Caracas',
      channel: 'TikTok',
      objective: 'Educar y mejorar calificación',
      stage: 'Consideración',
      format: 'Video vertical 10 s',
      owner: 'Marketing & Growth',
      date: '2026-12-03',
      status: 'borrador',
      kpi: '% búsquedas con presupuesto y zona claros',
      notes: 'Alineado con experimento de 1 filtro por turno en WhatsApp.',
    },
    {
      id: 'ed-3',
      title: 'Guía para agentes: publica tu cartera vigente y recibe visitas calificadas',
      channel: 'Instagram Carrusel',
      objective: 'Captación de agentes',
      stage: 'Oferta',
      format: 'Carrusel 5 láminas',
      owner: 'Oferta y Aliados',
      date: '2026-12-04',
      status: 'programado',
      kpi: 'Altas con primera publicación',
      notes: 'Enlaza a /agentes con UTM de campaña de oferta.',
    },
    {
      id: 'ed-4',
      title: 'Alquiler en Chacao y Valencia: qué revisar en la ficha antes de contactar',
      channel: 'Blog / SEO',
      objective: 'Tráfico orgánico intencional',
      stage: 'Descubrimiento',
      format: 'Artículo guía',
      owner: 'Marketing & Growth',
      date: '2026-12-08',
      status: 'borrador',
      kpi: 'Clics orgánicos Search Console',
      notes: 'Publicar tras corregir etiquetas de período y reclamo de fichas.',
    },
  ];

  const defaultVideoJobs = [
    {
      id: 'vid-demo-1',
      title: 'Piloto alquiler Chacao · Gancho rápido',
      objective: 'Generar consultas calificadas por WhatsApp',
      audience: 'Inquilinos en Caracas (25–44)',
      channel: 'Instagram Reels',
      format: '9:16 vertical',
      durationSec: 10,
      variants: 2,
      style: 'Editorial limpio, luz natural, interfaz móvil de Suelo',
      cta: 'Escríbenos por WhatsApp con tu zona y presupuesto',
      references: 'Logo oficial Suelo, capturas aprobadas del catálogo vigente de Chacao',
      approvedClaims: 'Opciones vigentes verificadas con asesores de Suelo · Sin adelantos no verificados',
      script: '0–3s: ¿Buscas alquiler en Chacao y te responden con inmuebles ya ocupados?\n3–7s: En Suelo filtramos opciones vigentes según tu zona y presupuesto real.\n7–10s: Escríbenos por WhatsApp y coordinamos tu visita con un asesor.',
      estimatedCostUsd: 1.00,
      status: 'pendiente_api',
      createdAt: '2026-11-28T18:30:00Z',
      createdBy: 'Marketing & Growth',
      storagePath: 'privado/videos/vid-demo-1.mp4 (pendiente de generación)',
    },
  ];

  const defaultCeoCycle = {
    week: '2026-W49 (30 nov – 04 dic 2026)',
    planStatus: 'Pendiente de reunión y acuerdo escrito',
    deliverable: 'Definir y acordar en planificación semanal con Reynaldo (candidato: piloto Meta → WhatsApp + persistencia en Supabase)',
    dueDate: '2026-12-04',
    milestones: {
      planWritten: false,
      deliverableDone: false,
      closingDemo: false,
    },
    blockers: [
      { id: 'blk-1', title: 'Accesos de solo lectura a Meta Ads, Google Ads y Search Console', owner: 'Reynaldo / Tecnología', impact: 'Mantiene el panel en datos de demostración', documented: true, status: 'abierto' },
      { id: 'blk-2', title: 'Prueba end-to-end WhatsApp → Kapso → CRM con número y asesores reales', owner: 'Operaciones / Producto', impact: 'Impide activar tráfico pagado en Meta → WhatsApp', documented: true, status: 'abierto' },
      { id: 'blk-3', title: 'Definición comercial de "cliente adquirido", ventana de maduración y umbrales de pausa', owner: 'Reynaldo / Comercial', impact: 'Necesario para reportar CAC y reglas automáticas de pausa', documented: false, status: 'abierto' },
    ],
  };

  const defaultAlertConfig = {
    channel: 'WhatsApp Operaciones + Correo resumen',
    recipient: 'growth-ops@suelo.casa (pendiente de confirmar)',
    mutedIds: [],
    resolvedIds: [],
    schedules: [
      { id: 'rep-1', name: 'Resumen ejecutivo semanal (CEO)', cadence: 'Viernes · 15:00 VET', target: 'Reynaldo Gonzalez', format: 'Resumen + CSV sin PII', active: true },
      { id: 'rep-2', name: 'Alerta de SLA y casos sin titular', cadence: 'Diario · 09:00 y 14:00 VET', target: 'Operaciones', format: 'Aviso en canal único', active: true },
      { id: 'rep-3', name: 'Control de gasto y umbrales de pauta', cadence: 'Lunes y Jueves · 10:00 VET', target: 'Marketing & Growth', format: 'CSV campañas', active: true },
      { id: 'rep-4', name: 'Auditoría de vigencia de inventario', cadence: 'Miércoles · 11:00 VET', target: 'Comercial y Aliados', format: 'CSV catálogo sin PII', active: false },
    ],
  };

  const defaultAuditLog = [
    { id: 'aud-1', at: '2026-11-28T19:00:00Z', actor: 'Sistema piloto', role: 'admin', section: 'Integraciones', action: 'Verificación Supabase', detail: 'CRM piloto conectado a Supabase Free (Auth, Postgres y suelo-crm).' },
    { id: 'aud-2', at: '2026-11-26T16:15:00Z', actor: 'Marketing & Growth', role: 'admin', section: 'Semáforo de destinos', action: 'Auditoría pública cargada', detail: 'Se registraron hallazgos en 6 destinos móviles y 17 fichas (12 sin reclamar).' },
    { id: 'aud-3', at: '2026-11-26T12:00:00Z', actor: 'Marketing & Growth', role: 'admin', section: 'Experimentos', action: 'Borrador creado', detail: 'Experimento candidato: 1 filtro por turno vs. filtros juntos en WhatsApp.' },
  ];

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(storageKeys[key] || prefix + key);
      if (raw === null) return structuredClone(fallback);
      const parsed = JSON.parse(raw);
      return parsed ?? structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(storageKeys[key] || prefix + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  const role = read('role', 'admin');
  let localRole = roleMatrix.some((entry) => entry.id === role) ? role : 'admin';
  const state = { role: requiresSession ? 'analyst' : localRole };

  function register(key, fallback, storageKey, validate = () => true, normalize = (value) => value) {
    storageKeys[key] = storageKey;
    remoteDefaults[key] = fallback;
    const saved = read(key, fallback);
    const local = fallback && typeof fallback === 'object' && !Array.isArray(fallback)
      ? { ...fallback, ...saved } : saved;
    localValues[key] = validate(local) ? normalize(local) : structuredClone(fallback);
    state[key] = mode === 'local' ? localValues[key] : structuredClone(fallback);
  }

  register('excludeTestEvents', true, undefined, (value) => typeof value === 'boolean');
  register('destinations', defaultDestinations, undefined, Array.isArray);
  register('pauseThresholds', defaultPauseThresholds);
  register('advisors', defaultAdvisors, undefined, Array.isArray);
  register('editorial', defaultEditorial, undefined, Array.isArray);
  register('videoJobs', defaultVideoJobs, undefined, Array.isArray);
  register('ceoCycle', defaultCeoCycle, undefined, (value) => Array.isArray(value.blockers));
  register('alertConfig', defaultAlertConfig, undefined, (value) => Array.isArray(value.schedules)
    && Array.isArray(value.mutedIds) && Array.isArray(value.resolvedIds));
  register('auditLog', defaultAuditLog, undefined, Array.isArray);

  function useSession(nextMode, snapshot, persist) {
    mode = nextMode;
    remoteSave = persist;
    revisions = {};
    state.role = mode === 'cloud' ? snapshot.role : mode === 'local' ? localRole : 'analyst';
    for (const [key, fallback] of Object.entries(remoteDefaults)) {
      const doc = snapshot?.documents[key];
      state[key] = mode === 'local' ? localValues[key] : structuredClone(doc?.value ?? fallback);
      if (doc) revisions[key] = doc.revision;
    }
    if (mode === 'cloud') {
      const doc = snapshot.documents.alertStatus;
      state.alertConfig = { ...state.alertConfig, mutedIds: doc?.value.mutedIds ?? [], resolvedIds: doc?.value.resolvedIds ?? [] };
      revisions.alertStatus = doc?.revision ?? 0;
      state.auditLog = snapshot.auditLog;
    }
  }

  function getRoleInfo(roleId = state.role) {
    return roleMatrix.find((entry) => entry.id === roleId) || roleMatrix[0];
  }

  function canWrite() {
    return (mode === 'local' || mode === 'cloud') && getRoleInfo().canWrite;
  }

  function isAdmin() {
    return canWrite() && getRoleInfo().canAdmin;
  }

  function recordAudit(section, action, detail) {
    if (mode !== 'local') return;
    const info = getRoleInfo();
    const entry = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'aud-' + Date.now() + '-' + Math.random().toString(16).slice(2, 6),
      at: new Date().toISOString(),
      actor: info.label,
      role: info.id,
      section,
      action,
      detail: String(detail || '').slice(0, 260),
    };
    state.auditLog = [entry, ...state.auditLog].slice(0, 200);
    localValues.auditLog = state.auditLog;
    write('auditLog', state.auditLog);
    return entry;
  }

  function setRole(roleId) {
    if (mode !== 'local' || !roleMatrix.some((entry) => entry.id === roleId)) return false;
    const prev = state.role;
    state.role = localRole = roleId;
    write('role', roleId);
    if (prev !== roleId) {
      recordAudit('Roles y permisos', 'Cambio de vista de rol', `Vista activa cambiada de ${prev} a ${roleId}.`);
    }
    return true;
  }

  function setExcludeTestEvents(enabled) {
    return saveCollection('excludeTestEvents', Boolean(enabled), 'Calidad y atribución', 'Filtro de eventos de prueba',
      enabled ? 'Eventos de prueba excluidos de reportes.' : 'Eventos de prueba visibles para verificación.');
  }

  function canSetExcludeTestEvents() {
    return mode === 'local' || isAdmin();
  }

  function destinationStatus(dest) {
    const checks = dest.checks || {};
    const keys = ['match', 'freshness', 'mobile', 'testLead', 'offHours'];
    const passed = keys.filter((key) => Boolean(checks[key])).length;
    if (passed === keys.length) return { code: 'green', label: 'Apto para pauta', passed, total: keys.length };
    if (passed >= 3 && checks.match && checks.freshness && checks.mobile) {
      return { code: 'amber', label: 'En revisión', passed, total: keys.length };
    }
    return { code: 'red', label: 'Bloqueado', passed, total: keys.length };
  }

  function estimateVideoCostUsd(durationSec, variants) {
    const sec = Math.max(5, Math.min(15, Number(durationSec) || 10));
    const count = Math.max(1, Math.min(6, Number(variants) || 1));
    // Referencia orientativa para clips cortos (~US$ 0,05/s). Confirmar tarifa vigente de xAI al activar API.
    return Math.round(sec * 0.05 * count * 100) / 100;
  }

  function saveCollection(key, value, section, action, detail) {
    const stateKey = key === 'alertStatus' ? 'alertConfig' : key;
    if (mode === 'local') {
      const local = stateKey === 'alertConfig' ? { ...state.alertConfig, ...value } : value;
      state[stateKey] = localValues[stateKey] = local;
      write(stateKey, local);
      if (section && action) recordAudit(section, action, detail);
      return true;
    }
    return saveRemote(key, stateKey, value, detail);
  }

  async function saveRemote(key, stateKey, value, detail) {
    if (!canWrite() || (adminDocuments.has(key) && !isAdmin()) || saving) return false;
    saving = true;
    try {
      const { document, auditEntry } = await remoteSave(key, value, revisions[key] ?? 0, detail);
      revisions[key] = document.revision;
      state[stateKey] = stateKey === 'alertConfig' ? { ...state.alertConfig, ...document.value } : document.value;
      state.auditLog = [auditEntry, ...state.auditLog].slice(0, 200);
      return true;
    } catch {
      return false;
    } finally {
      saving = false;
    }
  }

  function evaluateAlerts(summaryNow, campaignList) {
    const alerts = [];
    const thresholds = state.pauseThresholds;

    // 1. Destinos bloqueados
    const blocked = state.destinations.filter((dest) => destinationStatus(dest).code === 'red');
    if (blocked.length) {
      alerts.push({
        id: 'al-dest-blocked',
        severity: 'alta',
        category: 'Semáforo de destinos',
        title: `${blocked.length} destino(s) bloqueado(s) para pauta`,
        detail: blocked.map((d) => d.name).join(' · '),
        route: '#control',
      });
    }

    // 2. SLA bajo umbral
    if (summaryNow && summaryNow.sla !== null && summaryNow.sla < thresholds.minSlaPct) {
      alerts.push({
        id: 'al-sla-low',
        severity: 'alta',
        category: 'SLA y asesores',
        title: `Respuesta humana en plazo (${summaryNow.sla.toFixed(1)} %) bajo el umbral (${thresholds.minSlaPct} %)`,
        detail: `${summaryNow.total.unassigned} casos sin responsable en el período filtrado.`,
        route: '#control',
      });
    }

    // 3. Origen desconocido alto
    if (summaryNow && summaryNow.unknown !== null && summaryNow.unknown > thresholds.maxUnknownOriginPct) {
      alerts.push({
        id: 'al-unknown-high',
        severity: 'media',
        category: 'Calidad y atribución',
        title: `Origen desconocido (${summaryNow.unknown.toFixed(1)} %) supera el límite (${thresholds.maxUnknownOriginPct} %)`,
        detail: 'Revisar UTMs, mapeo de campañas y vínculo entre canales.',
        route: '#control',
      });
    }

    // 4. Campañas sobre umbrales de pausa
    if (Array.isArray(campaignList)) {
      for (const camp of campaignList) {
        if (!camp.spend) continue;
        const ctr = camp.impressions ? (100 * camp.clicks) / camp.impressions : null;
        const cpv = camp.result ? camp.spend / camp.result : null;
        if (cpv !== null && cpv > thresholds.maxCostPerVisitUsd) {
          alerts.push({
            id: `al-cpv-${camp.name}`,
            severity: 'alta',
            category: 'Presupuesto y pausa',
            title: `${camp.name}: costo por resultado (US$ ${cpv.toFixed(2)}) sobre techo (US$ ${thresholds.maxCostPerVisitUsd})`,
            detail: 'Evaluar pausa o ajuste de segmentación y oferta.',
            route: '#adquisicion',
          });
        } else if (ctr !== null && ctr < thresholds.minCtrPct) {
          alerts.push({
            id: `al-ctr-${camp.name}`,
            severity: 'media',
            category: 'Presupuesto y pausa',
            title: `${camp.name}: CTR (${ctr.toFixed(2)} %) debajo del mínimo (${thresholds.minCtrPct} %)`,
            detail: 'Revisar creatividad y concordancia anuncio ↔ destino.',
            route: '#adquisicion',
          });
        }
      }
    }

    // 5. Frecuencia de Meta
    if (summaryNow && summaryNow.frequency !== null && summaryNow.frequency > thresholds.maxFrequency) {
      alerts.push({
        id: 'al-meta-freq',
        severity: 'media',
        category: 'Presupuesto y pausa',
        title: `Frecuencia de Meta (${summaryNow.frequency.toFixed(2)}×) sobre el límite (${thresholds.maxFrequency}×)`,
        detail: 'Rotar creatividades o ampliar audiencia antes de fatigar el segmento.',
        route: '#adquisicion',
      });
    }

    // 6. Inventario sin reclamar (evidencia auditoría 26/11/2026)
    alerts.push({
      id: 'al-supply-unclaimed',
      severity: 'media',
      category: 'Oferta e inventario',
      title: 'Fichas «Sin reclamar» y errores de vigencia en muestra pública',
      detail: '12 de 17 fichas sin reclamar en auditoría del 26/11; resolver antes de pauta a web.',
      route: '#oferta',
    });

    // 7. Integraciones pendientes de conexión real
    alerts.push({
      id: 'al-integrations-pending',
      severity: 'media',
      category: 'Salud e integraciones',
      title: 'Canales reales (Kapso, Meta, Manychat, Calendar) pendientes de conectar',
      detail: 'El CRM de prueba corre en Supabase Free; falta activar webhooks y envíos productivos.',
      route: '#integraciones',
    });

    return alerts.map((alert) => ({
      ...alert,
      status: state.alertConfig.resolvedIds.includes(alert.id)
        ? 'resuelta'
        : state.alertConfig.mutedIds.includes(alert.id)
          ? 'reconocida'
          : 'activa',
    }));
  }

  function exportAuditRows() {
    return [
      ['Fecha UTC', 'Actor', 'Rol', 'Módulo', 'Acción', 'Detalle'],
      ...state.auditLog.map((entry) => [entry.at, entry.actor, entry.role, entry.section, entry.action, entry.detail]),
    ];
  }

  window.SueloGrowthStore = {
    state,
    register,
    useSession,
    disableWrites() { mode = 'stale'; },
    canSetExcludeTestEvents,
    get mode() { return mode; },
    get saving() { return saving; },
    roleMatrix,
    defaultPauseThresholds,
    getRoleInfo,
    canWrite,
    isAdmin,
    setRole,
    setExcludeTestEvents,
    recordAudit,
    saveCollection,
    destinationStatus,
    estimateVideoCostUsd,
    evaluateAlerts,
    exportAuditRows,
  };
})();
