(() => {
  const number = new Intl.NumberFormat('es-VE');
  const decimal = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 });
  const fmt = (v) => v === null || v === undefined ? '—' : number.format(v);
  const pct = (v) => v === null || v === undefined ? '—' : `${decimal.format(v)} %`;
  const usd = (v) => v === null || v === undefined ? '—' : `US$ ${decimal.format(v)}`;
  const esc = (v) => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

  let activeGovTab = 'alertas';
  let auditModuleFilter = 'todos';

  function metricBox(label, value, meta, variant = '') {
    return `<section class="metric ${variant}"><div class="metric-top"><span>${label}</span></div><div class="metric-value">${value}</div><div class="metric-meta"><span>${meta}</span></div></section>`;
  }

  function renderIntegrationHealth() {
    const items = window.SueloData.integrationHealth;
    const rowsHtml = items.map((item) => {
      const chipCls = item.status === 'piloto' ? 'amber' : item.status === 'conectado' ? 'green' : '';
      return `<tr>
        <td><strong>${esc(item.name)}</strong><br><small class="cell-sub">${esc(item.channel)}</small></td>
        <td><span class="chip ${chipCls}">${esc(item.statusLabel)}</span></td>
        <td>${esc(item.webhook)}</td>
        <td><span class="chip ${item.failed24h > 0 ? 'red' : 'green'}">${fmt(item.failed24h)}</span></td>
        <td>${esc(item.window24h)}</td>
        <td>${esc(item.templates)}</td>
        <td>${esc(item.contingency)}</td>
      </tr>`;
    }).join('');

    return `<section class="table-card text-table">
      <div class="card-head table-head">
        <div><h2>Salud operativa de integraciones</h2><p class="card-note">Estado de Kapso, Meta, Manychat y Google Calendar: webhooks, fallos, ventana 24 h y plantillas.</p></div>
        <span class="chip amber">Canales reales pendientes</span>
      </div>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Salud operativa de integraciones">
        <table><thead><tr><th>Integración</th><th>Estado</th><th>Webhook / firma</th><th>Fallidos 24 h</th><th>Ventana 24 h</th><th>Plantillas / flujos</th><th>Contingencia</th></tr></thead>
        <tbody>${rowsHtml}</tbody></table>
      </div>
      <p class="table-footer">Prioridad acordada: validar primero WhatsApp → Kapso → CRM → visita realizada antes de activar Instagram/TikTok con Manychat.</p>
    </section>`;
  }

  function mountCeo(host, ctx) {
    const store = window.SueloGrowthStore;
    const cycle = store.state.ceoCycle;
    const now = ctx.summaryNow;
    const alerts = store.evaluateAlerts(now, ctx.campaigns);
    const activeAlerts = alerts.filter((a) => a.status === 'activa');
    const readyDests = store.state.destinations.filter((d) => store.destinationStatus(d).code === 'green').length;
    const openActions = ctx.getOpenActions();
    const canAdmin = store.isAdmin();

    const m = cycle.milestones || {};
    const doneMilestones = [m.planWritten, m.deliverableDone, m.closingDemo].filter(Boolean).length;

    const kpisHtml = `<div class="metrics ceo-metrics">
      ${metricBox('Visitas realizadas', fmt(now.total.result), `${decimal.format(now.total.result * 7 / ctx.period)} / semana (muestra)`, 'featured')}
      ${metricBox('Búsquedas con opción vigente', pct(now.total.qualified ? 100 * now.total.matched / now.total.qualified : null), 'Calidad de coincidencia', 'tinted')}
      ${metricBox('Respuesta humana en plazo', pct(now.sla), `${fmt(now.total.unassigned)} sin responsable`)}
      ${metricBox('Costo por visita (medios)', usd(now.costResult), `Tope: ${usd(store.state.pauseThresholds.maxCostPerVisitUsd)}`)}
      ${metricBox('Destinos aptos para pauta', `${readyDests} / ${store.state.destinations.length}`, 'Semáforo pre-lanzamiento')}
      ${metricBox('Alertas críticas activas', fmt(activeAlerts.length), `${cycle.blockers.filter((b) => b.status === 'abierto').length} bloqueo(s) abierto(s)`)}
    </div>`;

    const milestonesHtml = `<section class="card">
      <div class="card-head">
        <div>
          <h2>Ciclo semanal con Dirección · ${esc(cycle.week)}</h2>
          <p class="card-note">Conectado a seguimiento/ · 3 hitos obligatorios (${doneMilestones}/3 completados) · Fecha objetivo: ${esc(cycle.dueDate || 'Por acordar')}</p>
        </div>
        <button class="button secondary" type="button" data-edit-ceo-cycle ${canAdmin ? '' : 'disabled'}>Actualizar ciclo</button>
      </div>
      <div class="status-grid ceo-cycle-grid">
        <div class="status-tile"><span><strong>1. Plan escrito + reunión de inicio</strong><small>6 campos obligatorios y criterios objetivos acordados con Reynaldo</small></span><span class="chip ${m.planWritten ? 'green' : 'amber'}">${m.planWritten ? 'Acordado' : 'Pendiente'}</span></div>
        <div class="status-tile"><span><strong>2. Entregable semanal completado</strong><small>${esc(cycle.deliverable)}</small></span><span class="chip ${m.deliverableDone ? 'green' : 'amber'}">${m.deliverableDone ? 'Completado' : 'En curso'}</span></div>
        <div class="status-tile"><span><strong>3. Demo de cierre + revisión + pendientes</strong><small>Sin aceptación por silencio; solicitar confirmación o ajustes por escrito</small></span><span class="chip ${m.closingDemo ? 'green' : 'amber'}">${m.closingDemo ? 'Presentada' : 'Pendiente'}</span></div>
      </div>
    </section>`;

    const blockerRows = cycle.blockers.map((b) => `<tr>
      <td><strong>${esc(b.title)}</strong></td>
      <td>${esc(b.owner)}</td>
      <td>${esc(b.impact)}</td>
      <td><span class="chip ${b.documented ? 'green' : 'red'}">${b.documented ? 'Documentado por escrito' : 'Falta aviso escrito'}</span></td>
      <td><span class="chip ${b.status === 'resuelto' ? 'green' : 'amber'}">${b.status === 'resuelto' ? 'Resuelto' : 'Abierto'}</span></td>
      <td><button class="button secondary btn-compact" type="button" data-toggle-blocker="${esc(b.id)}" ${canAdmin ? '' : 'disabled'}>${b.status === 'resuelto' ? 'Reabrir' : 'Marcar resuelto'}</button></td>
    </tr>`).join('');

    const decisionRows = openActions.map((a) => `<tr>
      <td>${esc(a.title)}</td>
      <td>${esc(a.segment)}</td>
      <td>${esc(a.owner)}</td>
      <td>${esc(a.due || '—')}</td>
      <td><span class="chip amber">${esc(a.status)}</span></td>
    </tr>`).join('');

    host.innerHTML = `<div class="stack">
      ${kpisHtml}
      ${milestonesHtml}
      <section class="table-card text-table">
        <div class="card-head table-head">
          <h2>Bloqueos y dependencias de Suelo</h2>
          <button class="button secondary" type="button" data-new-blocker ${canAdmin ? '' : 'disabled'}>Registrar bloqueo</button>
        </div>
        <div class="table-wrap" tabindex="0" role="region" aria-label="Bloqueos y dependencias">
          <table><thead><tr><th>Bloqueo / dependencia</th><th>Contraparte</th><th>Impacto en alcance o fecha</th><th>Respaldo escrito</th><th>Estado</th><th>Acción</th></tr></thead>
          <tbody>${blockerRows || '<tr><td colspan="6">Sin bloqueos registrados.</td></tr>'}</tbody></table>
        </div>
        <p class="table-footer">Todo bloqueo que afecte alcance o fecha debe quedar documentado por escrito con Reynaldo y anotado en la ficha de seguimiento/.</p>
      </section>
      <section class="table-card">
        <div class="card-head table-head">
          <h2>Decisiones abiertas (Revisión semanal)</h2>
          <a class="link-button" href="#revision">Gestionar en Revisión semanal</a>
        </div>
        <div class="table-wrap" tabindex="0" role="region" aria-label="Decisiones abiertas">
          <table><thead><tr><th>Decisión / acción</th><th>Público</th><th>Responsable</th><th>Fecha objetivo</th><th>Estado</th></tr></thead>
          <tbody>${decisionRows || '<tr><td colspan="5">No hay decisiones abiertas registradas en Revisión semanal.</td></tr>'}</tbody></table>
        </div>
      </section>
    </div>`;

    const editCycle = host.querySelector('[data-edit-ceo-cycle]');
    if (editCycle) {
      editCycle.onclick = () => {
        if (!store.isAdmin()) {
          ctx.toast('Solo el rol Administrador puede actualizar el ciclo CEO.');
          return;
        }
        const dialog = ctx.showDialog(`<form id="ceo-cycle-form" class="dialog-form">
          <h2>Actualizar ciclo semanal (${esc(cycle.week)})</h2>
          <label>Semana activa <input name="week" maxlength="60" required value="${esc(cycle.week)}"></label>
          <label>Entregable semanal comprometido <textarea name="deliverable" rows="2" maxlength="260" required>${esc(cycle.deliverable)}</textarea></label>
          <label>Fecha de entrega <input type="date" name="dueDate" value="${esc(cycle.dueDate || '')}"></label>
          <fieldset><legend>Hitos del ciclo obligatorio</legend>
            <div class="check-form-list">
              <label class="checkbox-row"><input type="checkbox" name="planWritten" ${m.planWritten ? 'checked' : ''}><span>1. Plan escrito con 6 campos + reunión de inicio realizada</span></label>
              <label class="checkbox-row"><input type="checkbox" name="deliverableDone" ${m.deliverableDone ? 'checked' : ''}><span>2. Entregable semanal completado y documentado</span></label>
              <label class="checkbox-row"><input type="checkbox" name="closingDemo" ${m.closingDemo ? 'checked' : ''}><span>3. Demo de cierre realizada y confirmación escrita solicitada</span></label>
            </div>
          </fieldset>
          <div class="dialog-actions"><button class="button secondary" type="button" data-action="close">Cancelar</button><button class="button" type="submit">Guardar ciclo</button></div>
        </form>`);

        dialog.querySelector('#ceo-cycle-form').onsubmit = async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const updated = {
            ...cycle,
            week: String(fd.get('week') || '').trim(),
            deliverable: String(fd.get('deliverable') || '').trim(),
            dueDate: String(fd.get('dueDate') || ''),
            milestones: {
              planWritten: fd.get('planWritten') === 'on',
              deliverableDone: fd.get('deliverableDone') === 'on',
              closingDemo: fd.get('closingDemo') === 'on',
            },
          };
          if (!await store.saveCollection('ceoCycle', updated, 'Dirección (CEO)', 'Ciclo semanal actualizado', `${updated.week} · entrega ${updated.dueDate || 'sin fecha'}.`)) return;
          dialog.close();
          mountCeo(host, ctx);
          ctx.toast('Ciclo semanal actualizado');
        };
      };
    }

    const newBlocker = host.querySelector('[data-new-blocker]');
    if (newBlocker) {
      newBlocker.onclick = () => {
        if (!store.isAdmin()) {
          ctx.toast('Solo el rol Administrador puede registrar bloqueos.');
          return;
        }
        const dialog = ctx.showDialog(`<form id="blocker-form" class="dialog-form">
          <h2>Registrar bloqueo o dependencia</h2>
          <label>Descripción del bloqueo <input name="title" maxlength="160" required></label>
          <label>Responsable / área en Suelo <input name="owner" maxlength="80" required placeholder="Ej. Reynaldo / Tecnología"></label>
          <label>Impacto en alcance o fecha <input name="impact" maxlength="160" required></label>
          <label class="checkbox-row"><input type="checkbox" name="documented"><span>Ya fue notificado por escrito a Reynaldo</span></label>
          <div class="dialog-actions"><button class="button secondary" type="button" data-action="close">Cancelar</button><button class="button" type="submit">Guardar bloqueo</button></div>
        </form>`);
        dialog.querySelector('#blocker-form').onsubmit = async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const rec = {
            id: 'blk-' + Date.now().toString(36),
            title: String(fd.get('title') || '').trim(),
            owner: String(fd.get('owner') || '').trim(),
            impact: String(fd.get('impact') || '').trim(),
            documented: fd.get('documented') === 'on',
            status: 'abierto',
          };
          const updated = { ...cycle, blockers: [rec, ...cycle.blockers] };
          if (!await store.saveCollection('ceoCycle', updated, 'Dirección (CEO)', 'Bloqueo registrado', `${rec.title} (${rec.documented ? 'con aviso escrito' : 'sin aviso escrito aún'}).`)) return;
          dialog.close();
          mountCeo(host, ctx);
          ctx.toast('Bloqueo registrado');
        };
      };
    }

    host.querySelectorAll('[data-toggle-blocker]').forEach((btn) => {
      btn.onclick = async () => {
        if (!store.isAdmin()) return;
        const target = cycle.blockers.find((b) => b.id === btn.dataset.toggleBlocker);
        if (!target) return;
        const nextStatus = target.status === 'resuelto' ? 'abierto' : 'resuelto';
        const updated = {
          ...cycle,
          blockers: cycle.blockers.map((b) => b.id === target.id ? { ...b, status: nextStatus } : b),
        };
        if (!await store.saveCollection('ceoCycle', updated, 'Dirección (CEO)', 'Estado de bloqueo', `${target.title} → ${nextStatus}.`)) return;
        mountCeo(host, ctx);
        ctx.toast(`Bloqueo marcado como ${nextStatus}`);
      };
    });
  }

  function mountGovernance(host, ctx) {
    const store = window.SueloGrowthStore;
    const tabs = [
      ['alertas', 'Alertas y reportes'],
      ['roles', 'Roles y permisos'],
      ['auditoria', 'Registro de auditoría'],
    ];

    function paint() {
      const alerts = store.evaluateAlerts(ctx.summaryNow, ctx.campaigns);
      const canWrite = store.canWrite();
      const isAdmin = store.isAdmin();
      let body = '';

      if (activeGovTab === 'alertas') {
        const activeCount = alerts.filter((a) => a.status === 'activa').length;
        const highCount = alerts.filter((a) => a.status === 'activa' && a.severity === 'alta').length;
        const cfg = store.state.alertConfig;

        const alertRows = alerts.map((al) => {
          const sevCls = al.severity === 'alta' ? 'red' : 'amber';
          const stCls = al.status === 'resuelta' ? 'green' : al.status === 'reconocida' ? '' : 'amber';
          return `<tr>
            <td><span class="chip ${sevCls}">${al.severity === 'alta' ? 'Crítica' : 'Aviso'}</span></td>
            <td>${esc(al.category)}</td>
            <td><strong>${esc(al.title)}</strong><br><small class="cell-sub">${esc(al.detail)}</small></td>
            <td><span class="chip ${stCls}">${esc(al.status)}</span></td>
            <td>
              <div class="inline-actions">
                <a class="link-button" href="${esc(al.route)}">Abrir</a>
                ${al.status !== 'resuelta' ? `<button class="button secondary btn-compact" type="button" data-alert-ack="${esc(al.id)}" ${canWrite ? '' : 'disabled'}>${al.status === 'reconocida' ? 'Resolver' : 'Reconocer'}</button>` : `<button class="button secondary btn-compact" type="button" data-alert-reopen="${esc(al.id)}" ${canWrite ? '' : 'disabled'}>Reabrir</button>`}
              </div>
            </td>
          </tr>`;
        }).join('');

        const scheduleRows = cfg.schedules.map((sch) => `<tr>
          <td><strong>${esc(sch.name)}</strong></td>
          <td>${esc(sch.cadence)}</td>
          <td>${esc(sch.target)}</td>
          <td>${esc(sch.format)}</td>
          <td><span class="chip ${sch.active ? 'green' : ''}">${sch.active ? 'Activo' : 'Pausado'}</span></td>
          <td><button class="button secondary btn-compact" type="button" data-toggle-schedule="${esc(sch.id)}" ${isAdmin ? '' : 'disabled'}>${sch.active ? 'Pausar' : 'Activar'}</button></td>
        </tr>`).join('');

        body = `<div class="stack">
          <div class="metrics">
            ${metricBox('Alertas activas', fmt(activeCount), `${fmt(highCount)} crítica(s) requieren acción`, 'featured')}
            ${metricBox('Canal único crítico', 'Configurado', esc(cfg.channel), 'tinted')}
            ${metricBox('Reportes programados', fmt(cfg.schedules.filter((s) => s.active).length), `de ${cfg.schedules.length} configurados`)}
            ${metricBox('Resguardo de exportación', 'Sin PII', 'Datos privados fuera de Git (privado/)')}
          </div>
          <section class="table-card text-table">
            <div class="card-head table-head">
              <div><h2>Centro de alertas operativas y de pauta</h2><p class="card-note">Canal único de despacho crítico: ${esc(cfg.channel)} · ${esc(cfg.recipient)}</p></div>
              <button class="button secondary" type="button" data-edit-alert-channel ${isAdmin ? '' : 'disabled'}>Configurar canal</button>
            </div>
            <div class="table-wrap" tabindex="0" role="region" aria-label="Centro de alertas">
              <table><thead><tr><th>Severidad</th><th>Módulo</th><th>Alerta</th><th>Estado</th><th>Acción</th></tr></thead>
              <tbody>${alertRows}</tbody></table>
            </div>
          </section>
          <section class="table-card text-table">
            <div class="card-head table-head"><h2>Reportes programados y exportaciones seguras</h2></div>
            <div class="table-wrap" tabindex="0" role="region" aria-label="Reportes programados">
              <table><thead><tr><th>Reporte</th><th>Frecuencia</th><th>Destinatario</th><th>Formato</th><th>Estado</th><th>Acción</th></tr></thead>
              <tbody>${scheduleRows}</tbody></table>
            </div>
            <p class="table-footer">Los envíos automáticos se ejecutarán en el backend de Supabase/cron cuando las fuentes reales estén conectadas. Ninguna exportación guarda datos personales en Git.</p>
          </section>
        </div>`;
      } else if (activeGovTab === 'roles') {
        const currentRole = store.getRoleInfo();
        const roleCards = store.roleMatrix.map((role) => `<tr>
          <td><strong>${esc(role.label)}</strong></td>
          <td><code>${esc(role.id)}</code></td>
          <td><span class="chip ${role.canWrite ? 'green' : ''}">${role.canWrite ? 'Sí' : 'Solo lectura'}</span></td>
          <td><span class="chip ${role.canAdmin ? 'green' : ''}">${role.canAdmin ? 'Sí' : 'No'}</span></td>
          <td>${esc(role.scope)}</td>
          <td><button class="button ${role.id === currentRole.id ? '' : 'secondary'} btn-compact" type="button" data-select-role="${esc(role.id)}" ${store.mode === 'local' ? '' : 'disabled'} aria-pressed="${role.id === currentRole.id}">${role.id === currentRole.id ? 'Activo' : 'Probar rol'}</button></td>
        </tr>`).join('');

        body = `<div class="stack">
          <div class="notice"><strong>Rol activo en esta vista:</strong> ${esc(currentRole.label)}. ${store.mode === 'local' ? 'Puedes probar los permisos de cada rol en este navegador.' : 'Los permisos corresponden a la membresía de tu cuenta en Supabase.'}</div>
          <section class="table-card text-table">
            <div class="card-head table-head"><h2>Matriz de roles y permisos</h2></div>
            <div class="table-wrap" tabindex="0" role="region" aria-label="Matriz de roles y permisos">
              <table><thead><tr><th>Perfil</th><th>Rol CRM/Supabase</th><th>Escritura operativa</th><th>Gobierno / umbrales</th><th>Alcance</th><th>Vista previa</th></tr></thead>
              <tbody>${roleCards}</tbody></table>
            </div>
          </section>
        </div>`;
      } else {
        const log = store.state.auditLog;
        const modules = [...new Set(log.map((item) => item.section))];
        const visible = log.filter((item) => auditModuleFilter === 'todos' || item.section === auditModuleFilter);
        const rowsHtml = visible.map((entry) => `<tr>
          <td>${esc(entry.at.replace('T', ' ').slice(0, 19))} UTC</td>
          <td>${esc(entry.actor)}</td>
          <td><span class="chip">${esc(entry.role)}</span></td>
          <td>${esc(entry.section)}</td>
          <td><strong>${esc(entry.action)}</strong></td>
          <td>${esc(entry.detail)}</td>
        </tr>`).join('');

        body = `<div class="stack">
          <section class="table-card text-table">
            <div class="card-head table-head">
              <div><h2>Registro de auditoría</h2><p class="card-note">Quién cambió qué, cuándo y con qué rol en todo el panel.</p></div>
              <div class="campaign-controls">
                <select id="audit-module-filter" aria-label="Filtrar auditoría por módulo">
                  <option value="todos">Todos los módulos</option>
                  ${modules.map((m) => `<option value="${esc(m)}" ${m === auditModuleFilter ? 'selected' : ''}>${esc(m)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="table-wrap" tabindex="0" role="region" aria-label="Registro de auditoría">
              <table><thead><tr><th>Fecha</th><th>Actor</th><th>Rol</th><th>Módulo</th><th>Acción</th><th>Detalle</th></tr></thead>
              <tbody>${rowsHtml || '<tr><td colspan="6">Sin eventos registrados.</td></tr>'}</tbody></table>
            </div>
            <p class="table-footer">Mostrando ${visible.length} de ${log.length} eventos registrados. Usa «Exportar CSV» arriba para descargar la bitácora.</p>
          </section>
        </div>`;
      }

      host.innerHTML = `<div class="stack">
        <div class="subtabs" role="tablist" aria-label="Gobierno y alertas">${tabs.map(([id, label]) =>
          `<button type="button" role="tab" class="subtab" data-gov-tab="${id}" aria-selected="${id === activeGovTab}">${label}</button>`
        ).join('')}</div>
        ${body}
      </div>`;

      host.querySelectorAll('[data-gov-tab]').forEach((btn) => {
        btn.onclick = () => {
          activeGovTab = btn.dataset.govTab;
          paint();
          host.querySelector(`[data-gov-tab="${activeGovTab}"]`)?.focus();
        };
      });

      const modFilter = host.querySelector('#audit-module-filter');
      if (modFilter) {
        modFilter.onchange = (e) => {
          auditModuleFilter = e.target.value;
          paint();
          host.querySelector('#audit-module-filter')?.focus();
        };
      }

      host.querySelectorAll('[data-select-role]').forEach((btn) => {
        btn.onclick = () => {
          if (!store.setRole(btn.dataset.selectRole)) return;
          ctx.onRoleChange();
          paint();
          ctx.toast(`Vista cambiada a rol: ${store.getRoleInfo().short}`);
        };
      });

      host.querySelectorAll('[data-alert-ack]').forEach((btn) => {
        btn.onclick = async () => {
          if (!store.canWrite()) return;
          const id = btn.dataset.alertAck;
          const cfg = store.state.alertConfig;
          const isMuted = cfg.mutedIds.includes(id);
          const next = {
            ...cfg,
            mutedIds: isMuted ? cfg.mutedIds : [...cfg.mutedIds, id],
            resolvedIds: isMuted ? [...new Set([...cfg.resolvedIds, id])] : cfg.resolvedIds,
          };
          if (!await store.saveCollection('alertStatus', { mutedIds: next.mutedIds, resolvedIds: next.resolvedIds }, 'Gobierno y alertas', isMuted ? 'Alerta resuelta' : 'Alerta reconocida', `ID: ${id}`)) return;
          paint();
          ctx.toast(isMuted ? 'Alerta marcada como resuelta' : 'Alerta reconocida');
        };
      });

      host.querySelectorAll('[data-alert-reopen]').forEach((btn) => {
        btn.onclick = async () => {
          if (!store.canWrite()) return;
          const id = btn.dataset.alertReopen;
          const cfg = store.state.alertConfig;
          const next = {
            ...cfg,
            mutedIds: cfg.mutedIds.filter((item) => item !== id),
            resolvedIds: cfg.resolvedIds.filter((item) => item !== id),
          };
          if (!await store.saveCollection('alertStatus', { mutedIds: next.mutedIds, resolvedIds: next.resolvedIds }, 'Gobierno y alertas', 'Alerta reabierta', `ID: ${id}`)) return;
          paint();
          ctx.toast('Alerta reabierta');
        };
      });

      host.querySelectorAll('[data-toggle-schedule]').forEach((btn) => {
        btn.onclick = async () => {
          if (!store.isAdmin()) return;
          const id = btn.dataset.toggleSchedule;
          const cfg = store.state.alertConfig;
          let toggledName = '';
          let toggledState = false;
          const next = {
            ...cfg,
            schedules: cfg.schedules.map((s) => {
              if (s.id !== id) return s;
              toggledName = s.name;
              toggledState = !s.active;
              return { ...s, active: toggledState };
            }),
          };
          if (!await store.saveCollection('alertConfig', { channel: next.channel, recipient: next.recipient, schedules: next.schedules }, 'Gobierno y alertas', 'Reporte programado', `${toggledName} → ${toggledState ? 'activo' : 'pausado'}.`)) return;
          paint();
          ctx.toast(`Reporte ${toggledState ? 'activado' : 'pausado'}`);
        };
      });

      const editChannel = host.querySelector('[data-edit-alert-channel]');
      if (editChannel) {
        editChannel.onclick = () => {
          if (!store.isAdmin()) return;
          const cfg = store.state.alertConfig;
          const dialog = ctx.showDialog(`<form id="alert-channel-form" class="dialog-form">
            <h2>Canal único de notificaciones críticas</h2>
            <label>Canal de notificación <input name="channel" maxlength="100" required value="${esc(cfg.channel)}"></label>
            <label>Destinatario / grupo <input name="recipient" maxlength="120" required value="${esc(cfg.recipient)}"></label>
            <div class="dialog-actions"><button class="button secondary" type="button" data-action="close">Cancelar</button><button class="button" type="submit">Guardar canal</button></div>
          </form>`);
          dialog.querySelector('#alert-channel-form').onsubmit = async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const next = { ...cfg, channel: String(fd.get('channel') || '').trim(), recipient: String(fd.get('recipient') || '').trim() };
            if (!await store.saveCollection('alertConfig', { channel: next.channel, recipient: next.recipient, schedules: next.schedules }, 'Gobierno y alertas', 'Canal de alertas actualizado', `${next.channel} (${next.recipient}).`)) return;
            dialog.close();
            paint();
            ctx.toast('Canal de alertas actualizado');
          };
        };
      }
    }

    paint();
  }

  function exportCeoCsv(ctx) {
    const store = window.SueloGrowthStore;
    const cycle = store.state.ceoCycle;
    const now = ctx.summaryNow;
    return [
      ['Sección', 'Indicador / Ítem', 'Valor / Estado', 'Detalle'],
      ['KPI', 'Visitas realizadas', now.total.result, `Período ${ctx.period} días`],
      ['KPI', 'Respuesta humana en plazo (%)', now.sla?.toFixed(2) ?? '', `${now.total.humanOnTime} de ${now.total.human}`],
      ['KPI', 'Costo por visita (USD)', now.costResult?.toFixed(2) ?? '', `Tope US$ ${store.state.pauseThresholds.maxCostPerVisitUsd}`],
      ['Ciclo', cycle.week, cycle.dueDate, cycle.deliverable],
      ...cycle.blockers.map((b) => ['Bloqueo', b.title, b.status, `${b.owner} · ${b.documented ? 'Documentado' : 'Sin aviso escrito'}`]),
    ];
  }

  window.SueloGrowthGovernance = {
    renderIntegrationHealth,
    mountCeo,
    mountGovernance,
    exportCeoCsv,
  };
})();
