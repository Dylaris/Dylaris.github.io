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
  const downloadSection = document.querySelector('.download-section');
  const facts = document.querySelector('.tool-facts');

  function hasValue(value) {
    return value !== undefined && value !== null && String(value).trim() !== '';
  }

  function escapeHtml(value) {
    const element = document.createElement('span');
    element.textContent = value;
    return element.innerHTML;
  }

  function setFact(element, value) {
    const row = element.closest('div');
    row.hidden = !hasValue(value);
    if (hasValue(value)) element.textContent = value;
  }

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
    const meta = [
      hasValue(download.version)
        ? `<span class="version-chip">v${escapeHtml(download.version)}</span>`
        : '',
      hasValue(download.platform) ? `<span>${escapeHtml(download.platform)}</span>` : '',
      hasValue(download.architecture)
        ? `<span>${escapeHtml(download.architecture)}</span>`
        : '',
      hasValue(download.size) ? `<span>${escapeHtml(download.size)}</span>` : '',
    ]
      .filter(Boolean)
      .join('');
    const notes = hasValue(download.notes)
      ? `<p>${escapeHtml(download.notes)}</p>`
      : '';
    const filename = hasValue(download.filename)
      ? ` download="${escapeHtml(download.filename)}"`
      : ' download';
    const label = hasValue(download.label)
      ? `<h3>${escapeHtml(download.label)}</h3>`
      : '';
    const format = hasValue(download.format)
      ? `<span class="format-badge">${escapeHtml(download.format)}</span>`
      : '';
    const checksum = hasValue(download.sha256)
      ? `<details class="download-hash">
          <summary>SHA-256 checksum</summary>
          <code>${escapeHtml(download.sha256)}</code>
        </details>`
      : '';
    const downloadLabel = hasValue(download.format)
      ? `Download ${escapeHtml(download.format)}`
      : 'Download';

    return `
      <article class="download-card">
        <div class="download-card-head">
          <div>
            ${label}
            ${notes}
          </div>
          ${format}
        </div>
        ${meta ? `<div class="download-meta">${meta}</div>` : ''}
        <a class="button button-primary download-button" href="${downloadUrl(
          tool,
          download,
        )}"${filename}>
          ${downloadLabel}
        </a>
        ${checksum}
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

      const pageTitle = hasValue(tool.name) ? tool.name : slug;
      document.title = `${pageTitle} | Toolbox | Dylaris`;
      document.querySelector('meta[name="description"]').content =
        tool.description || pageTitle;
      name.textContent = pageTitle;
      descriptionCopy.textContent = tool.description || '';
      descriptionCopy.hidden = !hasValue(tool.description);
      const metaItems = [
        hasValue(tool.category) ? `<span>${escapeHtml(tool.category)}</span>` : '',
        hasValue(tool.updated)
          ? `<span>Updated ${formatDate(tool.updated)}</span>`
          : '',
      ].filter(Boolean);
      meta.innerHTML = metaItems.join('');
      meta.hidden = metaItems.length === 0;
      setFact(license, tool.license);
      setFact(copyright, tool.copyright);
      setFact(category, tool.category);
      setFact(updated, hasValue(tool.updated) ? formatDate(tool.updated) : '');
      facts.hidden = ![tool.license, tool.copyright, tool.category, tool.updated].some(hasValue);
      website.hidden = !hasValue(tool.website);
      if (hasValue(tool.website)) {
        website.href = tool.website;
        website.target = '_blank';
        website.rel = 'noopener noreferrer';
      }
      const toolTags = (tool.tags || []).filter(hasValue);
      tags.innerHTML = toolTags
        .map(
          (tag) =>
            `<a href="/toolbox.html?search=${encodeURIComponent(tag)}">#${tag}</a>`,
        )
        .join('');
      tags.hidden = toolTags.length === 0;
      const toolDownloads = (tool.downloads || []).filter((download) =>
        hasValue(download.file),
      );
      downloads.innerHTML = toolDownloads
        .map((download) => renderDownload(tool, download))
        .join('');
      downloadSection.hidden = toolDownloads.length === 0;
      root.setAttribute('aria-busy', 'false');
    } catch (error) {
      downloads.innerHTML = `<p class="error-state">${error.message}</p>`;
      root.setAttribute('aria-busy', 'false');
    }
  }

  window.addEventListener('DOMContentLoaded', renderTool);
})();
