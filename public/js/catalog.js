// ===== CATALOG MANAGER =====
const CatalogManager = {
  siteId: null,
  categories: [],
  products: [],
  activeTab: 'products',

  async load(siteId) {
    this.siteId = siteId;
    try {
      const [catRes, prodRes] = await Promise.all([
        API.getCategories(siteId),
        API.getProducts(siteId)
      ]);
      this.categories = catRes.categories;
      this.products = prodRes.products;
      this.render();
    } catch (err) {
      showToast(err.message, 'error');
      Router.navigate('/');
    }
  },

  render() {
    const app = document.getElementById('app');
    app.innerHTML = `
      ${renderNavbar(App.user, `
        <a href="/site/${this.siteId}" data-link class="btn btn-sm btn-secondary">
          <span class="material-icons-outlined" style="font-size:16px">arrow_back</span> Volver al editor
        </a>
      `)}
      <div class="catalog-manager">
        <h2>Catálogo de Productos</h2>
        <div class="catalog-tabs">
          <button class="catalog-tab ${this.activeTab === 'products' ? 'active' : ''}" onclick="CatalogManager.switchTab('products')">
            Productos (${this.products.length})
          </button>
          <button class="catalog-tab ${this.activeTab === 'categories' ? 'active' : ''}" onclick="CatalogManager.switchTab('categories')">
            Categorías (${this.categories.length})
          </button>
        </div>
        <div id="catalog-content"></div>
      </div>
    `;
    this.renderContent();
  },

  switchTab(tab) {
    this.activeTab = tab;
    document.querySelectorAll('.catalog-tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`.catalog-tab:${tab === 'products' ? 'first-child' : 'last-child'}`).classList.add('active');
    this.renderContent();
  },

  renderContent() {
    const el = document.getElementById('catalog-content');
    if (!el) return;

    if (this.activeTab === 'products') {
      el.innerHTML = `
        <div style="margin-bottom:16px">
          <button class="btn btn-primary" onclick="CatalogManager.addProduct()">
            <span class="material-icons-outlined" style="font-size:16px">add</span> Nuevo Producto
          </button>
        </div>
        ${this.products.length === 0 ? `
          <div class="empty-state">
            <span class="material-icons-outlined">inventory_2</span>
            <h3>Sin productos</h3>
            <p>Agrega tu primer producto al catálogo</p>
          </div>
        ` : `
          <div class="products-list">
            ${this.products.map(p => `
              <div class="product-manage-card">
                <div class="img-wrap">
                  ${p.image_url ? `<img src="${p.image_url}" alt="${escapeHtml(p.name)}">` : `
                    <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center">
                      <span class="material-icons-outlined" style="font-size:48px;color:var(--gray-400)">image</span>
                    </div>
                  `}
                </div>
                <div class="info">
                  <h4>${escapeHtml(p.name)}</h4>
                  <p style="font-size:12px;color:var(--gray-500);margin-bottom:4px">${escapeHtml(p.description).substring(0, 60)}</p>
                  <div class="price">${p.currency} ${Number(p.price).toFixed(2)}</div>
                  <span style="font-size:11px;color:${p.available ? 'var(--success)' : 'var(--danger)'}">${p.available ? 'Disponible' : 'No disponible'}</span>
                  <div class="actions">
                    <button class="btn btn-sm btn-secondary" onclick="CatalogManager.editProduct(${p.id})">Editar</button>
                    <button class="btn btn-sm btn-danger" onclick="CatalogManager.deleteProduct(${p.id})">Eliminar</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      `;
    } else {
      el.innerHTML = `
        <div style="margin-bottom:16px">
          <button class="btn btn-primary" onclick="CatalogManager.addCategory()">
            <span class="material-icons-outlined" style="font-size:16px">add</span> Nueva Categoría
          </button>
        </div>
        ${this.categories.length === 0 ? `
          <div class="empty-state">
            <span class="material-icons-outlined">category</span>
            <h3>Sin categorías</h3>
            <p>Crea categorías para organizar tus productos</p>
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:8px;max-width:500px">
            ${this.categories.map(c => `
              <div class="card" style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px">
                <span style="font-weight:500">${escapeHtml(c.name)}</span>
                <div style="display:flex;gap:8px">
                  <button class="btn btn-sm btn-secondary" onclick="CatalogManager.editCategory(${c.id}, '${escapeHtml(c.name)}')">Editar</button>
                  <button class="btn btn-sm btn-danger" onclick="CatalogManager.deleteCategory(${c.id})">Eliminar</button>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      `;
    }
  },

  // === PRODUCTOS ===
  addProduct() {
    this.showProductForm(null);
  },

  editProduct(id) {
    const product = this.products.find(p => p.id === id);
    if (product) this.showProductForm(product);
  },

  showProductForm(product) {
    const isEdit = !!product;
    const p = product || {};

    const formHtml = `
      <div class="form-group"><label>Nombre *</label><input class="form-control" id="prod-name" value="${escapeHtml(p.name || '')}"></div>
      <div class="form-group"><label>Descripción</label><textarea class="form-control" id="prod-desc" rows="3">${escapeHtml(p.description || '')}</textarea></div>
      <div style="display:flex;gap:12px">
        <div class="form-group" style="flex:1"><label>Precio</label><input class="form-control" id="prod-price" type="number" step="0.01" value="${p.price || 0}"></div>
        <div class="form-group" style="width:100px"><label>Moneda</label>
          <select class="form-control" id="prod-currency">
            <option value="USD" ${p.currency === 'USD' ? 'selected' : ''}>USD</option>
            <option value="EUR" ${p.currency === 'EUR' ? 'selected' : ''}>EUR</option>
            <option value="MXN" ${p.currency === 'MXN' ? 'selected' : ''}>MXN</option>
            <option value="COP" ${p.currency === 'COP' ? 'selected' : ''}>COP</option>
            <option value="ARS" ${p.currency === 'ARS' ? 'selected' : ''}>ARS</option>
            <option value="CLP" ${p.currency === 'CLP' ? 'selected' : ''}>CLP</option>
            <option value="PEN" ${p.currency === 'PEN' ? 'selected' : ''}>PEN</option>
          </select>
        </div>
      </div>
      <div class="form-group"><label>Categoría</label>
        <select class="form-control" id="prod-category">
          <option value="">Sin categoría</option>
          ${this.categories.map(c => `<option value="${c.id}" ${p.category_id == c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Imagen principal</label>
        <div style="display:flex;gap:8px;align-items:center">
          <input class="form-control" id="prod-image" value="${escapeHtml(p.image_url || '')}" readonly>
          <button class="btn btn-sm btn-secondary" onclick="CatalogManager.pickProductImage('prod-image')">Elegir</button>
        </div>
        ${p.image_url ? `<img src="${p.image_url}" style="margin-top:8px;max-height:100px;border-radius:4px">` : ''}
      </div>
      <div class="form-group"><label>Galería de imágenes</label>
        <div id="prod-gallery" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">
          ${(p.gallery || []).map(img => `
            <div style="position:relative;width:60px;height:60px;">
              <img src="${img}" style="width:100%;height:100%;object-fit:cover;border-radius:4px">
              <button onclick="this.parentElement.remove()" style="position:absolute;top:-4px;right:-4px;background:var(--danger);color:white;border:none;border-radius:50%;width:18px;height:18px;cursor:pointer;font-size:10px">×</button>
              <input type="hidden" class="prod-gallery-url" value="${img}">
            </div>
          `).join('')}
        </div>
        <button class="btn btn-sm btn-secondary" onclick="CatalogManager.pickGalleryImage()">+ Agregar imagen</button>
      </div>
      <div class="form-group"><label><input type="checkbox" id="prod-available" ${p.available !== 0 ? 'checked' : ''}> Disponible</label></div>
    `;

    showModal(isEdit ? 'Editar Producto' : 'Nuevo Producto', formHtml, async (overlay) => {
      const name = overlay.querySelector('#prod-name').value;
      if (!name) return showToast('El nombre es requerido', 'error');

      const gallery = [];
      overlay.querySelectorAll('.prod-gallery-url').forEach(el => gallery.push(el.value));

      const data = {
        name,
        description: overlay.querySelector('#prod-desc').value,
        price: parseFloat(overlay.querySelector('#prod-price').value) || 0,
        currency: overlay.querySelector('#prod-currency').value,
        category_id: overlay.querySelector('#prod-category').value || null,
        image_url: overlay.querySelector('#prod-image').value,
        gallery,
        available: overlay.querySelector('#prod-available').checked ? 1 : 0,
      };

      try {
        if (isEdit) {
          await API.updateProduct(this.siteId, product.id, data);
        } else {
          await API.createProduct(this.siteId, data);
        }
        const res = await API.getProducts(this.siteId);
        this.products = res.products;
        this.renderContent();
        showToast(isEdit ? 'Producto actualizado' : 'Producto creado', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  },

  async deleteProduct(id) {
    if (!confirm('¿Eliminar este producto?')) return;
    try {
      await API.deleteProduct(this.siteId, id);
      this.products = this.products.filter(p => p.id !== id);
      this.renderContent();
      showToast('Producto eliminado', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  // === CATEGORÍAS ===
  addCategory() {
    const formHtml = `
      <div class="form-group"><label>Nombre de la categoría</label><input class="form-control" id="cat-name"></div>
    `;
    showModal('Nueva Categoría', formHtml, async (overlay) => {
      const name = overlay.querySelector('#cat-name').value;
      if (!name) return showToast('El nombre es requerido', 'error');
      try {
        await API.createCategory(this.siteId, { name });
        const res = await API.getCategories(this.siteId);
        this.categories = res.categories;
        this.renderContent();
        showToast('Categoría creada', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  },

  editCategory(id, currentName) {
    const formHtml = `
      <div class="form-group"><label>Nombre de la categoría</label><input class="form-control" id="cat-name" value="${escapeHtml(currentName)}"></div>
    `;
    showModal('Editar Categoría', formHtml, async (overlay) => {
      const name = overlay.querySelector('#cat-name').value;
      if (!name) return;
      try {
        await API.updateCategory(this.siteId, id, { name });
        const res = await API.getCategories(this.siteId);
        this.categories = res.categories;
        this.renderContent();
        showToast('Categoría actualizada', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  },

  async deleteCategory(id) {
    if (!confirm('¿Eliminar esta categoría?')) return;
    try {
      await API.deleteCategory(this.siteId, id);
      this.categories = this.categories.filter(c => c.id !== id);
      this.renderContent();
      showToast('Categoría eliminada', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  // === IMAGE PICKER (reutilizar el del Editor) ===
  async pickProductImage(targetId) {
    const media = await Editor.loadMediaList.call({ siteId: this.siteId });
    Editor.showMediaPicker.call({ siteId: this.siteId, handleUpload: Editor.handleUpload.bind({ siteId: this.siteId }) }, media, (url) => {
      const input = document.getElementById(targetId);
      if (input) input.value = url;
    });
  },

  async pickGalleryImage() {
    const media = await Editor.loadMediaList.call({ siteId: this.siteId });
    Editor.showMediaPicker.call({ siteId: this.siteId, handleUpload: Editor.handleUpload.bind({ siteId: this.siteId }) }, media, (url) => {
      const container = document.getElementById('prod-gallery');
      if (!container) return;
      const div = document.createElement('div');
      div.style.cssText = 'position:relative;width:60px;height:60px;';
      div.innerHTML = `
        <img src="${url}" style="width:100%;height:100%;object-fit:cover;border-radius:4px">
        <button onclick="this.parentElement.remove()" style="position:absolute;top:-4px;right:-4px;background:var(--danger);color:white;border:none;border-radius:50%;width:18px;height:18px;cursor:pointer;font-size:10px">×</button>
        <input type="hidden" class="prod-gallery-url" value="${url}">
      `;
      container.appendChild(div);
    });
  },
};
