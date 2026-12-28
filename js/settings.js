/**
 * Settings module: theme, history/cache management.
 */
(() => {
  const THEME_KEY = 'unicalc_theme';

  function getSavedTheme() {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch {
      return null;
    }
  }

  function applyTheme(theme) {
    const next = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
    syncThemeUI(next);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  function syncThemeUI(theme) {
    const icon = document.getElementById('themeIcon');
    const toggle = document.getElementById('themeToggle');
    const settingsLabel = document.getElementById('settingsThemeLabel');
    const settingsBtn = document.getElementById('settingsThemeToggle');

    if (theme === 'light') {
      if (icon) icon.className = 'bi bi-moon-stars-fill';
      if (toggle) {
        toggle.setAttribute('aria-label', 'Switch to dark mode');
        toggle.title = 'Switch to dark mode';
      }
      if (settingsLabel) settingsLabel.textContent = 'Light mode';
      if (settingsBtn) settingsBtn.innerHTML = '<i class="bi bi-sun"></i> <span id="settingsThemeLabel">Light mode</span>';
    } else {
      if (icon) icon.className = 'bi bi-sun-fill';
      if (toggle) {
        toggle.setAttribute('aria-label', 'Switch to light mode');
        toggle.title = 'Switch to light mode';
      }
      if (settingsLabel) settingsLabel.textContent = 'Dark mode';
      if (settingsBtn) settingsBtn.innerHTML = '<i class="bi bi-moon-stars"></i> <span id="settingsThemeLabel">Dark mode</span>';
    }
  }

  function clearHistory() {
    window.UniCalc?.history?.clear();
    window.UniCalc?.ui?.toast('History cleared');
  }

  function clearCurrencyCache() {
    localStorage.removeItem('unicalc_fx_rates');
    window.UniCalc?.ui?.toast('Currency rate cache cleared');
  }

  function init() {
    // Apply saved theme (default dark)
    const saved = getSavedTheme();
    applyTheme(saved || 'dark');

    // Topbar toggle
    document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);

    // Settings toggle
    document.getElementById('settingsThemeToggle')?.addEventListener('click', toggleTheme);

    // Settings actions
    document.getElementById('settingsClearHistory')?.addEventListener('click', () => {
      if (confirm('Clear all calculation history from this device?')) {
        clearHistory();
      }
    });

    document.getElementById('settingsClearCache')?.addEventListener('click', () => {
      clearCurrencyCache();
    });
  }

  window.UniCalc = window.UniCalc || {};
  window.UniCalc.settings = { applyTheme, toggleTheme, init };
})();
