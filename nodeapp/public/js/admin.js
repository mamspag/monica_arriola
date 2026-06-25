// State variables
let links = [];

// DOM Elements
const loginSection = document.getElementById('login-section');
const dashboardSection = document.getElementById('dashboard-section');
const loginForm = document.getElementById('login-form');
const loginSubmitBtn = document.getElementById('login-submit-btn');
const logoutBtn = document.getElementById('logout-btn');
const shortenForm = document.getElementById('shorten-form');
const linksTbody = document.getElementById('links-tbody');
const toastContainer = document.getElementById('toast-container');

// Stats Elements
const statTotalLinks = document.getElementById('stat-total-links');
const statTotalClicks = document.getElementById('stat-total-clicks');
const statPopularLink = document.getElementById('stat-popular-link');

// Run on page load
document.addEventListener('DOMContentLoaded', checkAuth);

// 1. Toast Notification Helper
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span>${message}</span>
    <button onclick="this.parentElement.remove()" style="background:transparent;border:none;color:inherit;cursor:pointer;font-weight:bold;margin-left:1rem;">&times;</button>
  `;
  toastContainer.appendChild(toast);
  
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(20px)';
    toast.style.transition = 'all 0.5s ease';
    setTimeout(() => toast.remove(), 500);
  }, 4000);
}

// 2. Check Auth Status
async function checkAuth() {
  try {
    const res = await fetch('/api/auth/verify');
    if (res.ok) {
      showDashboard();
    } else {
      showLogin();
    }
  } catch (error) {
    showLogin();
  }
}

function showLogin() {
  loginSection.classList.remove('hidden');
  dashboardSection.classList.add('hidden');
}

function showDashboard() {
  loginSection.classList.add('hidden');
  dashboardSection.classList.remove('hidden');
  loadDashboardData();
}

// 3. Login Action
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  
  // Disable button to show action loading
  loginSubmitBtn.disabled = true;
  loginSubmitBtn.innerHTML = `<span>Ingresando...</span> <div class="spinner" style="width:14px;height:14px;border-width:2px;margin-left:5px;"></div>`;
  
  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    
    const data = await res.json();
    
    if (res.ok) {
      showToast('¡Inicio de sesión exitoso!', 'success');
      showDashboard();
      loginForm.reset();
    } else {
      showToast(data.error || 'Credenciales inválidas.', 'error');
    }
  } catch (error) {
    showToast('Error al conectar con el servidor.', 'error');
  } finally {
    loginSubmitBtn.disabled = false;
    loginSubmitBtn.innerHTML = `
      <span>Ingresar</span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
        <polyline points="10 17 15 12 10 7" />
        <line x1="15" x2="3" y1="12" y2="12" />
      </svg>
    `;
  }
});

// 4. Logout Action
logoutBtn.addEventListener('click', async () => {
  try {
    await fetch('/api/logout', { method: 'POST' });
    showToast('Sesión cerrada.', 'success');
    showLogin();
  } catch (error) {
    showToast('Error al cerrar sesión.', 'error');
  }
});

// 5. Shorten Form Submission
shortenForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const longUrl = document.getElementById('long-url').value.trim();
  const customCode = document.getElementById('custom-code').value.trim();
  
  try {
    const res = await fetch('/api/links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ longUrl, customCode })
    });
    
    const data = await res.json();
    
    if (res.ok) {
      showToast('¡Enlace acortado creado con éxito!', 'success');
      shortenForm.reset();
      loadDashboardData();
    } else {
      showToast(data.error || 'Error al crear el enlace.', 'error');
    }
  } catch (error) {
    showToast('Error en la solicitud.', 'error');
  }
});

// 6. Fetch Links & Stats
async function loadDashboardData() {
  try {
    const res = await fetch('/api/links');
    if (!res.ok) {
      if (res.status === 401) {
        showLogin();
        return;
      }
      throw new Error('No se pudieron obtener los enlaces.');
    }
    
    links = await res.json();
    renderLinksTable();
    calculateStats();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// 7. Calculate and Render Stats
function calculateStats() {
  const totalLinks = links.length;
  const totalClicks = links.reduce((sum, link) => sum + link.clicks, 0);
  
  let popularLinkCode = 'Ninguno';
  let maxClicks = -1;
  
  links.forEach(link => {
    if (link.clicks > maxClicks && link.clicks > 0) {
      maxClicks = link.clicks;
      popularLinkCode = `/${link.code}`;
    }
  });

  statTotalLinks.textContent = totalLinks;
  statTotalClicks.textContent = totalClicks;
  statPopularLink.textContent = popularLinkCode + (maxClicks > 0 ? ` (${maxClicks} clics)` : '');
}

// 8. Render Table
function renderLinksTable() {
  if (links.length === 0) {
    linksTbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; color: var(--color-text-muted); padding: 3rem 0;">
          No tienes enlaces acortados creados todavía. ¡Crea uno a la izquierda!
        </td>
      </tr>
    `;
    return;
  }
  
  const origin = window.location.origin;
  
  linksTbody.innerHTML = links.map(link => {
    const shortUrl = `${origin}/${link.code}`;
    const dateFormatted = new Date(link.createdAt).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
    
    return `
      <tr>
        <td>
          <a href="${shortUrl}" target="_blank" class="short-url-link">${link.code}</a>
        </td>
        <td class="url-cell" title="${link.longUrl}">
          ${escapeHTML(link.longUrl)}
        </td>
        <td>
          <span class="clicks-badge">${link.clicks}</span>
        </td>
        <td style="color: var(--color-text-muted);">
          ${dateFormatted}
        </td>
        <td style="text-align: right; white-space: nowrap;">
          <button class="copy-btn" onclick="copyToClipboard('${shortUrl}', this)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </svg>
            <span>Copiar</span>
          </button>
          <button class="btn-danger" style="margin-left: 0.5rem;" onclick="deleteLink('${link.code}')">
            Eliminar
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// 9. Delete Link
async function deleteLink(code) {
  if (!confirm(`¿Estás seguro de que deseas eliminar el enlace corto /${code}?`)) {
    return;
  }
  
  try {
    const res = await fetch(`/api/links/${code}`, {
      method: 'DELETE'
    });
    
    const data = await res.json();
    
    if (res.ok) {
      showToast('Enlace eliminado correctamente.', 'success');
      loadDashboardData();
    } else {
      showToast(data.error || 'Error al eliminar el enlace.', 'error');
    }
  } catch (error) {
    showToast('Error al realizar la solicitud.', 'error');
  }
}

// 10. Copy Clipboard Helper
function copyToClipboard(text, btnElement) {
  navigator.clipboard.writeText(text).then(() => {
    showToast('¡Enlace copiado al portapapeles!', 'success');
    
    const btnText = btnElement.querySelector('span');
    const originalText = btnText.textContent;
    btnText.textContent = 'Copiado';
    btnElement.style.background = 'var(--color-success)';
    btnElement.style.borderColor = 'var(--color-success)';
    btnElement.style.color = '#fff';
    
    setTimeout(() => {
      btnText.textContent = originalText;
      btnElement.style.background = '';
      btnElement.style.borderColor = '';
      btnElement.style.color = '';
    }, 1500);
  }).catch(err => {
    showToast('No se pudo copiar automáticamente.', 'error');
  });
}

// Safe HTML strings helper
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}
