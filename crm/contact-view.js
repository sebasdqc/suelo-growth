import { escape as e, personName, timeLabel, title } from './forms.js?v=4df08a0490';

const sections = [
  ['resumen','Resumen'], ['busquedas','Búsquedas'], ['conversaciones','Conversaciones'],
  ['visitas','Visitas'], ['seguimiento','Seguimiento'], ['preferencias','Preferencias']
];
const timestamps = (values) => values.filter(Boolean).sort();
const newest = (field) => (a,b) => (b[field] ?? '').localeCompare(a[field] ?? '');
const labels = { phone:'Teléfono', email:'Correo' };
const channelName = (value) => labels[value] ?? title(value);

export const timelineLabels = {
  'intake.opened':'Búsqueda abierta desde WhatsApp',
  'social.assigned':'Conversación asignada',
  'conversation.moved':'Etapa de conversación actualizada',
  'conversation.handoff_received':'Traspaso recibido desde el canal',
  'search.saved':'Búsqueda actualizada',
  'case.saved':'Caso actualizado', 'case.replied':'Respuesta útil registrada',
  'visit.saved':'Visita actualizada', 'interest.recorded':'Interés por un inmueble',
  'activity.recorded':'Actividad comercial registrada', 'preference.saved':'Preferencia actualizada',
  'search.captured':'Búsqueda recibida', 'case.handoff_requested':'Traspaso solicitado',
  'preference.changed':'Preferencia recibida'
};

export function contactHref(id, section = 'resumen') {
  return `#contactos/${encodeURIComponent(id)}${section === 'resumen' ? '' : '/'+section}`;
}

export function contactRoute(hash) {
  const [base, encoded, section = 'resumen', ...extra] = hash.split('/');
  if (base !== 'contactos' || encoded === undefined) return undefined;
  let id;
  try { id = decodeURIComponent(encoded); } catch { /* La ficha inválida vuelve a Contactos. */ }
  return {
    id: extra.length || !/^[a-zA-Z0-9._:-]{1,120}$/.test(id ?? '') ? undefined : id,
    section: sections.some(([key]) => key === section) ? section : 'resumen'
  };
}

function profileData(data, id) {
  const direct = data.searches.filter((item) => item.contactId === id);
  const bridgedThreads = new Set(direct.map((item) => item.boardThreadId).filter(Boolean));
  const threads = [...data.social, ...data.intake].filter((item) => item.contactId === id
    || (item.channel === 'instagram' && bridgedThreads.has(item.id))).sort(newest('latestAt'));
  const threadIds = new Set(threads.map(({id}) => id));
  // boardThreadId solo existe cuando la captura de Instagram aporta una identidad de Meta verificada.
  const searches = data.searches.filter((item) => item.contactId === id || threadIds.has(item.boardThreadId))
    .sort(newest('openedAt'));
  const searchIds = new Set(searches.map(({id}) => id));
  const caseIds = new Set([...searches, ...threads].map(({caseId}) => caseId).filter(Boolean));
  const cases = data.cases.filter((item) => caseIds.has(item.id) || searchIds.has(item.searchId)).sort(newest('handoffAt'));
  const visits = data.visits.filter((item) => searchIds.has(item.searchId)).sort(newest('scheduledFor'));
  const visitIds = new Set(visits.map(({id}) => id));
  const notes = data.notes.filter((item) => item.contactId === id || searchIds.has(item.searchId)).sort(newest('at'));
  const interests = data.interests.filter((item) => searchIds.has(item.searchId)).sort(newest('at'));
  const taskScopes = { assignment:new Set(cases.map(({id}) => id)), inactivity:searchIds, visit_result:visitIds };
  const tasks = data.decisions.filter((item) => item.action === 'internal_task' && item.status === 'eligible'
    && Object.hasOwn(taskScopes,item.kind) && taskScopes[item.kind].has(item.entityId));
  const preferences = data.preferences.filter((item) => searchIds.has(item.searchId)
    || item.searchId.startsWith('visit:') && visitIds.has(item.searchId.slice(6))
    || item.searchId === '*' && item.contactId === id).sort(newest('at'));
  const providerPreferences = data.providerPreferences.filter((item) => item.contactId === id).sort(newest('at'));
  const events = [
    ...searches.flatMap((search) => (Object.hasOwn(data.timeline,search.id) ? data.timeline[search.id] : []).map((item) => ({
      label:timelineLabels[item.type], at:item.at, status:item.status, action:'search-detail', ref:search.id
    }))),
    ...threads.map((thread) => ({ label:`Última entrada de ${title(thread.channel)}`, at:thread.latestAt,
      action:'social-detail', ref:thread.id })),
    ...notes.map((note) => ({ label:'Nota interna añadida', at:note.at, detail:personName(note.actor) }))
  ].sort(newest('at'));
  const activityAt = timestamps([
    ...threads.map((item) => item.latestAt),
    ...searches.flatMap((item) => [item.lastActivity, Object.hasOwn(data.activity,item.conversationId) ? data.activity[item.conversationId] : undefined])
  ]).at(-1);
  const origins = [...threads.filter((item) => item.sourceRef).map((item) => ({
    source:'meta_ads', ref:item.sourceRef, at:item.firstAt ?? item.latestAt
  })), ...searches.filter((item) => item.source && item.source !== 'unknown').map((item) => ({
    source:item.source, ref:item.sourceRef, at:item.openedAt
  }))].sort((a,b) => (a.at ?? '').localeCompare(b.at ?? ''));
  const next = visits.filter((item) => item.status === 'scheduled' && Date.parse(item.scheduledFor) >= Date.now()).at(-1);
  const overdue = visits.find((item) => item.status === 'scheduled' && Date.parse(item.scheduledFor) < Date.now());
  const searchById = new Map(searches.map((item) => [item.id,item]));
  return { threads, searches, cases, visits, notes, interests, tasks, preferences, providerPreferences,
    events, activityAt, next, overdue, searchById, firstOrigin:origins[0] };
}

function fields(entries) {
  return `<dl class="profile-fields">${entries.map(([key,value]) => `<div><dt>${key}</dt><dd>${value ?? 'Sin registrar'}</dd></div>`).join('')}</dl>`;
}

function channelLink(type, value) {
  if (!value) return undefined;
  const address = type === 'tel' ? value : encodeURIComponent(value).replace('%40','@');
  return `<a class="link" href="${type}:${e(address)}">${e(value)}</a>`;
}

function panel(heading, content, action = '') {
  return `<section class="card profile-panel"><header class="card-head"><h2>${heading}</h2>${action}</header>${content}</section>`;
}

function eventsList(events, button, chip) {
  if (!events.length) return '<p class="profile-empty">Todavía no hay actividad registrada.</p>';
  return `<ol class="profile-timeline">${events.map((item) => `<li><div><strong>${e(item.label)}</strong>
    ${item.status ? chip(item.status) : ''}<p>${e(timeLabel(item.at))}${item.detail ? ` · ${e(item.detail)}` : ''}</p></div>
    ${item.action ? button(item.action,'Abrir',item.ref) : ''}</li>`).join('')}</ol>`;
}

export function contactProfile(data, id, section, { button, chip, table, stageLabel, zoneLabel, budget }) {
  const contact = data.contacts.find((item) => item.id === id);
  if (!contact) return '<section class="card profile-missing"><h1>Contacto no disponible</h1><p class="muted">La ficha no figura en el registro actual.</p><a class="button secondary" href="#contactos">Volver a Contactos</a></section>';
  const model = profileData(data,id);
  const { threads, searches, cases, visits, notes, interests, tasks, preferences, providerPreferences, events,
    activityAt, next, overdue, searchById, firstOrigin } = model;
  const name = contact.name || 'Contacto sin nombre';
  const initials = contact.name ? contact.name.trim().split(/\s+/).slice(0,2).map(([letter]) => letter.toUpperCase()).join('') : 'C';
  const active = searches.filter((search) => search.state === 'active');
  const completed = visits.filter((item) => item.status === 'completed');
  const caseById = new Map(cases.map((item) => [item.id,item]));
  const threadByCase = new Map(threads.filter((item) => item.caseId).map((item) => [item.caseId,item]));
  const reference = (search) => [title(search?.criteria.operation),zoneLabel(search)].filter((value) => value && value !== '—').join(' · ');
  const searchTitle = (search) => reference(search) || 'Búsqueda sin criterios';
  const searchRef = (ref) => searchById.has(ref) ? searchTitle(searchById.get(ref)) : 'Búsqueda vinculada';
  const roleLabels = (contact.roles ?? []).map((role) => `<span class="profile-tag">${e(title(role))}</span>`).join('');
  const counts = { busquedas:searches.length, conversaciones:threads.length, visitas:visits.length };

  const searchTable = (entries, caption, empty) => table(caption,
    ['Operación y zona','Tipo','Presupuesto','Estado','Responsable','Canal y origen',''],
    entries.map((item) => [e(searchTitle(item)),e(title(item.criteria.propertyType)),e(budget(item)),
      chip(item.state),e(personName(caseById.get(item.caseId)?.owner) ?? 'Sin asignar'),
      `<strong>${e(title(item.channel))}</strong><small class="profile-cell-detail">${e(title(item.source))}${item.sourceRef ? ` · ${e(item.sourceRef)}` : ''}</small>`,
      button('search-detail','Ver búsqueda',item.id)]),empty);

  const blocks = {
    resumen() {
      const visit = next ?? overdue;
      return `<div class="profile-summary">
        <a href="${contactHref(id,'busquedas')}"><strong>${active.length}</strong><span>Búsquedas activas</span></a>
        <a href="${contactHref(id,'conversaciones')}"><strong>${threads.length}</strong><span>Conversaciones</span></a>
        <a href="${contactHref(id,'visitas')}"><strong>${completed.length}</strong><span>Visitas realizadas</span></a>
        <a href="${contactHref(id,'seguimiento')}"><strong>${tasks.length}</strong><span>Tareas pendientes</span></a>
      </div>
      ${panel(!next && overdue ? 'Visita pendiente de resultado' : 'Próxima visita', visit ? `<div class="profile-next"><div><strong>${e(timeLabel(visit.scheduledFor))}</strong>
        <p class="muted">${e(visit.propertyId)} · ${e(personName(visit.owner) ?? 'Sin responsable')}</p></div>${button('visit-detail','Ver visita',visit.id)}</div>`
        : '<p class="profile-empty">Sin visitas próximas confirmadas.</p>')}
      ${panel('Búsquedas activas',active.length ? `<ul class="profile-searches">${active.slice(0,3).map((item) =>
        `<li><div><strong>${e(searchTitle(item))}</strong><p>${e([
          item.criteria.propertyType && title(item.criteria.propertyType), budget(item) !== '—' && budget(item)
        ].filter(Boolean).join(' · ') || 'Criterios pendientes')}</p></div>${button('search-detail','Ver búsqueda',item.id)}</li>`).join('')}</ul>`
        : '<p class="profile-empty">Sin búsquedas activas.</p>',`<a class="link" href="${contactHref(id,'busquedas')}">Ver todas</a>`)}
      ${panel('Actividad reciente',eventsList(events.slice(0,5),button,chip),`<a class="link" href="${contactHref(id,'seguimiento')}">Ver seguimiento</a>`)}`;
    },
    busquedas() {
      return searchTable(searches,'Búsquedas del cliente','No hay búsquedas registradas.')
        + table('Inmuebles de interés',['Inmueble','Búsqueda','Registrado · Caracas',''],
          interests.map((item) => [e(item.propertyId),e(searchRef(item.searchId)),e(timeLabel(item.at)),
            button('search-detail','Ver búsqueda',item.searchId)]),'No hay inmuebles de interés registrados.');
    },
    conversaciones() {
      return table('Conversaciones vinculadas',['Canal','Etapa','Responsable','Última entrada · Caracas','Mensajes',''],
        threads.map((item) => [e(title(item.channel)),
          `<span class="chip">${e(stageLabel(item))}</span>`,e(personName(item.owner) ?? 'Sin asignar'),e(timeLabel(item.latestAt)),item.count,
          button('social-detail',item.channel === 'whatsapp' ? 'Ver conversación' : 'Leer mensajes',item.id)]),
        'Todavía no hay conversaciones vinculadas a esta ficha.');
    },
    visitas() {
      return table('Visitas del cliente',['Inmueble','Estado','Fecha y hora · Caracas','Responsable','Resultado · Caracas',''],
        visits.map((item) => [e(item.propertyId),chip(item.status),e(timeLabel(item.scheduledFor)),e(personName(item.owner) ?? 'Sin asignar'),
          e(timeLabel(item.completedAt)),button('visit-detail','Ver visita',item.id)]),'No hay visitas registradas.');
    },
    seguimiento() {
      const caseTable = table('Casos de atención',['Búsqueda','Etapa','Responsable','Traspaso · Caracas',''],
        cases.map((item) => [e(searchRef(item.searchId)),threadByCase.has(item.id) ? e(stageLabel(threadByCase.get(item.id))) : chip(item.state),
          e(personName(item.owner) ?? 'Sin asignar'),e(timeLabel(item.handoffAt)),button('case-detail','Ver caso',item.id)]),
        'No hay casos de atención.');
      const taskList = tasks.length ? `<ul class="profile-tasks">${tasks.map((item) => {
        const action = item.kind === 'visit_result' ? 'visit-detail' : item.kind === 'assignment' ? 'case-detail' : 'search-detail';
        return `<li><strong>${e(title(item.kind))}</strong>${button(action,'Abrir',item.entityId)}</li>`;
      }).join('')}</ul>` : '<p class="profile-empty">No hay tareas pendientes registradas.</p>';
      return caseTable + panel('Tareas automáticas',taskList)
        + panel('Notas internas',notes.length ? notes.map((item) => `<article class="profile-note">
          <p>${e(item.body)}</p><small>${e(personName(item.actor))} · ${e(timeLabel(item.at))} · ${item.searchId ? e(searchRef(item.searchId)) : 'Ficha del cliente'}</small></article>`).join('')
          : '<p class="profile-empty">No hay notas internas.</p>',button('contact-note-form','Añadir nota',id))
        + panel('Historial de actividad',eventsList(events,button,chip));
    },
    preferencias() {
      const recorded = table('Preferencias registradas',['Canal y cuenta','Finalidad','Estado','Alcance','Actualizado · Caracas',''],
        preferences.map((item) => {
          const visit = item.searchId.startsWith('visit:') ? visits.find((entry) => entry.id === item.searchId.slice(6)) : undefined;
          const searchId = visit?.searchId ?? item.searchId;
          const scope = item.searchId === '*' ? 'Canal completo' : visit ? `Visita · ${visit.propertyId}` : searchRef(searchId);
          return [`${e(title(item.channel))}<small class="profile-cell-detail">${e(item.account)}</small>`,e(title(item.purpose)),
            chip(item.status),e(scope),e(timeLabel(item.at)),
            searchById.has(searchId) ? button('search-detail','Ver búsqueda',searchId) : ''];
        }),'No hay preferencias registradas para esta ficha.');
      return recorded + (providerPreferences.length ? table('Preferencias en Kapso',['Cuenta de WhatsApp','Estado en el proveedor','Actualizado · Caracas'],
        providerPreferences.map((item) => [e(item.account),item.status === 'stopped' ? 'Baja de marketing' : 'Marketing reanudado en el canal',
          e(timeLabel(item.at))]),'') : '');
    }
  };

  return `<div class="contact-profile">
    <header class="profile-hero">
      <div class="profile-identity"><span class="profile-avatar" aria-hidden="true">${e(initials)}</span><div>
        <h1>${e(name)}</h1>
        ${contact.organization || roleLabels ? `<div class="profile-byline">${contact.organization ? `<span>${e(contact.organization)}</span>` : ''}${roleLabels}</div>` : ''}
      </div></div>
      <div class="actions">${button('contact-form','Editar ficha',id)}${button('contact-note-form','Añadir nota',id)}
        ${button('contact-search','Nueva búsqueda',id,'primary')}</div>
    </header>
    <nav class="profile-tabs" aria-label="Secciones de la ficha">${sections.map(([key,label]) =>
      `<a href="${contactHref(id,key)}"${key === section ? ' aria-current="page"' : ''}>${label}${key in counts ? ` <span>${counts[key]}</span>` : ''}</a>`).join('')}</nav>
    <div class="profile-layout">
      <aside class="profile-aside" aria-label="Datos del cliente">
        ${panel('Datos de contacto',fields([
          ['Correo',channelLink('mailto',contact.email)], ['Teléfono',channelLink('tel',contact.phone)],
          ['Canal preferido',contact.preferredChannel ? e(channelName(contact.preferredChannel)) : undefined],
          ['Responsable del contacto',contact.owner ? e(personName(contact.owner)) : 'Sin asignar']
        ]))}
        ${panel('Registro',fields([
          ['Primer origen registrado',firstOrigin ? e([title(firstOrigin.source),firstOrigin.ref].filter(Boolean).join(' · ')) : 'Desconocido'],
          ['Última actividad comercial',activityAt ? e(timeLabel(activityAt)) : undefined],
          ['Ficha creada',contact.createdAt ? e(timeLabel(contact.createdAt)) : undefined],
          ['Referencia interna',`<span title="${e(id)}">${e(id.length > 24 ? id.slice(0,10)+'…' : id)}</span>`]
        ]))}
      </aside>
      <div class="profile-content">${blocks[section]()}</div>
    </div>
  </div>`;
}
