const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
const API_BASE =
  window.GH_API_URL ||
  (isLocal
    ? 'http://localhost:3001/api'
    : 'https://gent-s-heaven-barber-shop.onrender.com/api');
const STORAGE_CODE_KEY = 'gh_code';

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c]);

function showToast(text) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.remove('on'), 2800);
}

async function apiRequest(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Error al conectar con el servidor.');
  }
  return data;
}

// Mobile navigation
const menuBtn = $('#menu');
const nav = $('#nav');
if (menuBtn && nav) {
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });

  $$('#nav a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    });
  });
}

// Cortes filter (reusable after dynamic catalog load)
let activeFilter = 'all';

function applyCortesFilter(filter) {
  activeFilter = filter;
  $$('[data-filter]').forEach((btn) => {
    const active = btn.dataset.filter === filter;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  $$('[data-category]').forEach((item) => {
    item.hidden = filter !== 'all' && item.dataset.category !== filter;
  });
}

$$('[data-filter]').forEach((btn) => {
  btn.addEventListener('click', () => applyCortesFilter(btn.dataset.filter));
});

// Dynamic catalog from Google Sheets API (keeps static HTML as fallback)
async function loadCatalog() {
  try {
    const { servicios, cortes } = await apiRequest('/catalogo');

    if (Array.isArray(servicios) && servicios.length > 0) {
      const grid = $('#servicesGrid');
      if (grid) {
        grid.innerHTML = servicios
          .map(
            (s) => `
            <article class="card svc-card">
              <div class="svc-img">
                <img src="${escapeHtml(s.imagen_url)}" alt="${escapeHtml(s.titulo)}">
              </div>
              <div class="svc-body">
                <span class="svc-tag">✂ ${escapeHtml(s.numero)}</span>
                <h3>${escapeHtml(s.titulo)}</h3>
                <p class="mu sm">${escapeHtml(s.descripcion)}</p>
              </div>
            </article>`
          )
          .join('');
      }
    }

    if (Array.isArray(cortes) && cortes.length > 0) {
      const grid = $('#cortesGrid');
      if (grid) {
        grid.innerHTML = cortes
          .map(
            (c) => `
            <figure class="photo-card" data-category="${escapeHtml(c.categoria)}">
              <img src="${escapeHtml(c.imagen_url)}" alt="${escapeHtml(c.titulo)}">
              <figcaption><span>${escapeHtml(c.etiqueta)}</span><strong>${escapeHtml(c.titulo)}</strong></figcaption>
            </figure>`
          )
          .join('');
        applyCortesFilter(activeFilter);
      }
    }
  } catch {
    // Mantiene el catálogo estático con fotos si la API aún no está levantada
  }
}

function renderCard(card) {
  const mine = $('#mine');
  if (!mine || !card) return;

  const refUrl = `${location.origin}${location.pathname}?ref=${encodeURIComponent(card.codigo)}#tarjeta`;
  const waText = encodeURIComponent(
    `Hola Gent's Heaven Barber Shop, esta es mi tarjeta digital:\nNombre: ${card.nombre}\nCódigo: ${card.codigo}\nPuntos: ${card.puntos} pts`
  );

  mine.style.display = 'block';
  mine.innerHTML = `
    <div class="digital-card">
      <div class="digital-card-top">
        <div>
          <p class="eyebrow">Tu tarjeta digital</p>
          <h3 style="font-size:24px;margin-top:4px">${escapeHtml(card.nombre)}</h3>
        </div>
        <strong class="disp" style="font-size:28px;color:var(--g)">${Number(card.puntos || 0)} pts</strong>
      </div>
      <span class="digital-card-code">${escapeHtml(card.codigo)}</span>
      <p class="xs mu" style="margin:12px 0 14px">Muestra este código al barbero en tu visita para sumar puntos.</p>
      <div class="digital-card-actions">
        <a class="btn wa sm full" href="https://wa.me/50496414007?text=${waText}" target="_blank" rel="noopener">
          Enviar tarjeta por WhatsApp
        </a>
        <button class="btn o sm full" type="button" id="copyRefBtn">
          Invitar amigos (gana 100 pts)
        </button>
      </div>
    </div>
    <p class="xs mu" style="margin:0 0 8px">¿Es otra persona? Crea una nueva abajo.</p>
  `;

  const copyBtn = $('#copyRefBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(refUrl);
        showToast('Enlace de invitación copiado');
      } catch {
        showToast(`Tu código de referido: ${card.codigo}`);
      }
    });
  }
}

async function loadSavedCard(code) {
  try {
    const card = await apiRequest(`/tarjetas/${encodeURIComponent(code)}`);
    renderCard(card);
  } catch {
    // Si no se encuentra o no hay conexión, no bloquea el formulario
  }
}

const params = new URLSearchParams(location.search);
const refCode = (params.get('ref') || '').trim().toUpperCase();

if (refCode) {
  const banner = $('#refBanner');
  if (banner) {
    apiRequest(`/tarjetas/${encodeURIComponent(refCode)}`)
      .then((inviter) => {
        banner.hidden = false;
        banner.innerHTML = `🎁 <b>${escapeHtml(inviter.nombre)}</b> te invitó. Crea tu tarjeta y recibe <b>50 puntos</b> de bienvenida.`;
      })
      .catch(() => {
        banner.hidden = false;
        banner.innerHTML = `🎁 Te invitaron con el código <b>${escapeHtml(refCode)}</b>. Crea tu tarjeta para recibir <b>50 puntos</b> de bienvenida.`;
      });
  }
}

try {
  const savedCode = localStorage.getItem(STORAGE_CODE_KEY);
  if (savedCode) {
    loadSavedCard(savedCode);
  }
} catch {
  // Ignore storage errors
}

const regForm = $('#reg');
const submitBtn = $('#go');

if (regForm) {
  regForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nombre = $('#n').value.trim();
    const digits = $('#ph').value.replace(/\D/g, '');
    const telefono = $('#cc').value + digits;
    const cumpleanos = $('#bd').value || '';
    const msg = $('#m');

    msg.className = 'msg bad';
    if (nombre.length < 2) {
      msg.textContent = 'Escribe tu nombre.';
      $('#n').focus();
      return;
    }
    if (digits.length < 7) {
      msg.textContent = 'Escribe tu número de WhatsApp.';
      $('#ph').focus();
      return;
    }

    submitBtn.disabled = true;
    msg.className = 'msg';
    msg.textContent = 'Conectando con tu tarjeta…';

    try {
      const result = await apiRequest('/tarjetas', {
        method: 'POST',
        body: JSON.stringify({ nombre, telefono, cumpleanos, ref: refCode }),
      });

      try {
        localStorage.setItem(STORAGE_CODE_KEY, result.card.codigo);
      } catch {
        // Ignore storage errors
      }

      renderCard(result.card);
      msg.className = 'msg ok';
      msg.textContent = result.existing
        ? `¡Bienvenido de vuelta! Recuperamos tu tarjeta ${result.card.codigo}.`
        : `¡Listo! Tu tarjeta ${result.card.codigo} fue creada.`;
      showToast(result.existing ? 'Tarjeta recuperada' : 'Tarjeta creada con éxito');
    } catch (err) {
      msg.className = 'msg bad';
      msg.textContent = err.message || 'No se pudo conectar con la API.';
    } finally {
      submitBtn.disabled = false;
    }
  });
}

loadCatalog();
