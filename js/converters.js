/**
 * Unit converters: Height, Weight, Temperature, Length.
 * All offline.
 */
(() => {
  const copy = async (text) => window.UniCalc?.calculator?.copyText(text);
  const toast = (msg, type) => window.UniCalc?.ui?.toast(msg, type);
  const addHistory = (title, detail) => {
    window.UniCalc?.history?.add({ type: 'converter', title, detail, value: title });
  };

  function round(value, decimals = 6) {
    if (!isFinite(value)) return NaN;
    const factor = Math.pow(10, decimals);
    return Math.round(value * factor) / factor;
  }

  function fmt(value, decimals = 6) {
    if (!isFinite(value)) return '—';
    const r = round(value, decimals);
    // clean trailing zeros
    const s = r.toFixed(decimals).replace(/\.?0+$/, '');
    return s === '-0' ? '0' : s;
  }

  function parseNum(id) {
    const el = document.getElementById(id);
    if (!el) return NaN;
    return parseFloat(el.value);
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  /* ---------- HEIGHT ---------- */
  const heightMode = document.getElementById('heightMode');
  const heightValue = document.getElementById('heightValue');
  const heightFeetWrap = document.getElementById('heightFeetWrap');
  const heightInchesWrap = document.getElementById('heightInchesWrap');

  function updateHeightInputs() {
    const mode = heightMode.value;
    const isFtIn = mode === 'ftin-to-cm';
    heightFeetWrap.style.display = isFtIn ? '' : 'none';
    heightInchesWrap.style.display = isFtIn ? '' : 'none';
    // Hide main value for ft+in mode
    heightValue.closest('.field').style.display = isFtIn ? 'none' : '';
  }

  function convertHeight() {
    const mode = heightMode.value;
    let result = '';
    let meta = '';

    if (mode === 'ftin-to-cm') {
      const feet = parseNum('heightFeet');
      const inches = parseNum('heightInches');
      if (!isFinite(feet) || !isFinite(inches)) { setText('heightResult', '—'); setText('heightMeta', 'Enter valid feet and inches.'); return; }
      if (feet < 0 || inches < 0) { setText('heightResult', '—'); setText('heightMeta', 'Values cannot be negative.'); return; }
      const totalInches = feet * 12 + inches;
      const cm = totalInches * 2.54;
      result = `${fmt(cm, 4)} cm`;
      meta = `${fmt(feet, 4)} ft ${fmt(inches, 4)} in = ${fmt(cm, 4)} cm`;
      setText('heightResult', result);
      setText('heightMeta', meta);
      addHistory(titleCase(meta), 'Height Converter');
      return;
    }

    const val = parseNum('heightValue');
    if (!isFinite(val)) { setText('heightResult', '—'); setText('heightMeta', 'Enter a valid number.'); return; }
    if (val < 0) { setText('heightResult', '—'); setText('heightMeta', 'Height cannot be negative.'); return; }

    switch (mode) {
      case 'cm-to-m': {
        const m = val / 100;
        result = `${fmt(m, 6)} m`;
        meta = `${fmt(val, 4)} cm = ${fmt(m, 6)} m`;
        break;
      }
      case 'cm-to-ftin': {
        const totalInches = val / 2.54;
        const feet = Math.floor(totalInches / 12);
        const inches = round(totalInches - feet * 12, 4);
        result = `${feet} ft ${fmt(inches, 4)} in`;
        meta = `${fmt(val, 4)} cm = ${feet} ft ${fmt(inches, 4)} in (${fmt(totalInches, 4)} in total)`;
        break;
      }
      case 'in-to-cm': {
        const cm = val * 2.54;
        result = `${fmt(cm, 4)} cm`;
        meta = `${fmt(val, 4)} in = ${fmt(cm, 4)} cm`;
        break;
      }
      case 'm-to-ft': {
        const ft = val * 3.280839895;
        result = `${fmt(ft, 6)} ft`;
        meta = `${fmt(val, 6)} m = ${fmt(ft, 6)} ft`;
        break;
      }
      default:
        result = '—'; meta = 'Unknown conversion.';
    }

    setText('heightResult', result);
    setText('heightMeta', meta);
    if (result !== '—') addHistory(meta, 'Height Converter');
  }

  function titleCase(s) { return s; }

  function resetHeight() {
    heightMode.value = 'cm-to-m';
    heightValue.value = '170';
    document.getElementById('heightFeet').value = '5';
    document.getElementById('heightInches').value = '7';
    updateHeightInputs();
    setText('heightResult', '—');
    setText('heightMeta', '');
  }

  if (heightMode) heightMode.addEventListener('change', () => { updateHeightInputs(); });
  document.getElementById('heightConvert')?.addEventListener('click', convertHeight);
  document.getElementById('heightCopy')?.addEventListener('click', () => copy(document.getElementById('heightResult').textContent));
  document.getElementById('heightReset')?.addEventListener('click', resetHeight);
  heightValue?.addEventListener('keydown', (e) => { if (e.key === 'Enter') convertHeight(); });
  document.getElementById('heightFeet')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') convertHeight(); });
  document.getElementById('heightInches')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') convertHeight(); });

  /* ---------- WEIGHT ---------- */
  function convertWeight() {
    const val = parseNum('weightValue');
    const mode = document.getElementById('weightMode').value;
    if (!isFinite(val)) { setText('weightResult', '—'); setText('weightMeta', 'Enter a valid number.'); return; }
    if (val < 0) { setText('weightResult', '—'); setText('weightMeta', 'Weight cannot be negative.'); return; }

    let result = '';
    let meta = '';
    switch (mode) {
      case 'kg-lb': { const r = val * 2.2046226218; result = `${fmt(r, 6)} lb`; meta = `${fmt(val)} kg = ${fmt(r, 6)} lb`; break; }
      case 'lb-kg': { const r = val * 0.45359237; result = `${fmt(r, 6)} kg`; meta = `${fmt(val)} lb = ${fmt(r, 6)} kg`; break; }
      case 'g-kg':  { const r = val / 1000; result = `${fmt(r, 6)} kg`; meta = `${fmt(val)} g = ${fmt(r, 6)} kg`; break; }
      case 'kg-g':  { const r = val * 1000; result = `${fmt(r, 6)} g`; meta = `${fmt(val)} kg = ${fmt(r, 6)} g`; break; }
      case 'lb-oz': { const r = val * 16; result = `${fmt(r, 6)} oz`; meta = `${fmt(val)} lb = ${fmt(r, 6)} oz`; break; }
      case 't-kg':  { const r = val * 1000; result = `${fmt(r, 6)} kg`; meta = `${fmt(val)} t = ${fmt(r, 6)} kg`; break; }
      default: result = '—'; meta = 'Unknown conversion.';
    }
    setText('weightResult', result);
    setText('weightMeta', meta);
    if (result !== '—') addHistory(meta, 'Weight Converter');
  }

  function resetWeight() {
    document.getElementById('weightValue').value = '1';
    document.getElementById('weightMode').value = 'kg-lb';
    setText('weightResult', '—');
    setText('weightMeta', '');
  }

  document.getElementById('weightConvert')?.addEventListener('click', convertWeight);
  document.getElementById('weightCopy')?.addEventListener('click', () => copy(document.getElementById('weightResult').textContent));
  document.getElementById('weightReset')?.addEventListener('click', resetWeight);
  document.getElementById('weightValue')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') convertWeight(); });

  /* ---------- TEMPERATURE ---------- */
  function toCelsius(value, from) {
    switch (from) {
      case 'C': return value;
      case 'F': return (value - 32) * 5 / 9;
      case 'K': return value - 273.15;
      default: return NaN;
    }
  }
  function fromCelsius(c, to) {
    switch (to) {
      case 'C': return c;
      case 'F': return (c * 9 / 5) + 32;
      case 'K': return c + 273.15;
      default: return NaN;
    }
  }
  function tempUnitLabel(u) {
    if (u === 'C') return '°C';
    if (u === 'F') return '°F';
    if (u === 'K') return 'K';
    return u;
  }

  function convertTemp() {
    const val = parseNum('tempValue');
    const from = document.getElementById('tempFrom').value;
    const to = document.getElementById('tempTo').value;
    if (!isFinite(val)) { setText('tempResult', '—'); setText('tempMeta', 'Enter a valid number.'); return; }

    const celsius = toCelsius(val, from);
    // Kelvin cannot be below absolute zero
    if (from === 'K' && val < 0) { setText('tempResult', '—'); setText('tempMeta', 'Kelvin cannot be below 0.'); return; }
    if (from === 'C' && val < -273.15) { setText('tempResult', '—'); setText('tempMeta', 'Temperature is below absolute zero.'); return; }
    if (from === 'F' && val < -459.67) { setText('tempResult', '—'); setText('tempMeta', 'Temperature is below absolute zero.'); return; }

    const out = fromCelsius(celsius, to);
    const result = `${fmt(out, 4)} ${tempUnitLabel(to)}`;
    const meta = `${fmt(val, 4)} ${tempUnitLabel(from)} = ${fmt(out, 4)} ${tempUnitLabel(to)}`;
    setText('tempResult', result);
    setText('tempMeta', meta);
    addHistory(meta, 'Temperature Converter');
  }

  function resetTemp() {
    document.getElementById('tempValue').value = '0';
    document.getElementById('tempFrom').value = 'C';
    document.getElementById('tempTo').value = 'F';
    setText('tempResult', '—');
    setText('tempMeta', '');
  }

  function swapTemp() {
    const from = document.getElementById('tempFrom');
    const to = document.getElementById('tempTo');
    const tmp = from.value;
    from.value = to.value;
    to.value = tmp;
  }

  document.getElementById('tempConvert')?.addEventListener('click', convertTemp);
  document.getElementById('tempCopy')?.addEventListener('click', () => copy(document.getElementById('tempResult').textContent));
  document.getElementById('tempReset')?.addEventListener('click', resetTemp);
  document.getElementById('tempSwap')?.addEventListener('click', () => { swapTemp(); convertTemp(); });
  document.getElementById('tempValue')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') convertTemp(); });

  /* ---------- LENGTH ---------- */
  const LENGTH_TO_M = {
    mm: 0.001,
    cm: 0.01,
    m: 1,
    km: 1000,
    in: 0.0254,
    ft: 0.3048,
    yd: 0.9144,
    mi: 1609.344
  };
  const LENGTH_LABEL = {
    mm: 'mm', cm: 'cm', m: 'm', km: 'km', in: 'in', ft: 'ft', yd: 'yd', mi: 'mi'
  };

  function convertLength() {
    const val = parseNum('lengthValue');
    const from = document.getElementById('lengthFrom').value;
    const to = document.getElementById('lengthTo').value;
    if (!isFinite(val)) { setText('lengthResult', '—'); setText('lengthMeta', 'Enter a valid number.'); return; }
    if (val < 0) { setText('lengthResult', '—'); setText('lengthMeta', 'Length cannot be negative.'); return; }

    const meters = val * LENGTH_TO_M[from];
    const out = meters / LENGTH_TO_M[to];
    const result = `${fmt(out, 8)} ${LENGTH_LABEL[to]}`;
    const meta = `${fmt(val, 6)} ${LENGTH_LABEL[from]} = ${fmt(out, 8)} ${LENGTH_LABEL[to]}`;
    setText('lengthResult', result);
    setText('lengthMeta', meta);
    addHistory(meta, 'Length Converter');
  }

  function resetLength() {
    document.getElementById('lengthValue').value = '1';
    document.getElementById('lengthFrom').value = 'm';
    document.getElementById('lengthTo').value = 'ft';
    setText('lengthResult', '—');
    setText('lengthMeta', '');
  }

  function swapLength() {
    const from = document.getElementById('lengthFrom');
    const to = document.getElementById('lengthTo');
    const tmp = from.value;
    from.value = to.value;
    to.value = tmp;
  }

  document.getElementById('lengthConvert')?.addEventListener('click', convertLength);
  document.getElementById('lengthCopy')?.addEventListener('click', () => copy(document.getElementById('lengthResult').textContent));
  document.getElementById('lengthReset')?.addEventListener('click', resetLength);
  document.getElementById('lengthSwap')?.addEventListener('click', () => { swapLength(); convertLength(); });
  document.getElementById('lengthValue')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') convertLength(); });

  // Initial setup
  updateHeightInputs();

  window.UniCalc = window.UniCalc || {};
  window.UniCalc.converters = { convertHeight, convertWeight, convertTemp, convertLength };
})();
