document.addEventListener('DOMContentLoaded', () => {
  const header = document.getElementById('header');
  const menuToggle = document.getElementById('menuToggle');
  const nav = document.getElementById('nav');
  const navOverlay = document.getElementById('navOverlay');
  const topBanner = document.getElementById('topBanner');
  const bannerClose = document.getElementById('bannerClose');
  const productGrid = document.getElementById('productGrid');
  const filterTabs = document.querySelectorAll('.filter-tab');
  const newsletterForm = document.getElementById('newsletterForm');
  const toast = document.getElementById('toast');

  // 헤더 버튼
  const searchBtn = document.getElementById('searchBtn');
  const loginBtn = document.getElementById('loginBtn');
  const cartBtn = document.getElementById('cartBtn');
  const panelOverlay = document.getElementById('panelOverlay');

  // 검색
  const searchPanel = document.getElementById('searchPanel');
  const searchForm = document.getElementById('searchForm');
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');

  // 로그인
  const loginPanel = document.getElementById('loginPanel');
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const findIdForm = document.getElementById('findIdForm');
  const findPasswordForm = document.getElementById('findPasswordForm');
  const loginFormWrap = document.getElementById('loginFormWrap');
  const loginUserWrap = document.getElementById('loginUserWrap');
  const loginTitle = document.getElementById('loginTitle');
  const userEmailDisplay = document.getElementById('userEmailDisplay');
  const userAvatar = document.getElementById('userAvatar');
  const logoutBtn = document.getElementById('logoutBtn');
  const findIdResult = document.getElementById('findIdResult');

  const authViews = {
    login: document.getElementById('authLoginView'),
    signup: document.getElementById('authSignupView'),
    findId: document.getElementById('authFindIdView'),
    findPassword: document.getElementById('authFindPasswordView'),
  };

  const authTitles = {
    login: '로그인',
    signup: '회원가입',
    findId: '아이디 찾기',
    findPassword: '비밀번호 찾기',
  };

  // 장바구니
  const cartPanel = document.getElementById('cartPanel');
  const cartCount = document.getElementById('cartCount');
  const cartPanelCount = document.getElementById('cartPanelCount');
  const cartList = document.getElementById('cartList');
  const cartEmpty = document.getElementById('cartEmpty');
  const cartFooter = document.getElementById('cartFooter');
  const cartTotal = document.getElementById('cartTotal');
  const checkoutBtn = document.getElementById('checkoutBtn');

  let cart = loadCart();
  let currentUser = loadUser();
  let activePanel = null;

  // 상품 목록 (검색용)
  const products = [...productGrid.querySelectorAll('.product-card')].map(card => ({
    id: card.dataset.id,
    name: card.dataset.name,
    price: Number(card.dataset.price),
    category: card.dataset.category,
    spec: card.querySelector('.product-spec')?.textContent || '',
    element: card,
  }));

  init();

  function init() {
    updateCartUI();
    updateLoginUI();
    bindEvents();
  }

  function bindEvents() {
    window.addEventListener('scroll', () => {
      header.classList.toggle('scrolled', window.scrollY > 10);
    }, { passive: true });

    bannerClose.addEventListener('click', () => topBanner.classList.add('hidden'));

    menuToggle.addEventListener('click', () => {
      nav.classList.contains('open') ? closeMenu() : openMenu();
    });
    navOverlay.addEventListener('click', closeMenu);
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));

    filterTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        filterTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const filter = tab.dataset.filter;
        productGrid.querySelectorAll('.product-card').forEach(product => {
          const show = filter === 'all' || product.dataset.category === filter;
          product.classList.toggle('hidden', !show);
        });
      });
    });

    document.querySelectorAll('.wishlist-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        btn.classList.toggle('active');
        const isActive = btn.classList.contains('active');
        showToast(isActive ? '찜 목록에 추가되었습니다' : '찜 목록에서 제거되었습니다');
      });
    });

    document.querySelectorAll('.btn-cart').forEach(btn => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.product-card');
        addToCart({
          id: card.dataset.id,
          name: card.dataset.name,
          price: Number(card.dataset.price),
        });
      });
    });

    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = newsletterForm.querySelector('input').value;
      newsletterForm.reset();
      showToast(`${email} 로 구독 신청이 완료되었습니다`);
    });

    // 헤더 버튼
    searchBtn.addEventListener('click', () => openPanel(searchPanel, searchInput));
    loginBtn.addEventListener('click', () => {
      if (!currentUser) showAuthView('login');
      openPanel(loginPanel);
    });
    cartBtn.addEventListener('click', () => openPanel(cartPanel));

    panelOverlay.addEventListener('click', closeAllPanels);
    document.querySelectorAll('[data-close-panel]').forEach(btn => {
      btn.addEventListener('click', closeAllPanels);
    });

    // 검색
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      renderSearchResults(searchInput.value);
    });
    searchInput.addEventListener('input', () => {
      renderSearchResults(searchInput.value);
    });

    // 로그인 · 회원가입 · 찾기
    document.querySelectorAll('[data-auth-view]').forEach(btn => {
      btn.addEventListener('click', () => showAuthView(btn.dataset.authView));
    });

    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;
      const user = findUserByEmail(email);

      if (!user || user.password !== password) {
        showToast('이메일 또는 비밀번호가 올바르지 않습니다');
        return;
      }

      currentUser = { email: user.email, name: user.name };
      saveUser(currentUser);
      loginForm.reset();
      updateLoginUI();
      showToast(`${user.name} 님, 환영합니다!`);
    });

    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('signupName').value.trim();
      const email = document.getElementById('signupEmail').value.trim();
      const phone = normalizePhone(document.getElementById('signupPhone').value);
      const password = document.getElementById('signupPassword').value;
      const confirm = document.getElementById('signupPasswordConfirm').value;

      if (password !== confirm) {
        showToast('비밀번호가 일치하지 않습니다');
        return;
      }
      if (findUserByEmail(email)) {
        showToast('이미 가입된 이메일입니다');
        return;
      }

      const users = loadUsers();
      users.push({ name, email, phone, password });
      saveUsers(users);
      signupForm.reset();
      showAuthView('login');
      document.getElementById('loginEmail').value = email;
      showToast('회원가입이 완료되었습니다. 로그인해주세요.');
    });

    findIdForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('findIdName').value.trim();
      const phone = normalizePhone(document.getElementById('findIdPhone').value);
      const user = loadUsers().find(u => u.name === name && u.phone === phone);

      findIdResult.classList.remove('hidden');
      if (user) {
        findIdResult.innerHTML = `회원님의 아이디는<br><strong>${maskEmail(user.email)}</strong> 입니다.`;
      } else {
        findIdResult.innerHTML = '일치하는 회원 정보가 없습니다.';
      }
    });

    findPasswordForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('findPasswordEmail').value.trim();
      const name = document.getElementById('findPasswordName').value.trim();
      const phone = normalizePhone(document.getElementById('findPasswordPhone').value);
      const newPassword = document.getElementById('findPasswordNew').value;
      const users = loadUsers();
      const index = users.findIndex(u =>
        u.email === email && u.name === name && u.phone === phone
      );

      if (index === -1) {
        showToast('입력하신 정보와 일치하는 회원이 없습니다');
        return;
      }

      users[index].password = newPassword;
      saveUsers(users);
      findPasswordForm.reset();
      showAuthView('login');
      document.getElementById('loginEmail').value = email;
      showToast('비밀번호가 재설정되었습니다. 새 비밀번호로 로그인하세요.');
    });

    logoutBtn.addEventListener('click', () => {
      currentUser = null;
      saveUser(null);
      updateLoginUI();
      showToast('로그아웃되었습니다');
    });

    checkoutBtn.addEventListener('click', () => {
      if (cart.length === 0) {
        showToast('장바구니가 비어 있습니다');
        return;
      }
      if (!currentUser) {
        showToast('주문하려면 먼저 로그인해주세요');
        closeAllPanels();
        setTimeout(() => openPanel(loginPanel), 300);
        return;
      }
      const total = getCartTotal();
      cart = [];
      saveCart(cart);
      updateCartUI();
      showToast(`주문이 완료되었습니다! (₩${formatPrice(total)})`);
      closeAllPanels();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (activePanel) closeAllPanels();
        else if (nav.classList.contains('open')) closeMenu();
      }
    });
  }

  // ===== 패널 =====
  function openPanel(panel, focusEl) {
    closeMenu();
    closeAllPanels();
    activePanel = panel;
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    panelOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
    if (focusEl) setTimeout(() => focusEl.focus(), 100);
    if (panel === searchPanel) renderSearchResults(searchInput.value);
  }

  function closeAllPanels() {
    [searchPanel, loginPanel, cartPanel].forEach(panel => {
      panel.classList.remove('open');
      panel.setAttribute('aria-hidden', 'true');
    });
    panelOverlay.classList.remove('active');
    document.body.style.overflow = '';
    activePanel = null;
  }

  function openMenu() {
    menuToggle.classList.add('active');
    nav.classList.add('open');
    navOverlay.classList.add('active');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', '메뉴 닫기');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    menuToggle.classList.remove('active');
    nav.classList.remove('open');
    navOverlay.classList.remove('active');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', '메뉴 열기');
    if (!activePanel) document.body.style.overflow = '';
  }

  // ===== 검색 =====
  function renderSearchResults(query) {
    const q = query.trim().toLowerCase();
    searchResults.innerHTML = '';

    if (!q) {
      searchResults.innerHTML = '<li class="search-hint">검색어를 입력하세요</li>';
      return;
    }

    const matched = products.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.spec.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      categoryLabel(p.category).includes(q)
    );

    if (matched.length === 0) {
      searchResults.innerHTML = '<li class="search-hint">검색 결과가 없습니다</li>';
      return;
    }

    matched.forEach(product => {
      const li = document.createElement('li');
      li.className = 'search-result-item';
      li.innerHTML = `
        <button type="button" class="search-result-btn">
          <span class="search-result-name">${product.name}</span>
          <span class="search-result-price">₩${formatPrice(product.price)}</span>
        </button>
      `;
      li.querySelector('button').addEventListener('click', () => {
        closeAllPanels();
        product.element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        product.element.classList.add('highlight');
        setTimeout(() => product.element.classList.remove('highlight'), 2000);
      });
      searchResults.appendChild(li);
    });
  }

  function categoryLabel(cat) {
    const labels = { laptop: '노트북', desktop: '데스크톱', peripheral: '주변기기' };
    return labels[cat] || cat;
  }

  // ===== 로그인 =====
  function showAuthView(view) {
    Object.entries(authViews).forEach(([key, el]) => {
      el.classList.toggle('hidden', key !== view);
    });
    if (findIdResult) {
      findIdResult.classList.add('hidden');
      findIdResult.innerHTML = '';
    }
    if (!currentUser) loginTitle.textContent = authTitles[view] || '로그인';
  }

  function updateLoginUI() {
    const loggedIn = !!currentUser;
    loginFormWrap.classList.toggle('hidden', loggedIn);
    loginUserWrap.classList.toggle('hidden', !loggedIn);
    loginTitle.textContent = loggedIn ? '마이페이지' : authTitles.login;
    loginBtn.setAttribute('aria-label', loggedIn ? '마이페이지' : '로그인');

    if (loggedIn) {
      userEmailDisplay.textContent = currentUser.email;
      userAvatar.textContent = (currentUser.name || currentUser.email).charAt(0).toUpperCase();
    } else {
      showAuthView('login');
    }
  }

  function loadUsers() {
    try {
      const data = localStorage.getItem('techmart_users');
      return data ? JSON.parse(data) : [];
    } catch { return []; }
  }

  function saveUsers(users) {
    localStorage.setItem('techmart_users', JSON.stringify(users));
  }

  function findUserByEmail(email) {
    return loadUsers().find(u => u.email === email);
  }

  function normalizePhone(phone) {
    return phone.replace(/\D/g, '');
  }

  function maskEmail(email) {
    const [id, domain] = email.split('@');
    if (id.length <= 2) return `${id[0]}*@${domain}`;
    return `${id.slice(0, 2)}${'*'.repeat(id.length - 2)}@${domain}`;
  }

  function loadUser() {
    try {
      const data = sessionStorage.getItem('techmart_user');
      return data ? JSON.parse(data) : null;
    } catch { return null; }
  }

  function saveUser(user) {
    if (user) sessionStorage.setItem('techmart_user', JSON.stringify(user));
    else sessionStorage.removeItem('techmart_user');
  }

  // ===== 장바구니 =====
  function addToCart(item) {
    const existing = cart.find(i => i.id === item.id);
    if (existing) existing.qty += 1;
    else cart.push({ ...item, qty: 1 });
    saveCart(cart);
    updateCartUI();
    pulseCartCount();
    showToast(`"${item.name}" 장바구니에 담았습니다`);
  }

  function removeFromCart(id) {
    cart = cart.filter(i => i.id !== id);
    saveCart(cart);
    updateCartUI();
  }

  function changeQty(id, delta) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) removeFromCart(id);
    else { saveCart(cart); updateCartUI(); }
  }

  function updateCartUI() {
    const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
    cartCount.textContent = totalQty;
    cartCount.classList.toggle('hidden', totalQty === 0);
    cartPanelCount.textContent = `(${totalQty})`;

    cartList.innerHTML = '';
    const isEmpty = cart.length === 0;
    cartEmpty.classList.toggle('hidden', !isEmpty);
    cartFooter.classList.toggle('hidden', isEmpty);

    cart.forEach(item => {
      const li = document.createElement('li');
      li.className = 'cart-item';
      li.innerHTML = `
        <div class="cart-item-info">
          <p class="cart-item-name">${item.name}</p>
          <p class="cart-item-price">₩${formatPrice(item.price)}</p>
        </div>
        <div class="cart-item-actions">
          <button type="button" class="qty-btn" data-action="minus" aria-label="수량 감소">−</button>
          <span class="qty-value">${item.qty}</span>
          <button type="button" class="qty-btn" data-action="plus" aria-label="수량 증가">+</button>
          <button type="button" class="cart-remove" aria-label="삭제">삭제</button>
        </div>
      `;
      li.querySelector('[data-action="minus"]').addEventListener('click', () => changeQty(item.id, -1));
      li.querySelector('[data-action="plus"]').addEventListener('click', () => changeQty(item.id, 1));
      li.querySelector('.cart-remove').addEventListener('click', () => {
        removeFromCart(item.id);
        showToast('상품이 삭제되었습니다');
      });
      cartList.appendChild(li);
    });

    cartTotal.textContent = `₩${formatPrice(getCartTotal())}`;
  }

  function getCartTotal() {
    return cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  }

  function pulseCartCount() {
    cartCount.style.animation = 'none';
    cartCount.offsetHeight;
    cartCount.style.animation = 'pulse 0.3s ease';
  }

  function loadCart() {
    try {
      const data = localStorage.getItem('techmart_cart');
      return data ? JSON.parse(data) : [];
    } catch { return []; }
  }

  function saveCart(data) {
    localStorage.setItem('techmart_cart', JSON.stringify(data));
  }

  function formatPrice(n) {
    return n.toLocaleString('ko-KR');
  }

  let toastTimeout;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('show'), 3000);
  }
});

const style = document.createElement('style');
style.textContent = `
  @keyframes pulse {
    0% { transform: scale(1); }
    50% { transform: scale(1.3); }
    100% { transform: scale(1); }
  }
`;
document.head.appendChild(style);
