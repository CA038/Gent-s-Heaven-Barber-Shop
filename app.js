const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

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

// Gallery filters
$$('[data-filter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const filter = btn.dataset.filter;
    $$('[data-filter]').forEach((other) => {
      const active = other === btn;
      other.classList.toggle('active', active);
      other.setAttribute('aria-pressed', String(active));
    });
    $$('[data-category]').forEach((item) => {
      item.hidden = filter !== 'all' && item.dataset.category !== filter;
    });
  });
});

// Digital loyalty card (#tarjeta)
const STORAGE_KEY = 'gh_card_v1';

function buildCardCode(phone) {
  let hash = 0;
  for (let i = 0; i < phone.length; i += 1) {
    hash = (hash * 31 + phone.charCodeAt(i)) % 100000;
  }
  return `GH-${String(hash).padStart(5, '0')}`;
}

function renderSavedCard(card) {
  const mine = $('#mine');
  if (!mine || !card) return;

  const waText = encodeURIComponent(
    `Hola Gent's Heaven Barber Shop, esta es mi tarjeta digital:\nNombre: ${card.name}\nCódigo: ${card.code}\nTeléfono: +${card.phone}`
  );

  mine.style.display = 'block';
  mine.innerHTML = `
    <div class="digital-card">
      <div class="digital-card-top">
        <div>
          <p class="eyebrow">Tu tarjeta digital</p>
          <h3 style="font-size:24px;margin-top:4px">${escapeHtml(card.name)}</h3>
        </div>
        <strong class="disp" style="font-size:28px;color:var(--g)">${card.points} pts</strong>
      </div>
      <span class="digital-card-code">${escapeHtml(card.code)}</span>
      <p class="xs mu" style="margin:12px 0 14px">Muestra este código al barbero en tu visita para sumar puntos.</p>
      <a class="btn wa sm full" href="https://wa.me/50496414007?text=${waText}" target="_blank" rel="noopener">
        Enviar tarjeta por WhatsApp
      </a>
    </div>
    <p class="xs mu" style="margin:0 0 8px">¿Es otra persona? Crea una nueva abajo.</p>
  `;
}

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    renderSavedCard(JSON.parse(saved));
  }
} catch {
  // Ignore storage access errors
}

const regForm = $('#reg');
if (regForm) {
  regForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#n').value.trim();
    const digits = $('#ph').value.replace(/\D/g, '');
    const fullPhone = $('#cc').value + digits;
    const msg = $('#m');

    msg.className = 'msg bad';
    if (name.length < 2) {
      msg.textContent = 'Escribe tu nombre.';
      $('#n').focus();
      return;
    }
    if (digits.length < 7) {
      msg.textContent = 'Escribe tu número de WhatsApp.';
      $('#ph').focus();
      return;
    }

    const card = {
      name,
      phone: fullPhone,
      birthday: $('#bd').value || null,
      code: buildCardCode(fullPhone),
      points: 0,
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(card));
    } catch {
      // Ignore storage access errors
    }

    renderSavedCard(card);
    msg.className = 'msg ok';
    msg.textContent = `¡Listo! Tu tarjeta ${card.code} está activa.`;
    showToast('Tarjeta creada con éxito');
  });
}
