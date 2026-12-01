/* =========================================================
   Форма замовлення: блок «Ваш розрахунок» з параметрів URL,
   валідація полів, імітація відправки
   Потребує calculator.js (PRICES, calcPrice, paramsFromUrl)
   ========================================================= */
'use strict';

(function initOrder() {
  const form = document.getElementById('order-form');
  if (!form) return;

  const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 МБ
  const ALLOWED_EXT = ['pdf', 'ai', 'cdr', 'psd', 'tif', 'tiff', 'jpg', 'png'];

  const f = {
    name: document.getElementById('order-name'),
    phone: document.getElementById('order-phone'),
    email: document.getElementById('order-email'),
    product: document.getElementById('order-product'),
    qty: document.getElementById('order-qty'),
    np: document.getElementById('order-np'),
    npField: document.getElementById('field-np'),
    file: document.getElementById('order-file'),
    fileInfo: document.getElementById('order-file-info'),
    fileName: document.getElementById('order-file-name'),
    fileSize: document.getElementById('order-file-size'),
    fileRemove: document.getElementById('order-file-remove'),
    consent: document.getElementById('order-consent'),
    deliveryRadios: form.querySelectorAll('input[name="delivery"]'),
    summary: document.getElementById('order-summary'),
    warning: document.getElementById('order-summary-warning'),
    success: document.getElementById('success-modal'),
    successNumber: document.getElementById('success-number')
  };

  let calcData = null; // параметри, що прийшли з калькулятора

  /* ---------- Блок «Ваш розрахунок» ---------- */
  function initSummary() {
    const params = paramsFromUrl(window.location.search);

    // Продукт з каталогу (?product=ID) вибирається у списку
    if (params.product && f.product.querySelector('option[value="' + params.product + '"]')) {
      f.product.value = params.product;
    }
    if (validateQty(params.qty).ok) f.qty.value = params.qty;

    // Сума перераховується через calcPrice, щоб не довіряти ручній зміні URL
    const result = calcPrice(params);
    if (!result.ok) return;

    const product = PRICES.products[params.product];
    const options = ['laminate', 'corners', 'design']
      .filter(function (key) { return params[key] && result[key] > 0; })
      .map(function (key) { return PRICES.options[key].label.toLowerCase(); });
    if (params.urgent) options.push('термінове 24 год');

    document.getElementById('os-product').textContent = product.name;
    document.getElementById('os-format').textContent = product.formats[params.format].label;
    document.getElementById('os-paper').textContent = PRICES.papers[params.paper].label;
    document.getElementById('os-color').textContent = PRICES.colors[params.color].label;
    document.getElementById('os-qty').textContent = formatInt(result.qty) + ' шт';
    document.getElementById('os-options').textContent = options.length ? options.join(', ') : 'без опцій';
    document.getElementById('os-total').textContent = formatInt(result.total) + ' грн';

    // «Змінити»: назад у калькулятор з тими самими параметрами
    document.getElementById('order-summary-edit').href = 'calculator.html?' + paramsToUrl(params);

    calcData = { product: params.product, qty: String(result.qty) };
    f.summary.hidden = false;
  }

  // Попередження, якщо у формі змінили продукт або тираж
  function checkSummaryMatch() {
    if (!calcData || f.summary.hidden) return;
    const changed = f.product.value !== calcData.product || f.qty.value.trim() !== calcData.qty;
    f.warning.hidden = !changed;
  }

  /* ---------- Правила валідації ---------- */
  const NAME_RE = /^[A-Za-zА-Яа-яЁёІіЇїЄєҐґ'’ʼ-]{2,}(\s+[A-Za-zА-Яа-яЁёІіЇїЄєҐґ'’ʼ-]{2,})+$/;
  const PHONE_RE = /^\+380\d{9}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function getDelivery() {
    const checked = form.querySelector('input[name="delivery"]:checked');
    return checked ? checked.value : '';
  }

  // Кожне правило повертає текст помилки або порожній рядок
  const validators = {
    name: function () {
      const value = f.name.value.trim();
      if (!value) return 'Вкажіть прізвище, ім’я та по батькові.';
      if (!NAME_RE.test(value)) return 'Вкажіть щонайменше прізвище та ім’я літерами.';
      return '';
    },
    phone: function () {
      const value = f.phone.value.trim();
      if (!value) return 'Вкажіть номер телефону.';
      if (!PHONE_RE.test(value.replace(/[\s()-]/g, ''))) return 'Номер має бути у форматі +380XXXXXXXXX.';
      return '';
    },
    email: function () {
      const value = f.email.value.trim();
      if (!value) return 'Вкажіть email.';
      if (!EMAIL_RE.test(value)) return 'Перевірте email, наприклад: name@example.com.';
      return '';
    },
    product: function () {
      return f.product.value ? '' : 'Оберіть продукцію.';
    },
    qty: function () {
      if (f.qty.validity.badInput) return 'Тираж має бути цілим додатним числом.';
      const check = validateQty(f.qty.value);
      return check.ok ? '' : check.error;
    },
    delivery: function () {
      return getDelivery() ? '' : 'Оберіть спосіб отримання.';
    },
    np: function () {
      if (getDelivery() !== 'np') return '';
      const value = f.np.value.trim();
      if (!value) return 'Вкажіть місто і номер відділення.';
      if (value.length < 5 || !/\d/.test(value)) return 'Вкажіть місто і номер відділення, наприклад: Київ, відділення 25.';
      return '';
    },
    file: function () {
      const file = f.file.files && f.file.files[0];
      if (!file) return '';
      const ext = file.name.split('.').pop().toLowerCase();
      if (ALLOWED_EXT.indexOf(ext) === -1) return 'Непідтримуваний формат. Дозволено: PDF, AI, CDR, PSD, TIF, TIFF, JPG, PNG.';
      if (file.size > MAX_FILE_SIZE) return 'Файл більший за 50 МБ (' + formatSize(file.size) + '). Надішліть менший файл або посилання в коментарі.';
      return '';
    },
    consent: function () {
      return f.consent.checked ? '' : 'Потрібна згода на обробку персональних даних.';
    }
  };

  // Відповідність правила, контейнера поля і елемента для фокусу
  const fields = {
    name: { box: f.name.closest('.form-field'), focus: f.name, error: 'order-name-error' },
    phone: { box: f.phone.closest('.form-field'), focus: f.phone, error: 'order-phone-error' },
    email: { box: f.email.closest('.form-field'), focus: f.email, error: 'order-email-error' },
    product: { box: f.product.closest('.form-field'), focus: f.product, error: 'order-product-error' },
    qty: { box: f.qty.closest('.form-field'), focus: f.qty, error: 'order-qty-error' },
    delivery: { box: document.getElementById('field-delivery'), focus: f.deliveryRadios[0], error: 'order-delivery-error' },
    np: { box: f.npField, focus: f.np, error: 'order-np-error' },
    file: { box: document.getElementById('field-file'), focus: f.file, error: 'order-file-error' },
    consent: { box: document.getElementById('field-consent'), focus: f.consent, error: 'order-consent-error' }
  };

  // Показ або очищення помилки поля
  function setFieldState(key, message) {
    const field = fields[key];
    const invalid = Boolean(message);
    field.box.classList.toggle('form-field--invalid', invalid);
    document.getElementById(field.error).textContent = message;
    if (key === 'delivery') {
      f.deliveryRadios.forEach(function (radio) {
        radio.setAttribute('aria-invalid', String(invalid));
      });
    } else {
      field.focus.setAttribute('aria-invalid', String(invalid));
    }
  }

  function validateField(key) {
    const message = validators[key]();
    setFieldState(key, message);
    return message === '';
  }

  function clearAll() {
    Object.keys(fields).forEach(function (key) {
      setFieldState(key, '');
      fields[key].focus.removeAttribute('aria-invalid');
      if (key === 'delivery') {
        f.deliveryRadios.forEach(function (radio) { radio.removeAttribute('aria-invalid'); });
      }
    });
  }

  /* ---------- Файл макету ---------- */
  function formatSize(bytes) {
    if (bytes < 1024 * 1024) return (bytes / 1024).toLocaleString('uk-UA', { maximumFractionDigits: 1 }) + ' КБ';
    return (bytes / 1024 / 1024).toLocaleString('uk-UA', { maximumFractionDigits: 1 }) + ' МБ';
  }

  function updateFileInfo() {
    const file = f.file.files && f.file.files[0];
    f.fileInfo.hidden = !file;
    if (file) {
      f.fileName.textContent = file.name;
      f.fileSize.textContent = formatSize(file.size);
    }
    validateField('file');
  }

  f.file.addEventListener('change', updateFileInfo);

  f.fileRemove.addEventListener('click', function () {
    f.file.value = '';
    updateFileInfo();
    f.file.focus();
  });

  /* ---------- Спосіб отримання: поле для Нової пошти ---------- */
  function updateDelivery() {
    const isNp = getDelivery() === 'np';
    f.npField.hidden = !isNp;
    f.np.required = isNp;
    if (!isNp) setFieldState('np', '');
  }

  f.deliveryRadios.forEach(function (radio) {
    radio.addEventListener('change', function () {
      updateDelivery();
      validateField('delivery');
    });
  });

  /* ---------- Перевірка при blur і під час виправлення ---------- */
  const controlToKey = {
    'order-name': 'name',
    'order-phone': 'phone',
    'order-email': 'email',
    'order-product': 'product',
    'order-qty': 'qty',
    'order-np': 'np',
    'order-consent': 'consent'
  };

  form.addEventListener('focusout', function (event) {
    const key = controlToKey[event.target.id];
    if (key) validateField(key);
  });

  form.addEventListener('input', function (event) {
    const key = controlToKey[event.target.id];
    if (key && fields[key].box.classList.contains('form-field--invalid')) validateField(key);
    if (event.target === f.product || event.target === f.qty) checkSummaryMatch();
  });

  form.addEventListener('change', function (event) {
    if (event.target === f.consent) validateField('consent');
    if (event.target === f.product) {
      validateField('product');
      checkSummaryMatch();
    }
  });

  /* ---------- Відправка (імітація, без сервера) ---------- */
  form.addEventListener('submit', function (event) {
    event.preventDefault();

    let firstInvalid = null;
    Object.keys(validators).forEach(function (key) {
      const ok = validateField(key);
      if (!ok && !firstInvalid) firstInvalid = fields[key].focus;
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    // Тут мав би бути запит на сервер (fetch/POST). У навчальному
    // проєкті відправки немає: показуємо номер заявки і очищаємо форму.
    const number = 'G21-' + String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    f.successNumber.textContent = number;

    form.reset();
    clearAll();
    updateDelivery();
    updateFileInfo();
    f.summary.hidden = true;
    calcData = null;

    Modal.open(f.success, form.querySelector('.order-form__submit'));
  });

  initSummary();
  checkSummaryMatch();
})();
