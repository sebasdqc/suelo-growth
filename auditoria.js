const sidebar = document.querySelector('#audit-sidebar');
const menu = document.querySelector('#audit-menu');
const navLinks = [...sidebar.querySelectorAll('.nav-group a')];
const checklist = [...document.querySelectorAll('.audit-checklist input')];
const progress = document.querySelector('#checklist-progress');
const growth = window.SueloGrowthStore;
growth.register('auditoriaChecklist', [], 'suelo-audit-search-console-2026-11-26', Array.isArray);

function showMenu(open) {
  sidebar.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}

function updateNavigation() {
  const target = document.getElementById(location.hash.slice(1));
  const section = target?.closest('.audit-section, .audit-overview')?.id || 'resumen';
  for (const link of navLinks) {
    if (link.hash === '#' + section) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function updateProgress() {
  const checked = checklist.filter((item) => item.checked);
  progress.value = `${checked.length} de ${checklist.length} validados`;
  return checked.map((item) => item.value);
}

function renderChecklist() {
  const saved = growth.state.auditoriaChecklist;
  for (const item of checklist) {
    item.checked = saved.includes(item.value);
    item.disabled = !growth.canWrite() || growth.saving;
  }
  updateProgress();
}

document.querySelector('.audit-checklist').addEventListener('change', async () => {
  if (!growth.canWrite() || growth.saving) return;
  const values = updateProgress();
  for (const item of checklist) item.disabled = true;
  await growth.saveCollection('auditoriaChecklist', values, 'Auditoría UX y SEO', 'Checklist actualizado',
    `${values.length} de ${checklist.length} validados.`);
  renderChecklist();
});
window.addEventListener('growth-session-change', renderChecklist);
menu.addEventListener('click', () => showMenu(menu.getAttribute('aria-expanded') === 'false'));
sidebar.querySelector('nav').addEventListener('click', (event) => {
  if (event.target.closest('a')) showMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    showMenu(false);
    menu.focus();
  }
});
window.addEventListener('hashchange', updateNavigation);
document.querySelector('#audit-print').addEventListener('click', () => window.print());
updateNavigation();
renderChecklist();

const auditStrategy = window.SueloStrategy;
const auditTopics = document.querySelectorAll(
  '[id="3-plan-de-accion"] > .audit-subsection, [id="4-checklist-de-search-console"] > .audit-checklist'
);
for (const section of auditTopics) {
  const heading = section.querySelector('h3') ?? section.parentElement.querySelector('h2');
  section.dataset.strategy = 'audit:' + heading.id;
  section.dataset.strategyTitle = heading.textContent;
  section.insertAdjacentHTML('beforeend', `<div class="strategy-support">
    ${auditStrategy.brief(['priority','owner','next','considerations'])}${auditStrategy.button()}</div>`);
}
