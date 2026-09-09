(() => {
  const DOCS = [
    { path: "README.md", title: "Index", group: "Overview" },
    { path: "principles.md", title: "Principles", group: "Overview" },
    { path: "frontend.md", title: "Frontend", group: "Product" },
    { path: "api-contract.md", title: "API contract", group: "Product" },
    { path: "architecture.md", title: "Architecture", group: "Design" },
    { path: "user-flows.md", title: "User flows", group: "Design" },
    { path: "sequence-auth.md", title: "Auth sequences", group: "Design" },
    { path: "sequence-messaging.md", title: "Messaging sequences", group: "Design" },
    { path: "erd.md", title: "ERD", group: "Design" },
    { path: "deployment.md", title: "Deployment", group: "Operations" },
    { path: "local-run.md", title: "Local run scripts", group: "Operations" },
    { path: "env.md", title: "Environment", group: "Operations" },
    { path: "release.md", title: "Release", group: "Operations" },
    { path: "reviews/mvp-gap-analysis.md", title: "MVP gap analysis", group: "Reviews" },
    { path: "reviews/security-and-quality.md", title: "Security & quality", group: "Reviews" },
  ];

  const SERVE_HELP = `This viewer loads the .md files next to index.html. Browsers block that on file://.

From the docs folder:

  python3 -m http.server 8000

  npx --yes serve -p 8000

Then open http://localhost:8000/`;

  const contentEl = document.getElementById("content");
  const sidebarEl = document.getElementById("sidebar");
  const tocEl = document.getElementById("toc");
  const bannerEl = document.getElementById("banner");
  const menuBtn = document.getElementById("menu-btn");
  const themeBtn = document.getElementById("theme-btn");
  const backdropEl = document.getElementById("backdrop");

  let mermaidReady = false;
  let headingObserver = null;
  let markedPath = "README.md";
  let markedConfigured = false;

  function preferredTheme() {
    const saved = localStorage.getItem("connectify-docs-theme");
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("connectify-docs-theme", theme);
    themeBtn.textContent = theme === "dark" ? "Light" : "Dark";
    initMermaid(theme);
  }

  function initMermaid(theme) {
    if (typeof mermaid === "undefined") return;
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "loose",
      theme: theme === "dark" ? "dark" : "default",
      fontFamily: "ui-sans-serif, system-ui, sans-serif",
      flowchart: { useMaxWidth: true, htmlLabels: true },
      sequence: { useMaxWidth: true },
      er: { useMaxWidth: true },
    });
    mermaidReady = true;
  }

  function currentDoc() {
    const params = new URLSearchParams(location.search);
    const doc = params.get("doc") || "README.md";
    return doc.replace(/^\/+/, "");
  }

  function docUrl(path, hash) {
    const url = new URL("index.html", location.href);
    url.search = "";
    url.searchParams.set("doc", path);
    url.hash = hash || "";
    return `${url.pathname}?${url.searchParams.toString()}${url.hash}`;
  }

  function slugify(text, used) {
    let slug = text
      .toLowerCase()
      .trim()
      .replace(/<[^>]+>/g, "")
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
    if (!slug) slug = "section";
    let out = slug;
    let n = 1;
    while (used.has(out)) {
      n += 1;
      out = `${slug}-${n}`;
    }
    used.add(out);
    return out;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeMermaid(source) {
    // Mermaid 11 erDiagram wants comma-separated keys (FK, UK), not "FK UK".
    return source.replace(/\b(PK|FK|UK)(\s+)(PK|FK|UK)\b/g, "$1, $3");
  }

  function resolveHref(href, fromPath) {
    if (!href) return href;
    if (/^(https?:|mailto:|data:)/i.test(href)) return href;
    const baseDir = fromPath.includes("/") ? fromPath.replace(/[^/]+$/, "") : "";
    const resolved = new URL(href, `https://docs.local/${baseDir}`);
    const path = decodeURIComponent(resolved.pathname.replace(/^\//, ""));
    const hash = resolved.hash.replace(/^#/, "");
    if (path.endsWith(".md")) return docUrl(path, hash);
    if (!path && hash) return `#${hash}`;
    return href;
  }

  function configureMarked() {
    if (markedConfigured) return;
    marked.use({
      gfm: true,
      breaks: false,
      renderer: {
        code(token) {
          const text = typeof token === "object" ? token.text : token;
          const lang = typeof token === "object" ? token.lang : arguments[1];
          const language = String(lang || "").split(/\s+/)[0];
          if (language === "mermaid") {
            return `<div class="mermaid-wrap"><pre class="mermaid">${escapeHtml(normalizeMermaid(text))}</pre></div>`;
          }
          return `<pre><code class="language-${escapeHtml(language)}">${escapeHtml(text)}</code></pre>`;
        },
        link(token) {
          const href = typeof token === "object" ? token.href : token;
          const title = typeof token === "object" ? token.title : arguments[1];
          const text =
            typeof token === "object" && this.parser
              ? this.parser.parseInline(token.tokens)
              : typeof token === "object"
                ? escapeHtml(token.text)
                : arguments[2];
          const next = resolveHref(href, markedPath);
          const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
          return `<a href="${escapeHtml(next)}"${titleAttr}>${text}</a>`;
        },
      },
    });
    markedConfigured = true;
  }

  function renderSidebar() {
    const active = currentDoc();
    const groups = [];
    for (const doc of DOCS) {
      const last = groups[groups.length - 1];
      if (!last || last.name !== doc.group) groups.push({ name: doc.group, items: [doc] });
      else last.items.push(doc);
    }
    sidebarEl.innerHTML = groups
      .map(
        (group) =>
          `<h2>${escapeHtml(group.name)}</h2>` +
          group.items
            .map((doc) => {
              const current = doc.path === active ? " active" : "";
              const aria = doc.path === active ? ' aria-current="page"' : "";
              return `<a class="${current.trim()}"${aria} href="${escapeHtml(docUrl(doc.path))}">${escapeHtml(doc.title)}</a>`;
            })
            .join(""),
      )
      .join("");
  }

  function closeNav() {
    document.body.classList.remove("nav-open");
    backdropEl.hidden = true;
  }

  function showBanner(html, isError) {
    bannerEl.hidden = false;
    bannerEl.classList.toggle("error", Boolean(isError));
    bannerEl.innerHTML = html;
  }

  function hideBanner() {
    bannerEl.hidden = true;
    bannerEl.textContent = "";
  }

  function buildOutline() {
    const used = new Set();
    const headings = [...contentEl.querySelectorAll("h1, h2, h3, h4")];
    headings.forEach((heading) => {
      if (!heading.id) heading.id = slugify(heading.textContent, used);
      else used.add(heading.id);
    });

    const outline = headings.filter((heading) => heading.tagName !== "H1");
    if (!outline.length) {
      tocEl.innerHTML = "";
      return;
    }

    tocEl.innerHTML =
      "<h2>On this page</h2>" +
      outline
        .map((heading) => {
          const depth = heading.tagName.slice(1);
          return `<a class="depth-${depth}" href="#${encodeURIComponent(heading.id)}">${escapeHtml(heading.textContent)}</a>`;
        })
        .join("");

    if (headingObserver) headingObserver.disconnect();
    const links = [...tocEl.querySelectorAll("a")];
    headingObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target.id);
        if (!visible.length) return;
        links.forEach((link) => {
          link.classList.toggle("active", decodeURIComponent(link.hash.slice(1)) === visible[0]);
        });
      },
      { rootMargin: "-80px 0px -70% 0px", threshold: 0.1 },
    );
    outline.forEach((heading) => headingObserver.observe(heading));
  }

  async function renderMermaid() {
    const nodes = contentEl.querySelectorAll("pre.mermaid");
    if (!nodes.length) return;
    if (typeof mermaid === "undefined") {
      showBanner("Mermaid failed to load from the CDN. Check the network and refresh.", true);
      return;
    }
    if (!mermaidReady) initMermaid(document.documentElement.dataset.theme);
    try {
      await mermaid.run({ nodes });
    } catch (error) {
      console.error(error);
      showBanner(`A Mermaid diagram failed to render: ${escapeHtml(error.message || error)}`, true);
    }
  }

  function scrollToHash() {
    const id = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (!id) {
      document.getElementById("main").scrollTo?.({ top: 0 });
      window.scrollTo({ top: 0 });
      return;
    }
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ block: "start" });
  }

  async function loadDoc() {
    const path = currentDoc();
    const known = DOCS.some((doc) => doc.path === path);
    document.title = `${known ? DOCS.find((doc) => doc.path === path).title : path} · Connectify docs`;
    renderSidebar();
    closeNav();
    hideBanner();
    contentEl.innerHTML = "<p>Loading…</p>";
    tocEl.innerHTML = "";
    document.body.dataset.docsReady = "false";

    try {
      const response = await fetch(path, { cache: "no-store" });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      const markdown = await response.text();
      markedPath = path;
      configureMarked();
      contentEl.innerHTML = marked.parse(markdown);
      buildOutline();
      await renderMermaid();
      document.body.dataset.docsReady = "true";
      scrollToHash();
    } catch (error) {
      const fileProtocol = location.protocol === "file:";
      contentEl.innerHTML = `<h1>Could not load ${escapeHtml(path)}</h1><p>${escapeHtml(error.message || String(error))}</p>`;
      showBanner(`<p>${fileProtocol ? "Opened as a file." : "Fetch failed."}</p><pre>${escapeHtml(SERVE_HELP)}</pre>`, true);
      document.body.dataset.docsReady = "error";
    }
  }

  menuBtn.addEventListener("click", () => {
    const open = document.body.classList.toggle("nav-open");
    backdropEl.hidden = !open;
  });
  backdropEl.addEventListener("click", closeNav);
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    loadDoc();
  });
  window.addEventListener("popstate", loadDoc);
  window.addEventListener("hashchange", () => {
    if (contentEl.querySelector(".markdown, h1")) scrollToHash();
  });

  applyTheme(preferredTheme());
  loadDoc();
})();
