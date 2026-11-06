(function () {
  const manifestUrl = '/toolbox/index.json';
  const listRoot = document.querySelector('[data-tool-list]');
  if (!listRoot) return;

  let tools = [];

  function hasValue(value) {
    return value !== undefined && value !== null && String(value).trim() !== '';
  }

  function escapeHtml(value) {
    const element = document.createElement('span');
    element.textContent = value;
    return element.innerHTML;
  }

  function toolUrl(tool) {
    return `/toolbox/${encodeURIComponent(tool.slug)}/`;
  }

  function renderCard(tool) {
    const tags = (tool.tags || [])
      .filter(hasValue)
      .map((tag) => `<span>#${escapeHtml(tag)}</span>`)
      .join('');
    const formats = [...new Set((tool.downloads || []).map((item) => item.format).filter(hasValue))]
      .join(' / ');
    const fileCount = (tool.downloads || []).length;
    const fileLabel = fileCount > 0
      ? `${fileCount} ${fileCount === 1 ? 'file' : 'files'}`
      : '';
    const summary = [formats, fileLabel].filter(Boolean).join(' · ');
    const foot = [
      tags ? `<div class="tag-list tag-list-small">${tags}</div>` : '',
      summary ? `<span>${escapeHtml(summary)}</span>` : '',
    ]
      .filter(Boolean)
      .join('');

    return `
      <a class="post-card tool-card" href="${toolUrl(tool)}">
        ${hasValue(tool.category)
          ? `<div class="post-card-meta"><span>${escapeHtml(tool.category)}</span></div>`
          : ''}
        ${hasValue(tool.name) ? `<h3>${escapeHtml(tool.name)}</h3>` : ''}
        ${hasValue(tool.description) ? `<p>${escapeHtml(tool.description)}</p>` : ''}
        ${foot ? `<div class="post-card-foot">${foot}</div>` : ''}
      </a>
    `;
  }

  function renderList(items) {
    const empty = document.querySelector('[data-tool-empty]');
    listRoot.innerHTML = items.map(renderCard).join('');
    empty.hidden = items.length > 0;
  }

  function setupFilters() {
    const search = document.querySelector('[data-tool-search]');
    const category = document.querySelector('[data-tool-category-filter]');
    const count = document.querySelector('[data-tool-count]');
    const categories = [...new Set(tools.map((tool) => tool.category).filter(hasValue))].sort();

    categories.forEach((value) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      category.appendChild(option);
    });

    const params = new URLSearchParams(window.location.search);
    const selectedCategory = params.get('category');
    if (selectedCategory && categories.includes(selectedCategory)) {
      category.value = selectedCategory;
    }

    search.value = params.get('search') || '';

    function filterTools() {
      const query = search.value.trim().toLowerCase();
      const selected = category.value;
      const items = tools.filter((tool) => {
        const downloads = (tool.downloads || []).flatMap((download) => [
          download.version,
          download.platform,
          download.architecture,
          download.format,
        ]);
        const haystack = [
          tool.name,
          tool.description,
          tool.category,
          ...(tool.tags || []),
          ...downloads,
        ]
          .filter(hasValue)
          .join(' ')
          .toLowerCase();

        return haystack.includes(query) && (!selected || tool.category === selected);
      });

      count.textContent = items.length;
      renderList(items);
    }

    search.addEventListener('input', filterTools);
    category.addEventListener('change', filterTools);
    filterTools();
  }

  async function loadTools() {
    try {
      const response = await fetch(manifestUrl);
      if (!response.ok) throw new Error(`Tool manifest returned ${response.status}`);

      tools = (await response.json()).sort((first, second) =>
        String(second.updated || '').localeCompare(String(first.updated || '')),
      );
      setupFilters();
    } catch (error) {
      listRoot.innerHTML = `<p class="error-state">Could not load tools: ${escapeHtml(
        error.message,
      )}</p>`;
    }
  }

  window.addEventListener('DOMContentLoaded', loadTools);
})();
