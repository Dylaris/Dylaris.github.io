(function () {
  const content = document.querySelector('[data-manual-content]');
  const navigation = document.querySelector('[data-manual-nav]');
  if (!content || !navigation) return;

  function addCopyButtons(article) {
    article.querySelectorAll('pre').forEach((pre) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'copy-code';
      button.textContent = 'Copy';

      button.addEventListener('click', async () => {
        const code = pre.querySelector('code').textContent;
        await navigator.clipboard.writeText(code);
        button.textContent = 'Copied';
        setTimeout(() => {
          button.textContent = 'Copy';
        }, 1600);
      });

      pre.appendChild(button);
    });
  }

  function buildNavigation(article) {
    const headings = [...article.querySelectorAll('h2, h3')];
    headings.forEach((heading, index) => {
      heading.id = `manual-${index + 1}`;
    });

    navigation.innerHTML = headings
      .map(
        (heading) => `
          <a class="manual-nav-${heading.tagName.toLowerCase()}" href="#${heading.id}">
            ${heading.textContent}
          </a>
        `,
      )
      .join('');
  }

  function updateExternalLinks(article) {
    article.querySelectorAll('a[href^="http"]').forEach((link) => {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    });
  }

  async function loadManual() {
    try {
      const response = await fetch('/BLOG_GUIDE.md');
      if (!response.ok) throw new Error(`Manual returned ${response.status}`);

      const markdown = await response.text();
      content.innerHTML = marked.parse(markdown, { gfm: true });
      content.setAttribute('aria-busy', 'false');
      buildNavigation(content);
      addCopyButtons(content);
      updateExternalLinks(content);
    } catch (error) {
      content.innerHTML = `<p class="error-state">Could not load the manual: ${error.message}</p>`;
      content.setAttribute('aria-busy', 'false');
    }
  }

  window.addEventListener('DOMContentLoaded', loadManual);
})();
