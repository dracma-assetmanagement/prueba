// ===== API CLIENT =====
const API = {
  token: localStorage.getItem('token') || '',

  setToken(token) {
    this.token = token;
    localStorage.setItem('token', token);
  },

  clearToken() {
    this.token = '';
    localStorage.removeItem('token');
  },

  async request(url, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (this.token) headers['Authorization'] = 'Bearer ' + this.token;

    // No Content-Type para FormData
    if (options.body instanceof FormData) {
      delete headers['Content-Type'];
    }

    const res = await fetch(url, {
      ...options,
      headers,
      body: options.body instanceof FormData ? options.body : (options.body ? JSON.stringify(options.body) : undefined),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Error del servidor');
    }
    return data;
  },

  // Auth
  register(email, password, name) {
    return this.request('/api/auth/register', { method: 'POST', body: { email, password, name } });
  },
  login(email, password) {
    return this.request('/api/auth/login', { method: 'POST', body: { email, password } });
  },
  logout() {
    return this.request('/api/auth/logout', { method: 'POST' });
  },
  getMe() {
    return this.request('/api/auth/me');
  },

  // Sites
  getSites() {
    return this.request('/api/sites');
  },
  createSite(data) {
    return this.request('/api/sites', { method: 'POST', body: data });
  },
  getSite(id) {
    return this.request('/api/sites/' + id);
  },
  updateSite(id, data) {
    return this.request('/api/sites/' + id, { method: 'PUT', body: data });
  },
  deleteSite(id) {
    return this.request('/api/sites/' + id, { method: 'DELETE' });
  },

  // Pages
  getPages(siteId) {
    return this.request('/api/sites/' + siteId + '/pages');
  },
  createPage(siteId, data) {
    return this.request('/api/sites/' + siteId + '/pages', { method: 'POST', body: data });
  },
  getPage(siteId, pageId) {
    return this.request('/api/sites/' + siteId + '/pages/' + pageId);
  },
  updatePage(siteId, pageId, data) {
    return this.request('/api/sites/' + siteId + '/pages/' + pageId, { method: 'PUT', body: data });
  },
  deletePage(siteId, pageId) {
    return this.request('/api/sites/' + siteId + '/pages/' + pageId, { method: 'DELETE' });
  },

  // Sections
  addSection(siteId, pageId, data) {
    return this.request('/api/sites/' + siteId + '/pages/' + pageId + '/sections', { method: 'POST', body: data });
  },
  updateSection(siteId, sectionId, data) {
    return this.request('/api/sites/' + siteId + '/sections/' + sectionId, { method: 'PUT', body: data });
  },
  deleteSection(siteId, sectionId) {
    return this.request('/api/sites/' + siteId + '/sections/' + sectionId, { method: 'DELETE' });
  },
  reorderSections(siteId, pageId, order) {
    return this.request('/api/sites/' + siteId + '/pages/' + pageId + '/sections/reorder', { method: 'PUT', body: { order } });
  },

  // Catalog
  getCategories(siteId) {
    return this.request('/api/sites/' + siteId + '/categories');
  },
  createCategory(siteId, data) {
    return this.request('/api/sites/' + siteId + '/categories', { method: 'POST', body: data });
  },
  updateCategory(siteId, catId, data) {
    return this.request('/api/sites/' + siteId + '/categories/' + catId, { method: 'PUT', body: data });
  },
  deleteCategory(siteId, catId) {
    return this.request('/api/sites/' + siteId + '/categories/' + catId, { method: 'DELETE' });
  },
  getProducts(siteId, categoryId) {
    const q = categoryId ? '?category_id=' + categoryId : '';
    return this.request('/api/sites/' + siteId + '/products' + q);
  },
  createProduct(siteId, data) {
    return this.request('/api/sites/' + siteId + '/products', { method: 'POST', body: data });
  },
  updateProduct(siteId, prodId, data) {
    return this.request('/api/sites/' + siteId + '/products/' + prodId, { method: 'PUT', body: data });
  },
  deleteProduct(siteId, prodId) {
    return this.request('/api/sites/' + siteId + '/products/' + prodId, { method: 'DELETE' });
  },

  // Upload
  uploadImage(siteId, file) {
    const formData = new FormData();
    formData.append('image', file);
    return this.request('/api/sites/' + siteId + '/upload', { method: 'POST', body: formData });
  },
  uploadMultiple(siteId, files) {
    const formData = new FormData();
    files.forEach(f => formData.append('images', f));
    return this.request('/api/sites/' + siteId + '/upload-multiple', { method: 'POST', body: formData });
  },
  getMedia(siteId) {
    return this.request('/api/sites/' + siteId + '/media');
  },
  deleteMedia(siteId, mediaId) {
    return this.request('/api/sites/' + siteId + '/media/' + mediaId, { method: 'DELETE' });
  },

  // Public
  getPublicSite(slug) {
    return this.request('/api/public/' + slug);
  },
  getPublicPage(slug, pageSlug) {
    return this.request('/api/public/' + slug + '/' + pageSlug);
  },
  getPublicCatalog(slug) {
    return this.request('/api/public/' + slug + '/catalog/products');
  },
};
