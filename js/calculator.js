/* =========================================================
   Калькулятор вартості друку
   1) PRICES: таблиця цін і коефіцієнтів (єдине джерело даних)
   2) calcPrice(): чиста функція розрахунку без роботи з DOM
   3) Інтерфейс калькулятора (працює лише на calculator.html)
   Файл також підключено на order.html: там використовуються
   PRICES і calcPrice для блоку «Ваш розрахунок».
   ========================================================= */
'use strict';

/* ---------- 1. Таблиця цін (умовні, грн за 1 шт) ---------- */
const PRICES = {
  // Продукти: формати з базовою ціною, доступні папери і кольоровість
  products: {
    vizytky: {
      name: 'Візитки',
      formats: { '90x50': { label: '90×50 мм', price: 1.20 } },
      papers: ['300', '350'],
      colors: ['4+0', '4+4', '1+0']
    },
    flyers: {
      name: 'Флаєри/листівки',
      formats: {
        A6: { label: 'A6 (105×148 мм)', price: 1.60 },
        A5: { label: 'A5 (148×210 мм)', price: 2.80 },
        A4: { label: 'A4 (210×297 мм)', price: 5.00 }
      },
      papers: ['130', '170'],
      colors: ['4+0', '4+4', '1+0']
    },
    booklets: {
      name: 'Буклети (2 фальци)',
      formats: { A4: { label: 'A4 (210×297 мм)', price: 8.00 } },
      papers: ['130', '170'],
      colors: ['4+4']
    },
    posters: {
      name: 'Плакати',
      formats: {
        A3: { label: 'A3 (297×420 мм)', price: 18.00 },
        A2: { label: 'A2 (420×594 мм)', price: 45.00 },
        A1: { label: 'A1 (594×841 мм)', price: 90.00 }
      },
      papers: ['130', '170'],
      colors: ['4+0']
    },
    stickers: {
      name: 'Наклейки',
      formats: {
        '50x50': { label: '50×50 мм', price: 1.00 },
        '100x100': { label: '100×100 мм', price: 2.20 }
      },
      papers: ['self'],
      colors: ['4+0']
    },
    calendars: {
      name: 'Календарі настінні',
      formats: { A3: { label: 'A3 (297×420 мм)', price: 70.00 } },
      papers: ['170', '300'],
      colors: ['4+0']
    }
  },

  // Коефіцієнти паперу
  papers: {
    '130': { label: '130 г/м²', k: 1.00 },
    '170': { label: '170 г/м²', k: 1.15 },
    '300': { label: '300 г/м²', k: 1.35 },
    '350': { label: '350 г/м²', k: 1.50 },
    self: { label: 'Самоклейка', k: 1.40 }
  },

  // Коефіцієнти кольоровості
  colors: {
    '4+0': { label: '4+0 (кольоровий, один бік)', k: 1.00 },
    '4+4': { label: '4+4 (кольоровий, два боки)', k: 1.40 },
    '1+0': { label: '1+0 (ч/б, один бік)', k: 0.60 }
  },

  // Знижка за тираж: перший рядок, де qty >= min
  discounts: [
    { min: 1000, rate: 0.30 },
    { min: 500, rate: 0.20 },
    { min: 100, rate: 0.10 },
    { min: 1, rate: 0 }
  ],

  // Додаткові опції
  options: {
    laminate: { label: 'Ламінування', rate: 0.15, exclude: ['stickers'] },
    corners: { label: 'Скруглення кутів', perUnit: 0.20, only: ['vizytky', 'stickers'] },
    design: { label: 'Розробка макету', fixed: 400 }
  },

  urgentRate: 0.30,   // термінове виготовлення: +30% до суми
  minOrder: 150,      // мінімальне замовлення, грн
  qty: { min: 1, max: 10000 }
};

/* ---------- 2. Чисті функції розрахунку ---------- */

// Округлення до копійок (прибирає похибки дробових чисел)
function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// Чи доступна опція для продукту
function isOptionAvailable(productId, optionId) {
  const option = PRICES.options[optionId];
  if (!option) return false;
  if (option.only) return option.only.indexOf(productId) !== -1;
  if (option.exclude) return option.exclude.indexOf(productId) === -1;
  return true;
}

// Відсоток знижки за тираж
function getDiscountRate(qty) {
  for (let i = 0; i < PRICES.discounts.length; i += 1) {
    if (qty >= PRICES.discounts[i].min) return PRICES.discounts[i].rate;
  }
  return 0;
}

// Перевірка тиражу (рядок з поля або число)
function validateQty(raw) {
  const value = String(raw === undefined || raw === null ? '' : raw).trim();
  const limits = PRICES.qty;
  if (value === '') {
    return { ok: false, error: 'Вкажіть тираж: від 1 до 10 000 шт.' };
  }
  if (!/^\d+$/.test(value)) {
    return { ok: false, error: 'Тираж має бути цілим додатним числом.' };
  }
  const qty = Number(value);
  if (qty < limits.min || qty > limits.max) {
    return { ok: false, error: 'Тираж має бути від 1 до 10 000 шт.' };
  }
  return { ok: true, value: qty };
}

/* Розрахунок вартості.
   params: { product, format, paper, color, qty,
             laminate, corners, design, urgent }
   Повертає { ok: true, ...суми } або { ok: false, error }.
   Недоступні для продукту опції ігноруються. */
function calcPrice(params) {
  const product = PRICES.products[params.product];
  if (!product) return { ok: false, error: 'Оберіть продукцію.' };

  const format = product.formats[params.format];
  if (!format) return { ok: false, error: 'Оберіть формат.' };

  if (product.papers.indexOf(params.paper) === -1) return { ok: false, error: 'Оберіть папір.' };
  if (product.colors.indexOf(params.color) === -1) return { ok: false, error: 'Оберіть кольоровість.' };

  const qtyCheck = validateQty(params.qty);
  if (!qtyCheck.ok) return { ok: false, error: qtyCheck.error };
  const qty = qtyCheck.value;

  const laminate = Boolean(params.laminate) && isOptionAvailable(params.product, 'laminate');
  const rounded = Boolean(params.corners) && isOptionAvailable(params.product, 'corners');
  const design = Boolean(params.design);
  const urgent = Boolean(params.urgent);

  // Формула з технічного завдання
  const print = format.price * PRICES.papers[params.paper].k * PRICES.colors[params.color].k * qty;
  const discountRate = getDiscountRate(qty);
  const printDisc = print * (1 - discountRate);
  const lam = laminate ? printDisc * PRICES.options.laminate.rate : 0;
  const corners = rounded ? PRICES.options.corners.perUnit * qty : 0;
  const designCost = design ? PRICES.options.design.fixed : 0;
  const subtotal = printDisc + lam + corners + designCost;
  const urgentCost = urgent ? subtotal * PRICES.urgentRate : 0;
  const beforeMin = Math.ceil(round2(subtotal + urgentCost));
  const total = Math.max(beforeMin, PRICES.minOrder);

  return {
    ok: true,
    qty: qty,
    print: round2(print),
    discountRate: discountRate,
    discount: round2(print - printDisc),
    printDisc: round2(printDisc),
    laminate: round2(lam),
    corners: round2(corners),
    design: designCost,
    options: round2(lam + corners + designCost),
    subtotal: round2(subtotal),
    urgent: round2(urgentCost),
    beforeMin: beforeMin,
    minApplied: beforeMin < PRICES.minOrder,
    total: total,
    perUnit: round2(total / qty)
  };
}

/* ---------- Спільні функції форматування ---------- */
const moneyFormat = new Intl.NumberFormat('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const intFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 });

function formatMoney(value) {
  return moneyFormat.format(value) + ' грн';
}

function formatInt(value) {
  return intFormat.format(value);
}

// Параметри розрахунку з URL (?product=...&format=...)
function paramsFromUrl(search) {
  const url = new URLSearchParams(search);
  return {
    product: url.get('product') || '',
    format: url.get('format') || '',
    paper: url.get('paper') || '',
    color: url.get('color') || '',
    qty: url.get('qty') || '',
    laminate: url.get('laminate') === '1',
    corners: url.get('corners') === '1',
    design: url.get('design') === '1',
    urgent: url.get('urgent') === '1'
  };
}

// Рядок URL з параметрів розрахунку (опції лише якщо увімкнені)
function paramsToUrl(params, total) {
  const url = new URLSearchParams();
  url.set('product', params.product);
  url.set('format', params.format);
  url.set('paper', params.paper);
  url.set('color', params.color);
  url.set('qty', String(params.qty));
  ['laminate', 'corners', 'design', 'urgent'].forEach(function (key) {
    if (params[key]) url.set(key, '1');
  });
  if (total !== undefined) url.set('total', String(total));
  return url.toString();
}

/* ---------- 3. Інтерфейс калькулятора ---------- */
function initCalculator() {
  const form = document.getElementById('calc-form');
  if (!form) return;

  const el = {
    product: document.getElementById('calc-product'),
    format: document.getElementById('calc-format'),
    paper: document.getElementById('calc-paper'),
    color: document.getElementById('calc-color'),
    qty: document.getElementById('calc-qty'),
    qtyField: document.getElementById('field-qty'),
    qtyError: document.getElementById('calc-qty-error'),
    quick: form.querySelectorAll('.qty-quick__btn'),
    urgent: document.getElementById('calc-urgent'),
    summaryBody: document.getElementById('summary-body'),
    summaryInvalid: document.getElementById('summary-invalid'),
    sumProduct: document.getElementById('sum-product'),
    sumPrint: document.getElementById('sum-print'),
    sumDiscountRate: document.getElementById('sum-discount-rate'),
    sumDiscount: document.getElementById('sum-discount'),
    sumOptions: document.getElementById('sum-options'),
    sumOptionsList: document.getElementById('sum-options-list'),
    sumUrgentRow: document.getElementById('sum-urgent-row'),
    sumUrgent: document.getElementById('sum-urgent'),
    sumMin: document.getElementById('sum-min'),
    sumTotal: document.getElementById('sum-total'),
    sumUnit: document.getElementById('sum-unit'),
    order: document.getElementById('calc-order')
  };

  const optionIds = ['laminate', 'corners', 'design'];

  // Заповнення списку select; зберігає попередній вибір, якщо він доступний
  function fillSelect(select, items, preferred) {
    const keep = preferred !== undefined && preferred !== '' ? preferred : select.value;
    select.innerHTML = '';
    items.forEach(function (item) {
      const option = document.createElement('option');
      option.value = item.value;
      option.textContent = item.label;
      select.appendChild(option);
    });
    const values = items.map(function (item) { return item.value; });
    select.value = values.indexOf(keep) !== -1 ? keep : values[0];
  }

  // Оновлення залежних списків і доступності опцій
  function updateDependent(preset) {
    const productId = el.product.value;
    const product = PRICES.products[productId];
    const p = preset || {};

    fillSelect(el.format, Object.keys(product.formats).map(function (key) {
      return { value: key, label: product.formats[key].label };
    }), p.format);

    fillSelect(el.paper, product.papers.map(function (key) {
      return { value: key, label: PRICES.papers[key].label };
    }), p.paper);

    fillSelect(el.color, product.colors.map(function (key) {
      return { value: key, label: PRICES.colors[key].label };
    }), p.color);

    optionIds.forEach(function (id) {
      const input = document.getElementById('calc-opt-' + id);
      const note = document.getElementById('calc-opt-' + id + '-note');
      const available = isOptionAvailable(productId, id);
      input.disabled = !available;
      if (!available) input.checked = false;
      note.hidden = available;
    });
  }

  // Поточні параметри з форми
  function readParams() {
    return {
      product: el.product.value,
      format: el.format.value,
      paper: el.paper.value,
      color: el.color.value,
      qty: el.qty.value,
      laminate: document.getElementById('calc-opt-laminate').checked,
      corners: document.getElementById('calc-opt-corners').checked,
      design: document.getElementById('calc-opt-design').checked,
      urgent: el.urgent.checked
    };
  }

  // Повідомлення про некоректний тираж
  function showQtyError(message) {
    const invalid = Boolean(message);
    el.qtyError.textContent = message || '';
    el.qtyField.classList.toggle('form-field--invalid', invalid);
    el.qty.setAttribute('aria-invalid', String(invalid));
  }

  // Стан кнопки «Оформити замовлення»
  function setOrderLink(href) {
    if (href) {
      el.order.setAttribute('href', href);
      el.order.removeAttribute('aria-disabled');
    } else {
      el.order.removeAttribute('href');
      el.order.setAttribute('aria-disabled', 'true');
    }
  }

  // Головний перерахунок і виведення підсумку
  function render() {
    const params = readParams();

    // Підсвічування швидких кнопок тиражу
    el.quick.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.qty === String(params.qty).trim()));
    });

    // Поле type=number повертає '' для нечислового введення
    const qtyCheck = el.qty.validity.badInput
      ? { ok: false, error: 'Тираж має бути цілим додатним числом.' }
      : validateQty(params.qty);

    if (!qtyCheck.ok) {
      showQtyError(qtyCheck.error);
      el.summaryBody.hidden = true;
      el.summaryInvalid.hidden = false;
      setOrderLink(null);
      return;
    }

    showQtyError('');
    params.qty = qtyCheck.value;
    const result = calcPrice(params);
    if (!result.ok) return;

    const product = PRICES.products[params.product];
    el.summaryBody.hidden = false;
    el.summaryInvalid.hidden = true;

    el.sumProduct.textContent = [
      product.name,
      product.formats[params.format].label,
      PRICES.papers[params.paper].label,
      params.color,
      formatInt(result.qty) + ' шт'
    ].join(' · ');

    el.sumPrint.textContent = formatMoney(result.print);
    el.sumDiscountRate.textContent = Math.round(result.discountRate * 100) + '%';
    el.sumDiscount.textContent = formatMoney(result.discount);
    el.sumOptions.textContent = formatMoney(result.options);

    // Розбивка вартості опцій
    const lines = [];
    if (result.laminate) lines.push(PRICES.options.laminate.label + ': ' + formatMoney(result.laminate));
    if (result.corners) lines.push(PRICES.options.corners.label + ': ' + formatMoney(result.corners));
    if (result.design) lines.push(PRICES.options.design.label + ': ' + formatMoney(result.design));
    el.sumOptionsList.innerHTML = '';
    lines.forEach(function (text) {
      const li = document.createElement('li');
      li.textContent = text;
      el.sumOptionsList.appendChild(li);
    });
    el.sumOptionsList.hidden = lines.length === 0;

    el.sumUrgent.textContent = formatMoney(result.urgent);
    el.sumUrgentRow.classList.toggle('summary__row--off', !params.urgent);

    el.sumMin.hidden = !result.minApplied;
    el.sumTotal.textContent = formatInt(result.total) + ' грн';
    el.sumUnit.textContent = formatMoney(result.perUnit);

    setOrderLink('order.html?' + paramsToUrl(params, result.total));
  }

  /* Початкове заповнення: список продуктів і параметри з URL */
  const preset = paramsFromUrl(window.location.search);

  Object.keys(PRICES.products).forEach(function (key) {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = PRICES.products[key].name;
    el.product.appendChild(option);
  });

  if (PRICES.products[preset.product]) {
    el.product.value = preset.product;
    if (validateQty(preset.qty).ok) el.qty.value = preset.qty;
    optionIds.forEach(function (id) {
      document.getElementById('calc-opt-' + id).checked = preset[id];
    });
    el.urgent.checked = preset.urgent;
  }
  updateDependent(PRICES.products[preset.product] ? preset : null);

  /* Події: миттєвий перерахунок на input/change */
  el.product.addEventListener('change', function () {
    updateDependent();
    render();
  });
  form.addEventListener('input', render);
  form.addEventListener('change', render);

  el.quick.forEach(function (btn) {
    btn.addEventListener('click', function () {
      el.qty.value = btn.dataset.qty;
      render();
    });
  });

  // Форма не відправляється: перехід лише кнопкою «Оформити замовлення»
  form.addEventListener('submit', function (event) {
    event.preventDefault();
  });

  // Захист від кліку по неактивній кнопці
  el.order.addEventListener('click', function (event) {
    if (el.order.getAttribute('aria-disabled') === 'true') event.preventDefault();
  });

  render();
}

/* Запуск у браузері; у Node.js файл лише експортує функції для тестів */
if (typeof document !== 'undefined') {
  initCalculator();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PRICES: PRICES, calcPrice: calcPrice, validateQty: validateQty, getDiscountRate: getDiscountRate };
}
