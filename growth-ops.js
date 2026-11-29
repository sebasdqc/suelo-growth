(() => {
  const number = new Intl.NumberFormat('es-VE');
  const decimal = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 });
  const fmt = (v) => v === null || v === undefined ? '—' : number.format(v);
  const pct = (v) => v === null || v === undefined ? '—' : `${decimal.format(v)} %`;
  const usd = (v) => v === null || v === undefined ? '—' : `US$ ${decimal.format(v)}`;
  const esc = (v) => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

  let activeControlTab = 'sla';

  const checkLabels = [
    ['match', 'Concordancia anuncio ↔ listado ↔ ficha ↔ precio'],
    ['freshness', 'Vigencia confirmada de las opciones ofrecidas'],
    ['mobile', 'Acceso fluido a oferta y contacto en móvil'],
    ['testLead', 'Consulta de prueba recibida con contexto en CRM/bandeja'],
    ['offHours', 'Fuera de horario, pausa del bot y suplencia probados'],
  ];

  function table(title, cols, rowsHtml, footer = '', action = '', cls = '') {
    return `<section class="table-card ${cls}"><div class="card-head table-head"><h2>${title}</h2>${action}</div><div class="table-wrap" tabindex="0" role="region" aria-label="${esc(title)}"><table><thead><tr>${cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rowsHtml || `<tr><td colspan="${cols.length}">Sin registros</td></tr>`}</tbody></table></div>${footer ? `<p class="table-footer">${footer}</p>` : ''}</section>`;
  }

  function card(title, subtitle, body, action = '', cls = '') {
    return `<section class="card ${cls}"><div class="card-head"><div><h2>${title}</h2>${subtitle ? `<p class="card-note">${subtitle}</p>` : ''}</div>${action}</div>${body}</section>`;
  }

  function metricBox(label, value, meta, variant = '') {
    return `<section class="metric ${variant}"><div class="metric-top"><span>${label}</span></div><div class="metric-value">${value}</div><div class="metric-meta"><span>${meta}</span></div></section>`;
  }

  function renderTabs(tabs, current) {
    return `<div class="subtabs" role="tablist" aria-label="Secciones de control operativo">${tabs.map(([id, label]) =>
      `<button type="button" role="tab" class="subtab" data-ops-tab="${id}" aria-selected="${id === current}">${label}</button>`
    ).join('')}</div>`;
  }

  function renderSlaTab(store, ctx) {
    const advisors = store.state.advisors;
    const totalActive = advisors.reduce((s, a) => s + a.active, 0);
    const totalOverdue = advisors.reduce((s, a) => s + a.overdue, 0);
    const medianMin = advisors.length ? Math.round(advisors.reduce((s, a) => s + a.medianMin, 0) / advisors.length) : 0;
    const avgHandoff = advisors.length ? Math.round(advisors.reduce((s, a) => s + a.handoffMin, 0) / advisors.length) : 0;
    const canWrite = store.canWrite();

    const kpisHtml = `<div class="metrics">
      ${metricBox('Primera respuesta (mediana)', `${medianMin} min`, 'P90 estimado: 22 min · Meta ≤ 15 min', 'featured')}
      ${metricBox('Tiempo a traspaso humano', `${avgHandoff} min`, 'Desde solicitud de visita o soporte', 'tinted')}
      ${metricBox('Sin titular > 10 min', fmt(totalOverdue), 'Regla piloto de escalamiento a suplencia')}
      ${metricBox('Bot pausado / fuera de horario', '3 casos', '2 fuera de horario · 1 bot pausado > 30 min')}
    </div>`;

    const advisorRows = advisors.map((adv) => `<tr>
      <td><strong>${esc(adv.name)}</strong><br><small class="cell-sub">${esc(adv.role)}</small></td>
      <td><span class="chip ${adv.shift === 'En turno' ? 'green' : 'amber'}">${esc(adv.shift)}</span></td>
      <td>${esc(adv.backup)}</td>
      <td>${fmt(adv.active)}</td>
      <td><span class="chip ${adv.overdue > 0 ? 'red' : 'green'}">${fmt(adv.overdue)}</span></td>
      <td>${adv.medianMin} min</td>
      <td>${adv.handoffMin} min</td>
      <td>${fmt(adv.reassignments)}</td>
      <td>${esc(adv.mainReason)}</td>
      <td><button class="button secondary btn-compact" type="button" data-reassign-advisor="${esc(adv.id)}" ${canWrite ? '' : 'disabled'}>Reasignar vencidos</button></td>
    </tr>`).join('');

    const handoffReasons = [
      ['Solicitud de visita con ficha', 44, '#4e64fa'],
      ['Verificar precio / vigencia', 26, '#138676'],
      ['Consulta ambigua o multi-zona', 18, '#e48243'],
      ['Fuera de horario / reclamo', 12, '#697696'],
    ];
    const reasonsHtml = `<div class="bar-list">${handoffReasons.map(([label, share, color]) =>
      `<div class="bar-row"><span>${label}</span><strong>${share} %</strong><div class="bar-track" aria-hidden="true"><span style="width:${share}%;--bar:${color}"></span></div></div>`
    ).join('')}</div>`;

    const alertsCard = card('Reglas activas de SLA (piloto)', 'Alineadas con el evaluador de crm-pilot', `<div class="status-grid">
      <div class="status-tile"><span><strong>Caso sin titular</strong><small>Alerta a los 10 minutos sin asignación</small></span><span class="chip amber">10 min</span></div>
      <div class="status-tile"><span><strong>Bot pausado en exceso</strong><small>Aviso si permanece pausado > 30 min sin respuesta humana</small></span><span class="chip amber">30 min</span></div>
      <div class="status-tile"><span><strong>Horas silentes</strong><small>19:00 a 09:00 hora de Caracas (sin avisos automáticos)</small></span><span class="chip">19:00–09:00</span></div>
    </div>`);

    return `<div class="stack">
      ${kpisHtml}
      ${table('Carga y suplencia por asesor', ['Asesor', 'Turno', 'Cola de respaldo', 'Activas', 'Vencidas', '1.ª resp.', 'Traspaso', 'Reasig.', 'Motivo principal', 'Acción'], advisorRows,
        `Total de ${fmt(totalActive)} conversaciones activas en muestra demo. Reasignar mueve casos vencidos a la cola de respaldo y deja registro en Auditoría.`)}
      <div class="two-up">${card('Motivos de traspaso a humano', 'Distribución sobre conversaciones derivadas', reasonsHtml)}${alertsCard}</div>
    </div>`;
  }

  function renderDestinationsTab(store) {
    const list = store.state.destinations;
    const statuses = list.map((dest) => ({ dest, status: store.destinationStatus(dest) }));
    const ready = statuses.filter((s) => s.status.code === 'green').length;
    const review = statuses.filter((s) => s.status.code === 'amber').length;
    const blocked = statuses.filter((s) => s.status.code === 'red').length;
    const canWrite = store.canWrite();

    const summaryHtml = `<div class="metrics">
      ${metricBox('Destinos aptos para pauta', fmt(ready), '5/5 controles verificados', 'featured')}
      ${metricBox('En revisión', fmt(review), 'Base móvil/ficha OK; faltan pruebas', 'tinted')}
      ${metricBox('Bloqueados', fmt(blocked), 'No enviar tráfico pagado hasta corregir')}
      ${metricBox('Total monitoreados', fmt(list.length), 'Regla: probar cada URL antes de gastar')}
    </div>`;

    const rowsHtml = statuses.map(({ dest, status }) => {
      const chipCls = status.code === 'green' ? 'green' : status.code === 'amber' ? 'amber' : 'red';
      const checksSummary = checkLabels.map(([key, label]) =>
        `<span class="check-dot ${dest.checks?.[key] ? 'ok' : 'miss'}" title="${esc(label)}">${dest.checks?.[key] ? '✓' : '✕'}</span>`
      ).join('');
      return `<tr>
        <td><strong>${esc(dest.name)}</strong><br><small class="cell-sub">${esc(dest.url)}</small></td>
        <td>${esc(dest.channel)}</td>
        <td>${esc(dest.segment)}</td>
        <td><span class="check-strip" aria-label="${status.passed} de ${status.total} controles">${checksSummary}</span> <small class="cell-sub">${status.passed}/${status.total}</small></td>
        <td><span class="chip ${chipCls}">${status.label}</span></td>
        <td>${esc(dest.owner)}</td>
        <td>${esc(dest.checkedAt || '—')}</td>
        <td><button class="button secondary btn-compact" type="button" data-edit-dest="${esc(dest.id)}" ${canWrite ? '' : 'disabled'}>Verificar</button></td>
      </tr>`;
    }).join('');

    const legend = `<div class="notice"><strong>Controles obligatorios antes de activar pauta:</strong> 1) Concordancia anuncio ↔ listado ↔ ficha ↔ precio · 2) Vigencia confirmada · 3) Acceso móvil · 4) Consulta de prueba recibida con contexto · 5) Fuera de horario, pausa del bot y suplencia.</div>`;

    return `<div class="stack">
      ${summaryHtml}
      ${legend}
      ${table('Semáforo de preparación por destino', ['Destino / URL', 'Canal', 'Público', 'Controles (5)', 'Semáforo', 'Responsable', 'Verificado', 'Acción'], rowsHtml,
        'Evidencia base del 26 de noviembre de 2026. Actualizar cada verificación tras corregir la ficha o completar la prueba controlada.',
        `<button class="button" type="button" data-new-dest ${canWrite ? '' : 'disabled'}>Añadir destino</button>`)}
    </div>`;
  }

  function renderQualityTab(store, ctx) {
    const q = window.SueloData.qualityData;
    const excludeTests = store.state.excludeTestEvents;
    const unknownPct = ctx.summaryNow?.unknown;

    const kpisHtml = `<div class="metrics">
      ${metricBox('Cobertura UTM / referencia', pct(q.utmCoveragePct), 'Consultas con origen trazable', 'featured')}
      ${metricBox('Origen desconocido', pct(unknownPct), 'Meta operativa ≤ ' + store.state.pauseThresholds.maxUnknownOriginPct + ' %', 'tinted')}
      ${metricBox('Duplicados / IDs vinculados', `${fmt(q.duplicatesDetected)} / ${fmt(q.linkedIdentities)}`, 'Duplicados fusionados · vínculos entre canales')}
      ${metricBox('Eventos de prueba', excludeTests ? 'Excluidos' : `${fmt(q.testEventsIsolated)} incluidos`, excludeTests ? `${fmt(q.testEventsIsolated)} pruebas aisladas de métricas` : 'Modo auditoría: pruebas visibles')}
    </div>`;

    const attrRows = q.channels.map((row) => `<tr>
      <td>${esc(row.channel)}</td>
      <td>${pct(row.utmRate)}</td>
      <td>${pct(row.unknownPct)}</td>
      <td>${fmt(row.duplicates)}</td>
      <td>${fmt(row.linked)}</td>
      <td><span class="chip ${row.unknownPct <= 10 ? 'green' : 'amber'}">${esc(row.status)}</span></td>
    </tr>`).join('');

    const consentRows = q.consents.map((row) => `<tr>
      <td>${esc(row.channel)}</td>
      <td>${esc(row.purpose)}</td>
      <td>${esc(row.evidence)}</td>
      <td>${fmt(row.active)}</td>
      <td><span class="chip ${row.optOut > 10 ? 'amber' : ''}">${fmt(row.optOut)}</span></td>
      <td><span class="chip ${row.status.startsWith('Cumple') ? 'green' : 'amber'}">${esc(row.status)}</span></td>
    </tr>`).join('');

    return `<div class="stack">
      ${kpisHtml}
      <div class="notice"><strong>Regla de higiene de datos:</strong> mantener el origen como «Sin atribución» cuando no exista evidencia verificable, vincular identidades entre canales solo con evidencia y excluir siempre eventos de prueba de los reportes comerciales.</div>
      ${table('Calidad de atribución por canal', ['Canal / Entrada', 'Cobertura UTM', '% Desconocido', 'Duplicados', 'IDs vinculados', 'Estado'], attrRows,
        'Datos de muestra. Conciliar semanalmente contra UTM de GA4, Meta Insights y webhooks de Kapso.')}
      ${table('Permisos y bajas (opt-out) por canal', ['Canal', 'Propósito registrado', 'Evidencia exigida', 'Contactos activos', 'Bajas vigentes', 'Cumplimiento'], consentRows,
        'Las bajas se verifican en el punto de despacho antes de cualquier recordatorio o reactivación.')}
    </div>`;
  }

  function renderPostVisitTab(store) {
    const pv = window.SueloData.postVisitData;
    const totalTracked = pv.outcomes.reduce((s, o) => s + o.count, 0);
    const done = pv.outcomes[0].count;
    const noShow = pv.outcomes[1];

    const kpisHtml = `<div class="metrics">
      ${metricBox('Visitas realizadas', fmt(done), `${pct(pv.outcomes[0].share)} de ${fmt(totalTracked)} citas vencidas`, 'featured')}
      ${metricBox('Confirmación bilateral', pct(pv.bilateralConfirmedPct), 'Confirmadas por asesor y cliente', 'tinted')}
      ${metricBox('No se presentó (no-show)', pct(noShow.share), `${fmt(noShow.count)} citas · foco de mejora`)}
      ${metricBox('Cierres reales reportados', fmt(pv.closuresReported), 'Alquiler o compraventa confirmada')}
    </div>`;

    const outcomeBars = `<div class="bar-list">${pv.outcomes.map((item) => {
      const color = item.tone === 'green' ? '#138676' : item.tone === 'red' ? '#c64343' : item.tone === 'amber' ? '#d4822a' : '#697696';
      return `<div class="bar-row"><span class="bar-label"><span>${esc(item.label)}</span><small class="cell-sub">${esc(item.detail)}</small></span><strong>${fmt(item.count)} · ${pct(item.share)}</strong><div class="bar-track" aria-hidden="true"><span style="width:${item.share}%;--bar:${color}"></span></div></div>`;
    }).join('')}</div>`;

    const reasonRows = pv.noShowReasons.map(([reason, count, action]) =>
      `<tr><td>${esc(reason)}</td><td>${fmt(count)}</td><td>${esc(action)}</td></tr>`
    ).join('');

    const reactRows = pv.reactivationSegments.map((seg) => `<tr>
      <td>${esc(seg.name)}</td>
      <td>${fmt(seg.contacts)}</td>
      <td><span class="chip green">${fmt(seg.eligibleConsent)}</span></td>
      <td>${esc(seg.channel)}</td>
      <td>${esc(seg.window)}</td>
      <td>${esc(seg.action)}</td>
    </tr>`).join('');

    return `<div class="stack">
      ${kpisHtml}
      <div class="two-up">
        ${card('Resultado de citas vencidas', 'Revisión obligatoria 120 min después de la cita', outcomeBars)}
        ${table('Motivos de no asistencia y corrección', ['Motivo registrado', 'Casos', 'Acción preventiva'], reasonRows, '', '', 'text-table')}
      </div>
      ${table('Segmentos de reactivación y nutrición', ['Segmento', 'Contactos', 'Con permiso vigente', 'Canal permitido', 'Ventana', 'Secuencia propuesta'], reactRows,
        'Ninguna secuencia envía mensajes a contactos con baja registrada ni durante horas silentes (19:00–09:00 Caracas).', '', 'text-table')}
    </div>`;
  }

  function openDestinationDialog(store, showDialog, toast, onDone, existingId) {
    if (!store.canWrite()) {
      toast('Tu rol actual (Analista) es de solo lectura.');
      return;
    }
    const existing = store.state.destinations.find((d) => d.id === existingId);
    const checks = existing?.checks || { match: false, freshness: false, mobile: false, testLead: false, offHours: false };
    const dialog = showDialog(`<form id="dest-form" class="dialog-form">
      <h2>${existing ? 'Verificar destino de pauta' : 'Nuevo destino de pauta'}</h2>
      <p class="card-note">Un destino solo pasa a «Apto para pauta» al completar los 5 controles.</p>
      <label>Nombre del destino <input name="name" maxlength="100" required value="${esc(existing?.name || '')}"></label>
      <label>URL o entrada <input name="url" maxlength="200" required value="${esc(existing?.url || '')}"></label>
      <div class="experiment-fields">
        <label>Canal <input name="channel" maxlength="60" required value="${esc(existing?.channel || 'Meta Ads')}"></label>
        <label>Público <select name="segment">${['Clientes', 'Agentes'].map((s) => `<option ${existing?.segment === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
        <label>Responsable <input name="owner" maxlength="80" required value="${esc(existing?.owner || 'Operaciones')}"></label>
        <label>Fecha de verificación <input type="date" name="checkedAt" value="${esc(existing?.checkedAt || new Date().toISOString().slice(0, 10))}"></label>
      </div>
      <fieldset><legend>Checklist pre-pauta</legend>
        <div class="check-form-list">
          ${checkLabels.map(([key, label]) => `<label class="checkbox-row"><input type="checkbox" name="chk_${key}" ${checks[key] ? 'checked' : ''}><span>${label}</span></label>`).join('')}
        </div>
      </fieldset>
      <label>Evidencia o hallazgos <textarea name="notes" rows="2" maxlength="320">${esc(existing?.notes || '')}</textarea></label>
      <div class="dialog-actions"><button class="button secondary" type="button" data-action="close">Cancelar</button><button class="button" type="submit">Guardar verificación</button></div>
    </form>`);

    dialog.querySelector('#dest-form').onsubmit = async (event) => {
      event.preventDefault();
      const fd = new FormData(event.currentTarget);
      const record = {
        id: existing ? existing.id : (crypto.randomUUID ? crypto.randomUUID() : 'dest-' + Date.now()),
        name: String(fd.get('name') || '').trim(),
        url: String(fd.get('url') || '').trim(),
        channel: String(fd.get('channel') || '').trim(),
        segment: String(fd.get('segment') || 'Clientes'),
        owner: String(fd.get('owner') || '').trim(),
        checkedAt: String(fd.get('checkedAt') || ''),
        notes: String(fd.get('notes') || '').trim(),
        checks: Object.fromEntries(checkLabels.map(([key]) => [key, fd.get('chk_' + key) === 'on'])),
      };
      if (!record.name || !record.url || !record.owner) {
        toast('Completa nombre, URL y responsable.');
        return;
      }
      const next = existing
        ? store.state.destinations.map((item) => item.id === existing.id ? record : item)
        : [record, ...store.state.destinations];
      const st = store.destinationStatus(record);
      if (!await store.saveCollection('destinations', next, 'Semáforo de destinos', existing ? 'Destino verificado' : 'Destino añadido', `${record.name} → ${st.label} (${st.passed}/${st.total}).`)) return;
      dialog.close();
      onDone();
      toast(`Destino actualizado: ${st.label}`);
    };
  }

  function mountControl(host, ctx) {
    const store = window.SueloGrowthStore;
    const tabs = [
      ['sla', 'SLA y asesores'],
      ['destinos', 'Semáforo de destinos'],
      ['calidad', 'Calidad y atribución'],
      ['postvisita', 'Post-visita y reactivación'],
    ];

    function paint() {
      const body = activeControlTab === 'sla' ? renderSlaTab(store, ctx)
        : activeControlTab === 'destinos' ? renderDestinationsTab(store)
          : activeControlTab === 'calidad' ? renderQualityTab(store, ctx)
            : renderPostVisitTab(store);
      host.innerHTML = `<div class="stack">${renderTabs(tabs, activeControlTab)}${body}</div>`;

      host.querySelectorAll('[data-ops-tab]').forEach((btn) => {
        btn.onclick = () => {
          activeControlTab = btn.dataset.opsTab;
          paint();
          host.querySelector(`[data-ops-tab="${activeControlTab}"]`)?.focus();
        };
      });

      host.querySelectorAll('[data-reassign-advisor]').forEach((btn) => {
        btn.onclick = async () => {
          if (!store.canWrite()) {
            ctx.toast('Tu rol actual (Analista) es de solo lectura.');
            return;
          }
          const adv = store.state.advisors.find((a) => a.id === btn.dataset.reassignAdvisor);
          if (!adv) return;
          if (!adv.overdue) {
            ctx.toast(`${adv.name} no tiene casos vencidos.`);
            return;
          }
          const moved = adv.overdue;
          const next = store.state.advisors.map((item) => item.id === adv.id
            ? { ...item, overdue: 0, active: Math.max(0, item.active - moved), reassignments: item.reassignments + moved }
            : item);
          if (!await store.saveCollection('advisors', next, 'SLA y asesores', 'Reasignación a suplencia', `${moved} caso(s) vencido(s) de ${adv.name} derivados a ${adv.backup}.`)) return;
          paint();
          ctx.toast(`${moved} caso(s) reasignado(s) a ${adv.backup}`);
        };
      });

      const newDest = host.querySelector('[data-new-dest]');
      if (newDest) newDest.onclick = () => openDestinationDialog(store, ctx.showDialog, ctx.toast, paint);
      host.querySelectorAll('[data-edit-dest]').forEach((btn) => {
        btn.onclick = () => openDestinationDialog(store, ctx.showDialog, ctx.toast, paint, btn.dataset.editDest);
      });
    }

    paint();
  }

  function mountSupply(host, ctx) {
    const supply = window.SueloData.supplyData;
    const s = supply.summary;
    const totalTracked = s.liveListings + s.expiredListings;
    const validPct = totalTracked ? (100 * (s.liveListings - s.unclaimedListings - s.priceTypeMismatch)) / totalTracked : 0;

    const kpisHtml = `<div class="metrics">
      ${metricBox('Fichas vigentes', fmt(s.liveListings), `${pct(Math.max(0, validPct))} limpias y reclamadas`, 'featured')}
      ${metricBox('«Sin reclamar»', fmt(s.unclaimedListings), '12/17 en muestra pública 26/11', 'tinted')}
      ${metricBox('Vencidas / incoherentes', `${fmt(s.expiredListings)} / ${fmt(s.priceTypeMismatch)}`, 'Vencidas >30 d · precio/tipo erróneo')}
      ${metricBox('Frescura media de fuentes', `${decimal.format(s.avgFreshnessDays)} días`, `${fmt(s.staleSources)} fuente(s) sin actualizar`)}
    </div>`;

    const gapRows = supply.gaps.map((row) => {
      const chip = row.status === 'Déficit alto' ? 'red' : row.status === 'Déficit medio' ? 'amber' : 'green';
      return `<tr>
        <td>${esc(row.zone)}</td>
        <td>${esc(row.operation)}</td>
        <td>${esc(row.type)}</td>
        <td>${esc(row.range)}</td>
        <td>${fmt(row.searches)}</td>
        <td>${fmt(row.liveOptions)}</td>
        <td>${decimal.format(row.ratio)}</td>
        <td><span class="chip ${chip}">${esc(row.status)}</span></td>
      </tr>`;
    }).join('');

    const sourceRows = supply.sourcesPerformance.map((row) => {
      const chip = row.status === 'Saludable' ? 'green' : row.status === 'Vigencia baja' ? 'red' : 'amber';
      return `<tr>
        <td>${esc(row.source)}</td>
        <td>${fmt(row.listings)}</td>
        <td>${decimal.format(row.freshnessDays)} d</td>
        <td>${pct(row.unclaimedPct)}</td>
        <td>${fmt(row.offered)}</td>
        <td>${fmt(row.accepted)}</td>
        <td>${fmt(row.visited)}</td>
        <td>${fmt(row.closed)}</td>
        <td><span class="chip ${chip}">${esc(row.status)}</span></td>
      </tr>`;
    }).join('');

    const listingRows = supply.topListings.map((row) => {
      const chip = row.validity === 'Vigente' ? 'green' : row.validity === 'Incoherente' ? 'red' : 'amber';
      return `<tr>
        <td><strong>${esc(row.code)}</strong> · ${esc(row.title)}</td>
        <td>${esc(row.source)}</td>
        <td>${fmt(row.offered)}</td>
        <td>${fmt(row.accepted)}</td>
        <td>${fmt(row.visited)}</td>
        <td>${fmt(row.closed)}</td>
        <td><span class="chip ${chip}">${esc(row.validity)}</span></td>
      </tr>`;
    }).join('');

    const maxOwner = supply.ownerFunnel[0][1];
    const ownerBars = `<div class="funnel">${supply.ownerFunnel.map(([label, val], idx) => {
      const prev = idx ? supply.ownerFunnel[idx - 1][1] : val;
      const stepPct = prev ? (100 * val) / prev : 0;
      return `<div class="bar-row"><span>${esc(label)}</span><strong>${fmt(val)} · ${pct(stepPct)}</strong><div class="bar-track" aria-hidden="true"><span style="width:${(100 * val) / maxOwner}%;--bar:${idx === supply.ownerFunnel.length - 1 ? '#138676' : '#4e64fa'}"></span></div></div>`;
    }).join('')}</div>`;

    host.innerHTML = `<div class="stack">
      ${kpisHtml}
      <div class="notice"><strong>La mitad del marketplace:</strong> sin oferta vigente, reclamada y correctamente etiquetada (moneda, período mensual vs. diario y tipo de inmueble), el gasto en demanda se pierde en consultas sin opción.</div>
      ${table('Brecha entre demanda y oferta (zona, tipo y rango)', ['Zona', 'Operación', 'Tipo', 'Rango', 'Búsquedas', 'Opciones vigentes', 'Opciones / búsqueda', 'Prioridad captación'], gapRows,
        'Usar esta brecha junto con cobertura comercial para elegir el segmento piloto y priorizar captación de inventario.')}
      <div class="two-up">
        ${card('Embudo de oferta (agentes y propietarios)', 'Captación, alta y primera consulta atendida', ownerBars)}
        ${table('Rendimiento por inmueble (muestra)', ['Inmueble', 'Fuente', 'Ofrecido', 'Aceptado', 'Visitado', 'Cerrado', 'Vigencia'], listingRows,
          'Permite devolver retroalimentación accionable a agentes e inmobiliarias.')}
      </div>
      ${table('Rendimiento y salud por fuente de inventario', ['Fuente', 'Fichas', 'Frescura', '% Sin reclamar', 'Ofrecidas', 'Aceptadas', 'Visitadas', 'Cerradas', 'Estado'], sourceRows,
        'Cifras de demostración basadas en hallazgos de la auditoría del 26 de noviembre de 2026.')}
    </div>`;
  }

  function renderCampaignGuardrails(campaignList, summaryNow, ctx) {
    const store = window.SueloGrowthStore;
    const t = store.state.pauseThresholds;
    const isAdmin = store.isAdmin();

    const paidCampaigns = campaignList.filter((c) => c.spend > 0);
    const totalSpend = paidCampaigns.reduce((s, c) => s + c.spend, 0);
    const budgetPct = t.budgetPeriodUsd ? (100 * totalSpend) / t.budgetPeriodUsd : 0;

    const stageCosts = [
      ['Costo por consulta (CPL)', usd(summaryNow.cpl), 'Inversión ÷ consultas atribuidas'],
      ['Costo por búsqueda pertinente', usd(summaryNow.costQualified), 'Inversión ÷ búsquedas calificadas'],
      ['Costo por visita realizada', usd(summaryNow.costResult), `Techo de pausa: ${usd(t.maxCostPerVisitUsd)}`],
      ['CAC de medios', usd(summaryNow.cac), 'Definición comercial por confirmar'],
    ];

    const costStrip = card('Costo por etapa del embudo (pauta)', 'Progresión económica cruzando Ads con el CRM', `<div class="plan-stats">${stageCosts.map(([label, val, note]) =>
      `<div><span>${label}</span><strong>${val}</strong><small class="cell-sub">${note}</small></div>`
    ).join('')}</div>`);

    const rowsHtml = paidCampaigns.map((camp) => {
      const ctr = camp.impressions ? (100 * camp.clicks) / camp.impressions : null;
      const cpv = camp.result ? camp.spend / camp.result : null;
      const freq = camp.channel === 'meta' ? summaryNow.frequency : null;
      const reasons = [];
      if (cpv !== null && cpv > t.maxCostPerVisitUsd) reasons.push(`Costo/resultado > ${usd(t.maxCostPerVisitUsd)}`);
      if (ctr !== null && ctr < t.minCtrPct) reasons.push(`CTR < ${pct(t.minCtrPct)}`);
      if (freq !== null && freq > t.maxFrequency) reasons.push(`Frecuencia > ${decimal.format(t.maxFrequency)}×`);
      const status = reasons.length >= 2 ? ['red', 'Pausar'] : reasons.length === 1 ? ['amber', 'Vigilar'] : ['green', 'En rango'];
      return `<tr>
        <td>${esc(camp.name)}</td>
        <td>${usd(camp.spend)}</td>
        <td>${pct(ctr)}</td>
        <td>${freq === null ? '—' : `${decimal.format(freq)}×`}</td>
        <td>${usd(cpv)}</td>
        <td><span class="chip ${status[0]}">${status[1]}</span></td>
        <td>${reasons.length ? esc(reasons.join(' · ')) : 'Dentro de umbrales'}</td>
      </tr>`;
    }).join('');

    const guardrailTable = table(
      'Presupuesto y umbrales de pausa por campaña',
      ['Campaña', 'Gasto período', 'CTR', 'Frecuencia', 'Costo / resultado', 'Estado', 'Regla disparada'],
      rowsHtml,
      `Presupuesto configurado del período: ${usd(t.budgetPeriodUsd)} (consumido: ${usd(totalSpend)} · ${pct(budgetPct)}). Umbrales activos: CTR ≥ ${pct(t.minCtrPct)}, Frecuencia ≤ ${decimal.format(t.maxFrequency)}×, Costo/resultado ≤ ${usd(t.maxCostPerVisitUsd)}.`,
      `<button class="button secondary" type="button" data-action="edit-thresholds" ${isAdmin ? '' : 'disabled'}>Configurar umbrales</button>`
    );

    return `${costStrip}${guardrailTable}`;
  }

  function openThresholdsDialog(showDialog, toast, onDone) {
    const store = window.SueloGrowthStore;
    if (!store.isAdmin()) {
      toast('Solo el rol Administrador puede editar umbrales de pausa.');
      return;
    }
    const t = store.state.pauseThresholds;
    const dialog = showDialog(`<form id="threshold-form" class="dialog-form">
      <h2>Umbrales de presupuesto y pausa</h2>
      <p class="card-note">Confirma estos topes por escrito con Reynaldo antes de activar inversión real.</p>
      <div class="experiment-fields">
        <label>Tope presupuesto período (USD) <input type="number" step="10" min="50" name="budgetPeriodUsd" required value="${t.budgetPeriodUsd}"></label>
        <label>Costo máx. por visita / resultado (USD) <input type="number" step="0.5" min="1" name="maxCostPerVisitUsd" required value="${t.maxCostPerVisitUsd}"></label>
        <label>CTR mínimo (%) <input type="number" step="0.1" min="0.1" max="50" name="minCtrPct" required value="${t.minCtrPct}"></label>
        <label>Frecuencia máx. Meta (×) <input type="number" step="0.1" min="1" max="15" name="maxFrequency" required value="${t.maxFrequency}"></label>
        <label>SLA mínimo en plazo (%) <input type="number" step="1" min="10" max="100" name="minSlaPct" required value="${t.minSlaPct}"></label>
        <label>Máx. origen desconocido (%) <input type="number" step="1" min="1" max="100" name="maxUnknownOriginPct" required value="${t.maxUnknownOriginPct}"></label>
      </div>
      <div class="dialog-actions"><button class="button secondary" type="button" data-action="close">Cancelar</button><button class="button" type="submit">Guardar umbrales</button></div>
    </form>`);

    dialog.querySelector('#threshold-form').onsubmit = async (event) => {
      event.preventDefault();
      const fd = new FormData(event.currentTarget);
      const updated = {
        budgetPeriodUsd: Number(fd.get('budgetPeriodUsd')),
        maxCostPerVisitUsd: Number(fd.get('maxCostPerVisitUsd')),
        minCtrPct: Number(fd.get('minCtrPct')),
        maxFrequency: Number(fd.get('maxFrequency')),
        minSlaPct: Number(fd.get('minSlaPct')),
        maxUnknownOriginPct: Number(fd.get('maxUnknownOriginPct')),
      };
      if (Object.values(updated).some((v) => !Number.isFinite(v) || v <= 0)) {
        toast('Ingresa valores numéricos válidos mayores a cero.');
        return;
      }
      if (!await store.saveCollection('pauseThresholds', updated, 'Presupuesto y pausa', 'Umbrales actualizados',
        `Tope US$ ${updated.budgetPeriodUsd} · CPV máx US$ ${updated.maxCostPerVisitUsd} · CTR mín ${updated.minCtrPct} % · Freq máx ${updated.maxFrequency}×.`)) return;
      dialog.close();
      onDone();
      toast('Umbrales de pausa actualizados');
    };
  }

  function exportControlCsv() {
    const store = window.SueloGrowthStore;
    if (activeControlTab === 'destinos') {
      return [
        ['Destino', 'URL', 'Canal', 'Público', 'Controles aprobados', 'Estado', 'Responsable', 'Verificado', 'Notas'],
        ...store.state.destinations.map((d) => {
          const st = store.destinationStatus(d);
          return [d.name, d.url, d.channel, d.segment, `${st.passed}/${st.total}`, st.label, d.owner, d.checkedAt, d.notes];
        }),
      ];
    }
    return [
      ['Asesor', 'Rol', 'Turno', 'Respaldo', 'Activas', 'Vencidas', 'Mediana 1a resp (min)', 'Traspaso (min)', 'Reasignaciones', 'Motivo principal'],
      ...store.state.advisors.map((a) => [a.name, a.role, a.shift, a.backup, a.active, a.overdue, a.medianMin, a.handoffMin, a.reassignments, a.mainReason]),
    ];
  }

  function exportSupplyCsv() {
    return [
      ['Zona', 'Operación', 'Tipo', 'Rango', 'Búsquedas', 'Opciones vigentes', 'Opciones/búsqueda', 'Prioridad'],
      ...window.SueloData.supplyData.gaps.map((g) => [g.zone, g.operation, g.type, g.range, g.searches, g.liveOptions, g.ratio, g.status]),
    ];
  }

  window.SueloGrowthOps = {
    mountControl,
    mountSupply,
    renderCampaignGuardrails,
    openThresholdsDialog,
    exportControlCsv,
    exportSupplyCsv,
  };
})();
