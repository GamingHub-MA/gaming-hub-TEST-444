// GAMING HUB MA - Core Application Logic

// Persistent Products State Loader
let storedProducts = null;
try {
  storedProducts = JSON.parse(localStorage.getItem('ghm_products'));
} catch (e) {
  console.error("Error loading products from localStorage", e);
}

// Application State & Fake Orders Sanitizer
const FAKE_ORDER_IDS = ['GHM-2026-8921', 'GHM-2026-8922', 'GHM-2026-9861', 'GHM-2026-6130'];
let sanitizedOrders = [];
try {
  const rawOrders = JSON.parse(localStorage.getItem('ghm_orders')) || [];
  sanitizedOrders = rawOrders.filter(o => o && !FAKE_ORDER_IDS.includes(o.orderId));
  localStorage.setItem('ghm_orders', JSON.stringify(sanitizedOrders));
} catch (e) {
  sanitizedOrders = [];
}

let appState = {
  products: (storedProducts && Array.isArray(storedProducts) && storedProducts.length > 0) ? storedProducts : [...PRODUCTS_DATA],
  orders: sanitizedOrders,
  cart: JSON.parse(localStorage.getItem('ghm_cart')) || [],
  wishlist: JSON.parse(localStorage.getItem('ghm_wishlist')) || [],
  currentLang: localStorage.getItem('ghm_lang') || 'EN',
  activeCategoryFilter: 'ALL',
  activeBrandFilters: [],
  priceMaxFilter: 50000,
  offersOnlyFilter: false,
  stockFilterOnly: false,
  currentSort: 'featured',
  appliedCoupon: null,
  activeView: 'home',
  activeProductModalId: null
};

function saveProductsState() {
  localStorage.setItem('ghm_products', JSON.stringify(appState.products));
}

// Admin Authentication Guard
function checkAdminAuth() {
  const session = JSON.parse(localStorage.getItem('gh_user_session'));
  return session && session.email === 'gaming.hub.ma@gmail.com' && session.role === 'admin';
}

function updateAdminVisibility() {
  const isAdmin = checkAdminAuth();
  const adminHeaderBtn = document.getElementById('admin-header-btn');
  const adminMobileBtn = document.getElementById('admin-mobile-btn');
  const customizerBox = document.getElementById('admin-customizer-box');

  if (adminHeaderBtn) adminHeaderBtn.style.display = isAdmin ? 'inline-flex' : 'none';
  if (adminMobileBtn) adminMobileBtn.style.display = isAdmin ? 'block' : 'none';
  if (customizerBox) customizerBox.style.display = isAdmin ? 'block' : 'none';

  const viewAdmin = document.getElementById('view-admin');
  if (viewAdmin && !isAdmin && appState.activeView === 'admin') {
    viewAdmin.style.display = 'none';
    appState.activeView = 'home';
    const viewHome = document.getElementById('view-home');
    if (viewHome) viewHome.style.display = 'block';
  }
}

// User Session & Authentication Management
function getUserSession() {
  try {
    return JSON.parse(localStorage.getItem('gh_user_session'));
  } catch (e) {
    return null;
  }
}

function updateAuthHeader() {
  const session = getUserSession();
  const userBtn = document.getElementById('header-user-btn');

  if (userBtn) {
    if (session) {
      const providerIcon = session.authProvider === 'google' ? 'fa-brands fa-google' : session.authProvider === 'facebook' ? 'fa-brands fa-facebook' : 'fa-solid fa-user-check';
      // Feature 1: Display ONLY the 1st letter of user's name (e.g. H for HOUSNI)
      const firstLetter = (session.name || 'U').trim().charAt(0).toUpperCase();
      
      const newBtnHtml = `
        <button id="header-user-btn" onclick="showView('account'); switchAccountTab('profile');" class="icon-btn logged-in" title="My Account (${session.name})" style="background: rgba(0, 240, 255, 0.12); border: 1px solid var(--neon-blue); padding: 0.35rem 0.8rem; border-radius: 20px; color: #fff; font-size: 0.85rem; font-weight: 600; display: inline-flex; align-items: center; gap: 0.4rem; cursor: pointer;">
          <i class="${providerIcon}" style="color: var(--neon-blue);"></i>
          <span style="font-weight: 800; font-size: 0.95rem; text-transform: uppercase;">${firstLetter}</span>
        </button>
      `;
      userBtn.outerHTML = newBtnHtml;
    } else {
      userBtn.outerHTML = `
        <button id="header-user-btn" onclick="showView('account'); switchAccountTab('profile');" class="icon-btn" title="My Account (حسابي)">
          <i class="fa-solid fa-user"></i>
        </button>
      `;
    }
  }
}

function renderUserProfile() {
  const session = getUserSession();
  const nameInput = document.getElementById('profile-name-input');
  const emailInput = document.getElementById('profile-email-input');
  const passInput = document.getElementById('profile-password-input');
  const providerBadge = document.getElementById('profile-provider-badge');
  const roleBadge = document.getElementById('profile-role-badge');

  if (!nameInput || !emailInput) return;

  if (session) {
    nameInput.value = session.name || '';
    emailInput.value = session.email || '';
    if (passInput) passInput.value = session.password || '';

    if (providerBadge) {
      let icon = 'fa-solid fa-key';
      let name = 'Email & Password';
      if (session.authProvider === 'google') {
        icon = 'fa-brands fa-google';
        name = 'Google OAuth';
      } else if (session.authProvider === 'facebook') {
        icon = 'fa-brands fa-facebook';
        name = 'Facebook OAuth';
      }
      providerBadge.innerHTML = `<i class="${icon}"></i> ${name}`;
    }

    if (roleBadge) {
      if (session.role === 'admin' || session.email === 'gaming.hub.ma@gmail.com') {
        roleBadge.innerHTML = `<i class="fa-solid fa-crown" style="color: var(--neon-orange);"></i> Administrator`;
        roleBadge.style.color = 'var(--neon-orange)';
      } else {
        roleBadge.innerHTML = `<i class="fa-solid fa-user-shield" style="color: #22c55e;"></i> Customer Account`;
        roleBadge.style.color = '#22c55e';
      }
    }
  } else {
    nameInput.value = '';
    emailInput.value = '';
    if (passInput) passInput.value = '';
    if (providerBadge) providerBadge.innerHTML = `<i class="fa-solid fa-user-slash"></i> Not Logged In`;
    if (roleBadge) roleBadge.innerHTML = `<i class="fa-solid fa-ghost"></i> Guest`;
  }
}

function toggleProfilePasswordVisibility() {
  const input = document.getElementById('profile-password-input');
  const icon = document.getElementById('profile-pass-toggle-icon');
  if (input && icon) {
    if (input.type === 'password') {
      input.type = 'text';
      icon.className = 'fa-solid fa-eye-slash';
    } else {
      input.type = 'password';
      icon.className = 'fa-solid fa-eye';
    }
  }
}

function saveUserProfile(e) {
  e.preventDefault();
  const session = getUserSession() || {};
  const nameVal = document.getElementById('profile-name-input').value.trim();
  const emailVal = document.getElementById('profile-email-input').value.trim();
  const passVal = document.getElementById('profile-password-input') ? document.getElementById('profile-password-input').value : '';

  if (!nameVal || !emailVal) return;

  session.name = nameVal;
  session.email = emailVal;
  if (passVal) session.password = passVal;

  if (emailVal.toLowerCase() === 'gaming.hub.ma@gmail.com') {
    session.role = 'admin';
  }

  localStorage.setItem('gh_user_session', JSON.stringify(session));
  updateAuthHeader();
  renderUserProfile();
  updateAdminVisibility();

  showToast('Profile & Password saved successfully!', 'fa-circle-check');
}

function handleUserLogout() {
  if (confirm('Are you sure you want to log out of your account?')) {
    localStorage.removeItem('gh_user_session');
    updateAuthHeader();
    updateAdminVisibility();
    renderUserProfile();
    showToast('Logged out of account', 'fa-right-from-bracket');
    setTimeout(() => {
      showView('home');
    }, 400);
  }
}

// Initialize Application on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  loadSavedTheme();
  initMoroccanCitiesDropdown();
  initCategoriesSidebar();
  initBrandsSidebar();
  updatePriceSliderRange();
  setLanguage(appState.currentLang);
  renderAllViews();
  startCountdownTimer();
  updateBadgeCounts();
  updateAdminVisibility();
  updateAuthHeader();
  renderUserProfile();
  checkAndShowWelcomeModal();
  checkAndShowAnnouncementNotification();

  // Initialize Real-time Cloud Sync with Firebase Firestore Database
  if (typeof listenToFirestoreOrders === 'function') {
    listenToFirestoreOrders((cloudOrders) => {
      if (Array.isArray(cloudOrders) && cloudOrders.length > 0) {
        const merged = [...cloudOrders];
        appState.orders.forEach(localOrd => {
          if (!merged.some(c => c.orderId === localOrd.orderId)) {
            merged.push(localOrd);
          }
        });
        appState.orders = merged;
        localStorage.setItem('ghm_orders', JSON.stringify(appState.orders));
        renderAdminDashboard();
      }
    });
  }

  // Close search dropdown on outside click
  document.addEventListener('click', (e) => {
    const searchWrap = document.querySelector('.header-search');
    const dropdown = document.getElementById('search-autocomplete');
    if (dropdown && searchWrap && !searchWrap.contains(e.target)) {
      dropdown.classList.remove('active');
    }
  });
});

// Navigation & View Router
function showView(viewId) {
  if (viewId === 'admin' && !checkAdminAuth()) {
    showToast('هاد الصفحة خاصة غير بالإدارة (Admin Access Only)', 'fa-triangle-exclamation');
    viewId = 'home';
  }

  appState.activeView = viewId;
  const sections = document.querySelectorAll('.view-section');
  sections.forEach(sec => {
    sec.style.display = 'none';
  });

  const targetSec = document.getElementById(`view-${viewId}`);
  if (targetSec) {
    targetSec.style.display = 'block';
  }

  // Update Nav links
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('onclick') && link.getAttribute('onclick').includes(`'${viewId}'`)) {
      link.classList.add('active');
    }
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Refresh view contents
  if (viewId === 'shop') renderShopCatalog();
  if (viewId === 'cart-checkout') renderCheckoutView();
  if (viewId === 'account') { renderWishlist(); renderUserProfile(); }
  if (viewId === 'admin') renderAdminDashboard();

  updateAdminVisibility();
}

// Language Switcher (EN | FR | AR)
function setLanguage(lang) {
  if (!TRANSLATIONS[lang]) lang = 'EN';
  appState.currentLang = lang;
  localStorage.setItem('ghm_lang', lang);

  const htmlEl = document.documentElement;
  if (lang === 'AR') {
    htmlEl.setAttribute('dir', 'rtl');
    htmlEl.setAttribute('lang', 'ar');
  } else {
    htmlEl.setAttribute('dir', 'ltr');
    htmlEl.setAttribute('lang', lang.toLowerCase());
  }

  // Update Active Button UI
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.textContent.trim().toUpperCase().includes(lang)) {
      btn.classList.add('active');
    }
  });

  // Update i18n DOM Elements
  const elements = document.querySelectorAll('[data-i18n]');
  elements.forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (TRANSLATIONS[lang][key]) {
      if (el.tagName === 'INPUT' && el.getAttribute('placeholder')) {
        el.setAttribute('placeholder', TRANSLATIONS[lang][key]);
      } else {
        el.textContent = TRANSLATIONS[lang][key];
      }
    }
  });

  renderShopCatalog();
}

// Format Price in Moroccan Dirham (DH / MAD)
function formatPrice(amount) {
  return amount.toLocaleString() + ' DH';
}

// Render All Initial Home & Component Views
function renderAllViews() {
  renderHomeCategories();
  renderBestSellers();
  renderNewArrivals();
  renderShopCatalog();
}

// Render Categories Grid on Homepage
function renderHomeCategories() {
  const container = document.getElementById('categories-grid');
  if (!container) return;

  container.innerHTML = CATEGORIES_DATA.map(cat => `
    <div class="category-card" onclick="showView('shop'); filterByCategory('${cat.id}');">
      <img src="${cat.image}" alt="${cat.name}" class="category-img">
      <div class="category-name">${cat.name}</div>
      <div class="category-count">${cat.count} Products</div>
    </div>
  `).join('');
}

// Product Card HTML Generator
function createProductCardHTML(prod) {
  const isWishlisted = appState.wishlist.includes(prod.id);
  const discountPercent = prod.originalPrice ? Math.round(((prod.originalPrice - prod.price) / prod.originalPrice) * 100) : 0;

  return `
    <div class="product-card glass-card">
      <div class="product-badge-group">
        ${prod.isNew ? '<span class="badge-tag">NEW</span>' : ''}
        ${discountPercent > 0 ? `<span class="badge-discount">-${discountPercent}%</span>` : ''}
      </div>

      <button class="wishlist-btn ${isWishlisted ? 'active' : ''}" onclick="toggleWishlist('${prod.id}')" title="Add to Wishlist">
        <i class="fa-${isWishlisted ? 'solid' : 'regular'} fa-heart"></i>
      </button>

      <div class="product-image-box" onclick="openProductModal('${prod.id}')">
        <img src="${prod.image}" alt="${prod.name}" loading="lazy">
      </div>

      <div class="product-brand">${prod.brand}</div>
      <div class="product-title" onclick="openProductModal('${prod.id}')" title="${prod.name}">${prod.name}</div>

      <div class="product-rating">
        <i class="fa-solid fa-star"></i>
        <span>${prod.rating}</span>
        <span class="count">(${prod.reviewsCount})</span>
      </div>

      <div class="product-price-row">
        <span class="current-price">${formatPrice(prod.price)}</span>
        ${prod.originalPrice ? `<span class="original-price">${formatPrice(prod.originalPrice)}</span>` : ''}
      </div>

      <div class="product-actions-grid">
        <button onclick="addToCart('${prod.id}')" class="btn-card-cart">
          <i class="fa-solid fa-cart-plus"></i> <span data-i18n="card_add_cart">Add</span>
        </button>
        <button onclick="buyNowExpress('${prod.id}')" class="btn-card-buy">
          <span data-i18n="card_buy_now">Buy</span>
        </button>
      </div>
    </div>
  `;
}

// Render Best Sellers Grid
function renderBestSellers() {
  const container = document.getElementById('bestsellers-grid');
  if (!container) return;

  const bestSellers = appState.products.filter(p => p.isBestSeller).slice(0, 4);
  container.innerHTML = bestSellers.map(createProductCardHTML).join('');
}

// Render New Arrivals Grid
function renderNewArrivals() {
  const container = document.getElementById('newarrivals-grid');
  if (!container) return;

  const newArrivals = appState.products.filter(p => p.isNew).slice(0, 4);
  container.innerHTML = newArrivals.map(createProductCardHTML).join('');
}

// Shop Sidebar Setup
function initCategoriesSidebar() {
  const container = document.getElementById('filter-categories-list');
  if (!container) return;

  const customCats = [...new Set(appState.products.map(p => p.category).filter(Boolean))];
  const allCatIds = [...new Set([...CATEGORIES_DATA.map(c => c.id), ...customCats])];
  const categoryOptions = ['ALL', ...allCatIds];

  container.innerHTML = categoryOptions.map(catId => `
    <label class="filter-checkbox">
      <input type="radio" name="shop-category" value="${catId}" ${catId === appState.activeCategoryFilter ? 'checked' : ''} onchange="filterByCategory('${catId}')">
      <span>${catId === 'ALL' ? 'All Categories' : catId}</span>
    </label>
  `).join('');
}

function initBrandsSidebar() {
  const container = document.getElementById('filter-brands-list');
  if (!container) return;

  const brands = [...new Set(appState.products.map(p => p.brand).filter(Boolean))];
  container.innerHTML = brands.map(brand => `
    <label class="filter-checkbox">
      <input type="checkbox" value="${brand}" ${appState.activeBrandFilters.includes(brand) ? 'checked' : ''} onchange="handleBrandFilterChange()">
      <span>${brand}</span>
    </label>
  `).join('');
}

function updatePriceSliderRange() {
  const slider = document.getElementById('price-range-slider');
  const display = document.getElementById('price-slider-display');
  if (!slider) return;

  const maxPriceInProducts = appState.products.reduce((max, p) => Math.max(max, p.price || 0), 6000);
  const roundedMax = Math.max(6000, Math.ceil(maxPriceInProducts / 1000) * 1000);

  slider.max = roundedMax;

  if (appState.priceMaxFilter < 6000 || appState.priceMaxFilter > roundedMax || appState.priceMaxFilter < maxPriceInProducts) {
    appState.priceMaxFilter = roundedMax;
  }

  slider.value = appState.priceMaxFilter;
  if (display) {
    display.textContent = formatPrice(appState.priceMaxFilter);
  }
}

function filterByCategory(catId) {
  appState.activeCategoryFilter = catId;
  appState.offersOnlyFilter = false;
  const radios = document.querySelectorAll('input[name="shop-category"]');
  radios.forEach(r => {
    if (r.value === catId) r.checked = true;
  });
  renderShopCatalog();
}

function updatePriceFilter(val) {
  appState.priceMaxFilter = parseInt(val);
  const display = document.getElementById('price-slider-display');
  if (display) display.textContent = formatPrice(parseInt(val));
  renderShopCatalog();
}

function handleBrandFilterChange() {
  const checkedBrands = Array.from(document.querySelectorAll('#filter-brands-list input:checked')).map(cb => cb.value);
  appState.activeBrandFilters = checkedBrands;
  renderShopCatalog();
}

function applyFilters() {
  const stockCb = document.getElementById('filter-stock-checkbox');
  appState.stockFilterOnly = stockCb ? stockCb.checked : false;
  renderShopCatalog();
}

function resetFilters() {
  appState.activeCategoryFilter = 'ALL';
  appState.activeBrandFilters = [];
  appState.offersOnlyFilter = false;
  appState.stockFilterOnly = false;

  const maxPriceInProducts = appState.products.reduce((max, p) => Math.max(max, p.price || 0), 6000);
  const roundedMax = Math.max(6000, Math.ceil(maxPriceInProducts / 1000) * 1000);
  appState.priceMaxFilter = roundedMax;

  const slider = document.getElementById('price-range-slider');
  if (slider) {
    slider.max = roundedMax;
    slider.value = roundedMax;
  }

  const display = document.getElementById('price-slider-display');
  if (display) display.textContent = formatPrice(roundedMax);

  const stockCheckbox = document.getElementById('filter-stock-checkbox');
  if (stockCheckbox) stockCheckbox.checked = false;

  const radios = document.querySelectorAll('input[name="shop-category"]');
  radios.forEach(r => { if (r.value === 'ALL') r.checked = true; });
  document.querySelectorAll('#filter-brands-list input').forEach(cb => cb.checked = false);

  renderShopCatalog();
}

function filterOffers() {
  appState.offersOnlyFilter = true;
  appState.activeCategoryFilter = 'ALL';
  appState.activeBrandFilters = [];
  renderShopCatalog();
}

function handleSortChange(val) {
  appState.currentSort = val;
  renderShopCatalog();
}

function sortProducts(sortType) {
  appState.currentSort = sortType;
  const select = document.getElementById('sort-select');
  if (select) select.value = sortType;
  renderShopCatalog();
}

// Render Shop Catalog Grid with Active Filters & Sorting
function renderShopCatalog() {
  const container = document.getElementById('shop-catalog-grid');
  if (!container) return;

  let list = [...appState.products];

  // Offers Only Filter
  if (appState.offersOnlyFilter) {
    list = list.filter(p => (p.originalPrice && p.originalPrice > p.price) || p.isOffer);
  }

  // Category Filter
  if (appState.activeCategoryFilter !== 'ALL') {
    list = list.filter(p => p.category === appState.activeCategoryFilter);
  }

  // Price Filter
  list = list.filter(p => p.price <= appState.priceMaxFilter);

  // Brand Filter
  if (appState.activeBrandFilters.length > 0) {
    list = list.filter(p => appState.activeBrandFilters.includes(p.brand));
  }

  // Stock Filter
  if (appState.stockFilterOnly) {
    list = list.filter(p => p.inStock);
  }

  // Sorting
  if (appState.currentSort === 'low-high') {
    list.sort((a, b) => a.price - b.price);
  } else if (appState.currentSort === 'high-low') {
    list.sort((a, b) => b.price - a.price);
  } else if (appState.currentSort === 'rating') {
    list.sort((a, b) => b.rating - a.rating);
  } else if (appState.currentSort === 'newest') {
    list = list.filter(p => p.isNew).concat(list.filter(p => !p.isNew));
  }

  const countElem = document.getElementById('shop-items-count');
  if (countElem) countElem.textContent = list.length;

  if (list.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 4rem; color: var(--text-muted);">
        <i class="fa-solid fa-ghost" style="font-size: 3rem; margin-bottom: 1rem; color: var(--neon-blue);"></i>
        <h3>No Gaming Products Found</h3>
        <p>Try adjusting your search filters or price slider.</p>
        <button onclick="resetFilters()" class="btn-primary" style="margin-top: 1.5rem;">Reset All Filters</button>
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(createProductCardHTML).join('');
}

// Instant Search Autocomplete Overlay
function handleSearchInput(query) {
  const dropdown = document.getElementById('search-autocomplete');
  if (!dropdown) return;

  if (!query || query.trim().length < 2) {
    dropdown.classList.remove('active');
    return;
  }

  const cleanQuery = query.trim().toLowerCase();
  const matches = appState.products.filter(p =>
    p.name.toLowerCase().includes(cleanQuery) ||
    p.brand.toLowerCase().includes(cleanQuery) ||
    p.category.toLowerCase().includes(cleanQuery)
  ).slice(0, 6);

  if (matches.length === 0) {
    dropdown.innerHTML = `
      <div class="search-no-results">
        <i class="fa-solid fa-magnifying-glass-minus" style="color: var(--neon-blue);"></i>
        <span>ما لقايناش أي منتجات</span>
      </div>
    `;
  } else {
    dropdown.innerHTML = matches.map(m => `
      <div class="search-result-item" onclick="openProductModal('${m.id}'); document.getElementById('search-autocomplete').classList.remove('active');">
        <img src="${m.image}" alt="${m.name}" style="width: 40px; height: 40px; object-fit: contain; border-radius: 4px;">
        <div class="search-result-info" style="flex: 1; min-width: 0;">
          <h4 style="font-size: 0.88rem; color: var(--text-white); margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${m.name}</h4>
          <span style="font-size: 0.82rem; color: var(--neon-blue); font-weight: 700;">${formatPrice(m.price)}</span>
        </div>
      </div>
    `).join('');
  }

  dropdown.classList.add('active');
}

// Product Details Modal Dialog
function openProductModal(prodId) {
  const prod = appState.products.find(p => p.id === prodId);
  if (!prod) return;

  appState.activeProductModalId = prodId;
  const container = document.getElementById('modal-product-content');

  const mainImg = prod.image;
  const thumbsList = prod.images && prod.images.length > 1 ? prod.images : [prod.image];

  container.innerHTML = `
    <!-- Gallery Column -->
    <div class="product-gallery">
      <img id="modal-main-img" src="${mainImg}" alt="${prod.name}" class="main-gallery-img">
      <div class="gallery-thumbs">
        ${thumbsList.map((img, i) => `
          <img src="${img}" class="thumb-img ${i === 0 ? 'active' : ''}" onclick="switchModalImage('${img}', this)">
        `).join('')}
      </div>
    </div>

    <!-- Details Column -->
    <div class="product-detail-info">
      <div class="product-brand">${prod.brand}</div>
      <h2>${prod.name}</h2>
      
      <div class="product-rating" style="margin-bottom: 1rem;">
        <i class="fa-solid fa-star"></i>
        <strong>${prod.rating}</strong>
        <span class="count">(${prod.reviewsCount} customer reviews)</span>
        <span class="badge-tag" style="margin-left: 1rem;">${prod.inStock ? 'En Stock - Expédition 24h' : 'Rupture'}</span>
      </div>

      <div class="product-price-row" style="margin-bottom: 1.5rem;">
        <span class="current-price" style="font-size: 1.8rem;">${formatPrice(prod.price)}</span>
        ${prod.originalPrice ? `<span class="original-price" style="font-size: 1.2rem;">${formatPrice(prod.originalPrice)}</span>` : ''}
      </div>

      <p style="color: var(--text-silver); font-size: 0.95rem; line-height: 1.6; margin-bottom: 1.5rem;">${prod.description}</p>

      ${prod.category === 'Keyboards' ? `
        <div style="margin-bottom: 1.2rem; background: rgba(147, 51, 234, 0.12); border: 1.5px solid var(--neon-purple); border-radius: 12px; padding: 0.8rem 1rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem;">
          <div>
            <div style="font-weight: 800; color: #fff; font-size: 0.95rem;">🎧 3D Switch Sound Tester</div>
            <div style="font-size: 0.8rem; color: var(--text-silver);">جرب الصوت الفعلي للسويتشات قبل الشراء!</div>
          </div>
          <button onclick="openSwitchSoundModal('${prod.specs && prod.specs['Switch Type'] && prod.specs['Switch Type'].toLowerCase().includes('magnetic') ? 'optical' : 'red'}')" class="btn-primary" style="background: linear-gradient(135deg, var(--neon-purple), var(--neon-blue)); border: none; padding: 0.55rem 1.1rem; font-size: 0.85rem; font-weight: 700; white-space: nowrap;">
            <i class="fa-solid fa-headphones"></i> Test Sound 🎧
          </button>
        </div>
      ` : ''}

      <!-- Technical Specs Table -->
      <table class="specs-table">
        ${Object.entries(prod.specs || {}).map(([k, v]) => `
          <tr>
            <td class="spec-key">${k}</td>
            <td class="spec-val">${v}</td>
          </tr>
        `).join('')}
      </table>

      <!-- Quantity Picker & Buttons -->
      <div style="display: flex; gap: 1rem; align-items: center; margin-bottom: 1.5rem;">
        <div class="quantity-control">
          <button class="qty-btn" onclick="adjustModalQty(-1)"><i class="fa-solid fa-minus"></i></button>
          <input type="number" id="modal-qty-input" value="1" min="1" class="qty-input" readonly>
          <button class="qty-btn" onclick="adjustModalQty(1)"><i class="fa-solid fa-plus"></i></button>
        </div>

        <button onclick="addToCartFromModal('${prod.id}')" class="btn-primary" style="flex: 1;">
          <i class="fa-solid fa-cart-plus"></i> Add to Cart
        </button>
      </div>

      <div style="display: flex; gap: 1rem;">
        <button onclick="buyNowExpress('${prod.id}')" class="btn-orange" style="flex: 1;">
          <i class="fa-solid fa-bolt"></i> Buy Now
        </button>
        <button onclick="orderSingleProductWhatsApp('${prod.id}')" class="btn-whatsapp" style="flex: 1;">
          <i class="fa-brands fa-whatsapp"></i> WhatsApp Order
        </button>
      </div>
    </div>
  `;

  document.getElementById('product-modal').classList.add('active');
}

function closeProductModal() {
  document.getElementById('product-modal').classList.remove('active');
}

function switchModalImage(imgSrc, thumbEl) {
  document.getElementById('modal-main-img').src = imgSrc;
  document.querySelectorAll('.thumb-img').forEach(t => t.classList.remove('active'));
  thumbEl.classList.add('active');
}

function adjustModalQty(delta) {
  const input = document.getElementById('modal-qty-input');
  let qty = parseInt(input.value) + delta;
  if (qty < 1) qty = 1;
  input.value = qty;
}

// Shopping Cart Drawer & Logic
function toggleCartDrawer() {
  document.getElementById('cart-drawer-overlay').classList.toggle('active');
  document.getElementById('cart-drawer').classList.toggle('active');
  renderCartDrawer();
}

function toggleMobileMenu() {
  const overlay = document.getElementById('mobile-menu-overlay');
  const drawer = document.getElementById('mobile-menu-drawer');
  if (overlay && drawer) {
    overlay.classList.toggle('active');
    drawer.classList.toggle('active');
  }
}

function addToCart(prodId, qty = 1) {
  const existing = appState.cart.find(item => item.id === prodId);
  if (existing) {
    existing.quantity += qty;
  } else {
    const prod = appState.products.find(p => p.id === prodId);
    if (prod) {
      appState.cart.push({ ...prod, quantity: qty });
    }
  }
  saveCartState();
  updateBadgeCounts();
  showToast('Item added to shopping cart!', 'fa-cart-plus');
}

function addToCartFromModal(prodId) {
  const qty = parseInt(document.getElementById('modal-qty-input').value) || 1;
  addToCart(prodId, qty);
  closeProductModal();
}

function updateCartQty(prodId, delta) {
  const item = appState.cart.find(i => i.id === prodId);
  if (item) {
    item.quantity += delta;
    if (item.quantity <= 0) {
      appState.cart = appState.cart.filter(i => i.id !== prodId);
    }
  }
  saveCartState();
  renderCartDrawer();
  renderCheckoutView();
  updateBadgeCounts();
}

function removeCartItem(prodId) {
  appState.cart = appState.cart.filter(i => i.id !== prodId);
  saveCartState();
  renderCartDrawer();
  renderCheckoutView();
  updateBadgeCounts();
  showToast('Item removed from cart', 'fa-trash');
}

function saveCartState() {
  localStorage.setItem('ghm_cart', JSON.stringify(appState.cart));
}

function updateBadgeCounts() {
  const totalCount = appState.cart.reduce((sum, item) => sum + item.quantity, 0);
  document.getElementById('cart-badge').textContent = totalCount;
  document.getElementById('wishlist-badge').textContent = appState.wishlist.length;
}

function calculateCartTotals() {
  const subtotal = appState.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const shipping = subtotal > 500 || subtotal === 0 ? 0 : 35; // Free delivery over 500 DH
  const discount = appState.appliedCoupon ? Math.round(subtotal * 0.10) : 0;
  const total = subtotal + shipping - discount;
  return { subtotal, shipping, discount, total };
}

function renderCartDrawer() {
  const container = document.getElementById('drawer-cart-items-list');
  if (!container) return;

  if (appState.cart.length === 0) {
    container.innerHTML = '<div style="text-align: center; color: var(--text-muted); padding: 3rem 0;">Your shopping cart is empty</div>';
  } else {
    container.innerHTML = appState.cart.map(item => `
      <div class="cart-item-card">
        <img src="${item.image}" alt="${item.name}">
        <div class="cart-item-info">
          <div class="cart-item-title">${item.name}</div>
          <div class="cart-item-price">${formatPrice(item.price)}</div>
          <div style="display: flex; align-items: center; gap: 0.8rem; margin-top: 0.4rem;">
            <div class="quantity-control">
              <button class="qty-btn" onclick="updateCartQty('${item.id}', -1)"><i class="fa-solid fa-minus"></i></button>
              <span style="padding: 0 0.5rem; font-weight: 700; color: #fff;">${item.quantity}</span>
              <button class="qty-btn" onclick="updateCartQty('${item.id}', 1)"><i class="fa-solid fa-plus"></i></button>
            </div>
            <button onclick="removeCartItem('${item.id}')" style="color: var(--neon-orange); font-size: 0.85rem;"><i class="fa-solid fa-trash"></i></button>
          </div>
        </div>
      </div>
    `).join('');
  }

  const { subtotal, total } = calculateCartTotals();
  document.getElementById('drawer-subtotal-val').textContent = formatPrice(subtotal);
  document.getElementById('drawer-total-val').textContent = formatPrice(total);
}

// Render Checkout Page Summary
function renderCheckoutView() {
  const container = document.getElementById('checkout-cart-items-list');
  if (!container) return;

  if (appState.cart.length === 0) {
    container.innerHTML = '<div style="color: var(--text-muted);">No items in cart</div>';
  } else {
    container.innerHTML = appState.cart.map(item => `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.8rem; font-size: 0.9rem;">
        <span style="color: var(--text-white);">${item.name} (x${item.quantity})</span>
        <span style="color: var(--neon-blue); font-weight: 700;">${formatPrice(item.price * item.quantity)}</span>
      </div>
    `).join('');
  }

  const { subtotal, shipping, discount, total } = calculateCartTotals();
  document.getElementById('checkout-subtotal-val').textContent = formatPrice(subtotal);
  document.getElementById('checkout-shipping-val').textContent = shipping === 0 ? 'FREE' : formatPrice(shipping);
  
  if (discount > 0) {
    document.getElementById('coupon-discount-row').style.display = 'flex';
    document.getElementById('checkout-discount-val').textContent = `-${formatPrice(discount)}`;
  } else {
    document.getElementById('coupon-discount-row').style.display = 'none';
  }

  document.getElementById('checkout-total-val').textContent = formatPrice(total);
}

function applyCouponCode() {
  const code = document.getElementById('coupon-code-input').value.trim().toUpperCase();
  if (code === 'GAMER10') {
    appState.appliedCoupon = 'GAMER10';
    showToast('Promo Code GAMER10 Applied! 10% Discount', 'fa-tag');
    renderCheckoutView();
  } else {
    showToast('Invalid Promo Code', 'fa-triangle-exclamation');
  }
}

// Express Buy Now
function buyNowExpress(prodId) {
  addToCart(prodId, 1);
  showView('cart-checkout');
}

// Moroccan Cities Dropdown Initialization
function initMoroccanCitiesDropdown() {
  const select = document.getElementById('cust-city');
  if (!select) return;

  select.innerHTML = MOROCCAN_CITIES.map(city => `
    <option value="${city}">${city}</option>
  `).join('');
}

// Order Placement & Receipt Modal
function handlePlaceOrder(e) {
  e.preventDefault();
  if (appState.cart.length === 0) {
    showToast('Your cart is empty!', 'fa-triangle-exclamation');
    return;
  }

  const name = document.getElementById('cust-fullname').value;
  const phone = document.getElementById('cust-phone').value;
  const city = document.getElementById('cust-city').value;
  const address = document.getElementById('cust-address').value;
  const member = getMemberInfo() || {};
  const email = member.email || (getUserSession() ? getUserSession().email : '');
  const { total } = calculateCartTotals();

  const newOrderId = `GHM-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const newOrder = {
    orderId: newOrderId,
    customerName: name,
    phone: phone,
    email: email,
    city: city,
    address: address,
    total: total,
    paymentMethod: 'Cash on Delivery',
    status: 'Pending',
    date: new Date().toISOString().split('T')[0],
    items: [...appState.cart]
  };

  appState.orders.unshift(newOrder);
  localStorage.setItem('ghm_orders', JSON.stringify(appState.orders));

  // Sync to Firebase Cloud Database (Firestore) in Realtime
  if (typeof saveOrderToFirestore === 'function') {
    saveOrderToFirestore(newOrder);
  }

  // Update Admin Dashboard & Taskboard immediately
  renderAdminDashboard();

  // Show Receipt Modal
  document.getElementById('receipt-order-id').textContent = newOrderId;
  document.getElementById('receipt-customer-name').textContent = name;
  document.getElementById('receipt-total').textContent = formatPrice(total);
  document.getElementById('receipt-modal').classList.add('active');

  // Clear Cart
  appState.cart = [];
  saveCartState();
  updateBadgeCounts();
}

function closeReceiptModal() {
  document.getElementById('receipt-modal').classList.remove('active');
}

// WhatsApp Direct Order & Selection Modal System
let pendingWhatsAppAction = null;

function sendOrderViaWhatsApp() {
  if (appState.cart.length === 0) {
    showToast('Your cart is empty', 'fa-triangle-exclamation');
    return;
  }
  pendingWhatsAppAction = { type: 'cart' };
  openWhatsAppSelectorModal();
}

function orderSingleProductWhatsApp(prodId) {
  const prod = appState.products.find(p => p.id === prodId);
  if (!prod) return;
  pendingWhatsAppAction = { type: 'product', prodId: prodId };
  openWhatsAppSelectorModal();
}

function openWhatsAppSelectorModal() {
  const modal = document.getElementById('whatsapp-selector-modal');
  if (modal) modal.classList.add('active');
}

function closeWhatsAppSelectorModal() {
  const modal = document.getElementById('whatsapp-selector-modal');
  if (modal) modal.classList.remove('active');
  pendingWhatsAppAction = null;
}

function confirmWhatsAppOrder(phoneNum) {
  if (!pendingWhatsAppAction) {
    pendingWhatsAppAction = { type: 'cart' };
  }

  let msg = '';
  if (pendingWhatsAppAction.type === 'product' && pendingWhatsAppAction.prodId) {
    const prod = appState.products.find(p => p.id === pendingWhatsAppAction.prodId);
    if (prod) {
      msg = `Hello GAMING HUB MA,%0A%0AI am interested in purchasing: *${encodeURIComponent(prod.name)}* priced at ${formatPrice(prod.price)}.%0APlease confirm availability!`;
    }
  } else {
    const { total } = calculateCartTotals();
    const itemsText = appState.cart.map(i => `- ${encodeURIComponent(i.name)} (x${i.quantity}) : ${formatPrice(i.price * i.quantity)}`).join('%0A');
    msg = `Hello GAMING HUB MA,%0A%0AI would like to place an order:%0A%0A*Order Items:*%0A${itemsText}%0A%0A*Total Amount:* ${formatPrice(total)}%0A*Payment:* Cash on Delivery%0A%0APlease confirm my order!`;
  }

  closeWhatsAppSelectorModal();
  window.open(`https://wa.me/${phoneNum}?text=${msg}`, '_blank');
}

// Wishlist Logic
function toggleWishlist(prodId) {
  const idx = appState.wishlist.indexOf(prodId);
  if (idx > -1) {
    appState.wishlist.splice(idx, 1);
    showToast('Removed from wishlist', 'fa-heart-crack');
  } else {
    appState.wishlist.push(prodId);
    showToast('Saved to your wishlist!', 'fa-heart');
  }
  localStorage.setItem('ghm_wishlist', JSON.stringify(appState.wishlist));
  updateBadgeCounts();
  renderShopCatalog();
  renderWishlist();
}

function renderWishlist() {
  const container = document.getElementById('wishlist-items-grid');
  if (!container) return;

  const list = appState.products.filter(p => appState.wishlist.includes(p.id));
  if (list.length === 0) {
    container.innerHTML = '<div style="color: var(--text-muted); grid-column: 1/-1;">No saved products in your wishlist yet.</div>';
  } else {
    container.innerHTML = list.map(createProductCardHTML).join('');
  }
}

function switchAccountTab(tabName) {
  document.getElementById('account-tab-wishlist').style.display = tabName === 'wishlist' ? 'block' : 'none';
  document.getElementById('account-tab-orders').style.display = tabName === 'orders' ? 'block' : 'none';
  document.getElementById('account-tab-profile').style.display = tabName === 'profile' ? 'block' : 'none';

  if (tabName === 'orders') renderCustomerOrders();
  if (tabName === 'profile') renderUserProfile();
}

function renderCustomerOrders() {
  const container = document.getElementById('customer-orders-list');
  if (!container) return;

  container.innerHTML = appState.orders.map(order => `
    <div class="glass-card" style="padding: 1.2rem; margin-bottom: 1rem;">
      <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
        <strong style="color: var(--neon-blue);">${order.orderId}</strong>
        <span class="badge-tag">${order.status}</span>
      </div>
      <div style="font-size: 0.88rem; color: var(--text-silver);">Date: ${order.date} | Total: ${formatPrice(order.total)}</div>
    </div>
  `).join('');
}

// Order Tracking Functionality
function handleTrackOrder(e) {
  e.preventDefault();
  const idInput = document.getElementById('track-id-input').value.trim();
  const order = appState.orders.find(o => o.orderId.toLowerCase() === idInput.toLowerCase());

  if (!order) {
    showToast('Order ID not found. Please check and try again.', 'fa-triangle-exclamation');
    return;
  }

  document.getElementById('track-res-id').textContent = order.orderId;
  document.getElementById('track-res-name').textContent = order.customerName;
  document.getElementById('track-res-status-badge').textContent = order.status;

  const steps = ['pending', 'confirmed', 'preparing', 'shipped', 'delivered'];
  const statusMap = {
    'Pending': 0,
    'Confirmed': 1,
    'Preparing': 2,
    'Out for Delivery': 3,
    'Shipped': 3,
    'Delivered': 4
  };

  const activeIndex = statusMap[order.status] !== undefined ? statusMap[order.status] : 1;

  steps.forEach((stepKey, idx) => {
    const el = document.getElementById(`step-${stepKey}`);
    if (el) {
      el.className = 'timeline-step';
      if (idx < activeIndex) el.classList.add('completed');
      if (idx === activeIndex) el.classList.add('active');
    }
  });

  document.getElementById('tracking-results-box').style.display = 'block';
}

// Admin Dashboard & Product Management Functions
let currentAdminModalImages = [];

function getStockBadgeHtml(p) {
  const count = p.stockCount !== undefined ? p.stockCount : (p.inStock ? 10 : 0);
  const status = p.stockStatus || (count > 5 ? 'in_stock' : count > 0 ? 'low_stock' : 'out_of_stock');
  
  if (status === 'out_of_stock' || count === 0 || !p.inStock) {
    return `<span style="background: rgba(239, 68, 68, 0.15); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); padding: 0.25rem 0.65rem; border-radius: 20px; font-weight: 600; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 0.35rem;"><i class="fa-solid fa-circle" style="font-size: 0.45rem;"></i> 🔴 Out of Stock</span>`;
  } else if (status === 'low_stock' || (count > 0 && count <= 5)) {
    return `<span style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3); padding: 0.25rem 0.65rem; border-radius: 20px; font-weight: 600; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 0.35rem;"><i class="fa-solid fa-circle" style="font-size: 0.45rem;"></i> 🟡 Low Stock (${count})</span>`;
  } else {
    return `<span style="background: rgba(34, 197, 94, 0.15); color: #22c55e; border: 1px solid rgba(34, 197, 94, 0.3); padding: 0.25rem 0.65rem; border-radius: 20px; font-weight: 600; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 0.35rem;"><i class="fa-solid fa-circle" style="font-size: 0.45rem;"></i> 🟢 In Stock (${count})</span>`;
  }
}

function renderAdminDashboard() {
  const totalRevenue = appState.orders.reduce((sum, o) => sum + o.total, 0);
  const revEl = document.getElementById('stat-revenue');
  const ordCountEl = document.getElementById('stat-orders-count');
  const prodCountEl = document.getElementById('stat-products-count');

  if (revEl) revEl.textContent = formatPrice(totalRevenue);
  if (ordCountEl) ordCountEl.textContent = appState.orders.length;
  if (prodCountEl) prodCountEl.textContent = appState.products.length;

  // Render Admin Taskboard (Kanban Board)
  renderAdminTaskboard();

  // Render Orders Admin Table
  const ordersTbody = document.getElementById('admin-orders-tbody');
  if (ordersTbody) {
    ordersTbody.innerHTML = appState.orders.map(o => `
      <tr>
        <td><strong style="color: var(--neon-blue);">${o.orderId}</strong></td>
        <td>${o.customerName}<br><small style="color: var(--text-muted);">${o.phone} ${o.email ? '| ' + o.email : ''}</small></td>
        <td>${o.city}</td>
        <td>${formatPrice(o.total)}</td>
        <td>${o.date}</td>
        <td>
          <select onchange="updateOrderStatus('${o.orderId}', this.value)" style="background: rgba(255,255,255,0.08); color: #fff; padding: 0.3rem; border-radius: 4px;">
            <option value="Pending" ${o.status === 'Pending' || o.status === 'New' ? 'selected' : ''}>Pending</option>
            <option value="Confirmed" ${o.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
            <option value="Preparing" ${o.status === 'Preparing' ? 'selected' : ''}>Preparing</option>
            <option value="Out for Delivery" ${o.status === 'Out for Delivery' || o.status === 'Shipped' ? 'selected' : ''}>Out for Delivery</option>
            <option value="Delivered" ${o.status === 'Delivered' || o.status === 'Completed' ? 'selected' : ''}>Delivered</option>
            <option value="Cancelled" ${o.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </td>
        <td>
          <button onclick="alert('Order Items: ' + JSON.stringify('${o.orderId}'))" style="color: var(--neon-blue);"><i class="fa-solid fa-eye"></i></button>
        </td>
      </tr>
    `).join('');
  }

  // Populate Brand filter dynamically
  populateAdminBrandFilter();

  // Render Products Table
  renderAdminProductsTable();

  // Populate Admin Announcement & Stock Notification Manager Form
  initAdminAnnouncementForm();
}

function updateOrderStatus(orderId, newStatus) {
  if (!checkAdminAuth()) {
    showToast('Admin Access Only', 'fa-triangle-exclamation');
    return;
  }
  const order = appState.orders.find(o => o.orderId === orderId);
  if (order) {
    order.status = newStatus;
    localStorage.setItem('ghm_orders', JSON.stringify(appState.orders));

    // Update status in Firebase Cloud Database (Firestore)
    if (typeof updateOrderStatusInFirestore === 'function') {
      updateOrderStatusInFirestore(orderId, newStatus);
    }

    renderAdminDashboard();
    showToast(`Order ${orderId} updated to ${newStatus}`, 'fa-pen-to-square');
  }
}

/* ==========================================
   WELCOME ONBOARDING MODAL & MEMBER DATA
   ========================================== */
function getMemberInfo() {
  try {
    return JSON.parse(localStorage.getItem('ghm_member_info'));
  } catch (e) {
    return null;
  }
}

function checkAndShowWelcomeModal() {
  const member = getMemberInfo();
  if (member) {
    prefillCheckoutMemberInfo();
  } else {
    // New member detected! Pop up Welcome Modal after a brief smooth delay
    setTimeout(() => {
      openWelcomeModal();
    }, 600);
  }
}

function openWelcomeModal() {
  const modal = document.getElementById('welcome-modal');
  if (!modal) return;

  const member = getMemberInfo();
  if (member) {
    const fn = document.getElementById('welcome-fullname');
    const ph = document.getElementById('welcome-phone');
    const em = document.getElementById('welcome-email');
    if (fn) fn.value = member.fullname || '';
    if (ph) ph.value = member.phone || '';
    if (em) em.value = member.email || '';
  }

  modal.classList.add('active');
}

function closeWelcomeModal() {
  const modal = document.getElementById('welcome-modal');
  if (modal) modal.classList.remove('active');
}

function handleSaveWelcomeMember(e) {
  e.preventDefault();
  const fullname = document.getElementById('welcome-fullname').value.trim();
  const phone = document.getElementById('welcome-phone').value.trim();
  const email = document.getElementById('welcome-email').value.trim();

  if (!fullname || !phone || !email) {
    showToast('المرجو ملء جميع الخانات!', 'fa-triangle-exclamation');
    return;
  }

  const memberData = {
    fullname,
    phone,
    email,
    savedAt: new Date().toISOString()
  };

  // Persist persistently in localStorage
  localStorage.setItem('ghm_member_info', JSON.stringify(memberData));

  // Backup member info to Firebase Cloud Database
  if (typeof saveMemberInfoToFirestore === 'function') {
    saveMemberInfoToFirestore(memberData);
  }

  // Sync with user session if available
  const currentSession = getUserSession() || {};
  currentSession.name = fullname;
  currentSession.email = email;
  currentSession.phone = phone;
  localStorage.setItem('gh_user_session', JSON.stringify(currentSession));

  updateAuthHeader();
  renderUserProfile();
  prefillCheckoutMemberInfo();
  closeWelcomeModal();
  setTimeout(() => {
    checkAndShowAnnouncementNotification();
  }, 400);

  showToast('WELCOME TO GAMING HUB.MA! Details saved successfully. / تم حفظ معلوماتك بنجاح', 'fa-circle-check');
}

function prefillCheckoutMemberInfo() {
  const member = getMemberInfo();
  if (!member) return;

  const nameInput = document.getElementById('cust-fullname');
  const phoneInput = document.getElementById('cust-phone');
  
  if (nameInput && !nameInput.value) nameInput.value = member.fullname || '';
  if (phoneInput && !phoneInput.value) phoneInput.value = member.phone || '';
}

/* ==========================================
   ADMIN KANBAN ORDERS TASKBOARD
   ========================================== */
let activeAdminOrdersView = 'taskboard'; // 'taskboard' or 'table'

function switchAdminOrdersView(viewType) {
  activeAdminOrdersView = viewType;
  const taskboardWrap = document.getElementById('admin-taskboard-container');
  const tableWrap = document.getElementById('admin-table-container-wrap');
  const btnTaskboard = document.getElementById('btn-view-taskboard');
  const btnTable = document.getElementById('btn-view-table');

  if (viewType === 'taskboard') {
    if (taskboardWrap) taskboardWrap.style.display = 'grid';
    if (tableWrap) tableWrap.style.display = 'none';
    if (btnTaskboard) btnTaskboard.classList.add('active');
    if (btnTable) btnTable.classList.remove('active');
  } else {
    if (taskboardWrap) taskboardWrap.style.display = 'none';
    if (tableWrap) tableWrap.style.display = 'block';
    if (btnTaskboard) btnTaskboard.classList.remove('active');
    if (btnTable) btnTable.classList.add('active');
  }
}

function renderAdminTaskboard() {
  const pendingContainer = document.getElementById('taskboard-list-pending');
  const preparingContainer = document.getElementById('taskboard-list-preparing');
  const shippedContainer = document.getElementById('taskboard-list-shipped');
  const deliveredContainer = document.getElementById('taskboard-list-delivered');

  if (!pendingContainer || !preparingContainer || !shippedContainer || !deliveredContainer) return;

  const pendingOrders = appState.orders.filter(o => o.status === 'Pending' || o.status === 'New');
  const preparingOrders = appState.orders.filter(o => o.status === 'Preparing' || o.status === 'Confirmed');
  const shippedOrders = appState.orders.filter(o => o.status === 'Out for Delivery' || o.status === 'Shipped');
  const deliveredOrders = appState.orders.filter(o => o.status === 'Delivered' || o.status === 'Completed');

  // Update Counters
  const countPending = document.getElementById('taskboard-count-pending');
  const countPreparing = document.getElementById('taskboard-count-preparing');
  const countShipped = document.getElementById('taskboard-count-shipped');
  const countDelivered = document.getElementById('taskboard-count-delivered');

  if (countPending) countPending.textContent = pendingOrders.length;
  if (countPreparing) countPreparing.textContent = preparingOrders.length;
  if (countShipped) countShipped.textContent = shippedOrders.length;
  if (countDelivered) countDelivered.textContent = deliveredOrders.length;

  // Render Column Cards
  pendingContainer.innerHTML = renderTaskboardCards(pendingOrders, 'Pending');
  preparingContainer.innerHTML = renderTaskboardCards(preparingOrders, 'Preparing');
  shippedContainer.innerHTML = renderTaskboardCards(shippedOrders, 'Shipped');
  deliveredContainer.innerHTML = renderTaskboardCards(deliveredOrders, 'Delivered');
}

function renderTaskboardCards(ordersList, currentCategory) {
  if (ordersList.length === 0) {
    return `<div style="text-align: center; color: var(--text-muted); font-size: 0.78rem; padding: 2rem 0.5rem; background: rgba(255,255,255,0.02); border-radius: var(--radius-sm); border: 1px dashed var(--border-color);">No orders in this stage</div>`;
  }

  return ordersList.map(order => {
    const itemsText = order.items ? order.items.map(i => `${i.name} (x${i.quantity || 1})`).join(', ') : 'Gaming Gear Item';
    const cleanPhone = (order.phone || '').replace(/\s+/g, '');
    const memberEmail = order.email || (getMemberInfo() ? getMemberInfo().email : '');

    let nextStatus = '';
    let nextBtnLabel = '';
    if (currentCategory === 'Pending') {
      nextStatus = 'Preparing';
      nextBtnLabel = '➔ Start Preparing';
    } else if (currentCategory === 'Preparing') {
      nextStatus = 'Out for Delivery';
      nextBtnLabel = '➔ Out for Delivery';
    } else if (currentCategory === 'Shipped') {
      nextStatus = 'Delivered';
      nextBtnLabel = '✓ Mark Delivered';
    }

    return `
      <div class="taskboard-card">
        <div class="taskboard-card-header">
          <span class="tb-order-id">${order.orderId}</span>
          <span class="tb-order-date">${order.date || ''}</span>
        </div>

        <div class="tb-customer-info">
          <div class="tb-customer-name"><i class="fa-solid fa-user-tag" style="color: var(--neon-blue);"></i> ${order.customerName}</div>
          <div class="tb-customer-detail">
            <span><i class="fa-solid fa-phone" style="font-size: 0.7rem; color: var(--neon-blue);"></i> ${order.phone}</span>
            ${memberEmail ? `<span><i class="fa-solid fa-envelope" style="font-size: 0.7rem; color: var(--neon-purple);"></i> ${memberEmail}</span>` : ''}
            <span><i class="fa-solid fa-location-dot" style="font-size: 0.7rem; color: var(--neon-orange);"></i> ${order.city} ${order.address ? `- ${order.address}` : ''}</span>
          </div>
        </div>

        <div class="tb-items-summary" title="${itemsText}">
          <strong style="color: #fff; display: block; margin-bottom: 0.2rem;">🛍 Items:</strong>
          <div style="color: var(--text-silver); font-size: 0.75rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${itemsText}</div>
        </div>

        <div class="tb-total-row">
          <span>Total Price:</span>
          <span style="color: var(--neon-blue); font-size: 0.95rem;">${formatPrice(order.total || 0)}</span>
        </div>

        <div class="tb-actions-row">
          ${nextStatus ? `<button type="button" onclick="updateOrderStatus('${order.orderId}', '${nextStatus}')" class="tb-btn tb-btn-next">${nextBtnLabel}</button>` : ''}
          <a href="https://wa.me/${cleanPhone}?text=Hello%20${encodeURIComponent(order.customerName)},%20regarding%20your%20GAMING%20HUB%20MA%20Order%20${order.orderId}:" target="_blank" class="tb-btn tb-btn-wa" title="WhatsApp Customer">
            <i class="fa-brands fa-whatsapp"></i> Chat
          </a>
          <button type="button" onclick="deleteAdminOrder('${order.orderId}')" class="tb-btn" style="background: rgba(239,68,68,0.15); color: #ef4444; border: 1px solid rgba(239,68,68,0.4);" title="Delete Order">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function deleteAdminOrder(orderId) {
  if (!checkAdminAuth()) {
    showToast('Admin Access Only', 'fa-triangle-exclamation');
    return;
  }
  if (confirm(`Are you sure you want to delete order ${orderId}?`)) {
    appState.orders = appState.orders.filter(o => o.orderId !== orderId);
    localStorage.setItem('ghm_orders', JSON.stringify(appState.orders));

    // Delete from Firebase Cloud Database
    if (typeof deleteOrderFromFirestore === 'function') {
      deleteOrderFromFirestore(orderId);
    }

    renderAdminDashboard();
    showToast(`Order ${orderId} deleted`, 'fa-trash');
  }
}

function clearAllAdminOrders() {
  if (!checkAdminAuth()) {
    showToast('Admin Access Only', 'fa-triangle-exclamation');
    return;
  }
  if (confirm('واش متأكد بغيتي تحذف جميع الطلبات المخزنة فـ Taskboard؟\nAre you sure you want to clear ALL orders?')) {
    appState.orders = [];
    localStorage.setItem('ghm_orders', JSON.stringify([]));
    renderAdminDashboard();
    showToast('تم مسح جميع الطلبات من Taskboard بنجاح!', 'fa-trash-can');
  }
}

function populateAdminBrandFilter() {
  const brandSelect = document.getElementById('admin-filter-brand');
  if (!brandSelect) return;
  const currentVal = brandSelect.value;
  const brands = Array.from(new Set(appState.products.map(p => p.brand).filter(Boolean))).sort();
  brandSelect.innerHTML = `<option value="ALL">All Brands</option>` + brands.map(b => `<option value="${b}">${b}</option>`).join('');
  if (currentVal && (currentVal === 'ALL' || brands.includes(currentVal))) {
    brandSelect.value = currentVal;
  }
}

function renderAdminProductsTable() {
  const productsTbody = document.getElementById('admin-products-tbody');
  if (!productsTbody) return;

  const searchQuery = (document.getElementById('admin-prod-search')?.value || '').toLowerCase().trim();
  const categoryFilter = document.getElementById('admin-filter-category')?.value || 'ALL';
  const brandFilter = document.getElementById('admin-filter-brand')?.value || 'ALL';
  const platformFilter = document.getElementById('admin-filter-platform')?.value || 'ALL';
  const stockFilter = document.getElementById('admin-filter-stock')?.value || 'ALL';
  const sortBy = document.getElementById('admin-sort-products')?.value || 'newest';

  let filtered = appState.products.filter(p => {
    // Search
    if (searchQuery) {
      const matchName = p.name.toLowerCase().includes(searchQuery);
      const matchBrand = p.brand.toLowerCase().includes(searchQuery);
      const matchCat = p.category.toLowerCase().includes(searchQuery);
      const matchDesc = (p.description || '').toLowerCase().includes(searchQuery);
      if (!matchName && !matchBrand && !matchCat && !matchDesc) return false;
    }

    // Category
    if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;

    // Brand
    if (brandFilter !== 'ALL' && p.brand !== brandFilter) return false;

    // Platform
    if (platformFilter !== 'ALL') {
      const prodPlatform = p.platform || 'PC';
      if (prodPlatform !== platformFilter && prodPlatform !== 'Universal') return false;
    }

    // Stock Filter
    const count = p.stockCount !== undefined ? p.stockCount : (p.inStock ? 10 : 0);
    const status = p.stockStatus || (count > 5 ? 'in_stock' : count > 0 ? 'low_stock' : 'out_of_stock');

    if (stockFilter === 'in_stock' && (status !== 'in_stock' || count <= 5)) return false;
    if (stockFilter === 'low_stock' && status !== 'low_stock' && !(count > 0 && count <= 5)) return false;
    if (stockFilter === 'out_of_stock' && status !== 'out_of_stock' && count > 0 && p.inStock) return false;

    return true;
  });

  // Sorting
  filtered.sort((a, b) => {
    if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
    if (sortBy === 'name_desc') return b.name.localeCompare(a.name);
    if (sortBy === 'price_asc') return a.price - b.price;
    if (sortBy === 'price_desc') return b.price - a.price;
    if (sortBy === 'bestseller') return (b.isBestSeller ? 1 : 0) - (a.isBestSeller ? 1 : 0);
    return 0;
  });

  if (filtered.length === 0) {
    productsTbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 2.5rem; color: var(--text-muted);">
          <i class="fa-solid fa-folder-open" style="font-size: 2.2rem; margin-bottom: 0.6rem; display: block; color: var(--border-color);"></i>
          No products match your filter criteria.
        </td>
      </tr>
    `;
    return;
  }

  productsTbody.innerHTML = filtered.map(p => {
    const origPriceHtml = p.originalPrice ? `<small style="text-decoration: line-through; color: var(--text-muted); margin-left: 0.4rem;">${formatPrice(p.originalPrice)}</small>` : '';
    const discount = p.originalPrice && p.originalPrice > p.price ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100) : 0;
    const discountBadge = discount > 0 ? `<span style="background: rgba(255, 75, 43, 0.2); color: var(--neon-orange); border: 1px solid var(--neon-orange); padding: 0.1rem 0.4rem; border-radius: 4px; font-size: 0.75rem; font-weight: 700; margin-left: 0.4rem;">-${discount}%</span>` : '';
    const platformBadge = `<span style="background: rgba(255, 255, 255, 0.08); color: var(--text-silver); padding: 0.15rem 0.5rem; border-radius: 4px; font-size: 0.75rem; border: 1px solid var(--border-color);">${p.platform || 'PC'}</span>`;

    return `
      <tr>
        <td>
          <div style="display: flex; align-items: center; gap: 0.8rem;">
            <img src="${p.image}" alt="${p.name}" style="width: 42px; height: 42px; object-fit: contain; background: rgba(0,0,0,0.3); border-radius: 6px; padding: 2px; border: 1px solid var(--border-color);">
            <div>
              <div style="font-weight: 600; color: var(--text-white); margin-bottom: 0.2rem;">${p.name}</div>
              <div>${platformBadge}</div>
            </div>
          </div>
        </td>
        <td>
          <div style="font-weight: 600; color: #fff;">${p.category}</div>
          <small style="color: var(--text-muted);">${p.brand}</small>
        </td>
        <td>
          <span style="font-weight: 700; color: var(--neon-blue);">${formatPrice(p.price)}</span>
          ${origPriceHtml}
          ${discountBadge}
        </td>
        <td>${getStockBadgeHtml(p)}</td>
        <td>
          <div style="display: flex; gap: 0.4rem; justify-content: center; align-items: center;">
            <button onclick="openEditProductModal('${p.id}')" title="✏️ Edit Product" style="background: rgba(0, 240, 255, 0.12); color: var(--neon-blue); border: 1px solid rgba(0, 240, 255, 0.4); padding: 0.4rem 0.75rem; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.82rem; display: inline-flex; align-items: center; gap: 0.3rem;">
              <i class="fa-solid fa-pen"></i> Edit
            </button>
            <button onclick="openProductModal('${p.id}')" title="👁 Preview Product" style="background: rgba(157, 0, 255, 0.12); color: var(--neon-purple); border: 1px solid rgba(157, 0, 255, 0.4); padding: 0.4rem 0.75rem; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.82rem; display: inline-flex; align-items: center; gap: 0.3rem;">
              <i class="fa-solid fa-eye"></i> Preview
            </button>
            <button onclick="duplicateAdminProduct('${p.id}')" title="📦 Duplicate Product" style="background: rgba(255, 255, 255, 0.08); color: #fff; border: 1px solid var(--border-color); padding: 0.4rem 0.65rem; border-radius: 6px; cursor: pointer; font-size: 0.82rem;">
              <i class="fa-solid fa-copy"></i>
            </button>
            <button onclick="deleteAdminProduct('${p.id}')" title="🗑 Delete Product" style="background: rgba(239, 68, 68, 0.12); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.4); padding: 0.4rem 0.65rem; border-radius: 6px; cursor: pointer; font-size: 0.82rem;">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function handleAdminLogout() {
  localStorage.removeItem('gh_user_session');
  showToast('Logged out of Admin account', 'fa-right-from-bracket');
  updateAdminVisibility();
  setTimeout(() => {
    showView('home');
    window.location.reload();
  }, 600);
}

function updateOrderStatus(orderId, newStatus) {
  if (!checkAdminAuth()) {
    showToast('Admin Access Only', 'fa-triangle-exclamation');
    return;
  }
  const order = appState.orders.find(o => o.orderId === orderId);
  if (order) {
    order.status = newStatus;
    localStorage.setItem('ghm_orders', JSON.stringify(appState.orders));
    showToast(`Order ${orderId} updated to ${newStatus}`, 'fa-pen-to-square');
  }
}

function openAddProductModal() {
  if (!checkAdminAuth()) {
    showToast('Admin Access Only', 'fa-triangle-exclamation');
    return;
  }
  document.getElementById('admin-product-form').reset();
  document.getElementById('admin-prod-id').value = '';
  document.getElementById('admin-modal-title').innerHTML = `<i class="fa-solid fa-square-plus" style="color: var(--neon-blue);"></i> Add New Gaming Product`;
  
  currentAdminModalImages = ['PIC PRODUITS/pro-x-superlight-2-dex-mouse-profile-left-angle-black-gallery-4-2-award.png'];
  document.getElementById('admin-prod-platform').value = 'PC';
  document.getElementById('admin-prod-stock-status').value = 'in_stock';
  document.getElementById('admin-prod-stock-count').value = '10';
  document.getElementById('admin-prod-discount').value = '0%';
  document.getElementById('admin-prod-tags').value = 'Wireless, RGB, Esports';
  document.getElementById('admin-prod-specs').value = 'Type: Gaming Accessory\nWarranty: 1 Year';

  renderAdminImagePreviews();
  document.getElementById('admin-product-modal').classList.add('active');
}

function openEditProductModal(prodId) {
  if (!checkAdminAuth()) {
    showToast('Admin Access Only', 'fa-triangle-exclamation');
    return;
  }
  const p = appState.products.find(item => item.id === prodId);
  if (!p) return;

  document.getElementById('admin-prod-id').value = p.id;
  document.getElementById('admin-modal-title').innerHTML = `<i class="fa-solid fa-pen-to-square" style="color: var(--neon-blue);"></i> Edit Product: ${p.name}`;

  document.getElementById('admin-prod-name').value = p.name;
  document.getElementById('admin-prod-category').value = p.category || 'Mice';
  document.getElementById('admin-prod-brand').value = p.brand || '';
  document.getElementById('admin-prod-platform').value = p.platform || 'PC';
  document.getElementById('admin-prod-price').value = p.price;
  document.getElementById('admin-prod-origprice').value = p.originalPrice || '';
  
  calculateAdminDiscount();

  const count = p.stockCount !== undefined ? p.stockCount : (p.inStock ? 10 : 0);
  const status = p.stockStatus || (count > 5 ? 'in_stock' : count > 0 ? 'low_stock' : 'out_of_stock');
  
  document.getElementById('admin-prod-stock-status').value = status;
  document.getElementById('admin-prod-stock-count').value = count;

  document.getElementById('admin-prod-desc').value = p.description || '';

  // Tags
  let tagsStr = '';
  if (Array.isArray(p.tags)) {
    tagsStr = p.tags.join(', ');
  } else {
    const t = [];
    if (p.isNew) t.push('New');
    if (p.isBestSeller) t.push('BestSeller');
    if (p.isOffer) t.push('Offer');
    tagsStr = t.join(', ');
  }
  document.getElementById('admin-prod-tags').value = tagsStr;

  // Specs
  let specsStr = '';
  if (p.specs && typeof p.specs === 'object') {
    specsStr = Object.entries(p.specs).map(([k, v]) => `${k}: ${v}`).join('\n');
  }
  document.getElementById('admin-prod-specs').value = specsStr;

  // Images
  currentAdminModalImages = (p.images && p.images.length > 0) ? [...p.images] : (p.image ? [p.image] : []);
  if (p.image && !currentAdminModalImages.includes(p.image)) {
    currentAdminModalImages.unshift(p.image);
  }

  renderAdminImagePreviews();
  document.getElementById('admin-product-modal').classList.add('active');
}

function closeAdminProductModal() {
  document.getElementById('admin-product-modal').classList.remove('active');
}

function calculateAdminDiscount() {
  const price = parseFloat(document.getElementById('admin-prod-price').value) || 0;
  const origPrice = parseFloat(document.getElementById('admin-prod-origprice').value) || 0;
  const discountInput = document.getElementById('admin-prod-discount');
  if (origPrice > price && price > 0) {
    const disc = Math.round(((origPrice - price) / origPrice) * 100);
    discountInput.value = `-${disc}%`;
  } else {
    discountInput.value = '0%';
  }
}

function handleStockStatusChange() {
  const status = document.getElementById('admin-prod-stock-status').value;
  const countInput = document.getElementById('admin-prod-stock-count');
  let currentCount = parseInt(countInput.value) || 0;

  if (status === 'out_of_stock') {
    countInput.value = 0;
  } else if (status === 'low_stock') {
    if (currentCount > 5 || currentCount === 0) countInput.value = 3;
  } else if (status === 'in_stock') {
    if (currentCount <= 5) countInput.value = 10;
  }
}

// Image Gallery Helper Functions for Modal
function renderAdminImagePreviews() {
  const container = document.getElementById('admin-images-preview-list');
  if (!container) return;

  if (currentAdminModalImages.length === 0) {
    container.innerHTML = `<div style="grid-column: 1/-1; color: var(--text-muted); font-size: 0.82rem; text-align: center; padding: 1rem;">No images uploaded yet. Drop files above or enter URL.</div>`;
    return;
  }

  container.innerHTML = currentAdminModalImages.map((imgSrc, idx) => `
    <div style="position: relative; background: rgba(0,0,0,0.4); border: 1px solid ${idx === 0 ? 'var(--neon-blue)' : 'var(--border-color)'}; border-radius: 8px; padding: 6px; text-align: center; box-shadow: ${idx === 0 ? 'var(--shadow-glow-blue)' : 'none'};">
      ${idx === 0 ? `<div style="position: absolute; top: -6px; left: -6px; background: var(--neon-blue); color: #000; font-size: 0.65rem; font-weight: 800; padding: 2px 6px; border-radius: 10px; z-index: 2;">MAIN</div>` : ''}
      <img src="${imgSrc}" style="width: 100%; height: 75px; object-fit: contain; border-radius: 4px; margin-bottom: 4px;">
      
      <div style="display: flex; gap: 3px; justify-content: center; align-items: center; margin-top: 4px;">
        <button type="button" onclick="setMainAdminImage(${idx})" title="Set as Main Image" style="background: ${idx === 0 ? 'var(--neon-blue)' : 'rgba(255,255,255,0.1)'}; color: ${idx === 0 ? '#000' : '#fff'}; border: none; padding: 3px 6px; border-radius: 4px; cursor: pointer; font-size: 0.75rem;">
          <i class="fa-solid fa-star"></i>
        </button>

        ${idx > 0 ? `<button type="button" onclick="moveAdminImage(${idx}, -1)" title="Move Left" style="background: rgba(255,255,255,0.1); color: #fff; border: none; padding: 3px 6px; border-radius: 4px; cursor: pointer; font-size: 0.75rem;"><i class="fa-solid fa-arrow-left"></i></button>` : ''}
        ${idx < currentAdminModalImages.length - 1 ? `<button type="button" onclick="moveAdminImage(${idx}, 1)" title="Move Right" style="background: rgba(255,255,255,0.1); color: #fff; border: none; padding: 3px 6px; border-radius: 4px; cursor: pointer; font-size: 0.75rem;"><i class="fa-solid fa-arrow-right"></i></button>` : ''}

        <button type="button" onclick="removeAdminImage(${idx})" title="Delete Image" style="background: rgba(239,68,68,0.2); color: #ef4444; border: none; padding: 3px 6px; border-radius: 4px; cursor: pointer; font-size: 0.75rem;">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    </div>
  `).join('');
}

function setMainAdminImage(idx) {
  if (idx > 0 && idx < currentAdminModalImages.length) {
    const item = currentAdminModalImages.splice(idx, 1)[0];
    currentAdminModalImages.unshift(item);
    renderAdminImagePreviews();
  }
}

function moveAdminImage(idx, direction) {
  const newIdx = idx + direction;
  if (newIdx >= 0 && newIdx < currentAdminModalImages.length) {
    const temp = currentAdminModalImages[idx];
    currentAdminModalImages[idx] = currentAdminModalImages[newIdx];
    currentAdminModalImages[newIdx] = temp;
    renderAdminImagePreviews();
  }
}

function removeAdminImage(idx) {
  if (idx >= 0 && idx < currentAdminModalImages.length) {
    currentAdminModalImages.splice(idx, 1);
    renderAdminImagePreviews();
  }
}

function handleDragOver(e) {
  e.preventDefault();
  const dropzone = document.getElementById('image-dropzone');
  if (dropzone) dropzone.style.borderColor = 'var(--neon-orange)';
}

function handleDragLeave(e) {
  e.preventDefault();
  const dropzone = document.getElementById('image-dropzone');
  if (dropzone) dropzone.style.borderColor = 'var(--neon-blue)';
}

function handleImageDrop(e) {
  e.preventDefault();
  handleDragLeave(e);
  if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
    processImageFiles(e.dataTransfer.files);
  }
}

function handleFileSelect(e) {
  if (e.target.files && e.target.files.length > 0) {
    processImageFiles(e.target.files);
  }
}

function processImageFiles(files) {
  Array.from(files).forEach(file => {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        currentAdminModalImages.push(evt.target.result);
        renderAdminImagePreviews();
      };
      reader.readAsDataURL(file);
    }
  });
}

function addImageFromUrlInput() {
  const input = document.getElementById('admin-prod-image-url-input');
  if (!input) return;
  const url = input.value.trim();
  if (url) {
    currentAdminModalImages.push(url);
    input.value = '';
    renderAdminImagePreviews();
  }
}

function handleSaveAdminProduct(e) {
  e.preventDefault();
  if (!checkAdminAuth()) {
    showToast('Admin Access Only', 'fa-triangle-exclamation');
    return;
  }

  const id = document.getElementById('admin-prod-id').value;
  const name = document.getElementById('admin-prod-name').value.trim();
  const category = document.getElementById('admin-prod-category').value;
  const brand = document.getElementById('admin-prod-brand').value.trim();
  const platform = document.getElementById('admin-prod-platform').value;
  const price = parseFloat(document.getElementById('admin-prod-price').value) || 0;
  const origPrice = parseFloat(document.getElementById('admin-prod-origprice').value) || null;
  const stockStatus = document.getElementById('admin-prod-stock-status').value;
  const stockCount = parseInt(document.getElementById('admin-prod-stock-count').value) || 0;
  const desc = document.getElementById('admin-prod-desc').value.trim();

  // Specs object parsing
  const specsText = document.getElementById('admin-prod-specs').value;
  const specsObj = {};
  specsText.split('\n').forEach(line => {
    const parts = line.split(':');
    if (parts.length >= 2) {
      const k = parts[0].trim();
      const v = parts.slice(1).join(':').trim();
      if (k && v) specsObj[k] = v;
    }
  });

  // Tags array parsing
  const tagsText = document.getElementById('admin-prod-tags').value;
  const tagsArr = tagsText.split(',').map(t => t.trim()).filter(Boolean);

  const mainImage = currentAdminModalImages.length > 0 ? currentAdminModalImages[0] : 'assets/logo.jpg';
  const galleryImages = currentAdminModalImages.length > 0 ? [...currentAdminModalImages] : [mainImage];

  const inStockBool = stockStatus !== 'out_of_stock' && stockCount > 0;

  if (id) {
    // EDIT existing product
    const idx = appState.products.findIndex(p => p.id === id);
    if (idx !== -1) {
      appState.products[idx] = {
        ...appState.products[idx],
        name: name,
        category: category,
        brand: brand,
        platform: platform,
        price: price,
        originalPrice: origPrice > price ? origPrice : null,
        stockStatus: stockStatus,
        stockCount: stockCount,
        inStock: inStockBool,
        description: desc,
        specs: Object.keys(specsObj).length > 0 ? specsObj : (appState.products[idx].specs || {}),
        tags: tagsArr,
        isNew: tagsArr.some(t => t.toLowerCase() === 'new'),
        isBestSeller: tagsArr.some(t => t.toLowerCase().includes('bestseller')),
        isOffer: origPrice > price || tagsArr.some(t => t.toLowerCase() === 'offer'),
        image: mainImage,
        images: galleryImages
      };
      showToast(`تم حفظ تعديلات المنتج "${name}" بنجاح!`, 'fa-floppy-disk');
    }
  } else {
    // CREATE new product
    const newProd = {
      id: `ghm-custom-${Date.now()}`,
      name: name,
      category: category,
      brand: brand,
      platform: platform,
      price: price,
      originalPrice: origPrice > price ? origPrice : null,
      rating: 5.0,
      reviewsCount: 1,
      stockStatus: stockStatus,
      stockCount: stockCount,
      inStock: inStockBool,
      description: desc,
      specs: Object.keys(specsObj).length > 0 ? specsObj : { 'Type': category, 'Brand': brand },
      tags: tagsArr,
      isNew: true,
      isBestSeller: tagsArr.some(t => t.toLowerCase().includes('bestseller')),
      isOffer: origPrice > price,
      image: mainImage,
      images: galleryImages
    };
    appState.products.unshift(newProd);

    // Reset filters so the new product appears immediately in the store catalog
    appState.activeCategoryFilter = 'ALL';
    appState.activeBrandFilters = [];
    appState.offersOnlyFilter = false;
    appState.stockFilterOnly = false;

    showToast(`تم إضافة المنتج الجديد "${name}" بنجاح!`, 'fa-square-plus');
  }

  saveProductsState();
  updatePriceSliderRange();
  initBrandsSidebar();
  initCategoriesSidebar();
  closeAdminProductModal();
  renderAdminDashboard();
  renderShopCatalog();
  renderAllViews();
}

function deleteAdminProduct(prodId) {
  if (!checkAdminAuth()) {
    showToast('Admin Access Only', 'fa-triangle-exclamation');
    return;
  }
  const prod = appState.products.find(p => p.id === prodId);
  const prodName = prod ? prod.name : 'هاد المنتج';

  if (confirm(`واش متأكد بغيتي تحذف هاد المنتج؟\n\n"${prodName}"`)) {
    appState.products = appState.products.filter(p => p.id !== prodId);
    appState.cart = appState.cart.filter(item => item.id !== prodId);
    appState.wishlist = appState.wishlist.filter(id => id !== prodId);

    saveProductsState();
    localStorage.setItem('ghm_cart', JSON.stringify(appState.cart));
    localStorage.setItem('ghm_wishlist', JSON.stringify(appState.wishlist));

    renderAdminDashboard();
    renderShopCatalog();
    updateBadgeCounts();
    showToast('تم حذف المنتج بنجاح', 'fa-trash');
  }
}

function duplicateAdminProduct(prodId) {
  if (!checkAdminAuth()) {
    showToast('Admin Access Only', 'fa-triangle-exclamation');
    return;
  }
  const prod = appState.products.find(p => p.id === prodId);
  if (!prod) return;

  const duplicatedProd = {
    ...JSON.parse(JSON.stringify(prod)),
    id: `ghm-custom-${Date.now()}`,
    name: `[Copy] ${prod.name}`,
    isNew: true
  };

  appState.products.unshift(duplicatedProd);
  saveProductsState();
  renderAdminDashboard();
  renderShopCatalog();
  showToast(`تم نسخ المنتج "${prod.name}" بنجاح!`, 'fa-copy');
}

function previewCurrentFormProduct() {
  const name = document.getElementById('admin-prod-name').value || 'Gaming Product Preview';
  const category = document.getElementById('admin-prod-category').value;
  const brand = document.getElementById('admin-prod-brand').value || 'GAMING HUB';
  const price = parseFloat(document.getElementById('admin-prod-price').value) || 0;
  const origPrice = parseFloat(document.getElementById('admin-prod-origprice').value) || null;
  const stockStatus = document.getElementById('admin-prod-stock-status').value;
  const stockCount = parseInt(document.getElementById('admin-prod-stock-count').value) || 0;
  const desc = document.getElementById('admin-prod-desc').value || 'No description provided.';
  
  const specsText = document.getElementById('admin-prod-specs').value;
  const specsObj = {};
  specsText.split('\n').forEach(line => {
    const parts = line.split(':');
    if (parts.length >= 2) {
      const k = parts[0].trim();
      const v = parts.slice(1).join(':').trim();
      if (k && v) specsObj[k] = v;
    }
  });

  const mainImg = currentAdminModalImages.length > 0 ? currentAdminModalImages[0] : 'assets/logo.jpg';
  const galleryImgs = currentAdminModalImages.length > 0 ? currentAdminModalImages : [mainImg];

  const tempProd = {
    id: 'preview-temp',
    name: name,
    category: category,
    brand: brand,
    price: price,
    originalPrice: origPrice,
    rating: 5.0,
    reviewsCount: 1,
    inStock: stockStatus !== 'out_of_stock' && stockCount > 0,
    stockCount: stockCount,
    description: desc,
    specs: Object.keys(specsObj).length > 0 ? specsObj : { 'Category': category, 'Brand': brand },
    image: mainImg,
    images: galleryImgs
  };

  const container = document.getElementById('modal-product-content');
  container.innerHTML = `
    <!-- Gallery Column -->
    <div class="product-gallery">
      <img id="modal-main-img" src="${mainImg}" alt="${tempProd.name}" class="main-gallery-img">
      <div class="gallery-thumbs">
        ${galleryImgs.map((img, i) => `
          <img src="${img}" class="thumb-img ${i === 0 ? 'active' : ''}" onclick="switchModalImage('${img}', this)">
        `).join('')}
      </div>
    </div>

    <!-- Details Column -->
    <div class="product-detail-info">
      <div style="background: var(--neon-blue); color: #000; font-size: 0.75rem; font-weight: 800; padding: 0.2rem 0.6rem; border-radius: 12px; display: inline-block; margin-bottom: 0.5rem;">👁 ADMIN PREVIEW</div>
      <div class="product-brand">${tempProd.brand}</div>
      <h2>${tempProd.name}</h2>
      
      <div class="product-rating" style="margin-bottom: 1rem;">
        <i class="fa-solid fa-star"></i>
        <strong>${tempProd.rating}</strong>
        <span class="count">(${tempProd.reviewsCount} customer reviews)</span>
        <span class="badge-tag" style="margin-left: 1rem;">${tempProd.inStock ? 'En Stock - Expédition 24h' : 'Rupture'}</span>
      </div>

      <div class="product-price-row" style="margin-bottom: 1.5rem;">
        <span class="current-price" style="font-size: 1.8rem;">${formatPrice(tempProd.price)}</span>
        ${tempProd.originalPrice ? `<span class="original-price" style="font-size: 1.2rem;">${formatPrice(tempProd.originalPrice)}</span>` : ''}
      </div>

      <p style="color: var(--text-silver); font-size: 0.95rem; line-height: 1.6; margin-bottom: 1.5rem;">${tempProd.description}</p>

      <table class="specs-table">
        ${Object.entries(tempProd.specs).map(([k, v]) => `
          <tr>
            <td class="spec-key">${k}</td>
            <td class="spec-val">${v}</td>
          </tr>
        `).join('')}
      </table>
    </div>
  `;

  document.getElementById('product-modal').classList.add('active');
}

// Special Offers Live Countdown Timer
function startCountdownTimer() {
  let totalSeconds = (12 * 3600) + (45 * 60) + 30;

  setInterval(() => {
    if (totalSeconds <= 0) return;
    totalSeconds--;

    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    const hrsEl = document.getElementById('timer-hours');
    const minsEl = document.getElementById('timer-mins');
    const secsEl = document.getElementById('timer-secs');

    if (hrsEl) hrsEl.textContent = String(hrs).padStart(2, '0');
    if (minsEl) minsEl.textContent = String(mins).padStart(2, '0');
    if (secsEl) secsEl.textContent = String(secs).padStart(2, '0');
  }, 1000);
}

// Toast Alert System
function showToast(message, iconClass = 'fa-circle-check') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <i class="fa-solid ${iconClass}" style="color: var(--neon-blue);"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

/* ==========================================
   AI STORE THEME & VISUAL EFFECTS CUSTOMIZER
   ========================================== */
const THEME_PRESETS = {
  cyberpunk: { primary: '#00f0ff', glowAlpha: 0.35 },
  razer: { primary: '#00ff66', glowAlpha: 0.4 },
  purple: { primary: '#a855f7', glowAlpha: 0.4 },
  flame: { primary: '#ff3300', glowAlpha: 0.4 },
  gold: { primary: '#ffd700', glowAlpha: 0.4 }
};

function hexToRgba(hex, alpha) {
  let c = (hex || '#00f0ff').replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const num = parseInt(c, 16) || 61695;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

function applyThemePreset(presetKey) {
  const preset = THEME_PRESETS[presetKey] || THEME_PRESETS.cyberpunk;
  const colorPicker = document.getElementById('theme-color-primary');
  const glowRange = document.getElementById('theme-glow-range');

  if (colorPicker) colorPicker.value = preset.primary;
  if (glowRange) glowRange.value = preset.glowAlpha;

  updateCustomTheme();
}

function updateCustomTheme() {
  const primaryInput = document.getElementById('theme-color-primary');
  const glowInput = document.getElementById('theme-glow-range');

  const primary = primaryInput ? primaryInput.value : '#00f0ff';
  const glowAlpha = glowInput ? parseFloat(glowInput.value) : 0.4;
  const glowColor = hexToRgba(primary, glowAlpha);
  const borderNeon = hexToRgba(primary, 0.3);

  document.documentElement.style.setProperty('--neon-blue', primary);
  document.documentElement.style.setProperty('--neon-blue-glow', glowColor);
  document.documentElement.style.setProperty('--border-neon', borderNeon);
  document.documentElement.style.setProperty('--shadow-glow-blue', `0 0 25px ${glowColor}`);
}

function saveCustomTheme() {
  if (!checkAdminAuth()) {
    showToast('هاد الخيار خاص غير بالإدارة (Admin Only)', 'fa-triangle-exclamation');
    return;
  }

  const primaryInput = document.getElementById('theme-color-primary');
  const glowInput = document.getElementById('theme-glow-range');
  const presetSelect = document.getElementById('theme-preset-select');

  const themeData = {
    preset: presetSelect ? presetSelect.value : 'cyberpunk',
    primary: primaryInput ? primaryInput.value : '#00f0ff',
    glowAlpha: glowInput ? parseFloat(glowInput.value) : 0.4
  };

  localStorage.setItem('ghm_theme_customizer', JSON.stringify(themeData));
  updateCustomTheme();
  showToast('تم حفظ ثيم المتجر والإعدادات البصرية بنجاح!', 'fa-wand-magic-sparkles');
}

function loadSavedTheme() {
  const saved = localStorage.getItem('ghm_theme_customizer');
  if (!saved) return;

  try {
    const themeData = JSON.parse(saved);
    const primaryInput = document.getElementById('theme-color-primary');
    const glowInput = document.getElementById('theme-glow-range');
    const presetSelect = document.getElementById('theme-preset-select');

    if (presetSelect && themeData.preset) presetSelect.value = themeData.preset;
    if (primaryInput && themeData.primary) primaryInput.value = themeData.primary;
    if (glowInput && themeData.glowAlpha) glowInput.value = themeData.glowAlpha;

    const primary = themeData.primary || '#00f0ff';
    const glowAlpha = themeData.glowAlpha !== undefined ? themeData.glowAlpha : 0.4;
    const glowColor = hexToRgba(primary, glowAlpha);
    const borderNeon = hexToRgba(primary, 0.3);

    document.documentElement.style.setProperty('--neon-blue', primary);
    document.documentElement.style.setProperty('--neon-blue-glow', glowColor);
    document.documentElement.style.setProperty('--border-neon', borderNeon);
    document.documentElement.style.setProperty('--shadow-glow-blue', `0 0 25px ${glowColor}`);
  } catch (e) {
    console.error('Error loading customizer theme', e);
  }
}

/* ==========================================
   ADMIN STOCK NOTIFICATION & ANNOUNCEMENT MANAGER
   (IMAGE 3 POPUP NOTIFICATION MODAL SYSTEM)
   ========================================== */

const DEFAULT_ANNOUNCEMENT = {
  active: true,
  badge: 'NEW RELEASE',
  title: 'Logitech PRO X SUPERLIGHT 2 DEX',
  price: '1,899 DH',
  image: 'PIC PRODUITS/pro-x-superlight-2-dex-mouse-profile-left-angle-black-gallery-4-2-award.png',
  message: 'وصلت كمية جديدة للمخزن! متوفرة الآن للطلب المباشر والتوصيل السريع.',
  productId: 'ghm-m01'
};

function getAnnouncementData() {
  try {
    const saved = localStorage.getItem('ghm_active_announcement');
    return saved ? JSON.parse(saved) : DEFAULT_ANNOUNCEMENT;
  } catch (e) {
    return DEFAULT_ANNOUNCEMENT;
  }
}

function initAdminAnnouncementForm() {
  const data = getAnnouncementData();
  const activeInput = document.getElementById('admin-announcement-active');
  const badgeInput = document.getElementById('admin-announcement-badge');
  const titleInput = document.getElementById('admin-announcement-title');
  const priceInput = document.getElementById('admin-announcement-price');
  const imageInput = document.getElementById('admin-announcement-image');
  const descInput = document.getElementById('admin-announcement-desc');
  const selectProd = document.getElementById('admin-announcement-select-product');

  if (activeInput) activeInput.checked = data.active !== false;
  if (badgeInput) badgeInput.value = data.badge || 'NEW RELEASE';
  if (titleInput) titleInput.value = data.title || '';
  if (priceInput) priceInput.value = data.price || '';
  if (imageInput) imageInput.value = data.image || '';
  if (descInput) descInput.value = data.message || '';

  // Populate Stock Select Dropdown
  if (selectProd && Array.isArray(appState.products)) {
    selectProd.innerHTML = `<option value="">-- Choose a Product to Notify Users About --</option>` +
      appState.products.map(p => `<option value="${p.id}">${p.name} (${formatPrice(p.price)})</option>`).join('');
    if (data.productId) selectProd.value = data.productId;
  }
}

function autoFillAnnouncementFromStock(prodId) {
  if (!prodId) return;
  const prod = appState.products.find(p => p.id === prodId);
  if (!prod) return;

  const titleInput = document.getElementById('admin-announcement-title');
  const priceInput = document.getElementById('admin-announcement-price');
  const imageInput = document.getElementById('admin-announcement-image');
  const badgeInput = document.getElementById('admin-announcement-badge');
  const descInput = document.getElementById('admin-announcement-desc');

  if (titleInput) titleInput.value = prod.name;
  if (priceInput) priceInput.value = formatPrice(prod.price);
  if (imageInput) imageInput.value = prod.image || 'assets/logo.jpg';
  if (badgeInput && !badgeInput.value) badgeInput.value = prod.isNew ? 'NEW RELEASE' : 'STOCK ARRIVAL';
  if (descInput) descInput.value = `وصلت كمية جديدة من ${prod.name} إلى المخزن! اطلبها الآن بـ ${formatPrice(prod.price)}.`;
}

// Inter-tab & Cross-window Live Broadcast Channel
let announcementChannel = null;
if ('BroadcastChannel' in window) {
  try {
    announcementChannel = new BroadcastChannel('ghm_announcements_channel');
    announcementChannel.onmessage = (event) => {
      if (event.data && event.data.type === 'NEW_ANNOUNCEMENT') {
        localStorage.removeItem('ghm_announcement_dismissed');
        renderAnnouncementModalUI(event.data.payload);
        const modal = document.getElementById('user-announcement-modal');
        if (modal) modal.classList.add('active');
        showToast('🔔 New Stock Alert / Announcement received!', 'fa-bullhorn');
      }
    };
  } catch (e) {
    console.warn('BroadcastChannel not supported', e);
  }
}

// Storage event listener fallback for instant popup in all open tabs
window.addEventListener('storage', (e) => {
  if (e.key === 'ghm_active_announcement' && e.newValue) {
    try {
      const data = JSON.parse(e.newValue);
      if (data && data.active) {
        localStorage.removeItem('ghm_announcement_dismissed');
        renderAnnouncementModalUI(data);
        const modal = document.getElementById('user-announcement-modal');
        if (modal) modal.classList.add('active');
        showToast('🔔 New Stock Alert published!', 'fa-bullhorn');
      }
    } catch (err) {}
  }
});

// Request Web Native Notification Permission for Mobile & Desktop
function requestWebNotificationPermission() {
  if (!('Notification' in window)) {
    showToast('Browser Push Notifications not supported in this browser.', 'fa-triangle-exclamation');
    return;
  }

  if (Notification.permission === 'granted') {
    showToast('Push Notifications are ALREADY ENABLED! 🔔', 'fa-bell');
    return;
  }

  Notification.requestPermission().then((permission) => {
    if (permission === 'granted') {
      showToast('Push Notifications enabled for Phone & PC! 📱💻', 'fa-circle-check');
      sendNativeWebNotification({
        badge: 'GAMING HUB MA',
        title: 'Stock Notifications Activated! 🎮',
        price: '',
        image: 'assets/logo.jpg',
        message: 'You will receive instant alerts for new stock arrivals & hot deals.'
      });
    } else {
      showToast('Notification permission denied.', 'fa-xmark');
    }
  });
}

// Send Native Web Notification to Device OS
function sendNativeWebNotification(data) {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }

  try {
    const title = `${data.badge || 'GAMING HUB MA'}: ${data.title}`;
    const bodyText = (data.price ? `${data.price} | ` : '') + (data.message || 'New stock update! Click to view.');
    const iconImg = data.image || 'assets/logo.jpg';

    const notif = new Notification(title, {
      body: bodyText,
      icon: iconImg,
      badge: 'favicon-32x32.png',
      tag: 'ghm-stock-alert-' + Date.now(),
      renotify: true,
      requireInteraction: true
    });

    notif.onclick = function(e) {
      e.preventDefault();
      window.focus();
      renderAnnouncementModalUI(data);
      const modal = document.getElementById('user-announcement-modal');
      if (modal) modal.classList.add('active');
      notif.close();
    };
  } catch (err) {
    console.error('Error triggering native notification:', err);
  }
}

function saveAdminAnnouncementNotification() {
  if (!checkAdminAuth()) {
    showToast('Admin Access Only', 'fa-triangle-exclamation');
    return;
  }

  const activeInput = document.getElementById('admin-announcement-active');
  const badgeInput = document.getElementById('admin-announcement-badge');
  const titleInput = document.getElementById('admin-announcement-title');
  const priceInput = document.getElementById('admin-announcement-price');
  const imageInput = document.getElementById('admin-announcement-image');
  const descInput = document.getElementById('admin-announcement-desc');
  const selectProd = document.getElementById('admin-announcement-select-product');

  const announcementData = {
    active: activeInput ? activeInput.checked : true,
    badge: badgeInput ? badgeInput.value.trim() : 'NEW RELEASE',
    title: titleInput ? titleInput.value.trim() : 'Logitech PRO X SUPERLIGHT 2 DEX',
    price: priceInput ? priceInput.value.trim() : '1,899 DH',
    image: imageInput ? imageInput.value.trim() : 'PIC PRODUITS/pro-x-superlight-2-dex-mouse-profile-left-angle-black-gallery-4-2-award.png',
    message: descInput ? descInput.value.trim() : '',
    productId: selectProd ? selectProd.value : ''
  };

  localStorage.setItem('ghm_active_announcement', JSON.stringify(announcementData));
  
  // Clear user dismissal so all users get the notification immediately
  localStorage.removeItem('ghm_announcement_dismissed');

  // Broadcast instantly to all open tabs
  if (announcementChannel) {
    announcementChannel.postMessage({ type: 'NEW_ANNOUNCEMENT', payload: announcementData });
  }

  // Send native browser system notification to Phone & PC
  sendNativeWebNotification(announcementData);

  // Instantly pop up on the admin/active screen as well
  renderAnnouncementModalUI(announcementData);
  const modal = document.getElementById('user-announcement-modal');
  if (modal) modal.classList.add('active');

  showToast('📢 Notification Published & Pushed to all users & devices!', 'fa-paper-plane');
}

function resetUserAnnouncementDismissals() {
  if (!checkAdminAuth()) {
    showToast('Admin Access Only', 'fa-triangle-exclamation');
    return;
  }
  localStorage.removeItem('ghm_announcement_dismissed');
  showToast('🔄 Reset user dismissals! All users will see the notification again.', 'fa-rotate-left');
}

function previewAnnouncementNotification() {
  const activeInput = document.getElementById('admin-announcement-active');
  const badgeInput = document.getElementById('admin-announcement-badge');
  const titleInput = document.getElementById('admin-announcement-title');
  const priceInput = document.getElementById('admin-announcement-price');
  const imageInput = document.getElementById('admin-announcement-image');
  const descInput = document.getElementById('admin-announcement-desc');
  const selectProd = document.getElementById('admin-announcement-select-product');

  const previewData = {
    active: true,
    badge: badgeInput ? badgeInput.value.trim() || 'NEW RELEASE' : 'NEW RELEASE',
    title: titleInput ? titleInput.value.trim() || 'Logitech PRO X SUPERLIGHT 2 DEX' : 'Logitech PRO X SUPERLIGHT 2 DEX',
    price: priceInput ? priceInput.value.trim() || '1,899 DH' : '1,899 DH',
    image: imageInput ? imageInput.value.trim() || 'PIC PRODUITS/pro-x-superlight-2-dex-mouse-profile-left-angle-black-gallery-4-2-award.png' : 'PIC PRODUITS/pro-x-superlight-2-dex-mouse-profile-left-angle-black-gallery-4-2-award.png',
    message: descInput ? descInput.value.trim() : '',
    productId: selectProd ? selectProd.value : ''
  };

  renderAnnouncementModalUI(previewData);
  const modal = document.getElementById('user-announcement-modal');
  if (modal) modal.classList.add('active');
}

function checkAndShowAnnouncementNotification() {
  const data = getAnnouncementData();
  if (!data || !data.active) return;

  const dismissed = localStorage.getItem('ghm_announcement_dismissed');
  if (dismissed) return;

  renderAnnouncementModalUI(data);
  const modal = document.getElementById('user-announcement-modal');
  if (modal) modal.classList.add('active');
}

function renderAnnouncementModalUI(data) {
  const badgeEl = document.getElementById('announcement-badge-text');
  const titleEl = document.getElementById('announcement-title-text');
  const priceEl = document.getElementById('announcement-price-text');
  const imgEl = document.getElementById('announcement-image-img');
  const msgEl = document.getElementById('announcement-message-text');

  if (badgeEl) badgeEl.textContent = data.badge || 'NEW RELEASE';
  if (titleEl) titleEl.textContent = data.title || 'Logitech PRO X SUPERLIGHT 2 DEX';
  if (priceEl) priceEl.textContent = data.price || '1,899 DH';
  if (imgEl) imgEl.src = data.image || 'PIC PRODUITS/pro-x-superlight-2-dex-mouse-profile-left-angle-black-gallery-4-2-award.png';
  
  if (msgEl) {
    if (data.message) {
      msgEl.textContent = data.message;
      msgEl.style.display = 'block';
    } else {
      msgEl.style.display = 'none';
    }
  }
}

function closeAnnouncementModal() {
  const modal = document.getElementById('user-announcement-modal');
  if (modal) modal.classList.remove('active');
}

function handleAnnouncementAccept() {
  const data = getAnnouncementData();
  localStorage.setItem('ghm_announcement_dismissed', 'accepted');
  closeAnnouncementModal();

  if (data && data.productId && typeof openProductModal === 'function') {
    openProductModal(data.productId);
  } else {
    showView('shop');
  }

  showToast('Product details opened!', 'fa-circle-check');
}

function handleAnnouncementRefuse() {
  localStorage.setItem('ghm_announcement_dismissed', 'refused');
  closeAnnouncementModal();
  showToast('Notification refused (تم إلغاء الإشعار)', 'fa-xmark');
}

/* ==========================================================================
   3D MECHANICAL SWITCH SOUND TESTER ENGINE & CONTROLLER
   ========================================================================== */

const SWITCH_PROFILES_DATA = {
  red: {
    name: 'Red Linear',
    arName: 'سويتش أحمر (Red Linear)',
    type: 'Linear (خطي)',
    force: '45g',
    actuation: '2.0 mm',
    travel: '4.0 mm',
    soundLevel: 'Quiet Thock 🔉',
    bestFor: '💡 <strong>أفضل خيار لـ:</strong> الألعاب السريعة والأجواء الهادئة، يعطي ضغطاً سلسًا وسريعاً بدون صوت طقطقة.',
    color: '#ef4444',
    rgbColor: '#00f0ff',
    baseFreq: 280,
    endFreq: 55,
    qFactor: 3.5,
    noiseMix: 0.15,
    thockDecay: 0.045
  },
  blue: {
    name: 'Blue Clicky',
    arName: 'سويتش أزرق (Blue Clicky)',
    type: 'Clicky (صوتي ملموس)',
    force: '60g',
    actuation: '2.2 mm',
    travel: '4.0 mm',
    soundLevel: 'Loud Crisp Snap 🔊',
    bestFor: '💡 <strong>أفضل خيار لـ:</strong> الكتابة وعشاق صوت الكليكي العالي التفاعلي، يعطي إحساساً ميكانيكياً واضحاً جداً.',
    color: '#3b82f6',
    rgbColor: '#3b82f6',
    baseFreq: 320,
    endFreq: 75,
    qFactor: 8.0,
    noiseMix: 0.45,
    thockDecay: 0.035,
    clickSnapFreq: 3200
  },
  brown: {
    name: 'Brown Tactile',
    arName: 'سويتش بني (Brown Tactile)',
    type: 'Tactile (لمسي هادئ)',
    force: '55g',
    actuation: '2.0 mm',
    travel: '4.0 mm',
    soundLevel: 'Medium Thock 🔉',
    bestFor: '💡 <strong>أفضل خيار لـ:</strong> المزيج المالي بين الجيمينج والكتابة في المكتب بدون إزعاج من حولك.',
    color: '#b45309',
    rgbColor: '#f59e0b',
    baseFreq: 260,
    endFreq: 60,
    qFactor: 4.5,
    noiseMix: 0.22,
    thockDecay: 0.05
  },
  yellow: {
    name: 'Gateron Yellow',
    arName: 'سويتش أصفر (Gateron Yellow)',
    type: 'Pre-Lubed Linear (خطي مزيت)',
    force: '50g',
    actuation: '2.0 mm',
    travel: '4.0 mm',
    soundLevel: 'Deep Creamy Thock 🔊',
    bestFor: '💡 <strong>أفضل خيار لـ:</strong> محبي الصوت العميق الفاخر (Deep Thock)، يأتي مزيتاً مسبقاً لحركة فائقة النعومة.',
    color: '#eab308',
    rgbColor: '#eab308',
    baseFreq: 220,
    endFreq: 48,
    qFactor: 3.0,
    noiseMix: 0.10,
    thockDecay: 0.065
  },
  silent: {
    name: 'Silent Pink',
    arName: 'سويتش وردي صامت (Silent Pink)',
    type: 'Silent Linear (صامت)',
    force: '40g',
    actuation: '1.9 mm',
    travel: '3.8 mm',
    soundLevel: 'Whisper Muted 🔇',
    bestFor: '💡 <strong>أفضل خيار لـ:</strong> البث المباشر (Streaming)، وغرف النوم والعمل الليلي بدون أي ضوضاء إطلاقاً.',
    color: '#ec4899',
    rgbColor: '#ec4899',
    baseFreq: 180,
    endFreq: 40,
    qFactor: 2.0,
    noiseMix: 0.05,
    thockDecay: 0.03
  },
  optical: {
    name: 'Optical Rapid Trigger',
    arName: 'سويتش مغناطيسي (Optical Rapid Trigger)',
    type: 'Magnetic Hall Effect (مغناطيسي ضوئي)',
    force: '35g',
    actuation: '0.1 mm - 4.0 mm',
    travel: '4.0 mm',
    soundLevel: 'High-Tech Metallic Tap ⚡',
    bestFor: '💡 <strong>أفضل خيار لـ:</strong> بطولات Esports وألعاب Valorant & CS2 لاستجابة فائقة السرعة بدون تأخير.',
    color: '#a855f7',
    rgbColor: '#a855f7',
    baseFreq: 360,
    endFreq: 90,
    qFactor: 6.0,
    noiseMix: 0.25,
    thockDecay: 0.03
  },
  black: {
    name: 'Black Heavy',
    arName: 'سويتش أسود ثقيل (Black Heavy)',
    type: 'Heavy Linear (خطي ثقيل)',
    force: '60g',
    actuation: '2.0 mm',
    travel: '4.0 mm',
    soundLevel: 'Heavy Deep Bass 🔊',
    bestFor: '💡 <strong>أفضل خيار لـ:</strong> أصحاب الضغطة القوية والمستقرة، يدعم تفادي الضغطات الخاطئة أثناء اللعب.',
    color: '#475569',
    rgbColor: '#ef4444',
    baseFreq: 190,
    endFreq: 42,
    qFactor: 3.2,
    noiseMix: 0.12,
    thockDecay: 0.07
  },
  silver: {
    name: 'Speed Silver',
    arName: 'سويتش فضي سريع (Speed Silver)',
    type: 'Speed Linear (سريع جداً)',
    force: '45g',
    actuation: '1.2 mm',
    travel: '3.4 mm',
    soundLevel: 'Short Crisp Tap ⚡',
    bestFor: '💡 <strong>أفضل خيار لـ:</strong> ردود الفعل الخاطفة والمسافة القصيرة للضغط.',
    color: '#cbd5e1',
    rgbColor: '#00f0ff',
    baseFreq: 310,
    endFreq: 68,
    qFactor: 4.8,
    noiseMix: 0.038
  }
};

let switchTesterState = {
  currentSwitch: 'red',
  deskMat: true,
  keycapMaterial: 'pbt',
  volume: 0.85,
  pitch: 100,
  keyCount: 0,
  typingStartTime: null,
  isMouseDown: false
};

let switchAudioCtx = null;

function getAudioContext() {
  if (!switchAudioCtx) {
    const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
    if (AudioCtxClass) {
      switchAudioCtx = new AudioCtxClass();
    }
  }
  if (switchAudioCtx && switchAudioCtx.state === 'suspended') {
    switchAudioCtx.resume();
  }
  return switchAudioCtx;
}

// Procedural Web Audio API Mechanical Switch Sound Synthesizer
function playSwitchSound(switchType = switchTesterState.currentSwitch, isRelease = false) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const profile = SWITCH_PROFILES_DATA[switchType] || SWITCH_PROFILES_DATA.red;
    const now = ctx.currentTime;

    const masterGain = ctx.createGain();
    const vol = isRelease ? switchTesterState.volume * 0.45 : switchTesterState.volume;
    masterGain.gain.setValueAtTime(vol, now);

    // Optional Desk Mat Low-Pass Filter (Dampens high noise, enriches deep thock)
    let outputNode = masterGain;
    if (switchTesterState.deskMat) {
      const deskMatFilter = ctx.createBiquadFilter();
      deskMatFilter.type = 'lowpass';
      deskMatFilter.frequency.setValueAtTime(profile.name === 'Blue Clicky' ? 2400 : 750, now);
      masterGain.connect(deskMatFilter);
      deskMatFilter.connect(ctx.destination);
    } else {
      masterGain.connect(ctx.destination);
    }

    // Pitch & Keycap Modifier (PBT = lower pitch, ABS = higher pitch)
    const pitchModifier = (switchTesterState.pitch / 100) * (switchTesterState.keycapMaterial === 'pbt' ? 0.92 : 1.08);

    // 1. Thock Oscillator (Body Impact Sound)
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();

    const startF = profile.baseFreq * pitchModifier * (isRelease ? 1.25 : 1.0);
    const endF = profile.endFreq * pitchModifier;
    const duration = isRelease ? profile.thockDecay * 0.7 : profile.thockDecay;

    osc.type = switchType === 'yellow' || switchType === 'black' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endF), now + duration);

    oscGain.gain.setValueAtTime(isRelease ? 0.35 : 0.8, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(oscGain);
    oscGain.connect(outputNode);

    osc.start(now);
    osc.stop(now + duration + 0.01);

    // 2. Click Snap Noise / Mechanical Bump
    if (!isRelease && (profile.noiseMix > 0.02 || profile.clickSnapFreq)) {
      const bufferSize = Math.floor(ctx.sampleRate * (profile.clickSnapFreq ? 0.015 : 0.025));
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;

      const noiseFilter = ctx.createBiquadFilter();
      if (profile.clickSnapFreq) {
        // High pitched clicky snap (Blue switch)
        noiseFilter.type = 'bandpass';
        noiseFilter.frequency.setValueAtTime(profile.clickSnapFreq * pitchModifier, now);
        noiseFilter.Q.setValueAtTime(profile.qFactor || 6.0, now);
      } else {
        // General housing friction/bottoming clack
        noiseFilter.type = 'highpass';
        noiseFilter.frequency.setValueAtTime(1200 * pitchModifier, now);
      }

      const noiseGain = ctx.createGain();
      const nGainVal = profile.noiseMix * (switchTesterState.keycapMaterial === 'abs' ? 1.3 : 0.9);
      noiseGain.gain.setValueAtTime(nGainVal, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + (profile.clickSnapFreq ? 0.015 : 0.025));

      whiteNoise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(outputNode);

      whiteNoise.start(now);
    }
  } catch (err) {
    console.error('Audio synthesis error:', err);
  }
}

// Open / Close Modal Controller
function openSwitchSoundModal(switchType = 'red') {
  const modal = document.getElementById('switch-sound-modal');
  if (!modal) return;

  selectSwitchType(switchType);
  renderVirtualKeyboardDeck();
  drawForceCurveGraph(switchTesterState.currentSwitch, 0);

  modal.classList.add('active');

  // Request audio permission resume on open
  getAudioContext();
}

function closeSwitchSoundModal() {
  const modal = document.getElementById('switch-sound-modal');
  if (modal) modal.classList.remove('active');
}

// Select Switch Type
function selectSwitchType(type) {
  if (!SWITCH_PROFILES_DATA[type]) type = 'red';
  switchTesterState.currentSwitch = type;

  const profile = SWITCH_PROFILES_DATA[type];

  // Update pills active state
  document.querySelectorAll('.switch-pill-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-switch') === type) btn.classList.add('active');
  });

  // Update Stage Badge
  const stageBadge = document.getElementById('active-switch-label-badge');
  if (stageBadge) {
    stageBadge.textContent = `${profile.name} Switch`;
    stageBadge.style.color = profile.color;
    stageBadge.style.borderColor = profile.color;
    stageBadge.style.background = profile.color + '22';
  }

  // Update Keycap & Stem styling
  const stem = document.getElementById('stem-3d');
  if (stem) stem.style.background = profile.color;

  const rgbGlow = document.getElementById('switch-rgb-glow');
  if (rgbGlow) {
    rgbGlow.style.background = `radial-gradient(circle, ${profile.rgbColor}66 0%, transparent 70%)`;
  }

  // Update Specs Panel
  const specsTitle = document.getElementById('switch-specs-title');
  if (specsTitle) specsTitle.textContent = `${profile.name} Characteristics`;

  const typeVal = document.getElementById('spec-type-val');
  if (typeVal) typeVal.textContent = profile.type;

  const forceVal = document.getElementById('spec-force-val');
  if (forceVal) forceVal.textContent = profile.force;

  const actuationVal = document.getElementById('spec-actuation-val');
  if (actuationVal) actuationVal.textContent = profile.actuation;

  const soundVal = document.getElementById('spec-sound-val');
  if (soundVal) soundVal.textContent = profile.soundLevel;

  const bestFor = document.getElementById('switch-best-for-text');
  if (bestFor) bestFor.innerHTML = profile.bestFor;

  // Update CTA text
  const ctaText = document.getElementById('switch-cta-text');
  if (ctaText) ctaText.textContent = `تسوق كيبوردات ${profile.name} (Shop Keyboards)`;

  // Redraw Graph
  drawForceCurveGraph(type, 0);

  // Play test sound
  playSwitchSound(type, false);
}

// 3D Switch Press Down / Release Events
function handleSwitchPressDown() {
  switchTesterState.isMouseDown = true;
  const assembly = document.getElementById('switch-assembly');
  if (assembly) assembly.classList.add('pressed');

  const meterFill = document.getElementById('actuation-meter-fill');
  if (meterFill) meterFill.style.width = '100%';

  const spring = document.getElementById('spring-3d');
  if (spring) spring.style.height = '12px';

  playSwitchSound(switchTesterState.currentSwitch, false);
  drawForceCurveGraph(switchTesterState.currentSwitch, 4.0);

  // Randomize keycap label
  const keycapLabel = document.getElementById('keycap-label');
  if (keycapLabel) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    keycapLabel.textContent = chars.charAt(Math.floor(Math.random() * chars.length));
  }
}

function handleSwitchPressUp() {
  if (!switchTesterState.isMouseDown) return;
  switchTesterState.isMouseDown = false;

  const assembly = document.getElementById('switch-assembly');
  if (assembly) assembly.classList.remove('pressed');

  const meterFill = document.getElementById('actuation-meter-fill');
  if (meterFill) meterFill.style.width = '0%';

  const spring = document.getElementById('spring-3d');
  if (spring) spring.style.height = '25px';

  playSwitchSound(switchTesterState.currentSwitch, true);
  drawForceCurveGraph(switchTesterState.currentSwitch, 0);
}

// Force Curve Graph Canvas Renderer
function drawForceCurveGraph(type, currentDepth = 0) {
  const canvas = document.getElementById('force-curve-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  const profile = SWITCH_PROFILES_DATA[type] || SWITCH_PROFILES_DATA.red;
  const parseGram = parseInt(profile.force) || 45;

  // Grid background
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;

  for (let x = 0; x <= w; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 25) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Draw Force Curve Path
  ctx.beginPath();
  ctx.strokeStyle = profile.color;
  ctx.lineWidth = 3;

  const startY = h - 25;
  const bottomOutY = h - (parseGram / 80) * (h - 30);

  ctx.moveTo(20, startY);

  if (type === 'blue' || type === 'brown') {
    // Tactile / Clicky bump curve
    const bumpX = w * 0.35;
    const bumpY = bottomOutY - 18;
    ctx.quadraticCurveTo(bumpX * 0.6, bumpY, bumpX, bumpY);
    ctx.quadraticCurveTo(w * 0.5, startY + 15, w * 0.85, bottomOutY);
  } else {
    // Smooth linear curve
    ctx.lineTo(w * 0.85, bottomOutY);
  }

  ctx.stroke();

  // Current Depth Indicator Dot
  if (currentDepth > 0) {
    const curX = 20 + (currentDepth / 4.0) * (w * 0.85 - 20);
    const curY = startY - (currentDepth / 4.0) * (startY - bottomOutY);

    ctx.beginPath();
    ctx.arc(curX, curY, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#00f0ff';
    ctx.fill();
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 10;
  }

  // Update Force Display Text
  const display = document.getElementById('force-val-display');
  if (display) {
    display.textContent = `${Math.round((currentDepth / 4.0) * parseGram)}g / ${currentDepth.toFixed(1)}mm`;
  }
}

// Audio Tuning & Mods Controls
function toggleDeskMatMod() {
  const cb = document.getElementById('mod-deskmat-checkbox');
  if (cb) {
    switchTesterState.deskMat = cb.checked;
    showToast(switchTesterState.deskMat ? 'Deskmat Mod Enabled (Deep Bass)' : 'Deskmat Mod Off (Clackier)', 'fa-rug');
  }
}

function setKeycapMaterial(mat) {
  switchTesterState.keycapMaterial = mat;
  const pbtBtn = document.getElementById('keycap-mat-pbt');
  const absBtn = document.getElementById('keycap-mat-abs');

  if (pbtBtn && absBtn) {
    pbtBtn.classList.toggle('active', mat === 'pbt');
    absBtn.classList.toggle('active', mat === 'abs');
  }
  showToast(`Keycap Material: ${mat.toUpperCase()}`, 'fa-cube');
}

function updateSwitchVolume(val) {
  switchTesterState.volume = parseInt(val) / 100;
  const display = document.getElementById('volume-val-text');
  if (display) display.textContent = `${val}%`;
}

function updateSwitchPitch(val) {
  switchTesterState.pitch = parseInt(val);
  const display = document.getElementById('pitch-val-text');
  if (display) display.textContent = val == 100 ? 'Normal' : val > 100 ? 'Higher Clack' : 'Lower Thock';
}

function playComparisonSound(type) {
  selectSwitchType(type);
  handleSwitchPressDown();
  setTimeout(() => handleSwitchPressUp(), 150);
}

// Render Virtual Keyboard Deck
const VK_LAYOUT = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', 'vk-back'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'vk-enter'],
  ['Z', 'X', 'C', 'V', 'vk-space', 'B', 'N', 'M']
];

function renderVirtualKeyboardDeck() {
  const deck = document.getElementById('virtual-keyboard-deck');
  if (!deck) return;

  let html = '';
  VK_LAYOUT.forEach(row => {
    row.forEach(k => {
      if (k === 'vk-space') {
        html += `<div class="vk-key vk-space" data-key="SPACE">SPACEBAR</div>`;
      } else if (k === 'vk-enter') {
        html += `<div class="vk-key vk-enter" data-key="ENTER">ENTER</div>`;
      } else if (k === 'vk-back') {
        html += `<div class="vk-key vk-back" data-key="BACKSPACE">BACK</div>`;
      } else {
        html += `<div class="vk-key" data-key="${k}">${k}</div>`;
      }
    });
  });

  deck.innerHTML = html;
}

function highlightVirtualKey(keyName) {
  const cleanKey = keyName.toUpperCase();
  const keys = document.querySelectorAll('.vk-key');
  keys.forEach(k => {
    const dataK = k.getAttribute('data-key');
    if (dataK === cleanKey || (cleanKey === ' ' && dataK === 'SPACE') || (cleanKey === 'ENTER' && dataK === 'ENTER')) {
      k.classList.add('active');
    }
  });
}

function unhighlightVirtualKeys() {
  document.querySelectorAll('.vk-key').forEach(k => k.classList.remove('active'));
}

// Interactive Typing Sound Test & Metrics
function handleTypingKeyDown(e) {
  playSwitchSound(switchTesterState.currentSwitch, false);
  highlightVirtualKey(e.key);

  const assembly = document.getElementById('switch-assembly');
  if (assembly) assembly.classList.add('pressed');

  const keycapLabel = document.getElementById('keycap-label');
  if (keycapLabel && e.key.length === 1) {
    keycapLabel.textContent = e.key.toUpperCase();
  }
}

function handleTypingKeyUp(e) {
  playSwitchSound(switchTesterState.currentSwitch, true);
  unhighlightVirtualKeys();

  const assembly = document.getElementById('switch-assembly');
  if (assembly) assembly.classList.remove('pressed');
}

function handleTypingTestInput(e) {
  switchTesterState.keyCount++;

  if (!switchTesterState.typingStartTime) {
    switchTesterState.typingStartTime = Date.now();
  }

  const elapsedMins = (Date.now() - switchTesterState.typingStartTime) / 60000;
  const words = e.target.value.trim().split(/\s+/).filter(Boolean).length;
  const wpm = elapsedMins > 0 ? Math.round(words / elapsedMins) : 0;

  const wpmEl = document.getElementById('typing-wpm-val');
  if (wpmEl) wpmEl.textContent = wpm;

  const keysEl = document.getElementById('typing-keys-val');
  if (keysEl) keysEl.textContent = switchTesterState.keyCount;
}

// CTA Navigation to Shop Keyboards
function shopKeyboardsWithSelectedSwitch() {
  closeSwitchSoundModal();
  showView('shop');
  filterByCategory('Keyboards');
  showToast(`Filtering keyboards with ${SWITCH_PROFILES_DATA[switchTesterState.currentSwitch].name}`, 'fa-filter');
}

/* ==========================================================================
   SMART CUSTOM PC BUILDER & COMPATIBILITY CHECKER CONTROLLER
   ========================================================================== */

const PC_PRESETS = {
  budget: {
    cpu: 'cpu-i5',
    gpu: 'gpu-4060',
    mobo: 'mobo-b760',
    ram: 'ram-16',
    ssd: 'ssd-1tb',
    psu: 'psu-650',
    case: 'case-msi'
  },
  pro: {
    cpu: 'cpu-r5',
    gpu: 'gpu-4070',
    mobo: 'mobo-b650',
    ram: 'ram-32',
    ssd: 'ssd-2tb',
    psu: 'psu-750',
    case: 'case-h6'
  },
  extreme: {
    cpu: 'cpu-r7',
    gpu: 'gpu-4090',
    mobo: 'mobo-b650',
    ram: 'ram-64',
    ssd: 'ssd-2tb',
    psu: 'psu-1000',
    case: 'case-h6'
  }
};

function updatePCBuilderState() {
  const cpuSelect = document.getElementById('pc-select-cpu');
  const gpuSelect = document.getElementById('pc-select-gpu');
  const moboSelect = document.getElementById('pc-select-mobo');
  const ramSelect = document.getElementById('pc-select-ram');
  const ssdSelect = document.getElementById('pc-select-ssd');
  const psuSelect = document.getElementById('pc-select-psu');
  const caseSelect = document.getElementById('pc-select-case');

  if (!cpuSelect || !gpuSelect || !moboSelect) return;

  const getOpt = (sel) => sel.options[sel.selectedIndex] || {};

  const cpuOpt = getOpt(cpuSelect);
  const gpuOpt = getOpt(gpuSelect);
  const moboOpt = getOpt(moboSelect);
  const ramOpt = getOpt(ramSelect);
  const ssdOpt = getOpt(ssdSelect);
  const psuOpt = getOpt(psuSelect);
  const caseOpt = getOpt(caseSelect);

  // Price Calculation
  const cpuPrice = parseInt(cpuOpt.getAttribute('data-price')) || 0;
  const gpuPrice = parseInt(gpuOpt.getAttribute('data-price')) || 0;
  const moboPrice = parseInt(moboOpt.getAttribute('data-price')) || 0;
  const ramPrice = parseInt(ramOpt.getAttribute('data-price')) || 0;
  const ssdPrice = parseInt(ssdOpt.getAttribute('data-price')) || 0;
  const psuPrice = parseInt(psuOpt.getAttribute('data-price')) || 0;
  const casePrice = parseInt(caseOpt.getAttribute('data-price')) || 0;

  const totalPrice = cpuPrice + gpuPrice + moboPrice + ramPrice + ssdPrice + psuPrice + casePrice;

  // Individual price labels update
  const cpuP = document.getElementById('pc-selected-cpu-price'); if (cpuP) cpuP.textContent = formatPrice(cpuPrice);
  const gpuP = document.getElementById('pc-selected-gpu-price'); if (gpuP) gpuP.textContent = formatPrice(gpuPrice);
  const moboP = document.getElementById('pc-selected-mobo-price'); if (moboP) moboP.textContent = formatPrice(moboPrice);
  const ramP = document.getElementById('pc-selected-ram-price'); if (ramP) ramP.textContent = formatPrice(ramPrice);
  const ssdP = document.getElementById('pc-selected-ssd-price'); if (ssdP) ssdP.textContent = formatPrice(ssdPrice);
  const psuP = document.getElementById('pc-selected-psu-price'); if (psuP) psuP.textContent = formatPrice(psuPrice);
  const caseP = document.getElementById('pc-selected-case-price'); if (caseP) caseP.textContent = formatPrice(casePrice);

  const totalP = document.getElementById('pc-total-price'); if (totalP) totalP.textContent = formatPrice(totalPrice);

  // Wattage Calculation
  const cpuWatt = parseInt(cpuOpt.getAttribute('data-watt')) || 0;
  const gpuWatt = parseInt(gpuOpt.getAttribute('data-watt')) || 0;
  const moboWatt = parseInt(moboOpt.getAttribute('data-watt')) || 0;
  const ramWatt = parseInt(ramOpt.getAttribute('data-watt')) || 0;
  const ssdWatt = parseInt(ssdOpt.getAttribute('data-watt')) || 0;
  const caseWatt = parseInt(caseOpt.getAttribute('data-watt')) || 0;
  const baseSystemWatt = (cpuWatt || gpuWatt || moboWatt) ? 45 : 0;

  const estimatedWattage = cpuWatt + gpuWatt + moboWatt + ramWatt + ssdWatt + caseWatt + baseSystemWatt;
  const wattText = document.getElementById('pc-wattage-text'); if (wattText) wattText.textContent = `${estimatedWattage} W`;

  // Compatibility Checker Logic
  const cpuSocket = cpuOpt.getAttribute('data-socket');
  const moboSocket = moboOpt.getAttribute('data-socket');
  const moboDdr = moboOpt.getAttribute('data-ddr');
  const ramDdr = ramOpt.getAttribute('data-ddr');
  const psuCapacity = parseInt(psuOpt.getAttribute('data-capacity')) || 0;

  const badge = document.getElementById('pc-compat-badge');
  const details = document.getElementById('pc-compat-details');

  let errors = [];

  // Socket Match Check
  if (cpuSocket && moboSocket && cpuSocket !== moboSocket) {
    errors.push(`⚠️ Socket Mismatch: CPU (${cpuSocket}) does not fit Motherboard (${moboSocket}).`);
  }

  // RAM Match Check
  if (moboDdr && ramDdr && moboDdr !== ramDdr) {
    errors.push(`⚠️ RAM Mismatch: Motherboard requires ${moboDdr} RAM.`);
  }

  // PSU Capacity Check
  if (psuCapacity > 0 && estimatedWattage > 0) {
    const minRequiredPsu = estimatedWattage + 120;
    if (psuCapacity < minRequiredPsu) {
      errors.push(`⚠️ PSU Power Warning: Selected PSU (${psuCapacity}W) is too weak. Recommended: ${Math.ceil(minRequiredPsu / 50) * 50}W+`);
    }
  }

  if (badge) {
    if (errors.length > 0) {
      badge.textContent = '🔴 Compatibility Warning';
      badge.style.color = '#ef4444';
      if (details) details.innerHTML = errors.join('<br>');
    } else if (cpuPrice > 0 || gpuPrice > 0 || moboPrice > 0) {
      badge.textContent = '🟢 100% Compatible Build';
      badge.style.color = '#22c55e';
      if (details) details.textContent = 'All selected components match in Socket, RAM standard, and Wattage headroom.';
    } else {
      badge.textContent = '🟢 Select Components';
      badge.style.color = '#22c55e';
      if (details) details.textContent = '';
    }
  }

  // Selected Parts List Summary
  const partsList = document.getElementById('pc-build-specs-list');
  const selectedOpts = [cpuOpt, gpuOpt, moboOpt, ramOpt, ssdOpt, psuOpt, caseOpt].filter(o => o.value);

  if (partsList) {
    if (selectedOpts.length === 0) {
      partsList.innerHTML = '<li style="color: var(--text-muted);">No components selected yet.</li>';
    } else {
      partsList.innerHTML = selectedOpts.map(o => `
        <li style="display: flex; justify-content: space-between; gap: 0.5rem;">
          <span style="color: #fff; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${o.getAttribute('data-name')}</span>
          <strong style="color: var(--neon-blue); font-size: 0.8rem;">${formatPrice(parseInt(o.getAttribute('data-price')) || 0)}</strong>
        </li>
      `).join('');
    }
  }
}

function loadPCBuilderPreset(presetKey) {
  const preset = PC_PRESETS[presetKey];
  if (!preset) return;

  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  setVal('pc-select-cpu', preset.cpu || '');
  setVal('pc-select-gpu', preset.gpu || '');
  setVal('pc-select-mobo', preset.mobo || '');
  setVal('pc-select-ram', preset.ram || '');
  setVal('pc-select-ssd', preset.ssd || '');
  setVal('pc-select-psu', preset.psu || '');
  setVal('pc-select-case', preset.case || '');

  updatePCBuilderState();
  showToast(`Loaded ${presetKey.toUpperCase()} PC Build Preset!`, 'fa-bolt');
}

function resetPCBuilder() {
  document.querySelectorAll('#view-pcbuilder select').forEach(s => s.value = '');
  updatePCBuilderState();
  showToast('PC Builder selection reset', 'fa-rotate-left');
}

function orderPCBuildViaWhatsApp() {
  const getOpt = (id) => {
    const sel = document.getElementById(id);
    return sel && sel.selectedIndex > 0 ? sel.options[sel.selectedIndex].getAttribute('data-name') : null;
  };

  const cpu = getOpt('pc-select-cpu');
  const gpu = getOpt('pc-select-gpu');
  const mobo = getOpt('pc-select-mobo');
  const ram = getOpt('pc-select-ram');
  const ssd = getOpt('pc-select-ssd');
  const psu = getOpt('pc-select-psu');
  const pcCase = getOpt('pc-select-case');

  if (!cpu && !gpu) {
    showToast('Please select at least CPU or GPU to order your build!', 'fa-triangle-exclamation');
    return;
  }

  const totalPriceEl = document.getElementById('pc-total-price');
  const totalPriceText = totalPriceEl ? totalPriceEl.textContent : '0 DH';
  
  const wattEl = document.getElementById('pc-wattage-text');
  const wattage = wattEl ? wattEl.textContent : '0 W';

  let msg = `Hello GAMING HUB MA,%0A%0AI would like to order a Custom Gaming PC Build:%0A%0A`;
  if (cpu) msg += `🖥️ *CPU:* ${encodeURIComponent(cpu)}%0A`;
  if (gpu) msg += `🎮 *GPU:* ${encodeURIComponent(gpu)}%0A`;
  if (mobo) msg += `🔌 *Motherboard:* ${encodeURIComponent(mobo)}%0A`;
  if (ram) msg += `⚡ *RAM:* ${encodeURIComponent(ram)}%0A`;
  if (ssd) msg += `💾 *SSD:* ${encodeURIComponent(ssd)}%0A`;
  if (psu) msg += `🔋 *PSU:* ${encodeURIComponent(psu)}%0A`;
  if (pcCase) msg += `📦 *Case & Cooler:* ${encodeURIComponent(pcCase)}%0A`;

  msg += `%0A*Est. Wattage:* ${wattage}%0A*Total Build Price:* ${totalPriceText}%0A*Payment Method:* Cash on Delivery (المغرب)%0A%0APlease confirm availability & assembly!`;

  window.open(`https://wa.me/212693889253?text=${msg}`, '_blank');
}

function addPCBuildToCart() {
  const totalPriceText = document.getElementById('pc-total-price') ? document.getElementById('pc-total-price').textContent : '0 DH';
  const totalPrice = parseInt(totalPriceText.replace(/[^0-9]/g, '')) || 0;

  if (totalPrice <= 0) {
    showToast('Please select components before adding to cart!', 'fa-triangle-exclamation');
    return;
  }

  const customBuildProd = {
    id: `custom-pc-${Date.now()}`,
    name: `Custom Gaming PC Build (${totalPriceText})`,
    brand: 'GAMING HUB Custom',
    category: 'Custom PC',
    price: totalPrice,
    image: 'PIC PRODUITS/08_124c2ed9-35a7-4eef-8a06-53b081fb3625.jpg',
    quantity: 1
  };

  appState.cart.push(customBuildProd);
  saveCartState();
  updateBadgeCounts();
  showToast('Custom PC Build added to shopping cart!', 'fa-cart-plus');
  showView('cart-checkout');
}

/* ==========================================================================
   AUTO OFFICIAL RECEIPT & PDF INVOICE GENERATOR CONTROLLER
   ========================================================================== */

function printOrderInvoice(orderId) {
  openOfficialInvoiceModal(orderId);
}

function openOfficialInvoiceModal(orderId) {
  let targetOrder = null;
  if (orderId) {
    targetOrder = appState.orders.find(o => o.orderId === orderId);
  }

  if (!targetOrder && appState.orders.length > 0) {
    targetOrder = appState.orders[0];
  }

  if (!targetOrder) {
    showToast('No recent order found to generate invoice', 'fa-triangle-exclamation');
    return;
  }

  // Populate Invoice Data
  const idEl = document.getElementById('inv-order-id');
  if (idEl) idEl.textContent = targetOrder.orderId;

  const dateEl = document.getElementById('inv-order-date');
  if (dateEl) dateEl.textContent = targetOrder.date || new Date().toISOString().split('T')[0];

  const nameEl = document.getElementById('inv-cust-name');
  if (nameEl) nameEl.textContent = targetOrder.customerName || 'Valued Customer';

  const phoneEl = document.getElementById('inv-cust-phone');
  if (phoneEl) phoneEl.textContent = `📱 Phone: ${targetOrder.phone || 'N/A'}`;

  const cityEl = document.getElementById('inv-cust-city');
  if (cityEl) cityEl.textContent = `📍 City: ${targetOrder.city || 'Casablanca'}`;

  const addrEl = document.getElementById('inv-cust-address');
  if (addrEl) addrEl.textContent = `🏠 Address: ${targetOrder.address || 'Standard Delivery Address'}`;

  // QR Code Image Link
  const qrImg = document.getElementById('inv-qr-code-img');
  if (qrImg) {
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=https://gaminghub.ma/track?id=${targetOrder.orderId}`;
  }

  // Populate Table Items
  const tbody = document.getElementById('inv-table-tbody');
  const items = targetOrder.items && targetOrder.items.length > 0 ? targetOrder.items : [
    { name: 'Custom Gaming Accessory / PC Item', price: targetOrder.total, quantity: 1 }
  ];

  if (tbody) {
    tbody.innerHTML = items.map((item, idx) => `
      <tr>
        <td style="font-weight: 700; color: var(--neon-blue);">${idx + 1}</td>
        <td style="font-weight: 600; color: #fff;">${item.name}</td>
        <td style="text-align: center;">${item.quantity}</td>
        <td>${formatPrice(item.price)}</td>
        <td style="font-weight: 700; color: var(--neon-blue);">${formatPrice(item.price * item.quantity)}</td>
      </tr>
    `).join('');
  }

  // Totals
  const subtotal = items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
  const shipping = subtotal > 500 ? 0 : 35;

  const subEl = document.getElementById('inv-subtotal-val');
  if (subEl) subEl.textContent = formatPrice(subtotal);

  const shipEl = document.getElementById('inv-shipping-val');
  if (shipEl) shipEl.textContent = shipping === 0 ? 'FREE (مكاني)' : formatPrice(shipping);

  const grandEl = document.getElementById('inv-grand-total-val');
  if (grandEl) grandEl.textContent = formatPrice(targetOrder.total);

  const modal = document.getElementById('official-invoice-modal');
  if (modal) modal.classList.add('active');
}

function closeOfficialInvoiceModal() {
  const modal = document.getElementById('official-invoice-modal');
  if (modal) modal.classList.remove('active');
}

function triggerInvoicePrint() {
  window.print();
}



