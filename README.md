# Dylaris Blog

A small multi-page blog built with plain HTML, CSS, and JavaScript. Articles are
written in Markdown and rendered in the browser with a local copy of marked.js.

## Project layout

```text
.
├── index.html                  Home page
├── posts.html                  Searchable post archive
├── about.html                  About page
├── todo.html                   Browser-local project list
├── 404.html                    GitHub Pages 404 page
├── assets/
│   ├── css/site.css            Shared theme and component styles
│   ├── js/theme.js             Early theme selection
│   ├── js/site.js              Navigation and shared page behavior
│   ├── js/posts.js             Post archive and home-page post cards
│   ├── js/post.js              Markdown rendering and article behavior
│   ├── js/todo.js              Todo list behavior
│   ├── images/                 Shared site images
│   └── thirdparty/             Vendored third-party libraries
└── posts/
    ├── index.json              Post metadata used by every post list
    └── <slug>/
        ├── index.html          Article page shell
        ├── images/             Images used only by that article
        └── content.md          Article body
```

## Local preview

The browser cannot fetch Markdown and JSON from a `file://` URL, so use a local
static server:

```bash
python -m http.server 8000
```

Open `http://localhost:8000/`.

## Adding a post

The complete workflow and extension recipes are in
[BLOG_GUIDE.md](BLOG_GUIDE.md).

## Deployment

The site is ready for GitHub Pages from the root of the `main` branch. There is
no build step and no package manager.
