(function () {
  const root = document.documentElement;
  const storageKey = 'firewatch-theme';
  const storedTheme = localStorage.getItem(storageKey);

  root.dataset.theme = storedTheme === 'night' ? 'night' : 'light';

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
      localStorage.setItem(storageKey, root.dataset.theme);
      updateToggle();
    });
  });
})();
