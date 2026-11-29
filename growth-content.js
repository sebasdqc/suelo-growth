(() => {
  const esc = (v) => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const decimal = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 });
  const usd = (v) => `US$ ${decimal.format(v)}`;

  let activeTab = 'calendario';
  let channelFilter = 'todos';

  const editorialStates = {
    borrador: ['Borrador', ''],
    en_revision: ['En revisión', 'amber'],
    programado: ['Programado', 'green'],
    publicado: ['Publicado', 'green'],
  };

  const videoStates = {
    borrador: ['Borrador', ''],
    pendiente_api: ['Pendiente de API Grok', 'amber'],
    en_cola: ['En cola (Supabase)', 'amber'],
    archivado: ['MP4 archivado', 'green'],
  };

  const approvedClaimsList = [
    'Opciones vigentes verificadas con asesores de Suelo',
    'Te ayudamos a filtrar por zona, tipo y presupuesto real antes de visitar',
    'Sin promesas de exclusividad ni adelantos sin validación del equipo',
    'Coordina visitas con seguimiento por WhatsApp y un asesor asignado',
  ];

  const defaultVideoDraft = {
    title: '',
    objective: 'Generar consultas calificadas por WhatsApp',
    audience: 'Inquilinos en Caracas (25–44)',
    channel: 'Instagram Reels',
    format: '9:16 vertical',
    durationSec: 10,
    variants: 2,
    style: 'Editorial limpio, luz natural, ritmo claro y directo (tono Suelo)',
    cta: 'Escríbenos por WhatsApp con tu zona y presupuesto',
    references: 'Logo oficial de Suelo y capturas aprobadas de inventario vigente',
    approvedClaims: approvedClaimsList[0],
    script: '',
  };

  let draftVideo = { ...defaultVideoDraft };
  window.addEventListener('growth-session-change', () => {
    draftVideo = { ...defaultVideoDraft };
  });

  function generateScriptFromDraft(d) {
    const dur = Number(d.durationSec) || 10;
    const t1 = Math.max(2, Math.round(dur * 0.3));
    const t2 = Math.max(t1 + 2, Math.round(dur * 0.7));
    return [
      `0–${t1}s [Gancho · ${d.audience}]: ¿Te cansas de consultar inmuebles que ya no están disponibles o tienen precios confusos?`,
      `${t1}–${t2}s [Valor · Tono Suelo]: ${d.approvedClaims}. En Suelo conectamos tu búsqueda con oferta vigente real.`,
      `${t2}–${dur}s [CTA · ${d.channel}]: ${d.cta}.`,
    ].join('\n');
  }

  function renderTabs() {
    const tabs = [
      ['calendario', 'Calendario editorial'],
      ['video', 'Generar video (Grok Imagine)'],
    ];
    return `<div class="subtabs" role="tablist" aria-label="Contenido y producción">${tabs.map(([id, label]) =>
      `<button type="button" role="tab" class="subtab" data-content-tab="${id}" aria-selected="${id === activeTab}">${label}</button>`
    ).join('')}</div>`;
  }

  function renderCalendar(store) {
    const items = store.state.editorial;
    const channels = [...new Set(items.map((item) => item.channel))];
    const visible = items.filter((item) => channelFilter === 'todos' || item.channel === channelFilter);
    const canWrite = store.canWrite();

    const scheduled = items.filter((i) => i.status === 'programado' || i.status === 'publicado').length;
    const review = items.filter((i) => i.status === 'en_revision').length;
    const drafts = items.filter((i) => i.status === 'borrador').length;

    const kpisHtml = `<div class="metrics">
      <section class="metric featured"><div class="metric-top"><span>Piezas en calendario</span></div><div class="metric-value">${items.length}</div><div class="metric-meta"><span>Plan editorial piloto</span></div></section>
      <section class="metric tinted"><div class="metric-top"><span>Programadas / publicadas</span></div><div class="metric-value">${scheduled}</div><div class="metric-meta"><span>Listas con UTM y CTA</span></div></section>
      <section class="metric"><div class="metric-top"><span>En revisión</span></div><div class="metric-value">${review}</div><div class="metric-meta"><span>Validar afirmaciones y vigencia</span></div></section>
      <section class="metric"><div class="metric-top"><span>Borradores</span></div><div class="metric-value">${drafts}</div><div class="metric-meta"><span>Gestor externo por definir</span></div></section>
    </div>`;

    const rowsHtml = visible.map((item) => {
      const [label, cls] = editorialStates[item.status] || editorialStates.borrador;
      return `<tr>
        <td><button class="table-button" type="button" data-edit-editorial="${esc(item.id)}">${esc(item.title)}</button><br><small class="cell-sub">${esc(item.notes || '')}</small></td>
        <td>${esc(item.channel)}</td>
        <td>${esc(item.stage)}</td>
        <td>${esc(item.format)}</td>
        <td>${esc(item.owner)}</td>
        <td>${esc(item.date || '—')}</td>
        <td>${esc(item.kpi || '—')}</td>
        <td><span class="chip ${cls}">${label}</span></td>
      </tr>`;
    }).join('');

    const controls = `<div class="campaign-controls">
      <select id="editorial-channel-filter" aria-label="Filtrar por canal">
        <option value="todos">Todos los canales</option>
        ${channels.map((ch) => `<option value="${esc(ch)}" ${ch === channelFilter ? 'selected' : ''}>${esc(ch)}</option>`).join('')}
      </select>
      <button class="button" type="button" data-new-editorial ${canWrite ? '' : 'disabled'}>Nueva pieza</button>
    </div>`;

    return `<div class="stack">
      ${kpisHtml}
      <div class="notice"><strong>Resguardo editorial:</strong> no incorporar plantillas o materiales de terceros sin aprobación escrita de Suelo. El gestor de contenidos externo se definirá con el equipo y se conectará según la API disponible.</div>
      <section class="table-card text-table">
        <div class="card-head table-head"><h2>Calendario y rendimiento editorial</h2>${controls}</div>
        <div class="table-wrap" tabindex="0" role="region" aria-label="Calendario editorial">
          <table><thead><tr><th>Pieza</th><th>Canal</th><th>Etapa</th><th>Formato</th><th>Responsable</th><th>Fecha</th><th>Métrica objetivo</th><th>Estado</th></tr></thead>
          <tbody>${rowsHtml || '<tr><td colspan="8">No hay piezas para este canal.</td></tr>'}</tbody></table>
        </div>
        <p class="table-footer">Mostrando ${visible.length} de ${items.length} piezas. Haz clic en una pieza para editarla.</p>
      </section>
    </div>`;
  }

  function renderVideoStudio(store) {
    const canWrite = store.canWrite();
    const estCost = store.estimateVideoCostUsd(draftVideo.durationSec, draftVideo.variants);
    const jobs = store.state.videoJobs;
    const scriptText = draftVideo.script || generateScriptFromDraft(draftVideo);

    const formCard = `<section class="card">
      <div class="card-head">
        <div>
          <h2>Generar video · Grok Imagine (borrador y cola)</h2>
          <p class="card-note">Clips verticales de 10 s para Reels y TikTok con variantes por campaña. Muestra guion editable y costo estimado antes de generar.</p>
        </div>
        <span class="chip amber">API xAI pendiente de conectar</span>
      </div>
      <form id="video-studio-form" class="dialog-form">
        <div class="experiment-fields">
          <label>Título de la solicitud <input name="title" maxlength="120" required placeholder="Ej. Piloto alquiler Chacao · Variante A" value="${esc(draftVideo.title)}"></label>
          <label>Objetivo <input name="objective" maxlength="140" required value="${esc(draftVideo.objective)}"></label>
          <label>Audiencia <input name="audience" maxlength="120" required value="${esc(draftVideo.audience)}"></label>
          <label>Canal <select name="channel">${['Instagram Reels', 'TikTok', 'YouTube Shorts', 'Anuncio Meta Stories'].map((c) => `<option ${draftVideo.channel === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
          <label>Formato <select name="format">${['9:16 vertical', '4:5 feed', '16:9 horizontal'].map((f) => `<option ${draftVideo.format === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
          <label>Duración (segundos) <select name="durationSec">${[5, 10, 15].map((s) => `<option value="${s}" ${Number(draftVideo.durationSec) === s ? 'selected' : ''}>${s} s${s === 10 ? ' (recomendado)' : ''}</option>`).join('')}</select></label>
          <label>Variantes por campaña <input type="number" name="variants" min="1" max="6" value="${Number(draftVideo.variants) || 1}"></label>
          <label>Estilo visual <input name="style" maxlength="140" value="${esc(draftVideo.style)}"></label>
        </div>
        <label>Llamada a la acción (CTA) <input name="cta" maxlength="140" required value="${esc(draftVideo.cta)}"></label>
        <label>Afirmación aprobada de Suelo
          <select name="approvedClaims">${approvedClaimsList.map((c) => `<option ${draftVideo.approvedClaims === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        </label>
        <label>Referencias autorizadas (solo activos aprobados por Suelo) <input name="references" maxlength="200" required value="${esc(draftVideo.references)}"></label>
        <div class="video-estimate-bar">
          <div>
            <span>Costo estimado orientativo</span>
            <strong id="video-cost-preview">${usd(estCost)}</strong>
            <small id="video-cost-note" class="cell-sub">${draftVideo.durationSec} s × ${draftVideo.variants} variante(s) · verificar tarifa vigente de xAI Grok Imagine antes de aprobar gasto por escrito</small>
          </div>
          <button class="button secondary" type="button" id="video-draft-script">Regenerar guion base</button>
        </div>
        <label>Guion editable (escena por escena)
          <textarea name="script" rows="4" maxlength="1000" required>${esc(scriptText)}</textarea>
        </label>
        <div class="dialog-actions">
          <button class="button" type="submit" ${canWrite ? '' : 'disabled'}>Guardar solicitud en cola (pendiente de API)</button>
        </div>
      </form>
    </section>`;

    const jobRows = jobs.map((job) => {
      const [label, cls] = videoStates[job.status] || videoStates.borrador;
      return `<tr>
        <td><strong>${esc(job.title)}</strong><br><small class="cell-sub">${esc(job.objective)}</small></td>
        <td>${esc(job.channel)} · ${esc(job.format)}</td>
        <td>${job.durationSec} s × ${job.variants}</td>
        <td>${usd(job.estimatedCostUsd)}</td>
        <td><span class="chip ${cls}">${label}</span></td>
        <td><small class="cell-sub">${esc(job.storagePath)}</small></td>
        <td><button class="button secondary btn-compact" type="button" data-view-video="${esc(job.id)}">Ver guion</button></td>
      </tr>`;
    }).join('');

    const jobsTable = `<section class="table-card">
      <div class="card-head table-head"><h2>Solicitudes de video y archivo privado</h2></div>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Solicitudes de video">
        <table><thead><tr><th>Solicitud</th><th>Canal / formato</th><th>Duración</th><th>Costo est.</th><th>Estado</th><th>Destino MP4</th><th>Detalle</th></tr></thead>
        <tbody>${jobRows || '<tr><td colspan="7">Sin solicitudes registradas.</td></tr>'}</tbody></table>
      </div>
      <p class="table-footer">Al conectar Supabase + API de Grok Imagine, el servidor procesa la solicitud en segundo plano y archiva el MP4 en almacenamiento privado. Documentación: docs.x.ai/developers/model-capabilities/video/generation</p>
    </section>`;

    return `<div class="stack">${formCard}${jobsTable}</div>`;
  }

  function openEditorialDialog(store, showDialog, toast, onDone, existingId) {
    if (!store.canWrite()) {
      toast('Tu rol actual (Analista) es de solo lectura.');
      return;
    }
    const existing = store.state.editorial.find((item) => item.id === existingId);
    const dialog = showDialog(`<form id="editorial-form" class="dialog-form">
      <h2>${existing ? 'Editar pieza editorial' : 'Nueva pieza editorial'}</h2>
      <label>Título <input name="title" maxlength="160" required value="${esc(existing?.title || '')}"></label>
      <div class="experiment-fields">
        <label>Canal <select name="channel">${['Instagram Reels', 'TikTok', 'Instagram Carrusel', 'Blog / SEO', 'WhatsApp', 'YouTube Shorts'].map((c) => `<option ${existing?.channel === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label>Etapa <select name="stage">${['Descubrimiento', 'Consideración', 'Conversión', 'Oferta'].map((s) => `<option ${existing?.stage === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
        <label>Formato <input name="format" maxlength="80" required value="${esc(existing?.format || 'Video vertical 10 s')}"></label>
        <label>Responsable <input name="owner" maxlength="80" required value="${esc(existing?.owner || 'Marketing & Growth')}"></label>
        <label>Fecha objetivo <input type="date" name="date" value="${esc(existing?.date || '')}"></label>
        <label>Estado <select name="status">${Object.entries(editorialStates).map(([k, [lbl]]) => `<option value="${k}" ${existing?.status === k ? 'selected' : ''}>${lbl}</option>`).join('')}</select></label>
      </div>
      <label>Objetivo <input name="objective" maxlength="140" value="${esc(existing?.objective || '')}"></label>
      <label>Métrica objetivo <input name="kpi" maxlength="120" value="${esc(existing?.kpi || '')}"></label>
      <label>Notas y resguardos <textarea name="notes" rows="2" maxlength="320">${esc(existing?.notes || '')}</textarea></label>
      <div class="dialog-actions"><button class="button secondary" type="button" data-action="close">Cancelar</button><button class="button" type="submit">Guardar pieza</button></div>
    </form>`);

    dialog.querySelector('#editorial-form').onsubmit = async (event) => {
      event.preventDefault();
      const fd = new FormData(event.currentTarget);
      const record = {
        id: existing ? existing.id : (crypto.randomUUID ? crypto.randomUUID() : 'ed-' + Date.now()),
        title: String(fd.get('title') || '').trim(),
        channel: String(fd.get('channel') || ''),
        stage: String(fd.get('stage') || ''),
        format: String(fd.get('format') || '').trim(),
        owner: String(fd.get('owner') || '').trim(),
        date: String(fd.get('date') || ''),
        status: String(fd.get('status') || 'borrador'),
        objective: String(fd.get('objective') || '').trim(),
        kpi: String(fd.get('kpi') || '').trim(),
        notes: String(fd.get('notes') || '').trim(),
      };
      if (!record.title || !record.owner) {
        toast('Completa el título y el responsable.');
        return;
      }
      const next = existing
        ? store.state.editorial.map((item) => item.id === existing.id ? record : item)
        : [record, ...store.state.editorial];
      if (!await store.saveCollection('editorial', next, 'Contenido y video', existing ? 'Pieza editorial editada' : 'Pieza editorial creada', `${record.title} (${record.channel} · ${record.status}).`)) return;
      dialog.close();
      onDone();
      toast('Pieza editorial guardada');
    };
  }

  function mount(host, ctx) {
    const store = window.SueloGrowthStore;

    function paint() {
      const body = activeTab === 'calendario' ? renderCalendar(store) : renderVideoStudio(store);
      host.innerHTML = `<div class="stack">${renderTabs()}${body}</div>`;

      host.querySelectorAll('[data-content-tab]').forEach((btn) => {
        btn.onclick = () => {
          activeTab = btn.dataset.contentTab;
          paint();
          host.querySelector(`[data-content-tab="${activeTab}"]`)?.focus();
        };
      });

      const chFilter = host.querySelector('#editorial-channel-filter');
      if (chFilter) {
        chFilter.onchange = (e) => {
          channelFilter = e.target.value;
          paint();
          host.querySelector('#editorial-channel-filter')?.focus();
        };
      }

      const newEd = host.querySelector('[data-new-editorial]');
      if (newEd) newEd.onclick = () => openEditorialDialog(store, ctx.showDialog, ctx.toast, paint);
      host.querySelectorAll('[data-edit-editorial]').forEach((btn) => {
        btn.onclick = () => openEditorialDialog(store, ctx.showDialog, ctx.toast, paint, btn.dataset.editEditorial);
      });

      const videoForm = host.querySelector('#video-studio-form');
      if (videoForm) {
        const updateDraftFromForm = () => {
          const fd = new FormData(videoForm);
          draftVideo = {
            ...draftVideo,
            title: String(fd.get('title') || ''),
            objective: String(fd.get('objective') || ''),
            audience: String(fd.get('audience') || ''),
            channel: String(fd.get('channel') || 'Instagram Reels'),
            format: String(fd.get('format') || '9:16 vertical'),
            durationSec: Number(fd.get('durationSec') || 10),
            variants: Number(fd.get('variants') || 1),
            style: String(fd.get('style') || ''),
            cta: String(fd.get('cta') || ''),
            references: String(fd.get('references') || ''),
            approvedClaims: String(fd.get('approvedClaims') || approvedClaimsList[0]),
            script: String(fd.get('script') || ''),
          };
          const preview = host.querySelector('#video-cost-preview');
          if (preview) preview.textContent = usd(store.estimateVideoCostUsd(draftVideo.durationSec, draftVideo.variants));
          const note = host.querySelector('#video-cost-note');
          if (note) note.textContent = `${draftVideo.durationSec} s × ${draftVideo.variants} variante(s) · verificar tarifa vigente de xAI Grok Imagine antes de aprobar gasto por escrito`;
        };

        videoForm.addEventListener('change', updateDraftFromForm);
        videoForm.addEventListener('input', updateDraftFromForm);

        const regenBtn = host.querySelector('#video-draft-script');
        if (regenBtn) {
          regenBtn.onclick = () => {
            updateDraftFromForm();
            draftVideo.script = generateScriptFromDraft(draftVideo);
            videoForm.querySelector('textarea[name="script"]').value = draftVideo.script;
            ctx.toast('Guion base actualizado con tono de Suelo');
          };
        }

        videoForm.onsubmit = async (event) => {
          event.preventDefault();
          if (!store.canWrite()) {
            ctx.toast('Tu rol actual (Analista) es de solo lectura.');
            return;
          }
          updateDraftFromForm();
          if (!draftVideo.title.trim() || !draftVideo.script.trim()) {
            ctx.toast('Indica un título y revisa el guion antes de guardar.');
            return;
          }
          const id = 'vid-' + Date.now().toString(36);
          const cost = store.estimateVideoCostUsd(draftVideo.durationSec, draftVideo.variants);
          const job = {
            ...draftVideo,
            id,
            title: draftVideo.title.trim(),
            script: draftVideo.script.trim(),
            estimatedCostUsd: cost,
            status: 'pendiente_api',
            createdAt: new Date().toISOString(),
            createdBy: store.getRoleInfo().short,
            storagePath: `privado/videos/${id}.mp4 (pendiente de generación)`,
          };
          const next = [job, ...store.state.videoJobs];
          if (!await store.saveCollection('videoJobs', next, 'Contenido · Video Grok', 'Solicitud registrada', `${job.title} (${job.durationSec}s × ${job.variants}, est. ${usd(cost)}).`)) return;
          draftVideo.title = '';
          draftVideo.script = '';
          paint();
          ctx.toast('Solicitud de video guardada (pendiente de API Grok)');
        };
      }

      host.querySelectorAll('[data-view-video]').forEach((btn) => {
        btn.onclick = () => {
          const job = store.state.videoJobs.find((j) => j.id === btn.dataset.viewVideo);
          if (!job) return;
          ctx.showDialog(`<div class="stack">
            <h2>${esc(job.title)}</h2>
            <div class="notice">${esc(job.channel)} · ${esc(job.format)} · ${job.durationSec} s × ${job.variants} variante(s) · Est. ${usd(job.estimatedCostUsd)}</div>
            <p class="card-note"><strong>Audiencia:</strong> ${esc(job.audience)}</p>
            <p class="card-note"><strong>Estilo:</strong> ${esc(job.style)}</p>
            <p class="card-note"><strong>Referencias autorizadas:</strong> ${esc(job.references)}</p>
            <p class="card-note"><strong>Afirmación aprobada:</strong> ${esc(job.approvedClaims)}</p>
            <pre class="script-preview">${esc(job.script)}</pre>
            <p class="card-note"><strong>Almacenamiento previsto:</strong> ${esc(job.storagePath)}</p>
          </div><div class="dialog-actions"><button class="button secondary" type="button" data-action="close">Cerrar</button></div>`);
        };
      });
    }

    paint();
  }

  function exportCsv() {
    const store = window.SueloGrowthStore;
    if (activeTab === 'video') {
      return [
        ['ID', 'Título', 'Canal', 'Formato', 'Duración (s)', 'Variantes', 'Costo estimado USD', 'Estado', 'Ruta prevista'],
        ...store.state.videoJobs.map((j) => [j.id, j.title, j.channel, j.format, j.durationSec, j.variants, j.estimatedCostUsd, j.status, j.storagePath]),
      ];
    }
    return [
      ['Título', 'Canal', 'Etapa', 'Formato', 'Responsable', 'Fecha', 'Métrica', 'Estado'],
      ...store.state.editorial.map((e) => [e.title, e.channel, e.stage, e.format, e.owner, e.date, e.kpi, e.status]),
    ];
  }

  window.SueloGrowthContent = { mount, exportCsv };
})();
