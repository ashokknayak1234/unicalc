/**
 * History module - LocalStorage-backed calculation history.
 */
(() => {
  const STORAGE_KEY = 'unicalc_history';
  const MAX_ITEMS = 100;

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function save(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  }

  function add(entry) {
    const items = load();
    const item = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      type: entry.type || 'general',
      title: entry.title || '',
      detail: entry.detail || '',
      value: entry.value || '',
      timestamp: new Date().toISOString()
    };
    items.unshift(item);
    save(items);
    window.dispatchEvent(new CustomEvent('unicalc:history-updated'));
    return item;
  }

  function getAll() {
    return load();
  }

  function getByType(type) {
    if (!type || type === 'all') return load();
    return load().filter((item) => item.type === type);
  }

  function getRecent(limit = 5) {
    return load().slice(0, limit);
  }

  function clear() {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('unicalc:history-updated'));
  }

  function remove(id) {
    const items = load().filter((item) => item.id !== id);
    save(items);
    window.dispatchEvent(new CustomEvent('unicalc:history-updated'));
  }

  function formatTime(iso) {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleString(undefined, {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
      });
    } catch {
      return '';
    }
  }

  window.UniCalc = window.UniCalc || {};
  window.UniCalc.history = { add, getAll, getByType, getRecent, clear, remove, formatTime };
})();
