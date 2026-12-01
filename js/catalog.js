/* =========================================================
   Каталог: фільтрація карток за категорією (data-category)
   без перезавантаження сторінки
   ========================================================= */
'use strict';

(function initCatalogFilter() {
  const buttons = document.querySelectorAll('.filter__btn');
  const items = document.querySelectorAll('.catalog__item');
  const status = document.getElementById('catalog-status');
  if (!buttons.length || !items.length) return;

  // Правильна форма слова «позиція» для числа
  function plural(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'позицію';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'позиції';
    return 'позицій';
  }

  // Показ карток обраної категорії
  function applyFilter(category) {
    let visible = 0;
    items.forEach(function (item) {
      const match = category === 'all' || item.dataset.category === category;
      item.hidden = !match;
      if (match) visible += 1;
    });

    buttons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === category));
    });

    if (status) status.textContent = 'Показано ' + visible + ' ' + plural(visible);
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyFilter(btn.dataset.filter);
    });
  });

  applyFilter('all');
})();
