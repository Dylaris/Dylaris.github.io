(function () {
  const root = document.querySelector('[data-tool-detail]');
  if (!root) return;

  const slug = root.dataset.toolSlug;
  const name = document.querySelector('[data-tool-name]');
  const descriptionCopy = document.querySelector('[data-tool-description-copy]');
  const meta = document.querySelector('[data-tool-meta]');
  const license = document.querySelector('[data-tool-license]');
  const copyright = document.querySelector('[data-tool-copyright]');
  const category = document.querySelector('[data-tool-category]');
  const updated = document.querySelector('[data-tool-updated]');
  const website = document.querySelector('[data-tool-website]');
  const tags = document.querySelector('[data-tool-tags]');
  const downloads = document.querySelector('[data-tool-downloads]');

  function formatDate(value) {
    return new Intl.DateTimeFormat('en', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  }

  function downloadUrl(tool, download) {
    const encodedFile = download.file
      .split('/')
      .map((part) => encodeURIComponent(part))
      .join('/');
    return `/toolbox/${encodeURIComponent(tool.slug)}/${encodedFile}`;
  }

  function renderDownload(tool, download) {
    return `
      <article class="download-card">
        <div class="download-card-head">
          <div>
            <h3>${download.label}</h3>
            <p>${download.notes}</p>
          </div>
          <span class="format-badge">${download.format}</span>
        </div>
        <div class="download-meta">
          <span class="version-chip">v${download.version}</span>
          <span>${download.platform}</span>
          <span>${download.architecture}</span>
          <span>${download.size}</span>
        </div>
        <a class="button button-primary download-button" href="${downloadUrl(
          tool,
          download,
        )}" download>
          Download ${download.format}
        </a>
        <details class="download-hash">
          <summary>SHA-256 checksum</summary>
          <code>${download.sha256}</code>
        </details>
      </article>
    `;
  }

  async function renderTool() {
    try {
      const response = await fetch('/toolbox/index.json');
      if (!response.ok) throw new Error(`Tool manifest returned ${response.status}`);

      const tools = await response.json();
      const tool = tools.find((item) => item.slug === slug);
      if (!tool) throw new Error('The tool metadata is missing.');

      document.title = `${tool.name} | Toolbox | Dylaris`;
      document.querySelector('meta[name="description"]').content = tool.description;
      name.textContent = tool.name;
      descriptionCopy.textContent = tool.description;
      meta.innerHTML = `
        <span>${tool.category}</span>
        <span>Updated ${formatDate(tool.updated)}</span>
      `;
      license.textContent = tool.license;
      copyright.textContent = tool.copyright;
      category.textContent = tool.category;
      updated.textContent = formatDate(tool.updated);
      website.href = tool.website;
      website.target = '_blank';
      website.rel = 'noopener noreferrer';
      tags.innerHTML = tool.tags
        .map(
          (tag) =>
            `<a href="/toolbox.html?search=${encodeURIComponent(tag)}">#${tag}</a>`,
        )
        .join('');
      downloads.innerHTML = tool.downloads.map((download) => renderDownload(tool, download)).join('');
      root.setAttribute('aria-busy', 'false');
    } catch (error) {
      downloads.innerHTML = `<p class="error-state">${error.message}</p>`;
      root.setAttribute('aria-busy', 'false');
    }
  }

  window.addEventListener('DOMContentLoaded', renderTool);
})();
