/* =========================================================
   Спільний скрипт усіх сторінок:
   бургер-меню, активний пункт меню, модальні вікна
   ========================================================= */
'use strict';

/* ---------- Модальні вікна (спільний компонент) ----------
   Відкриття: кнопка з атрибутом data-modal-open="id вікна"
   або виклик Modal.open(елемент). Закриття: хрестик, клік
   по фону (data-modal-close), клавіша Esc. Фокус утримується
   всередині вікна і повертається на кнопку, що його відкрила. */
const Modal = (function () {
  const FOCUSABLE = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  let active = null;
  let lastFocused = null;

  // Видимі елементи, на які можна перевести фокус
  function getFocusable(modal) {
    return Array.from(modal.querySelectorAll(FOCUSABLE)).filter(function (el) {
      return el.offsetParent !== null;
    });
  }

  function open(modal, trigger) {
    if (!modal) return;
    if (active) close();

    active = modal;
    lastFocused = trigger || document.activeElement;
    modal.hidden = false;
    document.documentElement.classList.add('is-locked');

    // Фокус: елемент з data-modal-autofocus або саме вікно
    const dialog = modal.querySelector('[role="dialog"]');
    const target = modal.querySelector('[data-modal-autofocus]') || dialog;
    if (target) target.focus();

    modal.dispatchEvent(new CustomEvent('modal:open'));
  }

  function close() {
    if (!active) return;
    const modal = active;
    active = null;
    modal.hidden = true;
    document.documentElement.classList.remove('is-locked');
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
    modal.dispatchEvent(new CustomEvent('modal:close'));
  }

  function isOpen(modal) {
    return active !== null && (modal === undefined || active === modal);
  }

  // Утримання фокусу клавішею Tab всередині вікна
  function trapFocus(event) {
    const items = getFocusable(active);
    if (items.length === 0) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || !active.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !active.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  }

  document.addEventListener('keydown', function (event) {
    if (!active) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab') {
      trapFocus(event);
    }
  });

  document.addEventListener('click', function (event) {
    const opener = event.target.closest('[data-modal-open]');
    if (opener) {
      event.preventDefault();
      open(document.getElementById(opener.dataset.modalOpen), opener);
      return;
    }
    if (active && event.target.closest('[data-modal-close]')) {
      close();
    }
  });

  return { open: open, close: close, isOpen: isOpen };
})();

window.Modal = Modal;

/* ---------- Бургер-меню (до 992px) ---------- */
(function initBurger() {
  const burger = document.querySelector('.burger');
  const nav = document.getElementById('site-nav');
  if (!burger || !nav) return;

  const desktop = window.matchMedia('(min-width: 992px)');

  function setOpen(isOpen) {
    burger.setAttribute('aria-expanded', String(isOpen));
    burger.setAttribute('aria-label', isOpen ? 'Закрити меню' : 'Відкрити меню');
    nav.classList.toggle('nav--open', isOpen);
  }

  burger.addEventListener('click', function () {
    setOpen(burger.getAttribute('aria-expanded') !== 'true');
  });

  // Закриття після переходу за посиланням
  nav.addEventListener('click', function (event) {
    if (event.target.closest('a')) setOpen(false);
  });

  // Закриття клавішею Esc з поверненням фокусу на кнопку
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && nav.classList.contains('nav--open') && !Modal.isOpen()) {
      setOpen(false);
      burger.focus();
    }
  });

  // Закриття кліком поза меню
  document.addEventListener('click', function (event) {
    if (nav.classList.contains('nav--open') && !nav.contains(event.target) && !burger.contains(event.target)) {
      setOpen(false);
    }
  });

  // Скидання стану при переході на десктопну ширину
  desktop.addEventListener('change', function (event) {
    if (event.matches) setOpen(false);
  });
})();

/* ---------- Підсвічування активного пункту меню ---------- */
(function initActiveLink() {
  const parts = window.location.pathname.split('/');
  const current = parts[parts.length - 1] || 'index.html';

  document.querySelectorAll('.nav__link, .nav__cta').forEach(function (link) {
    const file = link.getAttribute('href').split(/[?#]/)[0];
    if (file === current) {
      link.setAttribute('aria-current', 'page');
      if (link.classList.contains('nav__link')) link.classList.add('nav__link--active');
    }
  });
})();
