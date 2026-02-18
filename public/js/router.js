// ===== SIMPLE SPA ROUTER =====
const Router = {
  routes: [],
  currentRoute: null,

  add(path, handler) {
    this.routes.push({ path, handler });
  },

  navigate(path) {
    window.history.pushState({}, '', path);
    this.resolve();
  },

  resolve() {
    const path = window.location.pathname;
    for (const route of this.routes) {
      const match = this.matchRoute(route.path, path);
      if (match) {
        this.currentRoute = route;
        route.handler(match.params);
        return;
      }
    }
    // 404
    document.getElementById('app').innerHTML = `
      <div class="empty-state" style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;">
        <span class="material-icons-outlined">error_outline</span>
        <h3>Página no encontrada</h3>
        <p><a href="/" onclick="event.preventDefault();Router.navigate('/');">Volver al inicio</a></p>
      </div>
    `;
  },

  matchRoute(template, path) {
    const tParts = template.split('/').filter(Boolean);
    const pParts = path.split('/').filter(Boolean);
    if (tParts.length !== pParts.length) return null;

    const params = {};
    for (let i = 0; i < tParts.length; i++) {
      if (tParts[i].startsWith(':')) {
        params[tParts[i].slice(1)] = pParts[i];
      } else if (tParts[i] !== pParts[i]) {
        return null;
      }
    }
    return { params };
  },

  init() {
    window.addEventListener('popstate', () => this.resolve());
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[data-link]');
      if (link) {
        e.preventDefault();
        this.navigate(link.getAttribute('href'));
      }
    });
    this.resolve();
  }
};
