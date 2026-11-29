(() => {
  const project = document.querySelector('meta[name="suelo-supabase-url"]')?.content;
  const publishable = document.querySelector('meta[name="suelo-supabase-key"]')?.content;
  const shared = Boolean(project && publishable);
  const localKey = 'suelo-strategy-draft';
  // Misma sesión de Supabase que el Panel, el Piloto y el CRM (crm-pilot/web/pilot-api.mjs).
  const sessionKey = 'suelo-crm-supabase-session';
  const fieldLabels = {
    title:'Título', objective:'Objetivo', decision:'Criterio de decisión', owner:'Responsable',
    acceptance:'Criterio de aceptación', task:'Acción', guidelines:'Lineamientos',
    priority:'Prioridad', audience:'Audiencia', message:'Mensaje', next:'Próximo paso',
    considerations:'Consideraciones', hypothesis:'Hipótesis', control:'Control', variant:'Variante',
    metric:'Métrica principal', approach:'Enfoque', daily:'Revisión durante el lanzamiento',
    capacity:'Selección de escenario', release:'Criterio para liberar un tramo', pause:'Criterio de pausa', quarter:'Cierre de trimestre',
  };
  const kinds = { comment:'Comentario', feedback:'Feedback', consideration:'Consideración' };
  const esc = (text) => String(text ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const date = new Intl.DateTimeFormat('es-VE', { dateStyle:'medium', timeStyle:'short', timeZone:'America/Caracas' });
  const defaults = new WeakMap();
  const documents = new Map();
  let session;
  let refresh;
  let activeTopic;
  let generation = 0;
  let readSequence = 0;
  let latestRead = new Map();

  const storedSession = () => { try { return JSON.parse(localStorage.getItem(sessionKey)); } catch { return null; } };
  session = storedSession();
  window.addEventListener('storage', (event) => { if (event.key === sessionKey) session = storedSession(); });

  function button(label = 'Comentarios y edición') {
    return `<button type="button" class="strategy-trigger" data-strategy-open>${label}</button>`;
  }

  function brief(fields) {
    return `<dl class="strategy-brief" hidden>${fields.map((field) =>
      `<div data-strategy-optional hidden><dt>${fieldLabels[field]}</dt><dd data-strategy-field="${field}"></dd></div>`).join('')}</dl>`;
  }

  function key(text) {
    return String(text).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function localData() {
    return JSON.parse(localStorage.getItem(localKey) || '{}');
  }

  function saveSession(data) {
    const next = data && {
      access_token:data.access_token, refresh_token:data.refresh_token,
      expires:Date.now() + data.expires_in * 1000,
    };
    if (next) localStorage.setItem(sessionKey, JSON.stringify(next));
    else localStorage.removeItem(sessionKey);
    session = next;
  }

  async function auth(path, body, token) {
    return fetch(project + '/auth/v1/' + path, {
      method:'POST', cache:'no-store', body:JSON.stringify(body),
      headers:{ apikey:publishable, 'content-type':'application/json', ...(token ? { authorization:'Bearer ' + token } : {}) },
    });
  }

  async function accessToken() {
    session = storedSession();
    if (!session || session.expires > Date.now() + 30000) return session?.access_token;
    const stored = session;
    refresh ??= auth('token?grant_type=refresh_token', { refresh_token:stored.refresh_token }).then(async (result) => {
      if (result.status >= 500) throw new Error('No se pudo renovar la sesión.');
      const data = result.ok ? await result.json() : null;
      if (session === stored) saveSession(data);
      return session?.access_token;
    }).finally(() => { refresh = undefined; });
    return refresh;
  }

  async function rpc(name, data) {
    const token = await accessToken();
    if (!token) throw Object.assign(new Error('Inicia sesión para continuar.'), { status:401 });
    const result = await fetch(project + '/rest/v1/rpc/growth_strategy_' + name, {
      method:'POST', cache:'no-store', body:JSON.stringify(data),
      headers:{ apikey:publishable, authorization:'Bearer ' + token, 'content-type':'application/json' },
    });
    if (!result.ok) {
      const message = {
        401:'La sesión venció. Vuelve a iniciar sesión.',
        403:'Tu cuenta necesita acceso al espacio de Growth.',
        409:'Otra persona guardó cambios. Copia tu borrador y vuelve a abrir la edición para revisar la versión reciente.',
      }[result.status] || 'No se pudo completar la solicitud. Inténtalo de nuevo.';
      if (result.status === 401 && session?.access_token === token) saveSession(null);
      throw Object.assign(new Error(message), { status:result.status });
    }
    return result.json();
  }

  function fields(scope) {
    return [...scope.querySelectorAll('[data-strategy-field]')].filter((node) => node.closest('[data-strategy]') === scope);
  }

  function apply(scope) {
    const document = documents.get(scope.dataset.strategy);
    for (const node of fields(scope)) {
      if (!defaults.has(node)) defaults.set(node, node.textContent.trim());
      const value = document?.fields[node.dataset.strategyField];
      const current = value ?? defaults.get(node);
      if (value !== undefined || node.dataset.strategyOverride) node.textContent = current;
      if (value !== undefined) node.dataset.strategyOverride = 'true';
      else delete node.dataset.strategyOverride;
      const optional = node.closest('[data-strategy-optional]');
      if (optional) optional.hidden = !current;
    }
    scope.querySelectorAll('.strategy-brief').forEach((list) => {
      if (list.closest('[data-strategy]') === scope) list.hidden = !list.querySelector('[data-strategy-optional]:not([hidden])');
    });
  }

  function setDocument(key, record) {
    if (!record) return;
    if ((documents.get(key)?.version ?? 0) <= record.version) documents.set(key, record);
  }

  async function read(scopes) {
    if (!shared) {
      const local = localData();
      return {
        name:'Borrador local', role:'editor',
        documents:Object.fromEntries(scopes.filter((key) => local[key]?.document).map((key) => [key, local[key].document])),
      };
    }
    return rpc('read', { scopes });
  }

  function visibleScopes() {
    return [...document.querySelectorAll('[data-strategy]')];
  }

  async function hydrate() {
    const scopes = visibleScopes();
    scopes.forEach(apply);
    if (shared && !session) return;
    const scopeKeys = [...new Set(scopes.map((node) => node.dataset.strategy))];
    const epoch = generation;
    const sequence = ++readSequence;
    for (const key of scopeKeys) latestRead.set(key, sequence);
    const batches = [];
    for (let start = 0; start < scopeKeys.length; start += 200) batches.push(scopeKeys.slice(start, start + 200));
    const results = await Promise.allSettled(batches.map(async (batch) => {
      const result = await read(batch);
      if (epoch !== generation) return;
      for (const key of batch) {
        if (latestRead.get(key) === sequence) setDocument(key, result.documents[key]);
      }
      visibleScopes().forEach(apply);
    }));
    if (shared && epoch === generation && (!session || results.some((result) => result.reason?.status === 403))) {
      clearView();
    }
  }

  function clearView() {
    generation++;
    latestRead = new Map();
    documents.clear();
    visibleScopes().forEach(apply);
  }

  function makeDialog() {
    const dialog = document.createElement('dialog');
    dialog.className = 'strategy-dialog';
    dialog.setAttribute('aria-labelledby', 'strategy-dialog-title');
    dialog.innerHTML = `<header class="strategy-dialog-head">
      <div><p class="card-note">Colaboración</p><h2 id="strategy-dialog-title"></h2></div>
      <button class="icon-button" type="button" data-strategy-close aria-label="Cerrar">×</button>
    </header><div class="strategy-dialog-content"></div><p class="strategy-status" role="status"></p>`;
    document.body.append(dialog);
    dialog.querySelector('[data-strategy-close]').onclick = () => dialog.close();
    return dialog;
  }

  const dialog = makeDialog();
  const content = dialog.querySelector('.strategy-dialog-content');
  const status = dialog.querySelector('.strategy-status');

  function showError(error) {
    status.textContent = error instanceof TypeError ? 'Revisa la conexión y vuelve a intentar.' : error.message;
  }

  function isCurrent(topic) {
    return activeTopic === topic && dialog.open;
  }

  async function thread(key, before) {
    if (!shared) return (localData()[key]?.comments ?? []).slice(before ?? 0, (before ?? 0) + 31);
    return rpc('thread', { topic:key, ...(before ? { before_at:before.created_at, before_id:before.id } : {}) });
  }

  function commentMarkup(comment) {
    return `<li class="strategy-comment"><div><strong>${esc(comment.author)}</strong><span class="chip">${kinds[comment.kind]}</span>
      <time datetime="${esc(comment.created_at)}">${date.format(new Date(comment.created_at))}</time></div><p>${esc(comment.body)}</p></li>`;
  }

  function showLogin(topic, message = '') {
    content.innerHTML = `<p class="card-note">Accede con una cuenta autorizada por Suelo para participar en este hilo.</p>
      <form class="dialog-form" data-strategy-login>
        <label>Correo<input type="email" name="email" autocomplete="username" required></label>
        <label>Contraseña<input type="password" name="password" autocomplete="current-password" required></label>
        <button class="button" type="submit">Iniciar sesión</button>
      </form>`;
    status.textContent = message;
    content.querySelector('form').onsubmit = async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const submit = form.querySelector('button');
      submit.disabled = true;
      status.textContent = '';
      try {
        const result = await auth('token?grant_type=password', Object.fromEntries(new FormData(form)));
        if (!result.ok) throw new Error(result.status === 429 ? 'Espera unos minutos y vuelve a intentar.' : 'No se pudo iniciar sesión. Revisa tus datos.');
        if (!isCurrent(topic)) return;
        saveSession(await result.json());
        await loadTopic(topic);
        hydrate();
      } catch (error) {
        if (isCurrent(topic)) showError(error);
      } finally {
        submit.disabled = false;
      }
    };
  }

  function showSessionFailure(topic, error) {
    if (error.status === 401) {
      clearView();
      showLogin(topic, error.message);
      return;
    }
    content.innerHTML = '<button type="button" class="button secondary">Volver a intentar</button>';
    content.querySelector('button').onclick = () => loadTopic(topic);
    if (error.status === 403) {
      clearView();
      content.insertAdjacentHTML('beforeend', '<button type="button" class="strategy-trigger">Usar otra cuenta</button>');
      content.lastElementChild.onclick = () => signOut(topic);
    }
    showError(error);
  }

  async function signOut(topic) {
    const token = session?.access_token;
    saveSession(null);
    clearView();
    if (isCurrent(topic)) showLogin(topic);
    if (token) await auth('logout?scope=local', {}, token).catch(() => {});
  }

  async function loadTopic(topic) {
    status.textContent = '';
    session = storedSession();
    if (shared && !session) {
      showLogin(topic);
      return;
    }
    content.textContent = 'Cargando colaboración…';
    try {
      const [info, comments] = await Promise.all([read([topic.key]), thread(topic.key)]);
      if (!isCurrent(topic)) return;
      topic.document = info.documents[topic.key];
      setDocument(topic.key, topic.document);
      apply(topic.scope);
      renderThread(topic, info, comments);
    } catch (error) {
      if (isCurrent(topic)) showSessionFailure(topic, error);
    }
  }

  function renderThread(topic, info, comments) {
    const { scope, key } = topic;
    const editable = fields(scope);
    const lastEdit = (record) => record ? 'Última edición de ' + record.updated_by + ' · ' + date.format(new Date(record.updated_at)) : '';
    const role = info.role === 'editor' ? 'Puede editar y comentar' : 'Puede comentar';
    content.innerHTML = `<div class="strategy-access"><span>${shared ? esc(info.name) + ' · ' + role : 'Vista local · guardado en este navegador'}</span>
      ${shared ? '<button type="button" class="strategy-trigger" data-signout>Cerrar sesión</button>' : ''}</div>
      <p class="card-note" data-last-edit ${topic.document ? '' : 'hidden'}>${esc(lastEdit(topic.document))}</p>
      ${info.role === 'editor' && editable.length ? `<details class="strategy-edit"><summary>Editar contenido</summary>
        <form class="dialog-form" data-strategy-edit>${editable.map((node) =>
          `<label>${fieldLabels[node.dataset.strategyField]}<textarea name="${node.dataset.strategyField}" maxlength="2000" rows="2"${node.closest('[data-strategy-optional]') ? '' : ' required'}>${esc(node.textContent)}</textarea></label>`).join('')}
          <button class="button" type="submit">Guardar cambios</button>
        </form></details>` : ''}
      <form class="dialog-form" data-strategy-comment>
        <label>Tipo de aporte<select name="kind">${Object.entries(kinds).map(([key,label]) => `<option value="${key}">${label}</option>`).join('')}</select></label>
        <label>Tu aporte<textarea name="body" rows="3" maxlength="2000" required></textarea></label>
        <button class="button" type="submit">Publicar</button>
      </form>
      <ul class="strategy-comments" aria-label="Aportes del hilo"></ul>
      <p class="card-note" data-no-comments ${comments.length ? 'hidden' : ''}>Aún no hay aportes en este hilo.</p>
      <button class="strategy-trigger" type="button" data-more ${comments.length > 30 ? '' : 'hidden'}>Cargar aportes anteriores</button>`;
    content.querySelector('[data-signout]')?.addEventListener('click', () => signOut(topic));
    const list = content.querySelector('ul');
    const more = content.querySelector('[data-more]');
    let offset = 0;
    let cursor;
    function append(page) {
      const shown = page.slice(0, 30);
      list.insertAdjacentHTML('beforeend', shown.map(commentMarkup).join(''));
      offset += shown.length;
      cursor = shown.at(-1);
      more.hidden = page.length <= 30;
    }
    append(comments);
    more.onclick = async () => {
      more.disabled = true;
      try { append(await thread(key, shared ? cursor : offset)); }
      catch (error) { if (isCurrent(topic)) showError(error); }
      finally { more.disabled = false; }
    };
    const edit = content.querySelector('[data-strategy-edit]');
    if (edit) bind(edit, topic, async (form) => {
      const values = Object.fromEntries([...new FormData(form)].map(([name,value]) => [name,value.trim()]));
      if (editable.some((node) => !node.closest('[data-strategy-optional]') && !values[node.dataset.strategyField])) {
        throw new Error('Completa los campos obligatorios.');
      }
      const version = topic.document?.version ?? 0;
      const changes = { ...topic.document?.fields };
      for (const node of editable) {
        const field = node.dataset.strategyField;
        if (values[field] === defaults.get(node)) delete changes[field];
        else changes[field] = values[field];
      }
      let saved;
      if (shared) saved = await rpc('edit', { topic:key, expected_version:version, changes });
      else {
        const data = localData();
        const record = data[key] ??= {};
        if ((record.document?.version ?? 0) !== version) throw new Error('Ya hay cambios guardados. Vuelve a abrir la edición para revisarlos.');
        record.document = saved = { fields:changes, version:version + 1, updated_at:new Date().toISOString(), updated_by:info.name };
        localStorage.setItem(localKey, JSON.stringify(data));
      }
      if (!shared || session) {
        setDocument(key, saved);
        visibleScopes().filter((node) => node.dataset.strategy === key).forEach(apply);
      }
      if (!isCurrent(topic)) return;
      topic.document = saved;
      const last = content.querySelector('[data-last-edit]');
      last.textContent = lastEdit(saved);
      last.hidden = false;
      const details = form.closest('details');
      details.open = false;
      details.querySelector('summary').focus();
      status.textContent = 'Cambios guardados.';
    });
    let pendingComment;
    bind(content.querySelector('[data-strategy-comment]'), topic, async (form) => {
      const values = new FormData(form);
      const kind = values.get('kind');
      const body = values.get('body').trim();
      if (!body) throw new Error('Escribe un aporte antes de publicar.');
      let saved;
      if (shared) {
        if (pendingComment?.body !== body || pendingComment.kind !== kind) {
          pendingComment = { body, kind, id:crypto.randomUUID() };
        }
        saved = await rpc('comment', { topic:key, category:kind, message:body, request_id:pendingComment.id });
        pendingComment = undefined;
      } else {
        const data = localData();
        const record = data[key] ??= {};
        saved = { kind, body, author:info.name, created_at:new Date().toISOString() };
        (record.comments ??= []).unshift(saved);
        localStorage.setItem(localKey, JSON.stringify(data));
      }
      if (!isCurrent(topic)) return;
      list.insertAdjacentHTML('afterbegin', commentMarkup(saved));
      if (!shared) offset++;
      form.reset();
      content.querySelector('[data-no-comments]').hidden = true;
      status.textContent = 'Aporte publicado.';
    });
  }

  function bind(form, topic, send) {
    form.onsubmit = async (event) => {
      event.preventDefault();
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      status.textContent = '';
      try { await send(form); }
      catch (error) { if (isCurrent(topic)) showError(error); }
      finally { submit.disabled = false; }
    };
  }

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-strategy-open]');
    const scope = trigger?.closest('[data-strategy]');
    if (!scope) return;
    dialog.querySelector('h2').textContent = scope.dataset.strategyTitle;
    const topic = { key:scope.dataset.strategy, scope };
    activeTopic = topic;
    dialog.showModal();
    loadTopic(topic);
  });

  const selector = '[data-strategy], [data-strategy-field]';
  new MutationObserver((records) => {
    if (records.some((record) => [...record.addedNodes].some((node) =>
      node instanceof Element && (node.matches(selector) || node.querySelector(selector))))) hydrate();
  }).observe(document.body, { childList:true, subtree:true });
  window.addEventListener('focus', hydrate);
  window.addEventListener('storage', (event) => { if (!shared && event.key === localKey) hydrate(); });
  window.SueloStrategy = { button, brief, key };
  hydrate();
})();
