import { escape as e } from './forms.js?v=4df08a0490';

const collator = new Intl.Collator('es-VE', { numeric:true,sensitivity:'base' });

export function gridColumn(id,label,value,{ render, extra = false } = {}) {
  return { id,label,value,render,extra };
}

export function sortGrid(rows,column,direction) {
  if (!column) return rows;
  return rows.toSorted((left,right) => {
    const a = column.value(left);
    const b = column.value(right);
    if (a == null || a === '') return b == null || b === '' ? 0 : 1;
    if (b == null || b === '') return -1;
    const order = typeof a === 'number' && typeof b === 'number' ? a-b : collator.compare(a,b);
    return direction === 'descending' ? -order : order;
  });
}

export function recordGrid({ label,columns,rows,total,preferences,empty,action }) {
  const visible = columns.filter(({id,extra}) => preferences.columns.get(id) ?? !extra);
  const active = visible.find(({id}) => id === preferences.sort);
  const sorted = sortGrid(rows,active,preferences.direction);
  return `<section class="table-card records">
    <header class="record-heading">
      <div><h2>${e(label)}</h2><p class="muted">${rows.length === total ? total : `${rows.length} de ${total}`} ${total === 1 ? 'registro' : 'registros'}</p></div>
      <details class="columns-menu" id="columns-menu">
        <summary class="button secondary">Columnas</summary>
        <fieldset><legend>Columnas visibles</legend>${columns.map(({id,label,extra},index) => `
          <label><input type="checkbox" data-column="${e(id)}" ${(preferences.columns.get(id) ?? !extra) ? 'checked' : ''}
            ${index === 0 ? 'disabled' : ''}> ${e(label)}</label>`).join('')}</fieldset>
      </details>
    </header>
    ${rows.length ? `<div class="table-wrap records-scroll" tabindex="0" role="region" aria-label="${e(label)}">
      <table aria-label="${e(label)}"><thead><tr>${visible.map((column) => {
        const isSorted = column === active;
        return `<th scope="col" ${isSorted ? `aria-sort="${preferences.direction}"` : ''}>
          <button type="button" class="sort-label" data-action="sort-grid" data-id="${e(column.id)}">
            ${e(column.label)}<span aria-hidden="true">${isSorted ? preferences.direction === 'descending' ? '↓' : '↑' : '↕'}</span>
          </button></th>`;
      }).join('')}<th scope="col" class="record-action">Acciones</th></tr></thead>
      <tbody>${sorted.map((item) => `<tr>${visible.map((column) => `<td>${column.render
        ? column.render(item) : e(column.value(item) ?? '—')}</td>`).join('')}
        <td class="record-action">${action(item)}</td></tr>`).join('')}</tbody></table>
    </div>` : `<p class="empty">${e(empty)}</p>`}
  </section>`;
}
