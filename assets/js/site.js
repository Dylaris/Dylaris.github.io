(function () {
  window.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('[data-nav-toggle]');
    const nav = document.querySelector('.site-nav');

    document.querySelectorAll('[data-current-year]').forEach((element) => {
      element.textContent = new Date().getFullYear();
    });

    if (!toggle || !nav) return;

    toggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
  });
})();
