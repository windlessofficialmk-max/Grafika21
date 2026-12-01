/* =========================================================
   Портфоліо: фільтр за категоріями і лайтбокс
   (стрілки, клавіші ← / →, Esc, клік по фону)
   ========================================================= */
'use strict';

(function initPortfolio() {
  const items = Array.from(document.querySelectorAll('.portfolio-grid__item'));
  const buttons = document.querySelectorAll('.filter__btn');
  const status = document.getElementById('portfolio-status');
  const lightbox = document.getElementById('lightbox');
  if (!items.length || !lightbox) return;

  // Елементи лайтбокса
  const lb = {
    img: document.getElementById('lightbox-img'),
    counter: document.getElementById('lightbox-counter'),
    title: document.getElementById('lightbox-title'),
    desc: document.getElementById('lightbox-desc'),
    client: document.getElementById('lightbox-client'),
    run: document.getElementById('lightbox-run'),
    material: document.getElementById('lightbox-material'),
    prev: document.getElementById('lightbox-prev'),
    next: document.getElementById('lightbox-next')
  };

  let current = 0;

  /* ---------- Фільтр ---------- */
  function plural(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'роботу';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'роботи';
    return 'робіт';
  }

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

  /* ---------- Лайтбокс ---------- */
  // Гортаємо лише роботи, видимі після фільтрації
  function visibleWorks() {
    return items.filter(function (item) {
      return !item.hidden;
    }).map(function (item) {
      return item.querySelector('.work');
    });
  }

  function show(index) {
    const works = visibleWorks();
    if (!works.length) return;
    current = (index + works.length) % works.length;

    const work = works[current];
    const img = work.querySelector('.work__img');
    lb.img.src = img.getAttribute('src');
    lb.img.alt = img.getAttribute('alt');
    lb.img.setAttribute('width', img.getAttribute('width'));
    lb.img.setAttribute('height', img.getAttribute('height'));
    lb.title.textContent = work.dataset.title;
    lb.desc.textContent = work.dataset.desc;
    lb.client.textContent = work.dataset.client;
    lb.run.textContent = work.dataset.run;
    lb.material.textContent = work.dataset.material;
    lb.counter.textContent = (current + 1) + ' / ' + works.length;
  }

  // Відкриття по кліку на плитку
  document.querySelector('.portfolio-grid').addEventListener('click', function (event) {
    const work = event.target.closest('.work');
    if (!work) return;
    show(visibleWorks().indexOf(work));
    Modal.open(lightbox, work);
  });

  lb.prev.addEventListener('click', function () {
    show(current - 1);
  });

  lb.next.addEventListener('click', function () {
    show(current + 1);
  });

  // Клавіші ← і → лише коли лайтбокс відкритий
  document.addEventListener('keydown', function (event) {
    if (!Modal.isOpen(lightbox)) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show(current - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + 1);
    }
  });

  applyFilter('all');
})();
