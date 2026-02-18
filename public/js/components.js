// ===== UI COMPONENTS =====

function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = 'toast toast-' + type;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => { toast.remove(); }, 3500);
}

function showModal(title, contentHtml, onConfirm, confirmText = 'Guardar') {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <h2>${title}</h2>
      <div class="modal-content">${contentHtml}</div>
      <div class="modal-actions">
        <button class="btn btn-secondary" id="modal-cancel">Cancelar</button>
        <button class="btn btn-primary" id="modal-confirm">${confirmText}</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  overlay.querySelector('#modal-cancel').onclick = () => overlay.remove();
  overlay.querySelector('#modal-confirm').onclick = () => {
    if (onConfirm) onConfirm(overlay);
    overlay.remove();
  };
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove();
  });

  return overlay;
}

function renderNavbar(user, extra = '') {
  return `
    <nav class="navbar">
      <a href="/" data-link class="navbar-brand">
        <span class="material-icons-outlined">web</span>
        WebBuilder
      </a>
      <div class="navbar-actions">
        ${extra}
        ${user ? `
          <span style="font-size:14px;color:var(--gray-600)">${user.name}</span>
          <button class="btn btn-sm btn-secondary" onclick="App.logout()">Salir</button>
        ` : ''}
      </div>
    </nav>
  `;
}

// Renderizar secciones para el editor y vista pública
function renderSection(section, editable = false) {
  const cfg = section.config || {};
  let html = '';

  switch (section.type) {
    case 'hero':
      const bgStyle = cfg.backgroundImage ? `background-image:url('${cfg.backgroundImage}');background-size:cover;background-position:center;` : '';
      html = `
        <div class="section-hero ${cfg.backgroundImage ? 'has-bg' : ''}" style="${bgStyle}">
          ${cfg.overlay && cfg.backgroundImage ? '<div class="overlay"></div>' : ''}
          <div class="content">
            <h1>${escapeHtml(cfg.title || 'Título Principal')}</h1>
            <p>${escapeHtml(cfg.subtitle || 'Subtítulo de tu negocio')}</p>
            ${cfg.buttonText ? `<a class="btn" href="${escapeHtml(cfg.buttonLink || '#')}">${escapeHtml(cfg.buttonText)}</a>` : ''}
          </div>
        </div>`;
      break;

    case 'text':
      html = `
        <div class="section-text" style="text-align:${cfg.align || 'left'}">
          ${cfg.title ? `<h2>${escapeHtml(cfg.title)}</h2>` : ''}
          <div class="text-content">${cfg.content || 'Escribe tu contenido aquí...'}</div>
        </div>`;
      break;

    case 'image-text':
      html = `
        <div class="section-image-text ${cfg.reverse ? 'reverse' : ''}">
          <div class="img-side">
            ${cfg.image ? `<img src="${cfg.image}" alt="">` : '<div class="img-placeholder"><span class="material-icons-outlined" style="font-size:48px;color:var(--gray-400)">image</span></div>'}
          </div>
          <div class="text-side">
            <h2>${escapeHtml(cfg.title || 'Título')}</h2>
            <p>${escapeHtml(cfg.text || 'Describe tu negocio aquí...')}</p>
          </div>
        </div>`;
      break;

    case 'features':
      const features = cfg.features || [
        { icon: 'star', title: 'Característica 1', desc: 'Descripción' },
        { icon: 'thumb_up', title: 'Característica 2', desc: 'Descripción' },
        { icon: 'bolt', title: 'Característica 3', desc: 'Descripción' },
      ];
      html = `
        <div class="section-features">
          ${cfg.title ? `<h2>${escapeHtml(cfg.title)}</h2>` : ''}
          <div class="features-grid">
            ${features.map(f => `
              <div class="feature-item">
                <span class="material-icons-outlined">${f.icon || 'star'}</span>
                <h3>${escapeHtml(f.title)}</h3>
                <p>${escapeHtml(f.desc)}</p>
              </div>
            `).join('')}
          </div>
        </div>`;
      break;

    case 'gallery':
      const images = cfg.images || [];
      html = `
        <div class="section-gallery">
          ${cfg.title ? `<h2>${escapeHtml(cfg.title)}</h2>` : ''}
          <div class="gallery-grid">
            ${images.length > 0
              ? images.map(img => `<img src="${img}" alt="">`).join('')
              : '<div class="empty-state"><span class="material-icons-outlined">photo_library</span><p>Agrega imágenes a la galería</p></div>'}
          </div>
        </div>`;
      break;

    case 'contact':
      html = `
        <div class="section-contact">
          <h2>${escapeHtml(cfg.title || 'Contáctanos')}</h2>
          <p>${escapeHtml(cfg.subtitle || '¿Tienes preguntas? Escríbenos')}</p>
          <div class="contact-info">
            ${cfg.phone ? `<div class="contact-item"><span class="material-icons-outlined">phone</span>${escapeHtml(cfg.phone)}</div>` : ''}
            ${cfg.email ? `<div class="contact-item"><span class="material-icons-outlined">email</span>${escapeHtml(cfg.email)}</div>` : ''}
            ${cfg.address ? `<div class="contact-item"><span class="material-icons-outlined">location_on</span>${escapeHtml(cfg.address)}</div>` : ''}
            ${cfg.whatsapp ? `<div class="contact-item"><span class="material-icons-outlined">chat</span>WhatsApp: ${escapeHtml(cfg.whatsapp)}</div>` : ''}
          </div>
        </div>`;
      break;

    case 'catalog':
      html = `
        <div class="section-catalog">
          <h2>${escapeHtml(cfg.title || 'Nuestros Productos')}</h2>
          <div class="catalog-grid" id="catalog-section-grid">
            <div class="empty-state"><p>Los productos del catálogo aparecerán aquí</p></div>
          </div>
        </div>`;
      break;

    case 'map':
      html = `
        <div class="section-map">
          ${cfg.embedUrl
            ? `<iframe src="${cfg.embedUrl}" allowfullscreen loading="lazy"></iframe>`
            : '<div class="empty-state" style="padding:60px"><span class="material-icons-outlined">map</span><p>Agrega un enlace de Google Maps</p></div>'}
        </div>`;
      break;

    case 'footer':
      html = `
        <div class="section-footer">
          <p>${escapeHtml(cfg.text || '© 2024 Tu Negocio. Todos los derechos reservados.')}</p>
        </div>`;
      break;

    default:
      html = `<div class="section-text"><p>Sección desconocida: ${section.type}</p></div>`;
  }

  if (editable) {
    return `
      <div class="section-block" data-section-id="${section.id}" data-section-type="${section.type}">
        <div class="section-drag-handle">
          <span class="material-icons-outlined">drag_indicator</span>
        </div>
        <div class="section-actions">
          <button class="btn-icon" onclick="Editor.editSection(${section.id})" title="Editar">
            <span class="material-icons-outlined" style="font-size:16px">edit</span>
          </button>
          <button class="btn-icon" onclick="Editor.moveSection(${section.id}, -1)" title="Subir">
            <span class="material-icons-outlined" style="font-size:16px">arrow_upward</span>
          </button>
          <button class="btn-icon" onclick="Editor.moveSection(${section.id}, 1)" title="Bajar">
            <span class="material-icons-outlined" style="font-size:16px">arrow_downward</span>
          </button>
          <button class="btn-icon" onclick="Editor.deleteSection(${section.id})" title="Eliminar" style="color:var(--danger)">
            <span class="material-icons-outlined" style="font-size:16px">delete</span>
          </button>
        </div>
        ${html}
      </div>`;
  }
  return html;
}

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
