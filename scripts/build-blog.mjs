#!/usr/bin/env node
// Builds the blog at /blog/ from Markdown files in blog/posts/.
//
// Add a post:
//   1. Create blog/posts/<slug>.md with front matter, for example:
//        ---
//        title: My post title
//        description: One or two sentences for Google and link previews (about 150 characters).
//        date: 2026-12-20
//        tags: RAG, Amazon Bedrock, Nepal
//        draft: false
//        ---
//      The file name, without .md, becomes the address: /blog/<slug>/.
//   2. Run `node scripts/build-blog.mjs`. It writes blog/index.html, blog/<slug>/index.html,
//      blog/feed.xml, and the blog part of sitemap.xml and llms.txt.
//   3. Commit the post and the built files together.
//
// Posts with `draft: true` are skipped. No dependencies: Node.js 18 or later.

import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://utsavpaudel.me';
const POSTS = join(ROOT, 'blog', 'posts');
const AUTHOR = 'Utsav Paudel';
const PERSON_ID = `${SITE}/#person`;
const CSS = '/blog/blog.css?v=20261213c';
const SITE_CSS = '/style.css?v=20261213b';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function parseFrontMatter(src, file) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const meta = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].replace(/^["']|["']$/g, '').trim();
  }
  for (const key of ['title', 'description', 'date']) if (!meta[key]) throw new Error(`${file}: front matter needs ${key}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) throw new Error(`${file}: date must be YYYY-MM-DD`);
  meta.tags = meta.tags ? meta.tags.split(',').map((t) => t.trim()).filter(Boolean) : [];
  meta.draft = meta.draft === 'true';
  return { meta, body: m[2] };
}

// Inline Markdown: code, images, links, bold, italic.
function inline(text) {
  const codes = [];
  let s = text.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(`<code>${esc(c)}</code>`) - 1}\u0000`);
  s = esc(s);
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) => `<img src="${src}" alt="${alt}" loading="lazy">`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    const external = /^https?:\/\//.test(href) && !href.startsWith(SITE);
    return `<a href="${href}"${external ? ' rel="noopener"' : ''}>${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[i]);
}

// Block Markdown: headings, paragraphs, lists, fenced code, quotes.
function markdown(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = [];
  const toc = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const fence = line.match(/^```(\w*)/);
    if (fence) {
      const code = [];
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) code.push(lines[i]);
      i++;
      out.push(`<pre><code${fence[1] ? ` class="language-${fence[1]}"` : ''}>${esc(code.join('\n'))}</code></pre>`);
      continue;
    }
    const h = line.match(/^(#{2,4})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const html = inline(h[2]);
      const id = slugify(html);
      if (level === 2) toc.push({ id, html });
      out.push(`<h${level} id="${id}">${html}</h${level}>`);
      i++;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quote = [];
      for (; i < lines.length && /^>\s?/.test(lines[i]); i++) quote.push(lines[i].replace(/^>\s?/, ''));
      out.push(`<blockquote><p>${inline(quote.join(' '))}</p></blockquote>`);
      continue;
    }
    const list = line.match(/^(\s*)([-*]|\d+\.)\s+/);
    if (list) {
      const ordered = /\d/.test(list[2]);
      const items = [];
      for (; i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i]); i++) {
        let item = lines[i].replace(/^\s*([-*]|\d+\.)\s+/, '');
        while (i + 1 < lines.length && /^\s{2,}\S/.test(lines[i + 1]) && !/^\s*([-*]|\d+\.)\s+/.test(lines[i + 1])) item += ' ' + lines[++i].trim();
        items.push(`<li>${inline(item)}</li>`);
      }
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }
    const para = [];
    for (; i < lines.length && lines[i].trim() && !/^(```|#{2,4}\s|>\s?|\s*([-*]|\d+\.)\s+)/.test(lines[i]); i++) para.push(lines[i].trim());
    out.push(`<p>${inline(para.join(' '))}</p>`);
  }
  return { html: out.join('\n'), toc };
}

const longDate = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const words = (md) => md.replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length;

const themeScript = `<script>
    (() => {
      let preference;
      try { preference = localStorage.getItem('portfolio-theme'); } catch {}
      document.documentElement.dataset.theme = ['dark','light'].includes(preference)
        ? preference : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    })();
  </script>`;

const toggleScript = `<script>
  (() => {
    const toggle = document.getElementById('theme-toggle');
    const show = () => {
      const dark = document.documentElement.dataset.theme === 'dark';
      toggle.setAttribute('aria-pressed', String(dark));
      toggle.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
      document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
    };
    toggle.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('portfolio-theme', next); } catch {}
      show();
    });
    show();
  })();
</script>`;

const symbols = `<svg class="symbols" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <symbol id="up-right" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5h14v14"/></symbol>
  <symbol id="arrow" viewBox="0 0 24 24"><path d="M3 12h18m-8-8 8 8-8 8"/></symbol>
</svg>`;

const header = `${symbols}
<a href="#content" class="skip">Skip to content</a>
<header class="bar">
  <a class="mark" href="/" aria-label="Utsav Paudel, home"><img src="/favicon.svg?v=20261212" alt="" width="54" height="38"></a>
  <nav aria-label="Main">
    <a href="/#work">Work</a><a href="/#career">Experience</a><a href="/blog/">Blog</a><a href="/#about">About</a><a href="/#contact">Contact <svg class="icon"><use href="#up-right"/></svg></a>
  </nav>
  <button type="button" id="theme-toggle" aria-label="Dark mode" aria-pressed="false">
    <svg class="icon moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 13.2A9 9 0 1 1 10.8 3a7.7 7.7 0 0 0 10.2 10.2Z"/></svg>
    <svg class="icon sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>
  </button>
</header>`;

const footer = (year) => `<footer id="contact">
  <div class="goodbye">
    <span class="headshot"><img src="/assets/portrait.webp" width="638" height="850" alt="Utsav at Annapurna Base Camp" loading="lazy"></span>
    <h2>Get in touch</h2>
  </div>
  <a class="email" href="mailto:paudelutsav3@gmail.com">paudelutsav3@gmail.com <svg class="icon"><use href="#up-right"/></svg></a>
  <div class="end">
    <span>© ${year} Utsav Paudel</span>
    <a href="https://github.com/xafold">GitHub</a>
    <a href="https://www.linkedin.com/in/utshabpaudell/">LinkedIn</a>
    <a href="/blog/feed.xml">RSS</a>
    <a href="#content">Back to top <svg class="icon up"><use href="#arrow"/></svg></a>
  </div>
</footer>`;

function head({ title, description, url, type, extra = '', jsonld }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="author" content="${AUTHOR}">
  <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
  <meta name="theme-color" content="#f8f9fb">
  ${themeScript}
  <link rel="canonical" href="${url}">
  <link rel="icon" href="/favicon.svg?v=20261212" type="image/svg+xml">
  <link rel="alternate" type="application/rss+xml" title="Utsav Paudel's blog" href="${SITE}/blog/feed.xml">
  <link rel="me" href="https://github.com/xafold">
  <link rel="me" href="https://www.linkedin.com/in/utshabpaudell/">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="Utsav Paudel">
  <meta property="og:locale" content="en_US">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${SITE}/assets/social.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Utsav Paudel at Annapurna Base Camp, Nepal.">
  ${extra}<meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${SITE}/assets/social.jpg">
  <link rel="stylesheet" href="${SITE_CSS}">
  <link rel="stylesheet" href="${CSS}">
  <script type="application/ld+json">
${JSON.stringify(jsonld, null, 2)}
  </script>
</head>`;
}

const person = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: AUTHOR,
  url: `${SITE}/`,
  jobTitle: 'Machine Learning Engineer',
  address: { '@type': 'PostalAddress', addressLocality: 'Kathmandu', addressCountry: 'NP' },
  sameAs: ['https://github.com/xafold', 'https://www.linkedin.com/in/utshabpaudell/'],
};

function postPage(post) {
  const url = `${SITE}/blog/${post.slug}/`;
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${url}#post`,
        headline: post.meta.title,
        description: post.meta.description,
        url,
        mainEntityOfPage: url,
        datePublished: post.meta.date,
        dateModified: post.meta.updated || post.meta.date,
        inLanguage: 'en',
        wordCount: post.words,
        keywords: post.meta.tags,
        image: `${SITE}/assets/social.jpg`,
        author: person,
        publisher: { '@id': PERSON_ID },
        isPartOf: { '@type': 'Blog', '@id': `${SITE}/blog/#blog`, name: "Utsav Paudel's blog", url: `${SITE}/blog/` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Utsav Paudel', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE}/blog/` },
          { '@type': 'ListItem', position: 3, name: post.meta.title, item: url },
        ],
      },
    ],
  };
  const extra = `<meta property="article:published_time" content="${post.meta.date}">
  <meta property="article:modified_time" content="${post.meta.updated || post.meta.date}">
  <meta property="article:author" content="${SITE}/">
  ${post.meta.tags.map((t) => `<meta property="article:tag" content="${esc(t)}">`).join('\n  ')}
  `;
  const toc = post.toc.length > 2
    ? `<nav class="toc" aria-label="In this post"><p>In this post</p><ol>${post.toc.map((t) => `<li><a href="#${t.id}">${t.html}</a></li>`).join('')}</ol></nav>`
    : '';
  return `${head({ title: `${post.meta.title} | Utsav Paudel`, description: post.meta.description, url, type: 'article', extra, jsonld })}
<body>
${header}
<main id="content">
  <article class="post">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog/">Blog</a></nav>
    <h1>${esc(post.meta.title)}</h1>
    <p class="role">By <a href="/" rel="author">Utsav Paudel</a>, ML engineer in Nepal</p>
    <p class="meta"><small><time datetime="${post.meta.date}">${longDate(post.meta.date)}</time> · ${post.minutes} min read</small></p>
    ${post.meta.tags.length ? `<p class="tags">${post.meta.tags.map(esc).join(' · ')}</p>` : ''}
    ${toc}
    <div class="prose">
${post.html}
    </div>
    <aside class="author">
      <img src="/assets/portrait.webp" width="638" height="850" alt="Utsav Paudel at Annapurna Base Camp" loading="lazy">
      <div>
        <p><strong>Utsav Paudel</strong> is a machine learning engineer and AI engineer in Kathmandu, Nepal. He builds voice agents, RAG search systems, agentic AI workflows and open-source developer tools.</p>
        <a class="text-link" href="/#work">See his work <svg class="icon"><use href="#arrow"/></svg></a>
      </div>
    </aside>
    ${post.related.length ? `<nav class="more" aria-label="More posts"><h2>More from the blog</h2>${post.related.map((r) => `<a href="/blog/${r.slug}/"><h3>${esc(r.meta.title)}</h3><svg class="icon"><use href="#up-right"/></svg></a>`).join('')}</nav>` : ''}
  </article>
</main>
${footer(YEAR)}
${toggleScript}
</body>
</html>
`;
}

function indexPage(posts) {
  const url = `${SITE}/blog/`;
  const title = 'Blog | Utsav Paudel, Machine Learning & AI Engineer in Nepal';
  const description = 'Notes from Utsav Paudel, an ML and AI engineer in Kathmandu, Nepal, on building RAG search, voice agents, agentic AI and open-source developer tools.';
  const jsonld = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${url}#blog`,
    name: "Utsav Paudel's blog",
    description,
    url,
    inLanguage: 'en',
    author: person,
    publisher: { '@id': PERSON_ID },
    blogPost: posts.map((p) => ({
      '@type': 'BlogPosting',
      headline: p.meta.title,
      url: `${SITE}/blog/${p.slug}/`,
      datePublished: p.meta.date,
      author: { '@id': PERSON_ID },
    })),
  };
  return `${head({ title, description, url, type: 'website', jsonld })}
<body>
${header}
<main id="content" class="listing">
  <h1>Blog<span class="stop">.</span></h1>
  <p class="role">Machine Learning &amp; AI Engineer in Nepal</p>
  <p class="summary">I’m Utsav Paudel, a machine learning engineer in Kathmandu, Nepal. I write about the AI systems I build: retrieval, voice agents, agent workflows and the tools around them.</p>
  <ol class="posts">
${posts.map((p) => `    <li>
      <article>
        <small><time datetime="${p.meta.date}">${longDate(p.meta.date)}</time> · ${p.minutes} min read</small>
        <h2><a href="/blog/${p.slug}/">${esc(p.meta.title)}</a></h2>
        <p>${esc(p.meta.description)}</p>
        <a class="text-link" href="/blog/${p.slug}/" aria-hidden="true" tabindex="-1">Read the post <svg class="icon"><use href="#arrow"/></svg></a>
      </article>
    </li>`).join('\n')}
  </ol>
</main>
${footer(YEAR)}
${toggleScript}
</body>
</html>
`;
}

function feed(posts) {
  const items = posts.map((p) => `    <item>
      <title>${esc(p.meta.title)}</title>
      <link>${SITE}/blog/${p.slug}/</link>
      <guid>${SITE}/blog/${p.slug}/</guid>
      <pubDate>${new Date(`${p.meta.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${esc(p.meta.description)}</description>
    </item>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Utsav Paudel's blog</title>
    <link>${SITE}/blog/</link>
    <atom:link href="${SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>
    <description>Notes from an ML and AI engineer in Kathmandu, Nepal.</description>
    <language>en</language>
${items}
  </channel>
</rss>
`;
}

// Replace the text between two marker lines, or add the block before `before`.
function splice(file, start, end, block, before) {
  const path = join(ROOT, file);
  let text = readFileSync(path, 'utf8');
  const re = new RegExp(`${start.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?${end.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
  const full = `${start}\n${block}\n${end}`;
  if (re.test(text)) text = text.replace(re, full);
  else if (before && text.includes(before)) text = text.replace(before, `${full}\n\n${before}`);
  else text = `${text.trimEnd()}\n\n${full}\n`;
  writeFileSync(path, text);
}

// Build.
const posts = readdirSync(POSTS)
  .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
  .map((f) => {
    const { meta, body } = parseFrontMatter(readFileSync(join(POSTS, f), 'utf8'), f);
    const { html, toc } = markdown(body);
    const n = words(body);
    return { slug: f.replace(/\.md$/, ''), meta, html, toc, words: n, minutes: Math.max(1, Math.round(n / 220)) };
  })
  .filter((p) => !p.meta.draft)
  .sort((a, b) => b.meta.date.localeCompare(a.meta.date) || a.slug.localeCompare(b.slug));

const YEAR = (posts[0]?.meta.date || '2026').slice(0, 4);

// Remove pages of posts that no longer exist.
for (const entry of readdirSync(join(ROOT, 'blog'), { withFileTypes: true })) {
  if (entry.isDirectory() && entry.name !== 'posts' && !posts.some((p) => p.slug === entry.name)) {
    const page = join(ROOT, 'blog', entry.name, 'index.html');
    if (existsSync(page)) rmSync(join(ROOT, 'blog', entry.name), { recursive: true });
  }
}

for (const post of posts) {
  post.related = posts.filter((p) => p !== post).slice(0, 3);
  const dir = join(ROOT, 'blog', post.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), postPage(post));
}
writeFileSync(join(ROOT, 'blog', 'index.html'), indexPage(posts));
writeFileSync(join(ROOT, 'blog', 'feed.xml'), feed(posts));

const latest = posts[0]?.meta.updated || posts[0]?.meta.date;
splice('sitemap.xml', '  <!-- blog:start (written by scripts/build-blog.mjs) -->', '  <!-- blog:end -->', [
  `  <url><loc>${SITE}/blog/</loc>${latest ? `<lastmod>${latest}</lastmod>` : ''}</url>`,
  ...posts.map((p) => `  <url><loc>${SITE}/blog/${p.slug}/</loc><lastmod>${p.meta.updated || p.meta.date}</lastmod></url>`),
].join('\n'), '</urlset>');

splice('llms.txt', '<!-- blog:start (written by scripts/build-blog.mjs) -->', '<!-- blog:end -->', [
  '## Blog', '',
  `- [All posts](${SITE}/blog/)`,
  ...posts.map((p) => `- [${p.meta.title}](${SITE}/blog/${p.slug}/): ${p.meta.description}`),
].join('\n'), '## Links');

console.log(`blog ok: ${posts.length} post${posts.length === 1 ? '' : 's'}`);
