export const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);

const labels = {
  compra: 'Compra', alquiler: 'Alquiler', mes: 'Mensual', dia: 'Diario', total: 'Total',
  active: 'Activa', paused: 'Pausada', closed: 'Cerrada',
  requested: 'Solicitada', scheduled: 'Agendada', completed: 'Realizada', cancelled: 'Cancelada',
  no_show: 'No asistió', available: 'Vigente', unverified: 'Por verificar', withdrawn: 'Retirada',
  instagram: 'Instagram', whatsapp: 'WhatsApp', messenger: 'Messenger', unassigned: 'Sin asignar', manual: 'Registro manual',
  buyer: 'Compra', tenant: 'Alquiler', owner: 'Propietario', agent: 'Agente', agency: 'Inmobiliaria',
  unknown: 'Origen desconocido', direct: 'Directo', organic: 'Orgánico', meta_ads: 'Meta Ads', google_ads: 'Google Ads',
  referral: 'Referencia', manychat_ad_reference: 'Anuncio por Manychat',
  new: 'Nueva', queued: 'En cola', pending: 'Asignada', assigned: 'En atención', resolved: 'Resuelta',
  granted: 'Autorizado', revoked: 'Dado de baja', listing_alerts: 'Avisos de inmuebles',
  visit_reminders: 'Recordatorios de visita', all_marketing: 'Todos los avisos comerciales', all_contact: 'Todos los avisos de este canal',
  assignment: 'Caso sin responsable', inactivity: 'Seguimiento por inactividad', reminder: 'Recordatorio de visita',
  visit_result: 'Confirmar resultado de visita', availability: 'Inmueble vuelve a estar disponible', matching: 'Oferta que coincide',
  eligible: 'Elegible', blocked: 'Bloqueada', conditions_changed: 'Cambió la condición',
  paused_rule: 'En pausa', missing_permission: 'Falta autorización', quiet_hours: 'Horario silente',
  one_preview_per_contact: 'Ya hay un aviso para el contacto', duplicate_property: 'Inmueble duplicado',
  listing_unavailable: 'Falta vigencia del inmueble'
};
export const title = (value) => labels[value] ?? value ?? '—';

// Nombres visibles de asesores. El valor guardado sigue siendo el identificador de la cuenta.
let people = {};
const accountId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function setPeople(names) { people = names && typeof names === 'object' ? names : {}; }
export const personName = (id) => !id ? undefined
  : Object.hasOwn(people,id) ? people[id] : accountId.test(id) ? `Asesor ${id.slice(0,4).toUpperCase()}` : id;
export const advisorItems = (ids) => ids.map((id) => [id, personName(id)]);

// Error de validación asociado a un campo del formulario.
export class FieldError extends Error {
  constructor(field, message) { super(message); this.field = field; }
}

const fold = (value) => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '');
// Convierte «Los Palos Grandes» en el código que guarda el CRM: «los-palos-grandes».
export const slug = (value) => fold(value).toLowerCase().trim().replace(/[^a-z0-9._:]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
export const humanCode = (code) => code ? String(code).replaceAll('-', ' ').replace(/^./, (initial) => initial.toUpperCase()) : '';

// Acepta 150000, 150.000, 150,000, 1.500,50 o 1,500.50 y devuelve «150000» o «1500.50».
export function normalizeAmount(raw, field) {
  const text = String(raw ?? '').replace(/[\s$]|usd|bs\.?|ves|eur|€/gi, '');
  if (!text) return undefined;
  let digits = text;
  const lastDot = text.lastIndexOf('.');
  const lastComma = text.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0) {
    const decimal = lastDot > lastComma ? '.' : ',';
    const thousands = decimal === '.' ? ',' : '.';
    digits = text.replaceAll(thousands, '').replace(decimal, '.');
  } else if (lastComma >= 0 || lastDot >= 0) {
    const mark = lastComma >= 0 ? ',' : '.';
    const parts = text.split(mark);
    const decimals = parts.at(-1);
    digits = parts.length === 2 && decimals.length > 0 && decimals.length <= 2
      ? parts[0] + '.' + decimals : parts.join('');
  }
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(digits)) throw new FieldError(field, 'Escribe un importe, por ejemplo 150.000 o 650,50.');
  return digits.replace(/^0+(?=\d)/, '');
}

export function control(name, text, value, options = {}) {
  const { required = false, type = 'text', items, max = 120, full = false, placeholder = '', min, list, hint } = options;
  if (type === 'hidden') return `<input type="hidden" name="${escape(name)}" value="${escape(value)}">`;
  const attrs = `name="${escape(name)}" aria-label="${escape(text)}" ${required ? 'required' : ''} ${list ? `list="${escape(list)}"` : ''} ${hint ? `aria-describedby="hint-${escape(name)}"` : ''}`;
  let field;
  if (items) field = `<select ${attrs}>${required ? '' : '<option value="">Selecciona</option>'}${items.map((item) => {
    const [key, label] = Array.isArray(item) ? item : [item, title(item)];
    return `<option value="${escape(key)}" ${value === key ? 'selected' : ''}>${escape(label)}</option>`;
  }).join('')}</select>`;
  else if (type === 'textarea') field = `<textarea ${attrs} maxlength="${max}">${escape(value)}</textarea>`;
  else if (type === 'checkbox') field = `<input ${attrs} type="checkbox" ${value ? 'checked' : ''}>`;
  else field = `<input ${attrs} type="${type}" value="${escape(value)}" maxlength="${max}" placeholder="${escape(placeholder)}" ${min === undefined ? '' : `min="${min}"`}>`;
  return `<label class="${full ? 'full' : ''}${type === 'checkbox' ? ' checkbox' : ''}" data-field="${escape(name)}">${escape(text)}${field}${hint ? `<small class="field-hint" id="hint-${escape(name)}">${escape(hint)}</small>` : ''}</label>`;
}

function value(data, key) {
  return typeof data.get(key) === 'string' ? data.get(key).trim() || undefined : undefined;
}

function read(data, keys) {
  return Object.fromEntries(keys.map((name) => [name, value(data, name)]).filter(([, val]) => val !== undefined));
}

function pick(data, keys) {
  const raw = read(data, keys);
  for (const key of ['zone', 'propertyType']) if (raw[key]) raw[key] = slug(raw[key]) || undefined;
  if (raw.currency) raw.currency = raw.currency.toUpperCase();
  for (const key of ['budgetMin', 'budgetMax', 'price']) if (raw[key] !== undefined) raw[key] = normalizeAmount(raw[key], key);
  if (raw.requirements) raw.requirements = [...new Set(raw.requirements.split(',').map(slug).filter(Boolean))];
  if (raw.operation === 'compra' && raw.period && raw.period !== 'total') throw new FieldError('period', 'Para compra, el período es Total.');
  if (raw.operation === 'alquiler' && raw.period === 'total') throw new FieldError('period', 'Para alquiler, elige Mensual o Diario.');
  if (raw.budgetMin && raw.budgetMax && Number(raw.budgetMin) > Number(raw.budgetMax)) {
    throw new FieldError('budgetMax', 'El máximo debe ser mayor o igual que el mínimo.');
  }
  return Object.fromEntries(Object.entries(raw).filter(([, val]) => val !== undefined));
}

const caracas = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Caracas', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
});
const displayTime = new Intl.DateTimeFormat('es-VE', { timeZone: 'America/Caracas', dateStyle: 'medium', timeStyle: 'short' });
export const timeLabel = (iso) => iso ? displayTime.format(new Date(iso)) : '—';
const localTime = (iso) => iso ? caracas.format(new Date(iso)).replace(' ', 'T') : '';
const fromLocal = (date) => {
  if (!date) return undefined;
  const parsed = new Date(`${date}:00-04:00`);
  if (!Number.isFinite(parsed.getTime()) || localTime(parsed) !== date) throw new Error('Hora de Caracas inválida.');
  return parsed.toISOString();
};

const fields = ['operation', 'zone', 'propertyType', 'currency', 'period', 'requirements'];
const required = { required: true };
const contactRoles = ['buyer','tenant','owner','agent','agency'];
const contactChannels = ['whatsapp','instagram','messenger',['phone','Teléfono'],['email','Correo']];
const select = (items) => ({ required: true, items });
const options = (data, label) => data.map((item) => [item.id, label(item)]);
const currencies = [['USD', 'Dólares (USD)'], ['VES', 'Bolívares (VES)'], ['EUR', 'Euros (EUR)']];

// Sugerencias a partir de las zonas y tipos ya registrados en fichas y búsquedas.
function suggestions(data) {
  const values = (key) => [...new Set([...data.listings.map((item) => item[key]),
    ...data.searches.map((item) => item.criteria?.[key])].filter(Boolean))].sort();
  const list = (id, items) => `<datalist id="${id}">${items.map((code) => `<option value="${escape(humanCode(code))}"></option>`).join('')}</datalist>`;
  return list('zone-options', values('zone')) + list('type-options', [...new Set([...values('propertyType'), 'apartamento', 'casa', 'local', 'oficina', 'terreno'])]);
}

function propertyControls(data, isListing, ctx) {
  const operation = data.operation;
  const period = data.period ?? (operation === 'compra' ? 'total' : operation === 'alquiler' ? 'mes' : undefined);
  return [
    control('operation', 'Operación', operation, { items: ['alquiler', 'compra'], required: isListing }),
    control('zone', 'Zona', humanCode(data.zone), { required: isListing, list: 'zone-options', placeholder: 'Ej. Los Palos Grandes' }),
    control('propertyType', 'Tipo de inmueble', humanCode(data.propertyType), { required: isListing, list: 'type-options', placeholder: 'Ej. Apartamento' }),
    control('currency', 'Moneda', data.currency ?? 'USD', { items: currencies, required: isListing }),
    control('period', 'Período', period, { items: ['mes', 'dia', 'total'], required: isListing, hint: 'Compra: Total. Alquiler: Mensual o Diario.' }),
    control('requirements', 'Requisitos, separados por comas', data.requirements?.map(humanCode).join(', '), { max: 300, placeholder: 'Ej. Estacionamiento, Mascotas' }),
    suggestions(ctx.data)
  ];
}

const asTime = (value) => `${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`;
const minutesOf = (value) => { const [hour,minutes] = value.split(':').map(Number); return hour*60+minutes; };
const week = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];

const specs = {
  availability(ctx,current) {
    return ['Disponibilidad de '+personName(current.owner),'agenda.availability',[
      control('opens','Abrir · Caracas',asTime(current.opens ?? 540),{type:'time',required:true}),
      control('closes','Cerrar · Caracas',asTime(current.closes ?? 1020),{type:'time',required:true}),
      control('durationMinutes','Duración de la visita · minutos',current.durationMinutes ?? 30,{type:'number',min:15,required:true}),
      control('calendarRequired','Requerir disponibilidad de Google Calendar',current.calendarRequired,{type:'checkbox',full:true}),
      `<fieldset class="full"><legend>Días hábiles</legend>${week.map((name,i) => control('day'+i,name,(current.weekdays ?? [1,2,3,4,5]).includes(i),{type:'checkbox'})).join('')}</fieldset>`
    ],(data) => ({
      owner:current.owner,expectedVersion:current.version ?? 0,
      opens:minutesOf(data.get('opens')),closes:minutesOf(data.get('closes')),
      durationMinutes:Number(data.get('durationMinutes')),calendarRequired:data.has('calendarRequired'),
      weekdays:week.map((_,i) => i).filter((i) => data.has('day'+i))
    })];
  },

  social(ctx, current) {
    return ['Asignar a un asesor', 'social.assign', [
      control('owner', 'Asesor', current.owner, select(advisorItems(ctx.data.advisors)))
    ], (data) => ({ threadId: current.id, expectedVersion: current.version, owner: value(data,'owner') })];
  },
  contact(ctx, current = {}) {
    const ownerOptions = [...new Set([...ctx.data.advisors, ...(current.owner ? [current.owner] : [])])];
    return [current.id ? 'Editar contacto' : 'Nuevo contacto', 'contact.save', [
      control('name', 'Nombre', current.name, { ...required, full: true, max: 180 }),
      control('email', 'Correo', current.email, { type: 'email', max: 254 }),
      control('phone', 'Teléfono internacional', current.phone, { type: 'tel', placeholder: '+58412…' }),
      control('organization', 'Empresa o inmobiliaria', current.organization, { max:140 }),
      control('preferredChannel', 'Canal preferido', current.preferredChannel, { items:contactChannels }),
      control('owner', 'Responsable del contacto', current.owner, { items:advisorItems(ownerOptions) }),
      `<fieldset class="full contact-roles"><legend>Perfil del cliente</legend>${contactRoles.map((role) =>
        control('role-'+role,title(role),current.roles?.includes(role),{ type:'checkbox' })).join('')}</fieldset>`
    ], (data) => ({
      id: current.id ?? crypto.randomUUID(), expectedVersion: current.version ?? 0, ...read(data, ['name','email','phone']),
      organization: value(data,'organization') ?? null, preferredChannel: value(data,'preferredChannel') ?? null,
      roles: contactRoles.filter((role) => data.has('role-'+role)),
      ...(value(data,'owner') !== current.owner ? { owner:value(data,'owner') ?? null } : {})
    })];
  },
  'contact-note'(ctx, current) {
    return ['Añadir nota del cliente', 'contact.note', [
      control('body', 'Nota interna', undefined, { ...required, full:true, type:'textarea', max:2000 })
    ], (data) => ({ contactId:current.id, body:value(data,'body') })];
  },
  search(ctx, current = {}) {
    const main = ['contactId', 'channel', 'account', 'status'];
    return [current.id ? 'Editar búsqueda' : 'Nueva búsqueda', 'search.save', [
      ...(current.id ? [] : [
        control('contactId', 'Contacto', ctx.contactId, { ...select(options(ctx.data.contacts, ctx.contactName)) }),
        control('channel', 'Canal', 'manual', select(['manual','instagram','messenger','whatsapp'])),
        control('account', 'Cuenta del canal', 'local', { type: 'hidden' })
      ]),
      control('status', 'Estado', current.state ?? 'active', select(['active','paused','closed'])),
      ...propertyControls(current.criteria ?? {}, false, ctx),
      control('budgetMin', 'Presupuesto mínimo', current.criteria?.budgetMin, { placeholder: 'Ej. 100.000' }),
      control('budgetMax', 'Presupuesto máximo', current.criteria?.budgetMax, { placeholder: 'Ej. 150.000' }),
      control('source', 'Registrar origen (opcional)', undefined, { items: ['unknown','direct','organic','meta_ads','google_ads','referral'] }),
      control('sourceRef', 'Referencia de origen', undefined, { placeholder: 'ID de anuncio o referencia' })
    ], (data) => ({
      id: current.id ?? crypto.randomUUID(), conversationId: current.conversationId ?? crypto.randomUUID(),
      expectedVersion: current.version ?? 0, ...read(data, main),
      ...(current.id ? { contactId: current.contactId, account: current.account, channel: current.channel } : {}),
      filters: pick(data, [...fields, 'budgetMin', 'budgetMax']),
      ...(value(data,'source') ? { attribution: { source: value(data,'source'), reference: value(data,'sourceRef') } } : {})
    })];
  },
  listing(ctx, current = {}) {
    return [current.id ? 'Editar ficha' : 'Nueva ficha', 'listing.save', [
      control('propertyId', 'Referencia del inmueble', current.propertyId, required),
      control('price', 'Precio', current.price, { ...required, placeholder: 'Ej. 650 o 120.000' }),
      ...propertyControls(current, true, ctx),
      control('status', 'Disponibilidad', current.status ?? 'unverified', select(['unverified','available','withdrawn'])),
      control('verifiedUntil', 'Vigencia hasta · Caracas', localTime(current.verifiedUntil), { ...required, type: 'datetime-local' })
    ], (data) => ({
      id: current.id ?? crypto.randomUUID(), expectedVersion: current.version ?? 0,
      snapshot: { ...pick(data, [...fields, 'price','status']), propertyId: value(data, 'propertyId'), verifiedUntil: fromLocal(value(data, 'verifiedUntil')) }
    })];
  },
  visit(ctx, current = {}) {
    const properties = [...new Set(ctx.data.listings.map((item) => item.propertyId))];
    return ['Solicitar visita', 'visit.transition', [
      control('searchId', 'Búsqueda', ctx.searchId, select(options(ctx.data.searches.filter((item) => item.state === 'active'), ctx.searchName))),
      control('propertyId', 'Inmueble', undefined, select(properties))
    ], (data) => ({ id: crypto.randomUUID(), expectedVersion: 0, status: 'requested', ...read(data, ['searchId','propertyId']) })];
  },
  schedule(ctx, current) {
    return [current.status === 'scheduled' ? 'Reagendar visita' : 'Agendar visita', 'visit.transition', [
      control('scheduledFor', 'Fecha y hora · Caracas', localTime(current.scheduledFor), { ...required, type: 'datetime-local' }),
      control('owner', 'Responsable', current.owner, select(advisorItems([...new Set([...ctx.data.advisors, ...(current.owner ? [current.owner] : [])])])))
    ], (data) => ({ ...visitBase(current), status: 'scheduled', owner: value(data, 'owner'), scheduledFor: fromLocal(value(data,'scheduledFor')) })];
  },
  outcome(ctx, current) {
    return ['Registrar resultado', 'visit.transition', [
      control('status', 'Resultado', 'completed', select(['completed','no_show'])),
      control('outcomeAt', 'Hora efectiva · Caracas', undefined, { type: 'datetime-local' }),
      control('evidence', 'Referencia de confirmación', undefined, required)
    ], (data) => ({ ...visitBase(current), ...read(data, ['status','evidence']), outcomeAt: fromLocal(value(data,'outcomeAt')) })];
  },
  qualify(ctx, current) {
    return ['Calificar búsqueda', 'search.qualify', [
      control('evidence', 'Referencia de validación', undefined, required)
    ], (data) => ({ searchId: current.id, expectedVersion: current.version ?? 0, evidence: value(data,'evidence') })];
  },
  assign(ctx, current) {
    return ['Asignar caso', 'case.transition', [
      control('owner', 'Responsable', undefined, select(advisorItems(ctx.data.advisors)))
    ], (data) => ({ searchId: current.searchId, expectedVersion: current.version ?? 0, status: 'assigned', owner: value(data,'owner') })];
  },
  reply(ctx, current) {
    return ['Registrar respuesta útil', 'case.reply', [
      control('evidence', 'Referencia del mensaje', undefined, required)
    ], (data) => ({ searchId: current.searchId, expectedVersion: current.version ?? 0, evidence: value(data,'evidence') })];
  },
  note(ctx, current) {
    return ['Añadir nota interna', 'note.record', [
      control('body', 'Nota', undefined, { ...required, full: true, type: 'textarea', max: 2000 })
    ], (data) => ({ searchId: current.id, body: value(data,'body') })];
  },
  interest(ctx, current) {
    const properties = [...new Set(ctx.data.listings.map((item) => item.propertyId))];
    return ['Registrar interés', 'interest.record', [
      control('propertyId', 'Inmueble', undefined, select(properties))
    ], (data) => ({ searchId: current.id, propertyId: value(data,'propertyId') })];
  },
  preference(ctx, current) {
    return ['Preferencia de contacto', 'preference.record', [
      control('purpose', 'Propósito', 'listing_alerts', select(['listing_alerts','visit_reminders','all_marketing','all_contact'])),
      control('status', 'Preferencia', 'revoked', select(['granted','revoked'])),
      control('evidenceRef', 'Referencia de la autorización o baja', undefined, required),
      control('textVersion', 'Versión del texto', 'v1', required)
    ], (data) => ({ searchId: current.id, ...read(data, ['purpose','status','evidenceRef','textVersion']) })];
  },
  rules(ctx, current) {
    const settings = [['assignmentMinutes','Asignación · minutos'],['inactivityHours','Inactividad · horas'],
      ['reminderHours','Recordatorio · horas antes'],['visitResultMinutes','Resultado · minutos después']];
    const rules = ['assignment','inactivity','reminder','visit_result','availability','matching'];
    return ['Configurar automatizaciones', 'rules.save', [
      ...settings.map(([key,label]) => control(key,label,current[key],{ ...required,type:'number',min:1 })),
      control('paused','Pausar avisos',current.paused,{ type:'checkbox',full:true }),
      `<fieldset class="full"><legend>Reglas activas</legend>${rules.map((key) => control(key,title(key),current.enabled.includes(key),{ type:'checkbox' })).join('')}</fieldset>`
    ], (data) => ({
      expectedVersion: current.version, paused: data.has('paused'),
      enabled: rules.filter((key) => data.has(key)),
      ...Object.fromEntries(settings.map(([key]) => [key, Number(data.get(key))]))
    })];
  }
};

export function visitBase(visit) {
  const { id, version, searchId, propertyId } = visit;
  return { id, expectedVersion: version, searchId, propertyId };
}

export function formSpec(kind, context, current) {
  return specs[kind](context, current);
}

export const rangeStart = (date) => fromLocal(`${date}T00:00`);
