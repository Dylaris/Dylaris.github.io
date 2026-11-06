(function () {
  const manifestUrl = '/posts/index.json';
  const latestRoot = document.querySelector('[data-latest-posts]');
  const listRoot = document.querySelector('[data-post-list]');

  if (!latestRoot && !listRoot) return;

  let posts = [];

  function hasValue(value) {
    return value !== undefined && value !== null && String(value).trim() !== '';
  }

  function escapeHtml(value) {
    const element = document.createElement('span');
    element.textContent = value;
    return element.innerHTML;
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat('en', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  }

  function postUrl(post) {
    return `/posts/${encodeURIComponent(post.slug)}/`;
  }

  function renderCard(post) {
    const tags = (post.tags || [])
      .filter(hasValue)
      .map((tag) => `<span>#${escapeHtml(tag)}</span>`)
      .join('');
    const meta = [
      hasValue(post.date)
        ? `<time datetime="${post.date}">${formatDate(post.date)}</time>`
        : '',
      hasValue(post.category) ? `<span>${escapeHtml(post.category)}</span>` : '',
    ]
      .filter(Boolean)
      .join('');
    const foot = [
      tags ? `<div class="tag-list tag-list-small">${tags}</div>` : '',
      hasValue(post.readingTime) ? `<span>${post.readingTime} min read</span>` : '',
    ]
      .filter(Boolean)
      .join('');

    return `
      <a class="post-card" href="${postUrl(post)}">
        ${meta ? `<div class="post-card-meta">${meta}</div>` : ''}
        ${hasValue(post.title) ? `<h3>${escapeHtml(post.title)}</h3>` : ''}
        ${hasValue(post.description) ? `<p>${escapeHtml(post.description)}</p>` : ''}
        ${foot ? `<div class="post-card-foot">${foot}</div>` : ''}
      </a>
    `;
  }

  function renderList(items) {
    const empty = document.querySelector('[data-empty-state]');
    listRoot.innerHTML = items.map(renderCard).join('');
    empty.hidden = items.length > 0;
  }

  function setupArchive() {
    const search = document.querySelector('[data-post-search]');
    const category = document.querySelector('[data-category-filter]');
    const count = document.querySelector('[data-post-count]');
    const categories = [...new Set(posts.map((post) => post.category).filter(hasValue))].sort();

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

    function filterPosts() {
      const query = search.value.trim().toLowerCase();
      const selected = category.value;
      const items = posts.filter((post) => {
        const haystack = [post.title, post.description, post.category, ...(post.tags || [])]
          .filter(hasValue)
          .join(' ')
          .toLowerCase();
        return haystack.includes(query) && (!selected || post.category === selected);
      });

      count.textContent = items.length;
      renderList(items);
    }

    search.addEventListener('input', filterPosts);
    category.addEventListener('change', filterPosts);
    filterPosts();
  }

  async function loadPosts() {
    try {
      const response = await fetch(manifestUrl);
      if (!response.ok) throw new Error(`Post manifest returned ${response.status}`);

      posts = (await response.json())
        .filter((post) => !post.draft)
        .sort((first, second) =>
          String(second.date || '').localeCompare(String(first.date || '')),
        );

      if (latestRoot) {
        latestRoot.innerHTML = posts.slice(0, 3).map(renderCard).join('');
      }

      if (listRoot) setupArchive();
    } catch (error) {
      const message = `<p class="error-state">Could not load posts: ${escapeHtml(
        error.message,
      )}</p>`;

      if (latestRoot) latestRoot.innerHTML = message;
      if (listRoot) listRoot.innerHTML = message;
    }
  }

  window.addEventListener('DOMContentLoaded', loadPosts);
})();
