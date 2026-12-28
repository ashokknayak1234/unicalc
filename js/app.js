/**
 * App module: navigation, search, dashboard, history page, toasts.
 */
(() => {
  const PAGES = {
    dashboard: { title: 'Dashboard', icon: 'bi-grid-1x2-fill', label: 'Dashboard' },
    standard: { title: 'Standard Calculator', icon: 'bi-calculator', label: 'Standard Calculator' },
    currency: { title: 'Currency Converter', icon: 'bi-currency-exchange', label: 'Currency Converter' },
    height: { title: 'Height Converter', icon: 'bi-arrows-vertical', label: 'Height Converter' },
    weight: { title: 'Weight Converter', icon: 'bi-box-seam', label: 'Weight Converter' },
    temperature: { title: 'Temperature Converter', icon: 'bi-thermometer-half', label: 'Temperature Converter' },
    length: { title: 'Length Converter', icon: 'bi-rulers', label: 'Length Converter' },
    additional: { title: 'Additional Calculators', icon: 'bi-stars', label: 'Additional Calculators' },
    history: { title: 'History', icon: 'bi-clock-history', label: 'History' },
    settings: { title: 'Settings', icon: 'bi-gear', label: 'Settings' }
  };

  const RECENT_TOOLS_KEY = 'unicalc_recent_tools';
  const MAX_RECENT_TOOLS = 5;

  /* ---------- Toasts ---------- */
  function toast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => { el.remove(); }, 2800);
  }

  /* ---------- Navigation ---------- */
  let currentPage = 'dashboard';

  function showPage(page, options = {}) {
    if (!PAGES[page]) page = 'dashboard';
    currentPage = page;

    // Pages
    document.querySelectorAll('.page').forEach((p) => {
      p.classList.toggle('active', p.id === `page-${page}`);
    });

    // Nav items
    document.querySelectorAll('.nav-item[data-page]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.page === page);
    });

    // Title
    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = PAGES[page].title;

    // Close mobile sidebar
    closeSidebar();

    // Track recent tool (not for dashboard/history/settings)
    if (['standard', 'currency', 'height', 'weight', 'temperature', 'length', 'additional'].includes(page)) {
      trackRecentTool(page);
    }

    // Page-specific hooks
    if (page === 'dashboard') renderDashboard();
    if (page === 'history') renderHistoryPage();
    if (page === 'currency') window.UniCalc?.currency?.renderCurrencyHistory();

    // Additional tab selection
    if (page === 'additional' && options.tab) {
      window.UniCalc?.additional?.activateTab(options.tab);
    }

    // Scroll content to top
    document.querySelector('.content')?.scrollTo?.({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function initNavigation() {
    // Sidebar nav
    document.querySelectorAll('.nav-item[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => showPage(btn.dataset.page));
    });

    // Any element with data-goto
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-goto]');
      if (!el) return;
      // ignore nav-item (handled above) to avoid double
      if (el.classList.contains('nav-item')) return;
      const page = el.dataset.goto;
      const tab = el.dataset.tab;
      showPage(page, { tab });
    });
  }

  /* ---------- Mobile sidebar ---------- */
  function openSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const toggle = document.getElementById('menuToggle');
    sidebar?.classList.add('open');
    overlay?.classList.add('show');
    toggle?.setAttribute('aria-expanded', 'true');
  }
  function closeSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const toggle = document.getElementById('menuToggle');
    sidebar?.classList.remove('open');
    overlay?.classList.remove('show');
    toggle?.setAttribute('aria-expanded', 'false');
  }

  function initSidebar() {
    const toggle = document.getElementById('menuToggle');
    const close = document.getElementById('sidebarClose');
    const overlay = document.getElementById('sidebarOverlay');
    toggle?.addEventListener('click', () => {
      const isOpen = document.getElementById('sidebar')?.classList.contains('open');
      if (isOpen) closeSidebar(); else openSidebar();
    });
    close?.addEventListener('click', closeSidebar);
    overlay?.addEventListener('click', closeSidebar);

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeSidebar();
    });
  }

  /* ---------- Search ---------- */
  const SEARCH_ITEMS = [
    { page: 'dashboard', label: 'Dashboard', icon: 'bi-grid-1x2-fill', keywords: 'home main overview' },
    { page: 'standard', label: 'Standard Calculator', icon: 'bi-calculator', keywords: 'math add subtract multiply divide percent sqrt power parentheses' },
    { page: 'currency', label: 'Currency Converter', icon: 'bi-currency-exchange', keywords: 'money usd inr eur gbp jpy aed cad aud exchange rate' },
    { page: 'height', label: 'Height Converter', icon: 'bi-arrows-vertical', keywords: 'cm feet inches meters height' },
    { page: 'weight', label: 'Weight Converter', icon: 'bi-box-seam', keywords: 'kg pounds grams ounces tons weight' },
    { page: 'temperature', label: 'Temperature Converter', icon: 'bi-thermometer-half', keywords: 'celsius fahrenheit kelvin temperature' },
    { page: 'length', label: 'Length Converter', icon: 'bi-rulers', keywords: 'mm cm m km inch feet yard mile length distance' },
    { page: 'additional', label: 'BMI Calculator', icon: 'bi-heart-pulse', keywords: 'bmi body mass index health weight', tab: 'bmi' },
    { page: 'additional', label: 'Age Calculator', icon: 'bi-calendar-event', keywords: 'age birthday dob years months days', tab: 'age' },
    { page: 'additional', label: 'Percentage Calculator', icon: 'bi-percent', keywords: 'percentage percent increase decrease', tab: 'percentage' },
    { page: 'additional', label: 'GST Calculator', icon: 'bi-receipt', keywords: 'gst tax vat goods services', tab: 'gst' },
    { page: 'additional', label: 'Discount Calculator', icon: 'bi-tag', keywords: 'discount sale price off savings', tab: 'discount' },
    { page: 'additional', label: 'Loan / EMI Calculator', icon: 'bi-bank', keywords: 'loan emi interest mortgage monthly payment finance', tab: 'emi' },
    { page: 'history', label: 'History', icon: 'bi-clock-history', keywords: 'history recent past calculations' },
    { page: 'settings', label: 'Settings', icon: 'bi-gear', keywords: 'settings theme dark light preferences' }
  ];

  function initSearch() {
    const input = document.getElementById('globalSearch');
    const results = document.getElementById('searchResults');
    if (!input || !results) return;

    function render(query) {
      const q = query.trim().toLowerCase();
      if (!q) {
        results.classList.remove('show');
        results.innerHTML = '';
        return;
      }
      const matches = SEARCH_ITEMS.filter((item) => {
        const hay = (item.label + ' ' + item.keywords).toLowerCase();
        return hay.includes(q);
      }).slice(0, 8);

      if (matches.length === 0) {
        results.innerHTML = '<div class="search-empty">No tools found.</div>';
        results.classList.add('show');
        return;
      }

      results.innerHTML = matches.map((item, idx) => `
        <button class="search-result-item" role="option" data-search-page="${item.page}" data-search-tab="${item.tab || ''}" data-search-idx="${idx}">
          <i class="bi ${item.icon}"></i>
          <span>${escapeHtml(item.label)}</span>
        </button>
      `).join('');
      results.classList.add('show');
    }

    input.addEventListener('input', () => render(input.value));
    input.addEventListener('focus', () => { if (input.value.trim()) render(input.value); });

    results.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-search-page]');
      if (!btn) return;
      const page = btn.dataset.searchPage;
      const tab = btn.dataset.searchTab || undefined;
      showPage(page, { tab });
      input.value = '';
      results.classList.remove('show');
      results.innerHTML = '';
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrap')) {
        results.classList.remove('show');
      }
    });

    // Keyboard navigation
    input.addEventListener('keydown', (e) => {
      const items = Array.from(results.querySelectorAll('.search-result-item'));
      if (!items.length) {
        if (e.key === 'Escape') { results.classList.remove('show'); input.blur(); }
        return;
      }
      const active = results.querySelector('.search-result-item.active');
      let idx = items.indexOf(active);

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        idx = Math.min(idx + 1, items.length - 1);
        items.forEach((it, i) => it.classList.toggle('active', i === idx));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        idx = Math.max(idx - 1, 0);
        items.forEach((it, i) => it.classList.toggle('active', i === idx));
      } else if (e.key === 'Enter') {
        if (active) {
          e.preventDefault();
          active.click();
        } else if (items[0]) {
          e.preventDefault();
          items[0].click();
        }
      } else if (e.key === 'Escape') {
        results.classList.remove('show');
        input.blur();
      }
    });
  }

  /* ---------- Recent tools ---------- */
  function getRecentTools() {
    try {
      const raw = localStorage.getItem(RECENT_TOOLS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function trackRecentTool(page) {
    const items = getRecentTools().filter((p) => p !== page);
    items.unshift(page);
    localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(items.slice(0, MAX_RECENT_TOOLS)));
    renderRecentTools();
  }

  function renderRecentTools() {
    const container = document.getElementById('recentTools');
    if (!container) return;
    const items = getRecentTools().filter((p) => PAGES[p]);
    if (items.length === 0) {
      container.innerHTML = '<p class="empty-state">No tools used yet. Pick one above to get started.</p>';
      return;
    }
    container.innerHTML = items.map((page) => {
      const p = PAGES[page];
      return `
        <button class="recent-tool-item" data-goto="${page}">
          <i class="bi ${p.icon}"></i>
          <span>${escapeHtml(p.label)}</span>
          <span class="recent-tool-meta">Open</span>
        </button>
      `;
    }).join('');
  }

  /* ---------- Dashboard ---------- */
  function renderDashboardHistory() {
    const container = document.getElementById('dashboardHistory');
    if (!container) return;
    const items = window.UniCalc?.history?.getRecent(5) || [];
    if (items.length === 0) {
      container.innerHTML = '<p class="empty-state">No calculations yet.</p>';
      return;
    }
    container.innerHTML = items.map((item) => `
      <div class="history-item">
        <div class="history-item-main">
          <p class="history-item-title">${escapeHtml(item.title)}</p>
          <p class="history-item-meta">
            <span class="history-type">${escapeHtml(item.type)}</span>
            <span>${escapeHtml(window.UniCalc.history.formatTime(item.timestamp))}</span>
          </p>
        </div>
        <div class="history-actions">
          <button class="mini-btn" data-copy-value="${escapeAttr(item.value || item.title)}" aria-label="Copy" title="Copy"><i class="bi bi-copy"></i></button>
        </div>
      </div>
    `).join('');
  }

  function renderDashboard() {
    renderRecentTools();
    renderDashboardHistory();
  }

  /* ---------- History page ---------- */
  let historyFilter = 'all';

  function renderHistoryPage() {
    const container = document.getElementById('historyPageList');
    if (!container) return;
    const items = window.UniCalc?.history?.getByType(historyFilter) || [];
    if (items.length === 0) {
      container.innerHTML = '<p class="empty-state">No history yet.</p>';
      return;
    }
    container.innerHTML = items.map((item) => `
      <div class="history-item">
        <div class="history-item-main">
          <p class="history-item-title">${escapeHtml(item.title)}</p>
          <p class="history-item-meta">
            <span class="history-type">${escapeHtml(item.type)}</span>
            <span>${escapeHtml(item.detail || '')}</span>
            <span>${escapeHtml(window.UniCalc.history.formatTime(item.timestamp))}</span>
          </p>
        </div>
        <div class="history-actions">
          <button class="mini-btn" data-copy-value="${escapeAttr(item.value || item.title)}" aria-label="Copy" title="Copy"><i class="bi bi-copy"></i></button>
          <button class="mini-btn" data-delete-history="${escapeAttr(item.id)}" aria-label="Delete" title="Delete"><i class="bi bi-trash3"></i></button>
        </div>
      </div>
    `).join('');
  }

  function initHistoryPage() {
    // Filters
    document.querySelectorAll('#historyFilters .filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        historyFilter = chip.dataset.filter || 'all';
        document.querySelectorAll('#historyFilters .filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
        renderHistoryPage();
      });
    });

    // Copy / delete actions (delegated)
    document.getElementById('historyPageList')?.addEventListener('click', async (e) => {
      const copyBtn = e.target.closest('[data-copy-value]');
      if (copyBtn) {
        await window.UniCalc?.calculator?.copyText(copyBtn.dataset.copyValue || '');
        return;
      }
      const delBtn = e.target.closest('[data-delete-history]');
      if (delBtn) {
        window.UniCalc?.history?.remove(delBtn.dataset.deleteHistory);
        renderHistoryPage();
        renderDashboardHistory();
      }
    });

    // Dashboard history copy (delegated)
    document.getElementById('dashboardHistory')?.addEventListener('click', async (e) => {
      const copyBtn = e.target.closest('[data-copy-value]');
      if (copyBtn) {
        await window.UniCalc?.calculator?.copyText(copyBtn.dataset.copyValue || '');
      }
    });

    // Clear all
    document.getElementById('historyClearAll')?.addEventListener('click', () => {
      if (confirm('Clear all calculation history?')) {
        window.UniCalc?.history?.clear();
        renderHistoryPage();
        renderDashboardHistory();
        toast('History cleared');
      }
    });

    // Copy all
    document.getElementById('historyExportCopy')?.addEventListener('click', async () => {
      const items = window.UniCalc?.history?.getByType(historyFilter) || [];
      if (items.length === 0) { toast('No history to copy', 'error'); return; }
      const text = items.map((i) => `[${i.type}] ${i.title} (${window.UniCalc.history.formatTime(i.timestamp)})`).join('\n');
      await window.UniCalc?.calculator?.copyText(text);
    });
  }

  /* ---------- Utilities ---------- */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function escapeAttr(str) { return escapeHtml(str).replace(/`/g, '&#96;'); }

  /* ---------- Global events ---------- */
  window.addEventListener('unicalc:history-updated', () => {
    renderDashboardHistory();
    if (currentPage === 'history') renderHistoryPage();
  });

  /* ---------- Init ---------- */
  function init() {
    window.UniCalc = window.UniCalc || {};
    window.UniCalc.ui = { toast, showPage, renderDashboard };

    window.UniCalc.settings?.init();
    initSidebar();
    initNavigation();
    initSearch();
    initHistoryPage();
    renderDashboard();

    // Default page
    showPage('dashboard');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
