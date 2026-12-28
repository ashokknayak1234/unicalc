/**
 * Additional calculators: BMI, Age, Percentage, GST, Discount, Loan/EMI.
 */
(() => {
  const copy = async (text) => window.UniCalc?.calculator?.copyText(text);
  const toast = (msg, type) => window.UniCalc?.ui?.toast(msg, type);
  const addHistory = (title, detail) => {
    window.UniCalc?.history?.add({ type: 'additional', title, detail, value: title });
  };

  function fmt(n, decimals = 2) {
    if (!isFinite(n)) return '—';
    const factor = Math.pow(10, decimals);
    const rounded = Math.round(n * factor) / factor;
    return rounded.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: decimals });
  }

  function money(n) {
    if (!isFinite(n)) return '—';
    return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function val(id) {
    const el = document.getElementById(id);
    return el ? parseFloat(el.value) : NaN;
  }
  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  /* ---------- TABS ---------- */
  function initTabs() {
    const tabs = Array.from(document.querySelectorAll('#additionalTabs .tab'));
    const panels = Array.from(document.querySelectorAll('.tab-panel'));

    function activate(tabName) {
      tabs.forEach((t) => {
        const isActive = t.dataset.tab === tabName;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-selected', String(isActive));
      });
      panels.forEach((p) => {
        p.classList.toggle('active', p.id === `tab-${tabName}`);
      });
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => activate(tab.dataset.tab));
    });

    // Expose for external navigation (dashboard quick cards)
    window.UniCalc = window.UniCalc || {};
    window.UniCalc.additional = window.UniCalc.additional || {};
    window.UniCalc.additional.activateTab = activate;
  }

  /* ---------- BMI ---------- */
  function calcBMI() {
    const weight = val('bmiWeight');
    const heightCm = val('bmiHeight');
    if (!isFinite(weight) || !isFinite(heightCm) || weight <= 0 || heightCm <= 0) {
      setText('bmiResult', '—');
      setText('bmiCategory', 'Enter valid positive weight and height.');
      return;
    }
    const heightM = heightCm / 100;
    const bmi = weight / (heightM * heightM);
    let category = '';
    let note = '';
    if (bmi < 18.5) { category = 'Underweight'; note = 'Below the healthy range.'; }
    else if (bmi < 25) { category = 'Normal weight'; note = 'Within the healthy range.'; }
    else if (bmi < 30) { category = 'Overweight'; note = 'Above the healthy range.'; }
    else { category = 'Obese'; note = 'Well above the healthy range.'; }

    const result = fmt(bmi, 2);
    setText('bmiResult', result);
    setText('bmiCategory', `${category} — ${note}`);
    addHistory(`BMI: ${result} (${category})`, `Weight ${fmt(weight, 2)} kg, Height ${fmt(heightCm, 2)} cm`);
  }

  function resetBMI() {
    document.getElementById('bmiWeight').value = '70';
    document.getElementById('bmiHeight').value = '170';
    setText('bmiResult', '—');
    setText('bmiCategory', '');
  }

  /* ---------- AGE ---------- */
  function initAgeDefaults() {
    const asOf = document.getElementById('ageAsOf');
    const dob = document.getElementById('ageDob');
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    if (asOf && !asOf.value) asOf.value = `${yyyy}-${mm}-${dd}`;
    if (dob && !dob.value) dob.value = `${yyyy - 25}-${mm}-${dd}`;
  }

  function calcAge() {
    const dobVal = document.getElementById('ageDob').value;
    const asOfVal = document.getElementById('ageAsOf').value;
    if (!dobVal || !asOfVal) {
      setText('ageResult', '—');
      setText('ageMeta', 'Please select both dates.');
      return;
    }
    const dob = new Date(dobVal + 'T00:00:00');
    const asOf = new Date(asOfVal + 'T00:00:00');
    if (isNaN(dob.getTime()) || isNaN(asOf.getTime())) {
      setText('ageResult', '—');
      setText('ageMeta', 'Invalid date.');
      return;
    }
    if (asOf < dob) {
      setText('ageResult', '—');
      setText('ageMeta', '"As of" date must be on or after date of birth.');
      return;
    }

    let years = asOf.getFullYear() - dob.getFullYear();
    let months = asOf.getMonth() - dob.getMonth();
    let days = asOf.getDate() - dob.getDate();

    if (days < 0) {
      months -= 1;
      // days in previous month relative to asOf
      const prevMonth = new Date(asOf.getFullYear(), asOf.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const totalDays = Math.floor((asOf - dob) / (1000 * 60 * 60 * 24));
    const totalWeeks = Math.floor(totalDays / 7);
    const remDays = totalDays % 7;
    const totalMonths = years * 12 + months;

    const result = `${years} year${years !== 1 ? 's' : ''}, ${months} month${months !== 1 ? 's' : ''}, ${days} day${days !== 1 ? 's' : ''}`;
    const meta = `Total: ${totalMonths} months (${totalDays.toLocaleString()} days / ${totalWeeks.toLocaleString()} weeks ${remDays} days)`;
    setText('ageResult', result);
    setText('ageMeta', meta);
    addHistory(`Age: ${result}`, meta);
  }

  function resetAge() {
    initAgeDefaults();
    // force defaults
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    document.getElementById('ageAsOf').value = `${yyyy}-${mm}-${dd}`;
    document.getElementById('ageDob').value = `${yyyy - 25}-${mm}-${dd}`;
    setText('ageResult', '—');
    setText('ageMeta', '');
  }

  /* ---------- PERCENTAGE ---------- */
  function updatePctLabels() {
    const mode = document.getElementById('pctMode').value;
    const aLabel = document.getElementById('pctALabel');
    const bLabel = document.getElementById('pctBLabel');
    const a = document.getElementById('pctA');
    const b = document.getElementById('pctB');
    if (mode === 'what-is') {
      aLabel.textContent = 'Percentage (X%)';
      bLabel.textContent = 'Of value (Y)';
      a.placeholder = 'e.g. 10';
      b.placeholder = 'e.g. 200';
    } else if (mode === 'x-is-what') {
      aLabel.textContent = 'Value (X)';
      bLabel.textContent = 'Of value (Y)';
      a.placeholder = 'e.g. 25';
      b.placeholder = 'e.g. 200';
    } else {
      aLabel.textContent = 'Original value';
      bLabel.textContent = 'New value';
      a.placeholder = 'e.g. 100';
      b.placeholder = 'e.g. 125';
    }
  }

  function calcPercentage() {
    const mode = document.getElementById('pctMode').value;
    const a = val('pctA');
    const b = val('pctB');
    if (!isFinite(a) || !isFinite(b)) {
      setText('pctResult', '—');
      setText('pctMeta', 'Enter valid numbers.');
      return;
    }

    let result = '';
    let meta = '';
    if (mode === 'what-is') {
      const r = (a / 100) * b;
      result = fmt(r, 6);
      meta = `${fmt(a, 6)}% of ${fmt(b, 6)} = ${fmt(r, 6)}`;
    } else if (mode === 'x-is-what') {
      if (b === 0) { setText('pctResult', '—'); setText('pctMeta', 'Cannot divide by zero.'); return; }
      const r = (a / b) * 100;
      result = `${fmt(r, 6)}%`;
      meta = `${fmt(a, 6)} is ${fmt(r, 6)}% of ${fmt(b, 6)}`;
    } else {
      if (a === 0) { setText('pctResult', '—'); setText('pctMeta', 'Original value cannot be zero.'); return; }
      const change = ((b - a) / Math.abs(a)) * 100;
      const direction = change >= 0 ? 'increase' : 'decrease';
      result = `${fmt(Math.abs(change), 6)}% ${direction}`;
      meta = `From ${fmt(a, 6)} to ${fmt(b, 6)} = ${fmt(Math.abs(change), 6)}% ${direction}`;
    }
    setText('pctResult', result);
    setText('pctMeta', meta);
    addHistory(meta, 'Percentage Calculator');
  }

  function resetPct() {
    document.getElementById('pctMode').value = 'what-is';
    document.getElementById('pctA').value = '10';
    document.getElementById('pctB').value = '200';
    updatePctLabels();
    setText('pctResult', '—');
    setText('pctMeta', '');
  }

  /* ---------- GST ---------- */
  function updateGstCustom() {
    const mode = document.getElementById('gstRate').value;
    document.getElementById('gstCustomWrap').style.display = mode === 'custom' ? '' : 'none';
  }

  function calcGST() {
    const amount = val('gstAmount');
    const rateMode = document.getElementById('gstRate').value;
    const rate = rateMode === 'custom' ? val('gstCustom') : parseFloat(rateMode);
    const mode = document.getElementById('gstMode').value;

    if (!isFinite(amount) || amount < 0) { setText('gstResult', '—'); setText('gstMeta', 'Enter a valid amount.'); return; }
    if (!isFinite(rate) || rate < 0) { setText('gstResult', '—'); setText('gstMeta', 'Enter a valid GST rate.'); return; }

    let net, gst, gross;
    if (mode === 'exclusive') {
      net = amount;
      gst = amount * rate / 100;
      gross = amount + gst;
    } else {
      gross = amount;
      net = amount / (1 + rate / 100);
      gst = gross - net;
    }

    const result = `Total: ${money(gross)}`;
    const meta = `Net: ${money(net)} | GST (${fmt(rate, 4)}%): ${money(gst)} | Gross: ${money(gross)}`;
    setText('gstResult', result);
    setText('gstMeta', meta);
    addHistory(`${mode === 'exclusive' ? 'GST added' : 'GST removed'}: ${money(gross)} (GST ${money(gst)})`, meta);
  }

  function resetGST() {
    document.getElementById('gstAmount').value = '1000';
    document.getElementById('gstRate').value = '18';
    document.getElementById('gstCustom').value = '10';
    document.getElementById('gstMode').value = 'exclusive';
    updateGstCustom();
    setText('gstResult', '—');
    setText('gstMeta', '');
  }

  /* ---------- DISCOUNT ---------- */
  function calcDiscount() {
    const price = val('discPrice');
    const pct = val('discPercent');
    if (!isFinite(price) || price < 0) { setText('discResult', '—'); setText('discMeta', 'Enter a valid price.'); return; }
    if (!isFinite(pct) || pct < 0) { setText('discResult', '—'); setText('discMeta', 'Enter a valid discount percentage.'); return; }
    if (pct > 100) { setText('discResult', '—'); setText('discMeta', 'Discount cannot be more than 100%.'); return; }

    const savings = price * pct / 100;
    const finalPrice = price - savings;
    const result = `${money(finalPrice)}`;
    const meta = `Original: ${money(price)} | Discount (${fmt(pct, 4)}%): -${money(savings)} | You pay: ${money(finalPrice)}`;
    setText('discResult', result);
    setText('discMeta', meta);
    addHistory(`Discounted price: ${money(finalPrice)} (saved ${money(savings)})`, meta);
  }

  function resetDiscount() {
    document.getElementById('discPrice').value = '1000';
    document.getElementById('discPercent').value = '20';
    setText('discResult', '—');
    setText('discMeta', '');
  }

  /* ---------- LOAN / EMI ---------- */
  function calcEMI() {
    const principal = val('emiPrincipal');
    const annualRate = val('emiRate');
    const tenureVal = val('emiTenure');
    const tenureType = document.getElementById('emiTenureType').value;

    if (!isFinite(principal) || principal <= 0) { setText('emiResult', '—'); setText('emiMeta', 'Enter a valid loan amount.'); return; }
    if (!isFinite(annualRate) || annualRate < 0) { setText('emiResult', '—'); setText('emiMeta', 'Enter a valid interest rate.'); return; }
    if (!isFinite(tenureVal) || tenureVal <= 0) { setText('emiResult', '—'); setText('emiMeta', 'Enter a valid tenure.'); return; }

    const months = tenureType === 'years' ? Math.round(tenureVal * 12) : Math.round(tenureVal);
    if (months <= 0) { setText('emiResult', '—'); setText('emiMeta', 'Tenure must be at least 1 month.'); return; }

    const monthlyRate = annualRate / 12 / 100;
    let emi;
    if (monthlyRate === 0) {
      emi = principal / months;
    } else {
      const pow = Math.pow(1 + monthlyRate, months);
      emi = principal * monthlyRate * pow / (pow - 1);
    }

    const totalPayment = emi * months;
    const totalInterest = totalPayment - principal;

    const result = `${money(emi)} / month`;
    const meta = `Principal: ${money(principal)} | Interest: ${money(totalInterest)} | Total: ${money(totalPayment)} | Tenure: ${months} months`;
    setText('emiResult', result);
    setText('emiMeta', meta);
    addHistory(`EMI: ${money(emi)}/month`, `Loan ${money(principal)} @ ${fmt(annualRate, 4)}% for ${months} months`);
  }

  function resetEMI() {
    document.getElementById('emiPrincipal').value = '500000';
    document.getElementById('emiRate').value = '8.5';
    document.getElementById('emiTenure').value = '5';
    document.getElementById('emiTenureType').value = 'years';
    setText('emiResult', '—');
    setText('emiMeta', '');
  }

  /* ---------- Wire up ---------- */
  function bind() {
    // BMI
    document.getElementById('bmiCalc')?.addEventListener('click', calcBMI);
    document.getElementById('bmiCopy')?.addEventListener('click', () => copy(document.getElementById('bmiResult').textContent));
    document.getElementById('bmiReset')?.addEventListener('click', resetBMI);
    document.getElementById('bmiHeight')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') calcBMI(); });

    // Age
    document.getElementById('ageCalc')?.addEventListener('click', calcAge);
    document.getElementById('ageCopy')?.addEventListener('click', () => copy(document.getElementById('ageResult').textContent));
    document.getElementById('ageReset')?.addEventListener('click', resetAge);

    // Percentage
    document.getElementById('pctMode')?.addEventListener('change', updatePctLabels);
    document.getElementById('pctCalc')?.addEventListener('click', calcPercentage);
    document.getElementById('pctCopy')?.addEventListener('click', () => copy(document.getElementById('pctResult').textContent));
    document.getElementById('pctReset')?.addEventListener('click', resetPct);

    // GST
    document.getElementById('gstRate')?.addEventListener('change', updateGstCustom);
    document.getElementById('gstCalc')?.addEventListener('click', calcGST);
    document.getElementById('gstCopy')?.addEventListener('click', () => copy(document.getElementById('gstResult').textContent));
    document.getElementById('gstReset')?.addEventListener('click', resetGST);

    // Discount
    document.getElementById('discCalc')?.addEventListener('click', calcDiscount);
    document.getElementById('discCopy')?.addEventListener('click', () => copy(document.getElementById('discResult').textContent));
    document.getElementById('discReset')?.addEventListener('click', resetDiscount);

    // EMI
    document.getElementById('emiCalc')?.addEventListener('click', calcEMI);
    document.getElementById('emiCopy')?.addEventListener('click', () => copy(document.getElementById('emiResult').textContent));
    document.getElementById('emiReset')?.addEventListener('click', resetEMI);
  }

  initTabs();
  initAgeDefaults();
  updatePctLabels();
  updateGstCustom();
  bind();
})();
