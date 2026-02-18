// ===== APP PRINCIPAL =====
const App = {
  user: null,

  async init() {
    // Rutas
    Router.add('/', () => this.checkAuth(() => this.showDashboard()));
    Router.add('/login', () => this.showLogin());
    Router.add('/register', () => this.showRegister());
    Router.add('/site/:id', (params) => this.checkAuth(() => Editor.load(params.id)));
    Router.add('/site/:id/catalog', (params) => this.checkAuth(() => CatalogManager.load(params.id)));
    Router.add('/view/:slug', (params) => Preview.loadSite(params.slug));
    Router.add('/view/:slug/:page', (params) => Preview.loadPage(params.slug, params.page));

    Router.init();
  },

  async checkAuth(callback) {
    if (this.user) {
      callback();
      return;
    }
    if (!API.token) {
      Router.navigate('/login');
      return;
    }
    try {
      const res = await API.getMe();
      this.user = res.user;
      callback();
    } catch {
      API.clearToken();
      Router.navigate('/login');
    }
  },

  // === LOGIN ===
  showLogin() {
    document.getElementById('app').innerHTML = `
      <div class="auth-container">
        <div class="auth-card">
          <div style="text-align:center;margin-bottom:24px">
            <span class="material-icons-outlined" style="font-size:48px;color:var(--primary)">web</span>
          </div>
          <h1>Iniciar Sesión</h1>
          <p class="subtitle">Accede a tu cuenta para administrar tus sitios web</p>
          <form id="login-form">
            <div class="form-group">
              <label>Email</label>
              <input class="form-control" type="email" id="login-email" required placeholder="tu@email.com">
            </div>
            <div class="form-group">
              <label>Contraseña</label>
              <input class="form-control" type="password" id="login-password" required placeholder="Tu contraseña">
            </div>
            <button class="btn btn-primary btn-lg" type="submit">Iniciar Sesión</button>
          </form>
          <div class="auth-footer">
            ¿No tienes cuenta? <a href="/register" data-link>Regístrate gratis</a>
          </div>
        </div>
      </div>
    `;

    document.getElementById('login-form').onsubmit = async (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;
      try {
        const res = await API.login(email, password);
        API.setToken(res.token);
        this.user = res.user;
        Router.navigate('/');
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  },

  // === REGISTER ===
  showRegister() {
    document.getElementById('app').innerHTML = `
      <div class="auth-container">
        <div class="auth-card">
          <div style="text-align:center;margin-bottom:24px">
            <span class="material-icons-outlined" style="font-size:48px;color:var(--primary)">web</span>
          </div>
          <h1>Crear Cuenta</h1>
          <p class="subtitle">Crea tu cuenta y empieza a construir tu sitio web</p>
          <form id="register-form">
            <div class="form-group">
              <label>Nombre</label>
              <input class="form-control" type="text" id="reg-name" required placeholder="Tu nombre">
            </div>
            <div class="form-group">
              <label>Email</label>
              <input class="form-control" type="email" id="reg-email" required placeholder="tu@email.com">
            </div>
            <div class="form-group">
              <label>Contraseña</label>
              <input class="form-control" type="password" id="reg-password" required placeholder="Mínimo 6 caracteres" minlength="6">
            </div>
            <button class="btn btn-primary btn-lg" type="submit">Crear Cuenta</button>
          </form>
          <div class="auth-footer">
            ¿Ya tienes cuenta? <a href="/login" data-link>Inicia sesión</a>
          </div>
        </div>
      </div>
    `;

    document.getElementById('register-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('reg-name').value;
      const email = document.getElementById('reg-email').value;
      const password = document.getElementById('reg-password').value;
      try {
        const res = await API.register(email, password, name);
        API.setToken(res.token);
        this.user = res.user;
        Router.navigate('/');
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  },

  // === DASHBOARD ===
  async showDashboard() {
    const app = document.getElementById('app');
    app.innerHTML = `
      ${renderNavbar(this.user)}
      <div class="dashboard">
        <h2>Mis Sitios Web</h2>
        <div class="sites-grid" id="sites-grid">
          <div class="loading-page"><div class="spinner"></div></div>
        </div>
      </div>
    `;

    try {
      const res = await API.getSites();
      const grid = document.getElementById('sites-grid');
      grid.innerHTML = `
        <div class="card new-site-card" onclick="App.createSite()">
          <div class="content">
            <span class="material-icons-outlined">add_circle_outline</span>
            <p>Crear nuevo sitio</p>
          </div>
        </div>
        ${res.sites.map(site => `
          <div class="card site-card" onclick="Router.navigate('/site/${site.id}')">
            <div class="site-preview" style="background:linear-gradient(135deg, ${site.primary_color || '#3B82F6'}, ${site.secondary_color || '#1E40AF'})">
              ${site.logo_url ? `<img src="${site.logo_url}" style="max-height:60px" alt="">` : escapeHtml(site.name).charAt(0)}
            </div>
            <div class="card-body">
              <h3>${escapeHtml(site.name)}</h3>
              <p>${escapeHtml(site.description) || 'Sin descripción'}</p>
              <div class="site-meta">
                <span class="status-badge ${site.published ? 'status-published' : 'status-draft'}">
                  ${site.published ? 'Publicado' : 'Borrador'}
                </span>
                <button class="btn btn-sm btn-danger" onclick="event.stopPropagation();App.deleteSite(${site.id})" title="Eliminar">
                  <span class="material-icons-outlined" style="font-size:14px">delete</span>
                </button>
              </div>
            </div>
          </div>
        `).join('')}
      `;
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  createSite() {
    const formHtml = `
      <div class="form-group">
        <label>Nombre de tu negocio *</label>
        <input class="form-control" id="new-site-name" placeholder="Ej: Panadería San José">
      </div>
      <div class="form-group">
        <label>URL del sitio *</label>
        <div style="display:flex;align-items:center;gap:8px">
          <span style="color:var(--gray-500);font-size:13px">/view/</span>
          <input class="form-control" id="new-site-slug" placeholder="panaderia-san-jose">
        </div>
      </div>
      <div class="form-group">
        <label>Descripción</label>
        <textarea class="form-control" id="new-site-desc" placeholder="¿De qué trata tu negocio?"></textarea>
      </div>
    `;

    const overlay = showModal('Crear Nuevo Sitio', formHtml, async () => {
      const name = overlay.querySelector('#new-site-name').value;
      const slug = overlay.querySelector('#new-site-slug').value;
      const description = overlay.querySelector('#new-site-desc').value;

      if (!name || !slug) {
        showToast('Nombre y URL son requeridos', 'error');
        return;
      }

      try {
        const res = await API.createSite({ name, slug, description });
        Router.navigate('/site/' + res.site.id);
        showToast('Sitio creado exitosamente', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    }, 'Crear Sitio');

    // Auto-generar slug
    const nameInput = overlay.querySelector('#new-site-name');
    const slugInput = overlay.querySelector('#new-site-slug');
    nameInput.oninput = () => {
      slugInput.value = nameInput.value.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    };
  },

  async deleteSite(id) {
    if (!confirm('¿Seguro que deseas eliminar este sitio? Esta acción no se puede deshacer.')) return;
    try {
      await API.deleteSite(id);
      this.showDashboard();
      showToast('Sitio eliminado', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async logout() {
    try { await API.logout(); } catch {}
    API.clearToken();
    this.user = null;
    Router.navigate('/login');
  },
};

// Iniciar la app
document.addEventListener('DOMContentLoaded', () => App.init());
