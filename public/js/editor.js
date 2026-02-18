// ===== EDITOR VISUAL =====
const Editor = {
  siteId: null,
  site: null,
  pages: [],
  currentPage: null,
  sections: [],
  selectedSection: null,

  async load(siteId) {
    this.siteId = siteId;
    try {
      const [siteRes, pagesRes] = await Promise.all([
        API.getSite(siteId),
        API.getPages(siteId)
      ]);
      this.site = siteRes.site;
      this.pages = pagesRes.pages;

      // Cargar primera página (home)
      const homePage = this.pages.find(p => p.is_home) || this.pages[0];
      if (homePage) {
        await this.loadPage(homePage.id);
      }
      this.render();
    } catch (err) {
      showToast(err.message, 'error');
      Router.navigate('/');
    }
  },

  async loadPage(pageId) {
    const res = await API.getPage(this.siteId, pageId);
    this.currentPage = res.page;
    this.sections = res.page.sections || [];
    this.selectedSection = null;
    this.renderCanvas();
    this.renderSidebar();
  },

  render() {
    const app = document.getElementById('app');
    app.innerHTML = `
      ${renderNavbar(App.user, `
        <a href="/site/${this.siteId}/catalog" data-link class="btn btn-sm btn-secondary">
          <span class="material-icons-outlined" style="font-size:16px">inventory_2</span> Catálogo
        </a>
        <button class="btn btn-sm btn-success" onclick="Editor.togglePublish()">
          ${this.site.published ? 'Despublicar' : 'Publicar'}
        </button>
        ${this.site.published ? `<a href="/view/${this.site.slug}" target="_blank" class="btn btn-sm btn-outline">Ver sitio</a>` : ''}
      `)}
      <div class="editor-layout">
        <div class="editor-sidebar" id="editor-sidebar"></div>
        <div class="editor-main">
          <div class="editor-toolbar" id="editor-toolbar"></div>
          <div class="editor-canvas" id="editor-canvas"></div>
        </div>
        <div class="properties-panel" id="properties-panel" style="display:none"></div>
      </div>
    `;
    this.renderSidebar();
    this.renderToolbar();
    this.renderCanvas();
  },

  renderSidebar() {
    const el = document.getElementById('editor-sidebar');
    if (!el) return;
    el.innerHTML = `
      <h3>Páginas</h3>
      <ul class="sidebar-nav">
        ${this.pages.map(p => `
          <li class="${this.currentPage && this.currentPage.id === p.id ? 'active' : ''}"
              onclick="Editor.loadPage(${p.id})">
            <span class="material-icons-outlined">${p.is_home ? 'home' : 'description'}</span>
            <span>${escapeHtml(p.title)}</span>
          </li>
        `).join('')}
        <li onclick="Editor.addPage()" style="color:var(--primary)">
          <span class="material-icons-outlined">add</span>
          <span>Nueva página</span>
        </li>
      </ul>
      <h3>Configuración</h3>
      <ul class="sidebar-nav">
        <li onclick="Editor.editSiteSettings()">
          <span class="material-icons-outlined">settings</span>
          <span>Ajustes del sitio</span>
        </li>
        <li onclick="Editor.openMediaLibrary()">
          <span class="material-icons-outlined">photo_library</span>
          <span>Medios</span>
        </li>
      </ul>
    `;
  },

  renderToolbar() {
    const el = document.getElementById('editor-toolbar');
    if (!el) return;
    el.innerHTML = `
      <div class="tab-bar">
        ${this.pages.map(p => `
          <button class="tab ${this.currentPage && this.currentPage.id === p.id ? 'active' : ''}"
                  onclick="Editor.loadPage(${p.id})">
            ${escapeHtml(p.title)}
          </button>
        `).join('')}
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        ${this.currentPage && !this.currentPage.is_home ? `
          <button class="btn btn-sm btn-secondary" onclick="Editor.editPageTitle()">
            <span class="material-icons-outlined" style="font-size:14px">edit</span> Renombrar
          </button>
          <button class="btn btn-sm btn-danger" onclick="Editor.deletePage()">
            <span class="material-icons-outlined" style="font-size:14px">delete</span>
          </button>
        ` : ''}
      </div>
    `;
  },

  renderCanvas() {
    const el = document.getElementById('editor-canvas');
    if (!el) return;
    el.innerHTML = `
      <div class="editor-canvas-inner">
        ${this.sections.map(s => renderSection(s, true)).join('')}
        <div class="add-section-bar">
          <p style="color:var(--gray-400);font-size:14px;margin-bottom:8px">Agregar sección</p>
          <div class="section-types">
            <button class="section-type-btn" onclick="Editor.addSection('hero')">
              <span class="material-icons-outlined">view_carousel</span>
              <span>Hero</span>
            </button>
            <button class="section-type-btn" onclick="Editor.addSection('text')">
              <span class="material-icons-outlined">text_fields</span>
              <span>Texto</span>
            </button>
            <button class="section-type-btn" onclick="Editor.addSection('image-text')">
              <span class="material-icons-outlined">view_sidebar</span>
              <span>Imagen+Texto</span>
            </button>
            <button class="section-type-btn" onclick="Editor.addSection('features')">
              <span class="material-icons-outlined">auto_awesome</span>
              <span>Servicios</span>
            </button>
            <button class="section-type-btn" onclick="Editor.addSection('gallery')">
              <span class="material-icons-outlined">photo_library</span>
              <span>Galería</span>
            </button>
            <button class="section-type-btn" onclick="Editor.addSection('catalog')">
              <span class="material-icons-outlined">storefront</span>
              <span>Catálogo</span>
            </button>
            <button class="section-type-btn" onclick="Editor.addSection('contact')">
              <span class="material-icons-outlined">contact_mail</span>
              <span>Contacto</span>
            </button>
            <button class="section-type-btn" onclick="Editor.addSection('map')">
              <span class="material-icons-outlined">map</span>
              <span>Mapa</span>
            </button>
            <button class="section-type-btn" onclick="Editor.addSection('footer')">
              <span class="material-icons-outlined">footer</span>
              <span>Pie de página</span>
            </button>
          </div>
        </div>
      </div>
    `;

    // Click en secciones para seleccionar
    el.querySelectorAll('.section-block').forEach(block => {
      block.addEventListener('click', (e) => {
        if (e.target.closest('.section-actions')) return;
        el.querySelectorAll('.section-block').forEach(b => b.classList.remove('selected'));
        block.classList.add('selected');
        this.selectedSection = parseInt(block.dataset.sectionId);
      });
    });
  },

  // === CRUD SECCIONES ===
  async addSection(type) {
    const defaults = {
      hero: { title: 'Bienvenido', subtitle: 'Tu negocio en línea', buttonText: 'Ver más', buttonLink: '#', overlay: true },
      text: { title: '', content: 'Escribe tu contenido aquí...', align: 'left' },
      'image-text': { title: 'Sobre nosotros', text: 'Describe tu negocio...', image: '', reverse: false },
      features: { title: 'Nuestros Servicios', features: [
        { icon: 'star', title: 'Servicio 1', desc: 'Descripción del servicio' },
        { icon: 'thumb_up', title: 'Servicio 2', desc: 'Descripción del servicio' },
        { icon: 'bolt', title: 'Servicio 3', desc: 'Descripción del servicio' },
      ]},
      gallery: { title: 'Galería', images: [] },
      contact: { title: 'Contáctanos', subtitle: 'Estamos para ayudarte', phone: '', email: '', address: '', whatsapp: '' },
      catalog: { title: 'Nuestros Productos' },
      map: { embedUrl: '' },
      footer: { text: '© 2024 Mi Negocio. Todos los derechos reservados.' },
    };

    try {
      await API.addSection(this.siteId, this.currentPage.id, { type, config: defaults[type] || {} });
      await this.loadPage(this.currentPage.id);
      showToast('Sección agregada', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async deleteSection(sectionId) {
    if (!confirm('¿Eliminar esta sección?')) return;
    try {
      await API.deleteSection(this.siteId, sectionId);
      await this.loadPage(this.currentPage.id);
      showToast('Sección eliminada', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async moveSection(sectionId, direction) {
    const idx = this.sections.findIndex(s => s.id === sectionId);
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= this.sections.length) return;

    const order = this.sections.map(s => s.id);
    [order[idx], order[newIdx]] = [order[newIdx], order[idx]];

    try {
      await API.reorderSections(this.siteId, this.currentPage.id, order);
      await this.loadPage(this.currentPage.id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  editSection(sectionId) {
    const section = this.sections.find(s => s.id === sectionId);
    if (!section) return;

    const cfg = section.config || {};
    let formHtml = '';

    switch (section.type) {
      case 'hero':
        formHtml = `
          <div class="form-group"><label>Título</label><input class="form-control" id="sec-title" value="${escapeHtml(cfg.title || '')}"></div>
          <div class="form-group"><label>Subtítulo</label><input class="form-control" id="sec-subtitle" value="${escapeHtml(cfg.subtitle || '')}"></div>
          <div class="form-group"><label>Texto del botón</label><input class="form-control" id="sec-btn-text" value="${escapeHtml(cfg.buttonText || '')}"></div>
          <div class="form-group"><label>Enlace del botón</label><input class="form-control" id="sec-btn-link" value="${escapeHtml(cfg.buttonLink || '')}"></div>
          <div class="form-group"><label>Imagen de fondo</label>
            <div style="display:flex;gap:8px">
              <input class="form-control" id="sec-bg-img" value="${escapeHtml(cfg.backgroundImage || '')}" readonly>
              <button class="btn btn-sm btn-secondary" onclick="Editor.pickImage('sec-bg-img')">Elegir</button>
            </div>
          </div>
          <div class="form-group"><label><input type="checkbox" id="sec-overlay" ${cfg.overlay ? 'checked' : ''}> Overlay oscuro</label></div>
        `;
        break;

      case 'text':
        formHtml = `
          <div class="form-group"><label>Título (opcional)</label><input class="form-control" id="sec-title" value="${escapeHtml(cfg.title || '')}"></div>
          <div class="form-group"><label>Contenido</label><textarea class="form-control" id="sec-content" rows="6">${escapeHtml(cfg.content || '')}</textarea></div>
          <div class="form-group"><label>Alineación</label>
            <select class="form-control" id="sec-align">
              <option value="left" ${cfg.align === 'left' ? 'selected' : ''}>Izquierda</option>
              <option value="center" ${cfg.align === 'center' ? 'selected' : ''}>Centro</option>
              <option value="right" ${cfg.align === 'right' ? 'selected' : ''}>Derecha</option>
            </select>
          </div>
        `;
        break;

      case 'image-text':
        formHtml = `
          <div class="form-group"><label>Título</label><input class="form-control" id="sec-title" value="${escapeHtml(cfg.title || '')}"></div>
          <div class="form-group"><label>Texto</label><textarea class="form-control" id="sec-text" rows="4">${escapeHtml(cfg.text || '')}</textarea></div>
          <div class="form-group"><label>Imagen</label>
            <div style="display:flex;gap:8px">
              <input class="form-control" id="sec-image" value="${escapeHtml(cfg.image || '')}" readonly>
              <button class="btn btn-sm btn-secondary" onclick="Editor.pickImage('sec-image')">Elegir</button>
            </div>
          </div>
          <div class="form-group"><label><input type="checkbox" id="sec-reverse" ${cfg.reverse ? 'checked' : ''}> Imagen a la derecha</label></div>
        `;
        break;

      case 'features':
        const features = cfg.features || [];
        formHtml = `
          <div class="form-group"><label>Título</label><input class="form-control" id="sec-title" value="${escapeHtml(cfg.title || '')}"></div>
          <div id="features-list">
            ${features.map((f, i) => `
              <div style="border:1px solid var(--gray-200);border-radius:8px;padding:10px;margin-bottom:8px" data-feat-idx="${i}">
                <div class="form-group"><label>Icono (Material Icon)</label><input class="form-control feat-icon" value="${escapeHtml(f.icon)}"></div>
                <div class="form-group"><label>Título</label><input class="form-control feat-title" value="${escapeHtml(f.title)}"></div>
                <div class="form-group"><label>Descripción</label><input class="form-control feat-desc" value="${escapeHtml(f.desc)}"></div>
              </div>
            `).join('')}
          </div>
          <button class="btn btn-sm btn-secondary" onclick="Editor.addFeatureField()">+ Agregar servicio</button>
        `;
        break;

      case 'gallery':
        formHtml = `
          <div class="form-group"><label>Título</label><input class="form-control" id="sec-title" value="${escapeHtml(cfg.title || '')}"></div>
          <div class="form-group"><label>Imágenes</label>
            <div id="gallery-images" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">
              ${(cfg.images || []).map((img, i) => `
                <div style="position:relative;width:80px;height:80px;">
                  <img src="${img}" style="width:100%;height:100%;object-fit:cover;border-radius:4px">
                  <button onclick="this.parentElement.remove()" style="position:absolute;top:-4px;right:-4px;background:var(--danger);color:white;border:none;border-radius:50%;width:20px;height:20px;cursor:pointer;font-size:12px">×</button>
                  <input type="hidden" class="gallery-img-url" value="${img}">
                </div>
              `).join('')}
            </div>
            <button class="btn btn-sm btn-secondary" onclick="Editor.pickImageForGallery()">+ Agregar imágenes</button>
          </div>
        `;
        break;

      case 'contact':
        formHtml = `
          <div class="form-group"><label>Título</label><input class="form-control" id="sec-title" value="${escapeHtml(cfg.title || '')}"></div>
          <div class="form-group"><label>Subtítulo</label><input class="form-control" id="sec-subtitle" value="${escapeHtml(cfg.subtitle || '')}"></div>
          <div class="form-group"><label>Teléfono</label><input class="form-control" id="sec-phone" value="${escapeHtml(cfg.phone || '')}"></div>
          <div class="form-group"><label>Email</label><input class="form-control" id="sec-email" value="${escapeHtml(cfg.email || '')}"></div>
          <div class="form-group"><label>Dirección</label><input class="form-control" id="sec-address" value="${escapeHtml(cfg.address || '')}"></div>
          <div class="form-group"><label>WhatsApp</label><input class="form-control" id="sec-whatsapp" value="${escapeHtml(cfg.whatsapp || '')}"></div>
        `;
        break;

      case 'catalog':
        formHtml = `
          <div class="form-group"><label>Título</label><input class="form-control" id="sec-title" value="${escapeHtml(cfg.title || '')}"></div>
          <p style="font-size:13px;color:var(--gray-500)">Los productos se cargan automáticamente desde tu catálogo. <a href="/site/${this.siteId}/catalog" data-link>Gestionar catálogo</a></p>
        `;
        break;

      case 'map':
        formHtml = `
          <div class="form-group"><label>URL de Google Maps Embed</label>
            <input class="form-control" id="sec-embed" value="${escapeHtml(cfg.embedUrl || '')}" placeholder="https://www.google.com/maps/embed?...">
            <small style="color:var(--gray-500)">Ve a Google Maps > Compartir > Incorporar un mapa > copia la URL del src del iframe</small>
          </div>
        `;
        break;

      case 'footer':
        formHtml = `
          <div class="form-group"><label>Texto del pie de página</label><input class="form-control" id="sec-text" value="${escapeHtml(cfg.text || '')}"></div>
        `;
        break;
    }

    const overlay = showModal('Editar sección: ' + section.type, formHtml, async () => {
      let newConfig = {};

      switch (section.type) {
        case 'hero':
          newConfig = {
            title: overlay.querySelector('#sec-title').value,
            subtitle: overlay.querySelector('#sec-subtitle').value,
            buttonText: overlay.querySelector('#sec-btn-text').value,
            buttonLink: overlay.querySelector('#sec-btn-link').value,
            backgroundImage: overlay.querySelector('#sec-bg-img').value,
            overlay: overlay.querySelector('#sec-overlay').checked,
          };
          break;
        case 'text':
          newConfig = {
            title: overlay.querySelector('#sec-title').value,
            content: overlay.querySelector('#sec-content').value,
            align: overlay.querySelector('#sec-align').value,
          };
          break;
        case 'image-text':
          newConfig = {
            title: overlay.querySelector('#sec-title').value,
            text: overlay.querySelector('#sec-text').value,
            image: overlay.querySelector('#sec-image').value,
            reverse: overlay.querySelector('#sec-reverse').checked,
          };
          break;
        case 'features':
          const feats = [];
          overlay.querySelectorAll('[data-feat-idx]').forEach(el => {
            feats.push({
              icon: el.querySelector('.feat-icon').value,
              title: el.querySelector('.feat-title').value,
              desc: el.querySelector('.feat-desc').value,
            });
          });
          newConfig = { title: overlay.querySelector('#sec-title').value, features: feats };
          break;
        case 'gallery':
          const imgs = [];
          overlay.querySelectorAll('.gallery-img-url').forEach(el => imgs.push(el.value));
          newConfig = { title: overlay.querySelector('#sec-title').value, images: imgs };
          break;
        case 'contact':
          newConfig = {
            title: overlay.querySelector('#sec-title').value,
            subtitle: overlay.querySelector('#sec-subtitle').value,
            phone: overlay.querySelector('#sec-phone').value,
            email: overlay.querySelector('#sec-email').value,
            address: overlay.querySelector('#sec-address').value,
            whatsapp: overlay.querySelector('#sec-whatsapp').value,
          };
          break;
        case 'catalog':
          newConfig = { title: overlay.querySelector('#sec-title').value };
          break;
        case 'map':
          newConfig = { embedUrl: overlay.querySelector('#sec-embed').value };
          break;
        case 'footer':
          newConfig = { text: overlay.querySelector('#sec-text').value };
          break;
      }

      try {
        await API.updateSection(this.siteId, sectionId, { config: newConfig });
        await this.loadPage(this.currentPage.id);
        showToast('Sección actualizada', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  },

  addFeatureField() {
    const list = document.getElementById('features-list');
    if (!list) return;
    const idx = list.children.length;
    const div = document.createElement('div');
    div.setAttribute('data-feat-idx', idx);
    div.style.cssText = 'border:1px solid var(--gray-200);border-radius:8px;padding:10px;margin-bottom:8px';
    div.innerHTML = `
      <div class="form-group"><label>Icono</label><input class="form-control feat-icon" value="star"></div>
      <div class="form-group"><label>Título</label><input class="form-control feat-title" value=""></div>
      <div class="form-group"><label>Descripción</label><input class="form-control feat-desc" value=""></div>
    `;
    list.appendChild(div);
  },

  // === IMAGE PICKER ===
  async pickImage(targetInputId) {
    const media = await this.loadMediaList();
    this.showMediaPicker(media, (url) => {
      const input = document.getElementById(targetInputId);
      if (input) input.value = url;
    });
  },

  async pickImageForGallery() {
    const media = await this.loadMediaList();
    this.showMediaPicker(media, (url) => {
      const container = document.getElementById('gallery-images');
      if (!container) return;
      const div = document.createElement('div');
      div.style.cssText = 'position:relative;width:80px;height:80px;';
      div.innerHTML = `
        <img src="${url}" style="width:100%;height:100%;object-fit:cover;border-radius:4px">
        <button onclick="this.parentElement.remove()" style="position:absolute;top:-4px;right:-4px;background:var(--danger);color:white;border:none;border-radius:50%;width:20px;height:20px;cursor:pointer;font-size:12px">×</button>
        <input type="hidden" class="gallery-img-url" value="${url}">
      `;
      container.appendChild(div);
    });
  },

  async loadMediaList() {
    try {
      const res = await API.getMedia(this.siteId);
      return res.media || [];
    } catch {
      return [];
    }
  },

  showMediaPicker(media, onSelect) {
    const overlay = document.createElement('div');
    overlay.className = 'media-picker-overlay';
    overlay.innerHTML = `
      <div class="media-picker">
        <div class="media-picker-header">
          <h3>Seleccionar imagen</h3>
          <button class="btn btn-sm btn-secondary" id="close-media-picker">Cerrar</button>
        </div>
        <div class="media-picker-body">
          <div class="upload-zone" id="upload-zone">
            <span class="material-icons-outlined">cloud_upload</span>
            <p>Haz clic o arrastra para subir una imagen</p>
            <input type="file" id="media-file-input" accept="image/*" style="display:none" multiple>
          </div>
          <div class="media-grid" id="media-grid">
            ${media.map(m => `
              <div class="media-item" data-url="${m.url}">
                <img src="${m.url}" alt="${escapeHtml(m.original_name)}">
              </div>
            `).join('')}
            ${media.length === 0 ? '<p style="color:var(--gray-400);grid-column:1/-1;text-align:center">No hay imágenes. Sube una.</p>' : ''}
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.querySelector('#close-media-picker').onclick = () => overlay.remove();
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

    // Upload
    const zone = overlay.querySelector('#upload-zone');
    const input = overlay.querySelector('#media-file-input');
    zone.onclick = () => input.click();
    zone.ondragover = (e) => { e.preventDefault(); zone.style.borderColor = 'var(--primary)'; };
    zone.ondragleave = () => { zone.style.borderColor = ''; };
    zone.ondrop = async (e) => {
      e.preventDefault();
      zone.style.borderColor = '';
      const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
      if (files.length) await this.handleUpload(files, overlay, onSelect);
    };
    input.onchange = async () => {
      const files = Array.from(input.files);
      if (files.length) await this.handleUpload(files, overlay, onSelect);
    };

    // Select existing
    overlay.querySelectorAll('.media-item').forEach(item => {
      item.onclick = () => {
        onSelect(item.dataset.url);
        overlay.remove();
      };
    });
  },

  async handleUpload(files, overlay, onSelect) {
    try {
      if (files.length === 1) {
        const res = await API.uploadImage(this.siteId, files[0]);
        onSelect(res.url);
        overlay.remove();
        showToast('Imagen subida', 'success');
      } else {
        const res = await API.uploadMultiple(this.siteId, files);
        if (res.files && res.files.length > 0) {
          onSelect(res.files[0].url);
        }
        overlay.remove();
        showToast(`${res.files.length} imágenes subidas`, 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  // === PAGES ===
  addPage() {
    const formHtml = `
      <div class="form-group"><label>Nombre de la página</label><input class="form-control" id="page-title" placeholder="Ej: Servicios"></div>
      <div class="form-group"><label>Slug (URL)</label><input class="form-control" id="page-slug" placeholder="ej: servicios"></div>
    `;
    showModal('Nueva página', formHtml, async (overlay) => {
      const title = overlay.querySelector('#page-title').value;
      const slug = overlay.querySelector('#page-slug').value;
      if (!title || !slug) return showToast('Completa todos los campos', 'error');
      try {
        await API.createPage(this.siteId, { title, slug });
        const pagesRes = await API.getPages(this.siteId);
        this.pages = pagesRes.pages;
        this.renderSidebar();
        this.renderToolbar();
        showToast('Página creada', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  },

  editPageTitle() {
    if (!this.currentPage) return;
    const formHtml = `
      <div class="form-group"><label>Nombre de la página</label><input class="form-control" id="page-title" value="${escapeHtml(this.currentPage.title)}"></div>
    `;
    showModal('Renombrar página', formHtml, async (overlay) => {
      const title = overlay.querySelector('#page-title').value;
      if (!title) return;
      try {
        await API.updatePage(this.siteId, this.currentPage.id, { title });
        const pagesRes = await API.getPages(this.siteId);
        this.pages = pagesRes.pages;
        this.currentPage.title = title;
        this.renderSidebar();
        this.renderToolbar();
        showToast('Página renombrada', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  },

  async deletePage() {
    if (!this.currentPage || this.currentPage.is_home) return;
    if (!confirm('¿Eliminar esta página?')) return;
    try {
      await API.deletePage(this.siteId, this.currentPage.id);
      const pagesRes = await API.getPages(this.siteId);
      this.pages = pagesRes.pages;
      const home = this.pages.find(p => p.is_home) || this.pages[0];
      if (home) await this.loadPage(home.id);
      this.renderSidebar();
      this.renderToolbar();
      showToast('Página eliminada', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  // === SITE SETTINGS ===
  editSiteSettings() {
    const s = this.site;
    const formHtml = `
      <div class="form-group"><label>Nombre del sitio</label><input class="form-control" id="set-name" value="${escapeHtml(s.name)}"></div>
      <div class="form-group"><label>Descripción</label><textarea class="form-control" id="set-desc">${escapeHtml(s.description)}</textarea></div>
      <div class="form-group"><label>Color primario</label>
        <div class="color-picker-group">
          <input type="color" id="set-primary" value="${s.primary_color || '#3B82F6'}">
          <input class="form-control" id="set-primary-text" value="${s.primary_color || '#3B82F6'}" style="width:120px">
        </div>
      </div>
      <div class="form-group"><label>Color secundario</label>
        <div class="color-picker-group">
          <input type="color" id="set-secondary" value="${s.secondary_color || '#1E40AF'}">
          <input class="form-control" id="set-secondary-text" value="${s.secondary_color || '#1E40AF'}" style="width:120px">
        </div>
      </div>
    `;
    const overlay = showModal('Ajustes del sitio', formHtml, async () => {
      try {
        const res = await API.updateSite(this.siteId, {
          name: overlay.querySelector('#set-name').value,
          description: overlay.querySelector('#set-desc').value,
          primary_color: overlay.querySelector('#set-primary').value,
          secondary_color: overlay.querySelector('#set-secondary').value,
        });
        this.site = res.site;
        showToast('Ajustes guardados', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Sync color pickers
    const pc = overlay.querySelector('#set-primary');
    const pt = overlay.querySelector('#set-primary-text');
    pc.oninput = () => { pt.value = pc.value; };
    pt.oninput = () => { pc.value = pt.value; };
    const sc = overlay.querySelector('#set-secondary');
    const st = overlay.querySelector('#set-secondary-text');
    sc.oninput = () => { st.value = sc.value; };
    st.oninput = () => { sc.value = st.value; };
  },

  async togglePublish() {
    try {
      const res = await API.updateSite(this.siteId, { published: this.site.published ? 0 : 1 });
      this.site = res.site;
      this.render();
      showToast(this.site.published ? 'Sitio publicado' : 'Sitio despublicado', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  openMediaLibrary() {
    this.pickImage('__dummy__');
  },
};
