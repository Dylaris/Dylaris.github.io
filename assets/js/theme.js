(function () {
  const root = document.documentElement;
  const storedTheme = localStorage.getItem('theme');
  const preferredTheme = window.matchMedia('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'night';

  root.dataset.theme = storedTheme || preferredTheme;

  function updateToggle() {
    const button = document.querySelector('[data-theme-toggle]');
    if (!button) return;

    const isNight = root.dataset.theme === 'night';
    button.setAttribute('aria-pressed', String(isNight));
    button.setAttribute('aria-label', isNight ? 'Switch to light theme' : 'Switch to night theme');
    button.querySelector('[data-theme-label]').textContent = isNight ? 'Night' : 'Light';
  }

  window.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('[data-theme-toggle]');
    if (!button) return;

    updateToggle();
    button.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'night' ? 'light' : 'night';
      localStorage.setItem('theme', root.dataset.theme);
      updateToggle();
    });
  });
})();
