// ===== PUBLIC SITE PREVIEW =====
const Preview = {
  site: null,
  pages: [],

  async loadSite(slug) {
    try {
      const res = await API.getPublicSite(slug);
      this.site = res.site;
      this.pages = res.pages;

      // Cargar página de inicio
      const home = this.pages.find(p => p.is_home) || this.pages[0];
      if (home) {
        await this.loadPage(slug, home.slug);
      }
    } catch (err) {
      document.getElementById('app').innerHTML = `
        <div class="empty-state" style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center">
          <span class="material-icons-outlined">error_outline</span>
          <h3>Sitio no encontrado</h3>
          <p>El sitio que buscas no existe o no está publicado</p>
          <a href="/" data-link class="btn btn-primary" style="margin-top:16px">Ir al inicio</a>
        </div>
      `;
    }
  },

  async loadPage(slug, pageSlug) {
    try {
      const res = await API.getPublicPage(slug, pageSlug);
      this.site = res.site;
      this.renderPublicPage(res.site, res.page, res.pages);

      // Si hay sección catálogo, cargar productos
      if (res.page.sections.some(s => s.type === 'catalog')) {
        this.loadCatalogProducts(slug);
      }
    } catch (err) {
      showToast('Error al cargar la página', 'error');
    }
  },

  renderPublicPage(site, page, pages) {
    const app = document.getElementById('app');
    const primaryColor = site.primary_color || '#3B82F6';
    const secondaryColor = site.secondary_color || '#1E40AF';

    app.innerHTML = `
      <style>
        :root {
          --primary: ${primaryColor};
          --primary-dark: ${secondaryColor};
          --secondary: ${secondaryColor};
        }
      </style>
      <nav class="navbar" style="background:${primaryColor}">
        <a href="/view/${site.slug}" class="navbar-brand" style="color:white" onclick="event.preventDefault();Preview.loadPage('${site.slug}','${pages.find(p=>p.is_home)?.slug || 'inicio'}')">
          ${site.logo_url ? `<img src="${site.logo_url}" alt="" style="height:32px">` : ''}
          ${escapeHtml(site.name)}
        </a>
        <div class="navbar-actions">
          ${pages.map(p => `
            <a href="/view/${site.slug}/${p.slug}" style="color:white;opacity:${page.slug === p.slug ? '1' : '0.8'};font-weight:${page.slug === p.slug ? '600' : '400'};font-size:14px;padding:4px 12px"
               onclick="event.preventDefault();Preview.loadPage('${site.slug}','${p.slug}')">
              ${escapeHtml(p.title)}
            </a>
          `).join('')}
        </div>
      </nav>
      <div id="public-content">
        ${page.sections.map(s => renderSection(s, false)).join('')}
      </div>
    `;
  },

  async loadCatalogProducts(slug) {
    try {
      const res = await API.getPublicCatalog(slug);
      const grid = document.getElementById('catalog-section-grid');
      if (!grid) return;

      if (res.products.length === 0) {
        grid.innerHTML = '<div class="empty-state"><p>No hay productos disponibles</p></div>';
        return;
      }

      grid.innerHTML = res.products.map(p => `
        <div class="product-card">
          ${p.image_url ? `<img src="${p.image_url}" alt="${escapeHtml(p.name)}">` : `
            <div style="height:180px;background:var(--gray-200);display:flex;align-items:center;justify-content:center">
              <span class="material-icons-outlined" style="font-size:48px;color:var(--gray-400)">image</span>
            </div>
          `}
          <div class="product-info">
            <h3>${escapeHtml(p.name)}</h3>
            ${p.description ? `<p style="font-size:13px;color:var(--gray-500);margin-bottom:4px">${escapeHtml(p.description).substring(0, 80)}</p>` : ''}
            <div class="price">${p.currency} ${Number(p.price).toFixed(2)}</div>
          </div>
        </div>
      `).join('');
    } catch (err) {
      console.error('Error loading catalog:', err);
    }
  },
};
