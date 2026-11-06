# Dylaris Blog

A small multi-page site built with plain HTML, CSS, and JavaScript. Articles are
written in Markdown and rendered in the browser with a local copy of marked.js.
The Toolbox page lists downloadable software and scripts.

## Project layout

```text
.
├── index.html                  Home page
├── posts.html                  Searchable post archive
├── toolbox.html                Searchable software and script collection
├── manual.html                 Rendered site manual
├── about.html                  About page
├── 404.html                    GitHub Pages 404 page
├── assets/
│   ├── css/site.css            Shared theme and component styles
│   ├── js/theme.js             Early theme selection
│   ├── js/site.js              Navigation and shared page behavior
│   ├── js/posts.js             Post archive and home-page post cards
│   ├── js/post.js              Markdown rendering and article behavior
│   ├── js/toolbox.js           Toolbox archive and filters
│   ├── js/tool-detail.js       Tool metadata and download rendering
│   ├── js/manual.js            Manual rendering and navigation
│   ├── images/                 Shared site images
│   └── thirdparty/             Vendored third-party libraries
├── posts/
│   ├── index.json              Post metadata used by every post list
│   └── <slug>/
│       ├── index.html          Article page shell
│       ├── images/             Images used only by that article
│       └── content.md          Article body
├── toolbox/
    ├── index.json              Software and script metadata
    └── <slug>/
        ├── index.html          Tool detail page shell
        └── files/              Downloadable archives and scripts
└── tools/
│   ├── publish.py              Post and Toolbox publishing script
│   └── templates/              Detail-page templates
```

## Local preview

The browser cannot fetch Markdown and JSON from a `file://` URL, so use a local
static server:

```bash
python -m http.server 8000
```

Open `http://localhost:8000/`.

## Adding content

The workflows for posts, downloads, and other extensions are in
[BLOG_GUIDE.md](BLOG_GUIDE.md).

## Deployment

The site is ready for GitHub Pages from the root of the `main` branch. There is
no build step and no package manager.
