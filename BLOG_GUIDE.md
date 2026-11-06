# Site maintenance and extension guide

这个站点刻意保持为纯 HTML、CSS 和 JavaScript。文章在浏览器中读取 Markdown，
再由本地 `assets/thirdparty/marked.min.js` 转换成 HTML。Toolbox 则通过 JSON
清单管理软件和脚本下载。没有构建步骤，也没有运行时 CDN 依赖。

## 使用 Python 发布脚本

`tools/publish.py` 只需一个 JSON 描述文件，就会自动：

- 创建文章或 Toolbox 的详情目录。
- 复制 Markdown 文件或下载文件。
- 计算下载文件大小和 SHA-256。
- 生成详情页 HTML。
- 更新 `posts/index.json` 或 `toolbox/index.json`。
- 使用 `--deploy` 时提交生成的文件并推送到当前 Git remote。

脚本只使用 Python 标准库。

### 发布文章

新建一个 JSON 文件，例如 `new-post.json`：

```json
{
  "type": "post",
  "slug": "my-new-post",
  "title": "My New Post",
  "description": "A short description of the post.",
  "content_file": "./article.md",
  "date": "2026-11-06",
  "updated": "2026-11-06",
  "category": "Systems",
  "tags": ["Linux", "C"],
  "readingTime": 6,
  "draft": false
}
```

`content_file` 可以使用相对 JSON 文件的路径。Markdown 正文会复制为
`posts/my-new-post/content.md`，页面会生成到
`posts/my-new-post/index.html`。

```bash
python tools/publish.py new-post.json
```

### 发布 Toolbox 软件或脚本

```json
{
  "type": "tool",
  "slug": "my-tool",
  "name": "My Tool",
  "description": "One short sentence explaining what this tool does.",
  "license": "MIT",
  "copyright": "Copyright (c) The author",
  "website": "https://example.com/my-tool",
  "category": "Software",
  "tags": ["CLI", "Python"],
  "added": "2026-11-06",
  "updated": "2026-11-06",
  "downloads": [
    {
      "version": "1.0.0",
      "label": "Windows x86_64",
      "source": "./my-tool-windows-x86_64.zip",
      "format": "ZIP",
      "platform": "Windows",
      "architecture": "x86_64",
      "notes": "Extract and run my-tool.exe."
    },
    {
      "version": "1.0.0",
      "label": "Linux ARM64",
      "source": "./my-tool-linux-arm64.tar.gz",
      "format": "TAR.GZ",
      "platform": "Linux",
      "architecture": "ARM64",
      "notes": "Extract and run my-tool."
    }
  ]
}
```

同一个软件只保留一个 slug。不同平台、架构或文件格式放在同一个 `downloads`
数组中，列表页仍然只会生成一张卡片。`source` 是本地文件路径，脚本会自动
复制到 `toolbox/<slug>/files/`，同时生成大小和 SHA-256。

`format` 可以省略，脚本会根据 `.zip`、`.py`、`.sh`、`.tar.gz` 等扩展名推断。

```bash
python tools/publish.py my-tool.json
```

### 预览、覆盖和部署

只检查 JSON 和文件是否存在，不写入任何内容：

```bash
python tools/publish.py my-tool.json --dry-run
```

更新已有 slug：

```bash
python tools/publish.py my-tool.json --overwrite
```

生成后只提交本次新增的详情目录和清单，然后执行 `git push`：

```bash
python tools/publish.py my-tool.json --deploy
```

详情页模板位于 `tools/templates/post.html` 和 `tools/templates/tool.html`。
以后修改详情页公共布局时，可以直接修改对应模板。

## 1. 发布一篇新文章

假设文章 slug 是 `my-new-post`。

1. 新建目录 `posts/my-new-post/`。
2. 复制任意现有文章的 `index.html` 到新目录。
3. 把新 `index.html` 中的 `data-post-slug` 改成 `my-new-post`。
4. 把新 `index.html` 的 `<title>` 和 description 改成文章自己的内容。
5. 新建 `posts/my-new-post/content.md`，从二级标题 `##` 开始写正文。
6. 在 `posts/index.json` 最前面添加一条元数据。

元数据示例：

```json
{
  "slug": "my-new-post",
  "title": "文章标题",
  "description": "用一两句话介绍文章内容。",
  "date": "2026-11-05",
  "updated": "2026-11-05",
  "category": "Systems",
  "tags": ["Linux", "C"],
  "readingTime": 6,
  "draft": false
}
```

页面标题、首页卡片、归档列表、搜索、分类和标签都从这个 JSON 读取。文章正文
不会放在 JSON 中。

### 为什么还要复制 `index.html`

这样做是为了让每篇文章都有真正独立的 URL，例如：

```text
/posts/my-new-post/
```

这是 MPA 结构，刷新、分享和搜索引擎抓取都不会经过 hash 路由。页面的静态
title 和 description 也可以单独维护。

## 2. Markdown 能做什么

当前使用 marked 15.0.12，支持 GitHub Flavored Markdown：

- 标题、粗体、斜体、删除线和列表。
- 普通链接、自动链接和图片。
- 行内代码与围栏代码块。
- 引用块。
- 表格和任务列表。

代码块示例：

````markdown
```c
int main(void) {
    return 0;
}
```
````

正文建议从 `##` 开始，因为文章标题已经由页面外壳提供。文章中的二级和三级
标题会自动出现在右侧目录中。

Markdown 默认允许内联 HTML。这个博客只应发布自己编写并信任的 Markdown，
不要把陌生人的 Markdown 原样加入站点。

## 3. 修改主题颜色

所有颜色都在 `assets/css/site.css` 顶部：

```css
:root[data-theme="night"] {
  --page-bg: #282c34;
  --text: #abb2bf;
  --blue: #56b6c2;
}

:root[data-theme="light"] {
  --page-bg: #faf8f5;
  --text: #896724;
  --blue: #447ebb;
}
```

优先只改变量，不要直接改组件里的颜色。这样 night 和 light 两套主题会同时
保持完整。默认使用 light 主题。

主题按钮会读取 `localStorage.firewatch-theme`。如果调试时想恢复默认的
light 主题，在浏览器控制台运行：

```js
localStorage.removeItem('firewatch-theme');
```

## 4. 添加一个普通页面

1. 在根目录创建 `projects.html`。
2. 复制 `about.html` 作为模板。
3. 修改 `<title>`、description 和 `<main>` 内容。
4. 在导航中给 `Projects` 加上 `class="is-active"` 和
   `aria-current="page"`。
5. 如果页面需要新的交互，再加一个独立 JS 文件，不要把所有逻辑塞进
   `site.js`。

纯静态页面的优先级通常是：先写 HTML，再写 CSS，最后才加 JavaScript。

## 5. 添加分类、标签和搜索功能

当前的搜索和分类已经实现在 `assets/js/posts.js`：

- 搜索范围包括标题、简介、分类和标签。
- 分类来自 `posts/index.json`，不需要单独维护列表。
- 文章末尾的标签链接会打开带 `?search=<tag>` 的归档页。

如果想增加“按年份归档”，可以在 `posts.js` 中读取每篇文章的 `date`，按年份
分组后渲染。数据已经存在，不需要改 Markdown 或 JSON 结构。

如果需要全文搜索，可以新建 `posts/search-index.json`，只放每个 slug 的标题
和纯文本摘要。搜索索引可以手动维护，也可以在本地运行一次简单脚本生成。纯
前端方案不需要服务器。

## 6. 代码高亮

目前代码块有等宽字体和复制按钮，没有语法高亮。想加入时：

1. 从 highlight.js 下载浏览器版 JS 和 CSS，放到
   `assets/thirdparty/highlight/`。
2. 在文章页 `<head>` 中引入它的 CSS。
3. 在 `post.js` 的 marked 渲染完成之后加入：

```js
content.querySelectorAll('pre code').forEach((block) => {
  hljs.highlightElement(block);
});
```

复制按钮逻辑不受影响。不要同时加载多套高亮主题。

## 7. 数学公式

如果文章需要 LaTeX：

1. 下载 KaTeX 的 JS、CSS 和字体到 `assets/thirdparty/katex/`。
2. 只在需要公式的文章页引入 KaTeX。
3. 在 marked 渲染后调用 `renderMathInElement(content)`。

需要配置行内公式和块级公式的分隔符。建议只给确实需要数学的文章加载 KaTeX，
避免让普通文章额外下载字体文件。

## 8. RSS

GitHub Pages 不会替你生成 RSS。最简单的做法是手动维护根目录的 `feed.xml`，
每次发布文章时增加一个 `<item>`：

```xml
<item>
  <title>文章标题</title>
  <link>https://dylaris.github.io/posts/my-new-post/</link>
  <guid>https://dylaris.github.io/posts/my-new-post/</guid>
  <pubDate>Thu, 05 Nov 2026 00:00:00 +0800</pubDate>
  <description>文章简介</description>
</item>
```

然后在每个页面的 `<head>` 中加入：

```html
<link rel="alternate" type="application/rss+xml" href="/feed.xml" />
```

如果文章变多，可以写一个本地 Python 脚本读取 `posts/index.json` 生成 RSS，
但生成结果仍然是普通静态 XML。

## 9. 分享卡片和 Open Graph

独立文章页支持按页面分别填写静态元数据。复制文章页模板时，至少更新：

```html
<title>文章标题 | Dylaris</title>
<meta name="description" content="文章简介" />
```

需要社交分享卡片时，再添加：

```html
<meta property="og:title" content="文章标题" />
<meta property="og:description" content="文章简介" />
<meta property="og:type" content="article" />
<meta property="og:url" content="https://dylaris.github.io/posts/my-new-post/" />
<meta property="og:image" content="https://dylaris.github.io/assets/images/cover.png" />
```

社交平台的抓取程序通常不会执行文章页的 JavaScript，所以这些信息要直接写在
HTML 中。

## 10. 评论

纯静态站没有自己的后端。常见方式是使用 Giscus 等第三方评论服务：

1. 在 GitHub 上启用 Discussions。
2. 按服务提供的步骤配置仓库和分类。
3. 把服务生成的 `<script>` 放到文章页正文之后。

这会把请求发送给第三方。如果希望完全自包含，就暂时不要评论功能。

## 11. 阅读进度条

在文章页加入一个空的 `<div class="reading-progress"></div>`，然后在 `post.js`
里监听 `scroll`，用下面几个值计算百分比：

```js
const documentHeight = document.documentElement.scrollHeight - window.innerHeight;
const progress = window.scrollY / documentHeight;
```

把 `progress` 转成宽度即可。这个功能不需要新库。

## 12. 草稿

把 `posts/index.json` 中的 `draft` 改成 `true`，文章就不会出现在首页和列表。
文章 URL 仍然可以直接访问，所以不要把敏感内容放在 GitHub 仓库里。

## 13. 图片

建议把文章图片放在 `posts/<slug>/images/`，让每篇文章连同自己的资源保持
自包含。Markdown 使用相对路径：

```markdown
![图片说明](./images/diagram.png)
```

图片说明会作为 alt 文本，务必填写。大图在提交前压缩为 WebP 或优化后的 PNG。

## 14. 不依赖 AI 的排查流程

1. 先打开浏览器开发者工具的 Console，确认是否有红色 JavaScript 错误。
2. 在 Network 中确认 JSON、Markdown 和图片的请求状态。
3. 直接访问文章 URL，确认 MPA 页面本身可以打开。
4. 检查 `posts/index.json` 是否仍是合法 JSON，尾部不能有多余逗号。
5. 检查文章目录名、`data-post-slug` 和 JSON 中的 `slug` 是否完全一致。
6. 强制刷新浏览器，排除旧 CSS 或 JS 缓存。
7. 一次只加一个功能，确认可用后再加下一个。

## 15. 添加 Toolbox 软件或脚本

Toolbox 和文章一样采用“列表页 + 独立详情页”的 MPA 结构：

```text
/toolbox.html
/toolbox/ripgrep/
```

### 新增一个软件或脚本

假设 slug 是 `my-tool`：

1. 新建 `toolbox/my-tool/`。
2. 复制 `toolbox/ripgrep/index.html` 到新目录。
3. 把 `data-tool-slug` 改成 `my-tool`。
4. 修改详情页静态 `<title>` 和 description。
5. 新建 `toolbox/my-tool/files/`，把 ZIP、`.py`、`.sh` 等文件放进去。
6. 在 `toolbox/index.json` 中添加一条记录。

清单示例：

```json
{
  "slug": "my-tool",
  "name": "My Tool",
  "description": "One short sentence explaining what this tool does.",
  "license": "MIT",
  "copyright": "Copyright (c) The author",
  "website": "https://example.com/my-tool",
  "category": "Software",
  "tags": ["CLI", "Python"],
  "added": "2026-11-06",
  "updated": "2026-11-06",
  "downloads": [
    {
      "version": "1.0.0",
      "label": "Linux x86_64",
      "file": "files/my-tool-linux-x86_64.tar.gz",
      "format": "TAR.GZ",
      "platform": "Linux",
      "architecture": "x86_64",
      "size": "2.4 MB",
      "sha256": "CHECKSUM",
      "notes": "Extract the archive and run my-tool."
    }
  ]
}
```

### 同一个软件有多个平台或架构

不要在清单里创建多张同名卡片。继续使用同一个 slug，在 `downloads` 数组中
添加多个对象即可：

```json
"downloads": [
  {
    "version": "1.0.0",
    "label": "Windows x86_64",
    "file": "files/my-tool-windows-x86_64.zip",
    "format": "ZIP",
    "platform": "Windows",
    "architecture": "x86_64",
    "size": "2.1 MB",
    "sha256": "CHECKSUM",
    "notes": "Extract and run my-tool.exe."
  },
  {
    "version": "1.0.0",
    "label": "Linux ARM64",
    "file": "files/my-tool-linux-arm64.tar.gz",
    "format": "TAR.GZ",
    "platform": "Linux",
    "architecture": "ARM64",
    "size": "2.0 MB",
    "sha256": "CHECKSUM",
    "notes": "Extract and run my-tool."
  }
]
```

列表页仍然只显示一张 `My Tool` 卡片，详情页会显示两个下载项。ZIP、Python
脚本和 Shell 脚本都使用相同的 `file` 字段，只是 `format` 不同。版本号写在
每个下载项中，因此同一软件的不同构建甚至可以使用不同版本。

版权、许可证、版本和官网只在 `toolbox/index.json` 中维护。详情页的静态
title 与 description 仍然需要手动同步，方便搜索引擎和分享卡片读取。

## 16. 保持项目简单的规则

- 能用 HTML 完成的，不写 JavaScript。
- 只在一个页面使用的脚本，不要放进共享脚本。
- 第三方库放进 `assets/thirdparty/`，不要依赖运行时 CDN。
- 升级第三方库时记录版本、来源、许可证和校验值。
- 不引入构建工具，除非维护文章的成本已经明显高于引入工具的成本。
