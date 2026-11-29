const status = document.querySelector('#growth-sync-status');
const access = document.querySelector('#growth-sync-access');
const dialog = document.querySelector('#growth-login');
const store = window.SueloGrowthStore;
const form = dialog.querySelector('form');
const feedback = dialog.querySelector('[role="alert"]');

const setStatus = (message) => { status.textContent = message; };

function showSession(mode, message, snapshot) {
  store.useSession(mode, snapshot, save);
  setStatus(message);
  access.textContent = mode === 'cloud' ? 'Cerrar sesión' : 'Iniciar sesión';
  access.hidden = false;
  access.disabled = false;
  window.dispatchEvent(new Event('growth-session-change'));
}

async function connect() {
  try {
    const response = await crmRequest('/api/growth/state');
    if (response.status === 401) {
      showSession('local', 'Modo local');
    } else if (response.status === 403) {
      showSession('unavailable', 'Sin acceso al Panel de Growth');
    } else if (!response.ok) {
      showSession('unavailable', 'Supabase no disponible');
    } else {
      showSession('cloud', 'Sincronizado con Supabase', await response.json());
    }
  } catch {
    showSession('unavailable', 'Supabase no disponible');
  }
}

function showSaveError(message) {
  setStatus(message);
  const editor = document.querySelector('#dialog[open] .dialog-form');
  if (!editor) return;
  let error = editor.querySelector('[data-growth-save-error]');
  if (!error) {
    error = document.createElement('p');
    error.className = 'notice';
    error.dataset.growthSaveError = '';
    error.setAttribute('role', 'alert');
    editor.querySelector('.dialog-actions').before(error);
  }
  error.textContent = message;
}

async function save(key, value, revision, detail) {
  access.disabled = true;
  setStatus('Guardando en Supabase…');
  try {
    const response = await crmRequest('/api/growth/documents/' + key, { value, revision, detail });
    if (response.ok) {
      const result = await response.json();
      setStatus('Sincronizado con Supabase');
      return result;
    }
    if (response.status === 413 || response.status === 422) {
      showSaveError('Supabase rechazó el cambio. Revisa los datos ingresados.');
    } else {
      store.disableWrites();
      showSaveError(response.status === 409
        ? 'La versión compartida cambió. Recarga la página antes de volver a editar.'
        : 'No se confirmó el guardado. Recarga la página para restaurar la conexión.');
    }
    throw new Error('growth_save_failed');
  } catch (error) {
    if (error?.message !== 'growth_save_failed') {
      store.disableWrites();
      showSaveError('No se confirmó el guardado. Recarga la página para consultar el estado.');
    }
    throw error;
  } finally {
    access.disabled = false;
  }
}

let crmRequest;
if (store.mode === 'loading') {
  setStatus('Conectando con Supabase…');
  try {
    ({ crmRequest } = await import('./crm-pilot/pilot-api.mjs'));
    await connect();
  } catch {
    showSession('unavailable', 'Supabase no disponible');
    access.hidden = true;
  }

  access.onclick = async () => {
    if (store.saving) return;
    if (store.mode === 'cloud' || store.mode === 'stale') {
      access.disabled = true;
      await crmRequest('/api/logout', {});
      showSession('local', 'Modo local');
      return;
    }
    feedback.textContent = '';
    dialog.showModal();
  };

  form.onsubmit = async (event) => {
    event.preventDefault();
    const submit = event.submitter;
    if (submit.value === 'cancel') {
      dialog.close();
      return;
    }
    submit.disabled = true;
    feedback.textContent = '';
    const fields = new FormData(form);
    try {
      const response = await crmRequest('/api/login', { email: fields.get('email'), token: fields.get('password') });
      if (!response.ok) {
        feedback.textContent = response.status === 403 ? 'La cuenta no tiene acceso al panel.'
          : response.status === 429 ? 'Espera un momento antes de reintentar.'
            : 'No se pudo iniciar sesión. Revisa el correo y la contraseña.';
        return;
      }
      await connect();
      dialog.close();
    } catch {
      feedback.textContent = 'Supabase no está disponible. Intenta de nuevo.';
    } finally {
      form.elements.password.value = '';
      submit.disabled = false;
    }
  };

  window.addEventListener('pageshow', (event) => {
    if (event.persisted) location.reload();
  });
}
