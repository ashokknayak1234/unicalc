/**
 * Currency converter module.
 * Uses open.er-api.com (free, no API key) with cached fallback.
 */
(() => {
  const API_URL = 'https://open.er-api.com/v6/latest/';
  const CACHE_KEY = 'unicalc_fx_rates';
  const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

  const CURRENCIES = [
    { code: 'USD', name: 'US Dollar' },
    { code: 'INR', name: 'Indian Rupee' },
    { code: 'EUR', name: 'Euro' },
    { code: 'GBP', name: 'British Pound' },
    { code: 'JPY', name: 'Japanese Yen' },
    { code: 'AED', name: 'UAE Dirham' },
    { code: 'CAD', name: 'Canadian Dollar' },
    { code: 'AUD', name: 'Australian Dollar' },
    { code: 'CHF', name: 'Swiss Franc' },
    { code: 'CNY', name: 'Chinese Yuan' },
    { code: 'SGD', name: 'Singapore Dollar' },
    { code: 'NZD', name: 'New Zealand Dollar' },
    { code: 'HKD', name: 'Hong Kong Dollar' },
    { code: 'SEK', name: 'Swedish Krona' },
    { code: 'KRW', name: 'South Korean Won' },
    { code: 'ZAR', name: 'South African Rand' },
    { code: 'BRL', name: 'Brazilian Real' },
    { code: 'MXN', name: 'Mexican Peso' },
    { code: 'RUB', name: 'Russian Ruble' },
    { code: 'SAR', name: 'Saudi Riyal' },
    { code: 'THB', name: 'Thai Baht' },
    { code: 'MYR', name: 'Malaysian Ringgit' },
    { code: 'IDR', name: 'Indonesian Rupiah' },
    { code: 'TRY', name: 'Turkish Lira' },
    { code: 'NOK', name: 'Norwegian Krone' },
    { code: 'DKK', name: 'Danish Krone' },
    { code: 'PLN', name: 'Polish Zloty' }
  ];

  // Fallback rates (base USD) - approximate, used only when API and cache are unavailable
  const FALLBACK_RATES = {
    USD: 1, INR: 83.5, EUR: 0.92, GBP: 0.79, JPY: 149.5, AED: 3.6725, CAD: 1.36, AUD: 1.53,
    CHF: 0.88, CNY: 7.24, SGD: 1.35, NZD: 1.67, HKD: 7.82, SEK: 10.4, KRW: 1340,
    ZAR: 18.8, BRL: 5.0, MXN: 17.1, RUB: 92, SAR: 3.75, THB: 36.5, MYR: 4.7,
    IDR: 15800, TRY: 32, NOK: 10.7, DKK: 6.9, PLN: 4.0
  };

  const els = {
    amount: document.getElementById('currencyAmount'),
    from: document.getElementById('currencyFrom'),
    to: document.getElementById('currencyTo'),
    result: document.getElementById('currencyResult'),
    rate: document.getElementById('currencyRate'),
    updated: document.getElementById('currencyUpdated'),
    note: document.getElementById('currencyNote'),
    status: document.getElementById('currencyStatus'),
    convert: document.getElementById('currencyConvert'),
    swap: document.getElementById('currencySwap'),
    copy: document.getElementById('currencyCopy'),
    refresh: document.getElementById('currencyRefresh'),
    historyList: document.getElementById('currencyHistoryList')
  };

  let ratesState = {
    base: 'USD',
    rates: null,
    lastUpdated: null,
    source: 'none' // 'live', 'cache', 'fallback'
  };

  function populateSelects() {
    const options = CURRENCIES.map(c => `<option value="${c.code}">${c.code} — ${c.name}</option>`).join('');
    els.from.innerHTML = options;
    els.to.innerHTML = options;
    els.from.value = 'USD';
    els.to.value = 'INR';
  }

  function setStatus(text, type) {
    if (!els.status) return;
    els.status.classList.remove('ok', 'error');
    if (type) els.status.classList.add(type);
    const textEl = els.status.querySelector('.status-text');
    if (textEl) textEl.textContent = text;
  }

  function formatMoney(value, code) {
    if (!isFinite(value)) return '—';
    const abs = Math.abs(value);
    let digits = 2;
    if (abs !== 0 && abs < 0.01) digits = 6;
    else if (abs !== 0 && abs < 1) digits = 4;
    return new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: digits }).format(value) + ' ' + code;
  }

  function formatRate(value) {
    if (!isFinite(value)) return '—';
    if (Math.abs(value) >= 1) return value.toLocaleString(undefined, { maximumFractionDigits: 4 });
    return value.toLocaleString(undefined, { maximumFractionDigits: 6 });
  }

  function loadCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function saveCache(data) {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  }

  function isCacheFresh(cache) {
    if (!cache || !cache.fetchedAt) return false;
    return (Date.now() - cache.fetchedAt) < CACHE_TTL_MS;
  }

  async function fetchRates(force = false) {
    const cache = loadCache();

    if (!force && cache && cache.rates && isCacheFresh(cache)) {
      ratesState = {
        base: cache.base || 'USD',
        rates: cache.rates,
        lastUpdated: cache.lastUpdated || cache.fetchedAt,
        source: 'cache'
      };
      setStatus('Rates loaded (cached)', 'ok');
      renderRateInfo();
      return true;
    }

    setStatus('Fetching live rates...', '');
    try {
      const res = await fetch(API_URL + 'USD', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data.result !== 'success' || !data.rates) throw new Error('Invalid API response');

      const payload = {
        base: 'USD',
        rates: data.rates,
        lastUpdated: data.time_last_update_utc || new Date().toUTCString(),
        fetchedAt: Date.now()
      };
      saveCache(payload);
      ratesState = { base: 'USD', rates: payload.rates, lastUpdated: payload.lastUpdated, source: 'live' };
      setStatus('Live rates loaded', 'ok');
      els.note.textContent = '';
      renderRateInfo();
      return true;
    } catch (err) {
      if (cache && cache.rates) {
        ratesState = {
          base: cache.base || 'USD',
          rates: cache.rates,
          lastUpdated: cache.lastUpdated || cache.fetchedAt,
          source: 'cache'
        };
        setStatus('Using cached rates (offline/error)', 'error');
        els.note.textContent = 'Could not fetch live rates. Showing last saved rates.';
        renderRateInfo();
        return true;
      }
      // Fallback
      ratesState = {
        base: 'USD',
        rates: FALLBACK_RATES,
        lastUpdated: null,
        source: 'fallback'
      };
      setStatus('Using offline fallback rates', 'error');
      els.note.textContent = 'Live rates unavailable and no cache found. Using approximate offline rates.';
      renderRateInfo();
      return false;
    }
  }

  function renderRateInfo() {
    if (!ratesState.rates) return;
    const from = els.from.value;
    const to = els.to.value;
    const rate = getRate(from, to);
    if (rate !== null) {
      els.rate.textContent = `Rate: 1 ${from} = ${formatRate(rate)} ${to}`;
    } else {
      els.rate.textContent = 'Rate: unavailable for selected currency';
    }
    const when = ratesState.lastUpdated
      ? new Date(ratesState.lastUpdated).toLocaleString()
      : (ratesState.source === 'fallback' ? 'Offline fallback (approximate)' : '—');
    const sourceLabel = ratesState.source === 'live' ? 'live' : ratesState.source === 'cache' ? 'cached' : 'fallback';
    els.updated.textContent = `Last updated: ${when} (${sourceLabel})`;
  }

  function getRate(from, to) {
    const rates = ratesState.rates;
    if (!rates) return null;
    const fromRate = rates[from];
    const toRate = rates[to];
    if (typeof fromRate !== 'number' || typeof toRate !== 'number') return null;
    // rates are relative to USD base
    return toRate / fromRate;
  }

  function convert() {
    const amount = parseFloat(els.amount.value);
    const from = els.from.value;
    const to = els.to.value;

    if (!isFinite(amount)) {
      els.result.textContent = '—';
      els.note.textContent = 'Please enter a valid amount.';
      return;
    }
    if (amount < 0) {
      els.result.textContent = '—';
      els.note.textContent = 'Amount cannot be negative.';
      return;
    }
    if (!ratesState.rates) {
      els.result.textContent = '—';
      els.note.textContent = 'Rates not loaded yet. Try Refresh rates.';
      return;
    }

    const rate = getRate(from, to);
    if (rate === null) {
      els.result.textContent = '—';
      els.note.textContent = 'Selected currency is not available in the current rates.';
      return;
    }

    const converted = amount * rate;
    els.result.textContent = formatMoney(converted, to);
    if (ratesState.source === 'fallback') {
      els.note.textContent = 'Using approximate offline rates (no live data).';
    } else if (ratesState.source === 'cache') {
      // keep note only if it was an error message; don't overwrite unnecessarily
      if (!els.note.textContent.includes('Could not fetch')) els.note.textContent = '';
    } else {
      els.note.textContent = '';
    }
    renderRateInfo();

    // Save history (avoid spamming identical consecutive entries)
    addCurrencyHistory(amount, from, converted, to, rate);
  }

  function addCurrencyHistory(amount, from, converted, to, rate) {
    const title = `${formatMoney(amount, from)} = ${formatMoney(converted, to)}`;
    const detail = `Rate: 1 ${from} = ${formatRate(rate)} ${to}`;
    window.UniCalc?.history?.add({
      type: 'currency',
      title,
      detail,
      value: formatMoney(converted, to)
    });
    renderCurrencyHistory();
  }

  function renderCurrencyHistory() {
    if (!els.historyList) return;
    const items = window.UniCalc?.history?.getByType('currency').slice(0, 8) || [];
    if (items.length === 0) {
      els.historyList.innerHTML = '<p class="empty-state">No conversions yet.</p>';
      return;
    }
    els.historyList.innerHTML = items.map((item) => `
      <div class="history-item">
        <div class="history-item-main">
          <p class="history-item-title">${escapeHtml(item.title)}</p>
          <p class="history-item-meta">
            <span>${escapeHtml(item.detail || '')}</span>
            <span>${escapeHtml(window.UniCalc?.history?.formatTime(item.timestamp) || '')}</span>
          </p>
        </div>
        <div class="history-actions">
          <button class="mini-btn" data-cur-copy="${escapeAttr(item.value)}" aria-label="Copy result" title="Copy"><i class="bi bi-copy"></i></button>
        </div>
      </div>
    `).join('');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function escapeAttr(str) { return escapeHtml(str).replace(/`/g, '&#96;'); }

  async function copyResult() {
    const text = els.result.textContent;
    if (!text || text === '—') { window.UniCalc?.ui?.toast('Nothing to copy', 'error'); return; }
    await window.UniCalc?.calculator?.copyText(text);
  }

  function swap() {
    const from = els.from.value;
    els.from.value = els.to.value;
    els.to.value = from;
    renderRateInfo();
    if (els.result.textContent && els.result.textContent !== '—') {
      convert();
    }
  }

  // Wire events
  if (els.convert) els.convert.addEventListener('click', convert);
  if (els.swap) els.swap.addEventListener('click', swap);
  if (els.copy) els.copy.addEventListener('click', copyResult);
  if (els.refresh) els.refresh.addEventListener('click', async () => { await fetchRates(true); convert(); });
  if (els.from) els.from.addEventListener('change', () => { renderRateInfo(); convert(); });
  if (els.to) els.to.addEventListener('change', () => { renderRateInfo(); convert(); });
  if (els.amount) {
    els.amount.addEventListener('input', () => {
      // live update lightly
      if (ratesState.rates) {
        const amount = parseFloat(els.amount.value);
        const rate = getRate(els.from.value, els.to.value);
        if (isFinite(amount) && rate !== null && amount >= 0) {
          els.result.textContent = formatMoney(amount * rate, els.to.value);
          renderRateInfo();
        }
      }
    });
    els.amount.addEventListener('keydown', (e) => { if (e.key === 'Enter') convert(); });
  }

  if (els.historyList) {
    els.historyList.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-cur-copy]');
      if (!btn) return;
      await window.UniCalc?.calculator?.copyText(btn.dataset.curCopy || '');
    });
  }

  const clearBtn = document.getElementById('clearCurrencyHistory');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      const all = window.UniCalc?.history?.getAll() || [];
      const remaining = all.filter((i) => i.type !== 'currency');
      localStorage.setItem('unicalc_history', JSON.stringify(remaining));
      window.dispatchEvent(new CustomEvent('unicalc:history-updated'));
      renderCurrencyHistory();
      window.UniCalc?.ui?.toast('Currency history cleared');
    });
  }

  window.addEventListener('unicalc:history-updated', renderCurrencyHistory);

  // Init
  populateSelects();
  renderCurrencyHistory();
  fetchRates().then(() => {
    // Auto-convert initial values
    convert();
  });

  window.UniCalc = window.UniCalc || {};
  window.UniCalc.currency = { refresh: fetchRates, convert, renderCurrencyHistory };
})();
