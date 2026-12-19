import { getMyProfile, roleHome, signOut } from '../../js/auth.js';

const estado = document.getElementById('estado');
const { user, profile } = await getMyProfile();

function addLogout() {
  const logout = document.getElementById('logout');
  if (!logout) return;
  logout.addEventListener('click', async () => {
    await signOut();
    window.location.href = '/app/login.html';
  });
}

if (!user) {
  window.location.href = '/app/login.html';
} else if (!profile) {
  estado.innerHTML = 'No se encontró perfil. Si es tu primer ingreso, un admin debe activarte. <button id="logout" class="app-btn light" style="margin-left:.5rem;">Salir</button>';
  addLogout();
} else if (!profile.active) {
  estado.innerHTML = `Tu cuenta (${profile.email || user.email || ''}) está inactiva. <button id="logout" class="app-btn light" style="margin-left:.5rem;">Salir</button>`;
  addLogout();
} else {
  window.location.href = roleHome(profile.role);
}
