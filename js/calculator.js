/**
 * Standard calculator module.
 * Safe expression evaluator (tokenize -> shunting-yard -> RPN). No eval().
 */
(() => {
  const display = document.getElementById('calcDisplay');
  const expressionEl = document.getElementById('calcExpression');
  const grid = document.getElementById('calcGrid');
  const copyBtn = document.getElementById('calcCopy');
  const clearHistoryBtn = document.getElementById('clearCalcHistory');
  const historyList = document.getElementById('calcHistoryList');

  let expression = '';      // the expression string shown/built
  let lastResult = null;    // last numeric result
  let justEvaluated = false;

  function updateDisplay() {
    display.value = expression || '0';
  }

  function setExpression(value) {
    expression = value;
    updateDisplay();
  }

  function showError(message) {
    expressionEl.textContent = message;
    expression = '';
    display.value = 'Error';
    justEvaluated = true;
  }

  function isOperator(ch) {
    return ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^';
  }

  function appendValue(val) {
    if (justEvaluated) {
      // If starting a new number after equals, reset; if operator, continue from result
      if (/[0-9.]/.test(val)) {
        expression = '';
        expressionEl.textContent = '';
      } else if (isOperator(val) || val === '^') {
        expression = (lastResult !== null && isFinite(lastResult)) ? String(lastResult) : '';
        expressionEl.textContent = '';
      }
      justEvaluated = false;
    }

    // Prevent multiple decimals in the current number segment
    if (val === '.') {
      const segment = expression.split(/[\+\-\*\/\^\(\)\s]/).pop();
      if (segment.includes('.')) return;
      if (segment === '' || segment === '-') {
        expression += '0';
      }
    }

    expression += val;
    updateDisplay();
  }

  function appendOperator(op) {
    if (justEvaluated) {
      if (lastResult !== null && isFinite(lastResult)) {
        expression = String(lastResult);
        expressionEl.textContent = '';
      } else {
        expression = '';
      }
      justEvaluated = false;
    }

    if (expression === '' && op === '-') {
      expression = '-';
      updateDisplay();
      return;
    }
    if (expression === '') return;

    // Replace trailing operator (except allow '(' after operator)
    const last = expression.slice(-1);
    if (isOperator(last)) {
      // Allow negative number after another operator: 5*-2
      if (op === '-' && last !== '-') {
        expression += op;
      } else {
        // replace trailing operator(s)
        expression = expression.replace(/[+\-*/^]+$/, '') + op;
      }
    } else if (last === '(' && op !== '-') {
      return; // don't put +*/^ right after (
    } else {
      expression += op;
    }
    updateDisplay();
  }

  function appendParen(paren) {
    if (justEvaluated && paren === '(') {
      expression = '';
      expressionEl.textContent = '';
      justEvaluated = false;
    }
    if (justEvaluated && paren === ')') {
      justEvaluated = false;
    }

    if (paren === '(') {
      // implicit multiplication: 2(3) => 2*(3)
      const last = expression.slice(-1);
      if (expression !== '' && (/[0-9.)]/.test(last))) {
        expression += '*';
      }
      expression += '(';
    } else {
      const opens = (expression.match(/\(/g) || []).length;
      const closes = (expression.match(/\)/g) || []).length;
      const last = expression.slice(-1);
      if (closes >= opens) return;
      if (isOperator(last) || last === '(' || expression === '') return;
      expression += ')';
    }
    updateDisplay();
  }

  function backspace() {
    if (justEvaluated) {
      justEvaluated = false;
    }
    if (expression.length > 0) {
      expression = expression.slice(0, -1);
      updateDisplay();
    }
  }

  function clearAll() {
    expression = '';
    lastResult = null;
    justEvaluated = false;
    expressionEl.textContent = '';
    updateDisplay();
  }

  function deleteEntry() {
    // delete last number segment
    if (justEvaluated) { clearAll(); return; }
    if (!expression) return;
    const match = expression.match(/(.*?)([0-9.]+)$/);
    if (match) {
      expression = match[1];
    } else {
      expression = expression.slice(0, -1);
    }
    updateDisplay();
  }

  function applyPercent() {
    if (!expression) return;
    // Convert the last number to percentage (number / 100)
    const match = expression.match(/(.*?)(-?\d*\.?\d+)$/);
    if (!match) return;
    const prefix = match[1];
    const num = parseFloat(match[2]);
    if (!isFinite(num)) return;
    const pct = num / 100;
    expression = prefix + formatResult(pct);
    updateDisplay();
  }

  function applySqrt() {
    if (justEvaluated && lastResult !== null) {
      expression = String(lastResult);
      justEvaluated = false;
    }
    if (!expression) {
      showError('Enter a number first');
      return;
    }
    // Apply sqrt to the last number/parenthesized expression result
    // Simpler: if expression is a plain number, sqrt it; else evaluate then sqrt
    try {
      const value = evaluateExpression(expression);
      if (!isFinite(value) || value < 0) {
        showError(value < 0 ? 'Invalid input for √' : 'Math error');
        return;
      }
      const result = Math.sqrt(value);
      expressionEl.textContent = `√(${formatExpression(expression)})`;
      expression = formatResult(result);
      lastResult = result;
      justEvaluated = true;
      updateDisplay();
      addHistoryEntry(`√(${formatExpression(expressionEl.textContent.replace(/^√\(|\)$/g, ''))})`, expression);
    } catch (e) {
      showError('Invalid expression');
    }
  }

  function formatExpression(expr) {
    return expr
      .replace(/\*/g, '×')
      .replace(/\//g, '÷')
      .replace(/-/g, '−')
      .replace(/\^/g, '^');
  }

  function formatResult(value) {
    if (!isFinite(value)) return 'Error';
    const rounded = Math.round(value * 1e12) / 1e12;
    // Avoid scientific notation for normal-sized numbers, use it for very big/small
    const abs = Math.abs(rounded);
    if (abs !== 0 && (abs >= 1e12 || abs < 1e-9)) {
      return rounded.toExponential(10).replace(/(\.\d*?)0+e/, '$1e').replace(/\.e/, 'e');
    }
    let str = String(rounded);
    // trim floating artifacts already handled by rounding; keep clean
    return str;
  }

  /* ---------- Safe evaluator (shunting-yard) ---------- */
  function tokenize(expr) {
    const tokens = [];
    let i = 0;
    while (i < expr.length) {
      const ch = expr[i];
      if (ch === ' ') { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        let num = '';
        while (i < expr.length && /[0-9.]/.test(expr[i])) {
          num += expr[i];
          i++;
        }
        if ((num.match(/\./g) || []).length > 1) throw new Error('Invalid number');
        if (num === '.') throw new Error('Invalid number');
        tokens.push({ type: 'number', value: parseFloat(num) });
        continue;
      }
      if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
        // Unary minus / plus
        if (ch === '-' || ch === '+') {
          const prev = tokens[tokens.length - 1];
          const isUnary = !prev || prev.type === 'operator' || prev.type === 'lparen';
          if (isUnary) {
            if (ch === '-') {
              tokens.push({ type: 'operator', value: 'u-' });
            }
            // unary plus: ignore
            i++;
            continue;
          }
        }
        tokens.push({ type: 'operator', value: ch });
        i++;
        continue;
      }
      if (ch === '(') { tokens.push({ type: 'lparen', value: ch }); i++; continue; }
      if (ch === ')') { tokens.push({ type: 'rparen', value: ch }); i++; continue; }
      throw new Error('Unexpected character: ' + ch);
    }
    return tokens;
  }

  function precedence(op) {
    if (op === 'u-') return 4; // same as ^; right-assoc rule handles -2^2 and 2^-2
    if (op === '+' || op === '-') return 1;
    if (op === '*' || op === '/') return 2;
    if (op === '^') return 4;
    return 0;
  }

  function isRightAssociative(op) {
    return op === '^' || op === 'u-';
  }

  function isUnaryOp(op) {
    return op === 'u-';
  }

  function toRPN(tokens) {
    const output = [];
    const ops = [];
    for (const token of tokens) {
      if (token.type === 'number') {
        output.push(token);
      } else if (token.type === 'operator') {
        while (ops.length > 0) {
          const top = ops[ops.length - 1];
          if (top.type !== 'operator') break;
          const pTop = precedence(top.value);
          const pCur = precedence(token.value);
          const shouldPop = isRightAssociative(token.value) ? (pTop > pCur) : (pTop >= pCur);
          if (shouldPop) {
            output.push(ops.pop());
          } else {
            break;
          }
        }
        ops.push(token);
      } else if (token.type === 'lparen') {
        ops.push(token);
      } else if (token.type === 'rparen') {
        let found = false;
        while (ops.length > 0) {
          const top = ops.pop();
          if (top.type === 'lparen') { found = true; break; }
          output.push(top);
        }
        if (!found) throw new Error('Mismatched parentheses');
      }
    }
    while (ops.length > 0) {
      const top = ops.pop();
      if (top.type === 'lparen' || top.type === 'rparen') throw new Error('Mismatched parentheses');
      output.push(top);
    }
    return output;
  }

  function evalRPN(rpn) {
    const stack = [];
    for (const token of rpn) {
      if (token.type === 'number') {
        stack.push(token.value);
      } else if (token.type === 'operator') {
        if (isUnaryOp(token.value)) {
          if (stack.length < 1) throw new Error('Invalid expression');
          const a = stack.pop();
          stack.push(-a);
          continue;
        }
        if (stack.length < 2) throw new Error('Invalid expression');
        const b = stack.pop();
        const a = stack.pop();
        let r;
        switch (token.value) {
          case '+': r = a + b; break;
          case '-': r = a - b; break;
          case '*': r = a * b; break;
          case '/':
            if (b === 0) throw new Error('Division by zero');
            r = a / b;
            break;
          case '^':
            r = Math.pow(a, b);
            if (!isFinite(r)) throw new Error('Math error');
            break;
          default: throw new Error('Unknown operator');
        }
        stack.push(r);
      }
    }
    if (stack.length !== 1) throw new Error('Invalid expression');
    return stack[0];
  }

  function evaluateExpression(expr) {
    let normalized = expr.trim();
    if (!normalized) throw new Error('Empty expression');
    // Auto-close open parentheses
    const opens = (normalized.match(/\(/g) || []).length;
    const closes = (normalized.match(/\)/g) || []).length;
    if (opens > closes) {
      normalized += ')'.repeat(opens - closes);
    }
    // Disallow trailing operator (except if it's a negative sign handled by tokenizer)
    if (/[+\-*/^(]$/.test(normalized) && !/[-]$/.test(normalized)) {
      // remove trailing operators
      normalized = normalized.replace(/[+*/^(]+$/, '');
    }
    // Remove trailing binary operator like 5+
    normalized = normalized.replace(/[+\-*/^]$/, '');
    if (!normalized) throw new Error('Invalid expression');

    const tokens = tokenize(normalized);
    if (tokens.length === 0) throw new Error('Empty expression');
    const rpn = toRPN(tokens);
    return evalRPN(rpn);
  }

  function evaluate() {
    if (!expression) return;
    const exprSnapshot = expression;
    try {
      const result = evaluateExpression(expression);
      if (!isFinite(result) || Number.isNaN(result)) {
        showError('Math error');
        return;
      }
      const formatted = formatResult(result);
      expressionEl.textContent = formatExpression(exprSnapshot) + ' =';
      lastResult = result;
      expression = formatted;
      justEvaluated = true;
      updateDisplay();
      addHistoryEntry(formatExpression(exprSnapshot), formatted);
    } catch (e) {
      if (e.message === 'Division by zero') {
        showError('Cannot divide by zero');
      } else {
        showError('Invalid expression');
      }
    }
  }

  function addHistoryEntry(expr, result) {
    if (!window.UniCalc || !window.UniCalc.history) return;
    window.UniCalc.history.add({
      type: 'standard',
      title: `${expr} = ${result}`,
      detail: 'Standard Calculator',
      value: result
    });
    renderCalcHistory();
  }

  function renderCalcHistory() {
    if (!historyList || !window.UniCalc || !window.UniCalc.history) return;
    const items = window.UniCalc.history.getByType('standard').slice(0, 8);
    if (items.length === 0) {
      historyList.innerHTML = '<p class="empty-state">No calculations yet.</p>';
      return;
    }
    historyList.innerHTML = items.map((item) => `
      <div class="history-item">
        <div class="history-item-main">
          <p class="history-item-title">${escapeHtml(item.title)}</p>
          <p class="history-item-meta"><span>${escapeHtml(window.UniCalc.history.formatTime(item.timestamp))}</span></p>
        </div>
        <div class="history-actions">
          <button class="mini-btn" data-hist-action="use" data-hist-value="${escapeAttr(item.value)}" aria-label="Use result" title="Use result"><i class="bi bi-arrow-up-left"></i></button>
          <button class="mini-btn" data-hist-action="copy" data-hist-value="${escapeAttr(item.value)}" aria-label="Copy result" title="Copy"><i class="bi bi-copy"></i></button>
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
  function escapeAttr(str) {
    return escapeHtml(str).replace(/`/g, '&#96;');
  }

  // Button handling
  if (grid) {
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-calc]');
      if (!btn) return;
      const action = btn.dataset.calc;
      const value = btn.dataset.value;

      switch (action) {
        case 'digit': appendValue(value); break;
        case 'operator': appendOperator(value); break;
        case 'decimal': appendValue('.'); break;
        case 'equals': evaluate(); break;
        case 'clear': clearAll(); break;
        case 'delete': deleteEntry(); break;
        case 'backspace': backspace(); break;
        case 'percent': applyPercent(); break;
        case 'sqrt': applySqrt(); break;
        case 'power': appendOperator('^'); break;
      }
    });
  }

  // Keyboard support
  document.addEventListener('keydown', (e) => {
    // Only handle when standard calculator page is active or when focus is inside it
    const standardPage = document.getElementById('page-standard');
    const isStandardActive = standardPage && standardPage.classList.contains('active');
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    const inInput = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
    const inCalcDisplay = document.activeElement === display;

    if (!isStandardActive) return;
    if (inInput && !inCalcDisplay) return;

    const key = e.key;

    if (/^[0-9]$/.test(key)) { e.preventDefault(); appendValue(key); return; }
    if (key === '.') { e.preventDefault(); appendValue('.'); return; }
    if (key === '+' || key === '-' || key === '*' || key === '/') { e.preventDefault(); appendOperator(key); return; }
    if (key === '^') { e.preventDefault(); appendOperator('^'); return; }
    if (key === '(' || key === ')') { e.preventDefault(); appendParen(key); return; }
    if (key === 'Enter' || key === '=') { e.preventDefault(); evaluate(); return; }
    if (key === 'Backspace') { e.preventDefault(); backspace(); return; }
    if (key === 'Escape') { e.preventDefault(); clearAll(); return; }
    if (key === '%') { e.preventDefault(); applyPercent(); return; }
  });

  // Allow typing directly in display for power users
  if (display) {
    display.addEventListener('input', () => {
      expression = display.value;
      justEvaluated = false;
    });
    display.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        evaluate();
      }
    });
  }

  // Copy result
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const value = display.value || '0';
      await copyText(value);
    });
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      window.UniCalc?.ui?.toast('Copied to clipboard', 'success');
    } catch {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        window.UniCalc?.ui?.toast('Copied to clipboard', 'success');
      } catch {
        window.UniCalc?.ui?.toast('Could not copy', 'error');
      }
      document.body.removeChild(ta);
    }
  }

  // History actions
  if (historyList) {
    historyList.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-hist-action]');
      if (!btn) return;
      const action = btn.dataset.histAction;
      const value = btn.dataset.histValue || '';
      if (action === 'use') {
        expression = value;
        justEvaluated = true;
        lastResult = parseFloat(value);
        updateDisplay();
        window.UniCalc?.ui?.toast('Result loaded');
      } else if (action === 'copy') {
        await copyText(value);
      }
    });
  }

  if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener('click', () => {
      // Clear only standard history
      const all = window.UniCalc?.history?.getAll() || [];
      const remaining = all.filter((i) => i.type !== 'standard');
      localStorage.setItem('unicalc_history', JSON.stringify(remaining));
      window.dispatchEvent(new CustomEvent('unicalc:history-updated'));
      renderCalcHistory();
      window.UniCalc?.ui?.toast('Calculator history cleared');
    });
  }

  // Re-render when history updates
  window.addEventListener('unicalc:history-updated', renderCalcHistory);

  // Init
  updateDisplay();
  renderCalcHistory();

  window.UniCalc = window.UniCalc || {};
  window.UniCalc.calculator = { renderCalcHistory, copyText };
})();
