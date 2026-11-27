const sidebar = document.querySelector('#audit-sidebar');
const menu = document.querySelector('#audit-menu');
const navLinks = [...sidebar.querySelectorAll('nav a')];
const checklist = [...document.querySelectorAll('.audit-checklist input')];
const progress = document.querySelector('#checklist-progress');
const storageKey = 'suelo-audit-search-console-2026-11-26';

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

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved)) {
    for (const item of checklist) item.checked = saved.includes(item.value);
  }
} catch {
  // The checklist can still be used with storage disabled.
}

document.querySelector('.audit-checklist').addEventListener('change', () => {
  const values = updateProgress();
  try { localStorage.setItem(storageKey, JSON.stringify(values)); } catch {}
});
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
updateProgress();
