import { isSupabaseConfigured } from '../../js/supabase-browser.js';
import { getSession, signInWithGoogle, getMyProfile, roleHome } from '../../js/auth.js';

const estado = document.getElementById('estado');
const btn = document.getElementById('btnGoogle');

async function init() {
  if (!isSupabaseConfigured()) {
    estado.className = 'app-error';
    estado.textContent = 'Supabase no está configurado. Completá SUPABASE_URL y SUPABASE_ANON_KEY en js/config.js.';
    btn.disabled = true;
    return;
  }

  const { user } = await getSession();
  if (!user) {
    estado.className = 'app-notice';
    estado.textContent = 'Iniciá sesión con tu cuenta de Google.';
    return;
  }

  const { profile } = await getMyProfile();
  if (profile?.active) {
    window.location.href = roleHome(profile.role);
    return;
  }

  estado.className = 'app-notice';
  estado.textContent = 'Sesión iniciada. Tu cuenta todavía no está activa o no tiene rol asignado. Pedile a un administrador que te habilite.';
}

btn.addEventListener('click', async () => {
  btn.disabled = true;
  btn.textContent = 'Redirigiendo...';
  try {
    await signInWithGoogle();
  } catch (e) {
    estado.className = 'app-error';
    estado.textContent = e.message || 'No se pudo iniciar sesión con Google.';
    btn.disabled = false;
    btn.textContent = 'Continuar con Google';
  }
});

init();
