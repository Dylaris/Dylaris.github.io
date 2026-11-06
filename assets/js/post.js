(function () {
  const content = document.querySelector('[data-post-content]');
  if (!content) return;

  const slug = content.dataset.postSlug;
  const title = document.querySelector('[data-post-title]');
  const description = document.querySelector('[data-post-description]');
  const meta = document.querySelector('[data-post-meta]');
  const tags = document.querySelector('[data-post-tags]');
  const toc = document.querySelector('[data-toc]');
  const tocLinks = document.querySelector('[data-toc-links]');

  function hasValue(value) {
    return value !== undefined && value !== null && String(value).trim() !== '';
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat('en', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  }

  function renderPostHeader(post) {
    const pageTitle = hasValue(post.title) ? post.title : slug;
    const pageDescription = hasValue(post.description) ? post.description : pageTitle;
    const metaItems = [
      hasValue(post.date) ? `<span>${formatDate(post.date)}</span>` : '',
      hasValue(post.category) ? `<span>${post.category}</span>` : '',
      hasValue(post.readingTime) ? `<span>${post.readingTime} min read</span>` : '',
      hasValue(post.updated) && post.updated !== post.date
        ? `<span>Updated ${formatDate(post.updated)}</span>`
        : '',
    ].filter(Boolean);
    const postTags = (post.tags || []).filter(hasValue);

    document.title = `${pageTitle} | Dylaris`;
    document.querySelector('meta[name="description"]').content = pageDescription;
    title.textContent = pageTitle;
    description.textContent = post.description || '';
    description.hidden = !hasValue(post.description);
    meta.innerHTML = metaItems.join('');
    meta.hidden = metaItems.length === 0;
    tags.innerHTML = postTags
      .map(
        (tag) => `<a href="/posts.html?search=${encodeURIComponent(tag)}">#${tag}</a>`,
      )
      .join('');
    tags.hidden = postTags.length === 0;
  }

  function buildToc(article) {
    const headings = [...article.querySelectorAll('h2, h3')];
    headings.forEach((heading, index) => {
      heading.id = `section-${index + 1}`;
    });

    tocLinks.innerHTML = headings
      .map(
        (heading) =>
          `<a class="toc-level-${heading.tagName.toLowerCase()}" href="#${heading.id}">${heading.textContent}</a>`,
      )
      .join('');

    toc.hidden = headings.length === 0;
  }

  function addCodeButtons(article) {
    article.querySelectorAll('pre').forEach((pre) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'copy-code';
      button.textContent = 'Copy';

      button.addEventListener('click', async () => {
        const text = pre.querySelector('code').textContent;

        try {
          await navigator.clipboard.writeText(text);
          button.textContent = 'Copied';
        } catch {
          const textarea = document.createElement('textarea');
          textarea.value = text;
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand('copy');
          textarea.remove();
          button.textContent = 'Copied';
        }

        setTimeout(() => {
          button.textContent = 'Copy';
        }, 1600);
      });

      pre.appendChild(button);
    });
  }

  function addExternalLinkBehavior(article) {
    article.querySelectorAll('a[href^="http"]').forEach((link) => {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    });
  }

  async function renderPost() {
    try {
      const [postsResponse, markdownResponse] = await Promise.all([
        fetch('/posts/index.json'),
        fetch(`/posts/${encodeURIComponent(slug)}/content.md`),
      ]);

      if (!postsResponse.ok || !markdownResponse.ok) {
        throw new Error('The post could not be loaded.');
      }

      const posts = await postsResponse.json();
      const markdown = await markdownResponse.text();
      const post = posts.find((item) => item.slug === slug);

      if (!post) throw new Error('The post metadata is missing.');

      renderPostHeader(post);
      content.innerHTML = marked.parse(markdown, { gfm: true });
      content.setAttribute('aria-busy', 'false');
      buildToc(content);
      addCodeButtons(content);
      addExternalLinkBehavior(content);
    } catch (error) {
      content.innerHTML = `<p class="error-state">${error.message}</p>`;
      content.setAttribute('aria-busy', 'false');
    }
  }

  window.addEventListener('DOMContentLoaded', renderPost);
})();
