/**
 * Generates a standalone, offline, print-to-PDF-ready RTL Arabic HTML User Manual
 * from docs/USER_MANUAL_AR.md. Fails if any Trial Edition term appears.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcMd = path.join(root, 'docs', 'USER_MANUAL_AR.md');
const outDocs = path.join(root, 'docs', 'USER_MANUAL_AR.html');
const outPublicDir = path.join(root, 'public', 'downloads');
const outPublic = path.join(outPublicDir, 'Medical_Diet_Calculator_Pro_User_Manual_AR.html');

const md = fs.readFileSync(srcMd, 'utf8');

// Strict guard: never allow Trial Edition mentions inside the User Manual
const forbidden = ['تجريبي', 'تجربية', 'تجريبية', '5 مرضى', '5 سجلات', 'trial edition', 'النسخة التجريبية', 'نسخة تجريبية'];
const lower = md.toLowerCase();
for (const term of forbidden) {
  if (lower.includes(term.toLowerCase())) {
    console.error(`[ERROR] Forbidden trial term found in USER_MANUAL_AR.md: "${term}"`);
    process.exit(1);
  }
}

function escapeHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugify(s) {
  return s
    .trim()
    .toLowerCase()
    .replace(/[`*()[\]{}:,.!?؟،]/g, '')
    .replace(/\s+/g, '-');
}

function formatInline(raw) {
  let out = escapeHtml(raw);
  // Markdown links [text](#anchor)
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, text, href) => {
    const safeHref = href.startsWith('#') || href.startsWith('http://') || href.startsWith('https://') ? href : '#';
    return `<a href="${safeHref}">${text}</a>`;
  });
  // Inline code
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Bold
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return out;
}

const lines = md.replace(/\r\n/g, '\n').split('\n');
let htmlParts = [];
let listType = null; // 'ul' | 'ol' | null
let nestedListOpen = false;
let inSectionCard = false;
let sectionIndex = 0;

function closeLists() {
  if (nestedListOpen) {
    htmlParts.push('</ul>');
    nestedListOpen = false;
  }
  if (listType) {
    htmlParts.push(`</${listType}>`);
    listType = null;
  }
}

function closeCard() {
  closeLists();
  if (inSectionCard) {
    htmlParts.push('</div>');
    inSectionCard = false;
  }
}

const tocItems = [];

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const trimmed = line.trim();

  if (!trimmed) {
    continue;
  }

  if (/^---+$/.test(trimmed)) {
    closeCard();
    continue;
  }

  const h1 = trimmed.match(/^#\s+(.+)$/);
  if (h1) {
    closeCard();
    continue; // Rendered in hero header
  }

  const h2 = trimmed.match(/^##\s+(.+)$/);
  if (h2) {
    closeCard();
    const title = h2[1].trim();
    if (title.includes('فهرس سريع')) {
      // Skip raw TOC; we render a crisp structured TOC sidebar/grid automatically
      while (i + 1 < lines.length && !/^---+$/.test(lines[i + 1].trim()) && !/^##\s+/.test(lines[i + 1].trim())) {
        i++;
      }
      continue;
    }
    sectionIndex += 1;
    const id = `sec-${sectionIndex}`;
    tocItems.push({ id, title });
    htmlParts.push(`<h2 id="${id}" class="section-heading">${formatInline(title)}</h2>`);
    continue;
  }

  const h3 = trimmed.match(/^###\s+(.+)$/);
  if (h3) {
    closeCard();
    const title = h3[1].trim();
    const id = slugify(title);
    inSectionCard = true;
    htmlParts.push(`<div class="manual-card" data-searchable="true">`);
    htmlParts.push(`<h3 id="${id}">${formatInline(title)}</h3>`);
    continue;
  }

  // Nested bullet item (2+ leading spaces)
  const subBullet = line.match(/^\s{2,}-\s+(.+)$/);
  if (subBullet) {
    if (!listType) {
      htmlParts.push('<ul>');
      listType = 'ul';
    }
    if (!nestedListOpen) {
      htmlParts.push('<ul class="sub-list">');
      nestedListOpen = true;
    }
    htmlParts.push(`<li>${formatInline(subBullet[1])}</li>`);
    continue;
  }

  const ulMatch = trimmed.match(/^-\s+(.+)$/);
  if (ulMatch) {
    if (nestedListOpen) {
      htmlParts.push('</ul>');
      nestedListOpen = false;
    }
    if (listType !== 'ul') {
      closeLists();
      htmlParts.push('<ul>');
      listType = 'ul';
    }
    htmlParts.push(`<li>${formatInline(ulMatch[1])}</li>`);
    continue;
  }

  const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
  if (olMatch) {
    if (nestedListOpen) {
      htmlParts.push('</ul>');
      nestedListOpen = false;
    }
    if (listType !== 'ol') {
      closeLists();
      htmlParts.push('<ol>');
      listType = 'ol';
    }
    htmlParts.push(`<li>${formatInline(olMatch[1])}</li>`);
    continue;
  }

  closeLists();
  htmlParts.push(`<p>${formatInline(trimmed)}</p>`);
}

closeCard();

const tocHtml = tocItems
  .map((item) => `<a class="toc-link" href="#${item.id}">${escapeHtml(item.title)}</a>`)
  .join('\n');

const fullHtml = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>الدليل الشامل لاستخدام Medical Diet Calculator Professional</title>
  <style>
    :root {
      --bg: #f5f7f9;
      --surface: #ffffff;
      --border: #d9e2ec;
      --text: #102a43;
      --muted: #486581;
      --accent: #0f766e;
      --accent-soft: #e6f4f1;
      --code-bg: #eef2f6;
    }
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.75;
      font-size: 15px;
    }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 12px 24px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      box-shadow: 0 2px 10px rgba(16, 42, 67, 0.05);
    }
    .brand {
      font-weight: 700;
      font-size: 15px;
      color: var(--accent);
    }
    .controls {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .search-input {
      width: 260px;
      max-width: 100%;
      padding: 8px 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-family: inherit;
      font-size: 13px;
      color: var(--text);
      background: #f8fafc;
    }
    .search-input:focus {
      outline: 2px solid var(--accent);
      background: #fff;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 8px;
      border: 1px solid var(--accent);
      background: var(--accent);
      color: #fff;
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn:hover { opacity: 0.92; }
    .container {
      max-width: 1040px;
      margin: 0 auto;
      padding: 28px 20px 60px;
    }
    .hero {
      background: linear-gradient(135deg, #0f766e 0%, #115e59 100%);
      color: #ffffff;
      border-radius: 16px;
      padding: 32px 28px;
      margin-bottom: 24px;
      box-shadow: 0 10px 28px rgba(15, 118, 110, 0.16);
    }
    .hero h1 {
      margin: 0 0 8px;
      font-size: 26px;
      line-height: 1.35;
    }
    .hero p {
      margin: 0;
      opacity: 0.92;
      font-size: 15px;
    }
    .toc-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 20px 22px;
      margin-bottom: 28px;
    }
    .toc-box h2 {
      margin: 0 0 12px;
      font-size: 16px;
      color: var(--accent);
    }
    .toc-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
      gap: 8px;
    }
    .toc-link {
      display: block;
      padding: 8px 12px;
      border-radius: 8px;
      background: var(--accent-soft);
      color: var(--text);
      text-decoration: none;
      font-size: 13px;
      font-weight: 600;
      border: 1px solid transparent;
    }
    .toc-link:hover {
      border-color: var(--accent);
      color: var(--accent);
    }
    .section-heading {
      margin: 34px 0 14px;
      padding: 10px 16px;
      border-right: 5px solid var(--accent);
      background: var(--accent-soft);
      border-radius: 8px;
      font-size: 20px;
      color: var(--text);
    }
    .manual-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 22px;
      margin-bottom: 14px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .manual-card h3 {
      margin: 0 0 10px;
      font-size: 17px;
      color: var(--accent);
      border-bottom: 1px solid var(--border);
      padding-bottom: 8px;
    }
    .manual-card ul, .manual-card ol {
      margin: 8px 0;
      padding-right: 22px;
      padding-left: 0;
    }
    .manual-card li {
      margin-bottom: 6px;
    }
    .sub-list {
      margin-top: 6px;
    }
    code {
      direction: ltr;
      unicode-bidi: embed;
      background: var(--code-bg);
      padding: 1px 6px;
      border-radius: 5px;
      font-family: Consolas, 'Courier New', monospace;
      font-size: 13px;
      color: #0b4f4a;
    }
    a { color: var(--accent); }
    .no-results {
      display: none;
      text-align: center;
      padding: 30px;
      color: var(--muted);
      background: var(--surface);
      border: 1px dashed var(--border);
      border-radius: 12px;
      margin-top: 20px;
    }
    footer {
      margin-top: 40px;
      padding-top: 16px;
      border-top: 1px solid var(--border);
      text-align: center;
      color: var(--muted);
      font-size: 13px;
    }
    @media print {
      body { background: #fff; font-size: 11.5pt; }
      .topbar, .no-results { display: none !important; }
      .container { max-width: 100%; padding: 0; }
      .hero {
        background: #0f766e !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
        box-shadow: none;
      }
      .manual-card {
        border: 1px solid #cbd5e1;
        box-shadow: none;
        margin-bottom: 10px;
      }
      .section-heading {
        page-break-after: avoid;
        break-after: avoid;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .toc-box { page-break-after: always; break-after: page; }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="brand">Medical Diet Calculator Professional — دليل الاستخدام الكامل</div>
    <div class="controls">
      <input
        id="searchInput"
        class="search-input"
        type="search"
        placeholder="ابحث داخل الدليل عن شاشة أو مثال..."
        oninput="filterManual(this.value)"
      />
      <button type="button" class="btn" onclick="window.print()">طباعة / حفظ PDF</button>
    </div>
  </header>

  <main class="container">
    <section class="hero">
      <h1>الدليل الشامل لاستخدام Medical Diet Calculator Professional</h1>
      <p>دليل عملي كامل لجميع أقسام وشاشات البرنامج (59 شاشة) مع أمثلة وحالات سريرية واقعية من البداية للنهاية.</p>
    </section>

    <nav class="toc-box" aria-label="فهرس المحتويات">
      <h2>فهرس سريع</h2>
      <div class="toc-grid">
        ${tocHtml}
      </div>
    </nav>

    <div id="manualBody">
      ${htmlParts.join('\n')}
    </div>

    <div id="noResults" class="no-results">لا توجد نتائج مطابقة للبحث.</div>

    <footer>
      Medical Diet Calculator Professional — دليل الاستخدام الرسمي
    </footer>
  </main>

  <script>
    function filterManual(query) {
      const q = (query || '').trim().toLowerCase();
      const cards = document.querySelectorAll('.manual-card');
      let visible = 0;
      cards.forEach((card) => {
        const match = !q || card.textContent.toLowerCase().includes(q);
        card.style.display = match ? '' : 'none';
        if (match) visible++;
      });
      document.querySelectorAll('.section-heading').forEach((heading) => {
        if (!q) {
          heading.style.display = '';
          return;
        }
        let next = heading.nextElementSibling;
        let hasVisible = false;
        while (next && !next.classList.contains('section-heading')) {
          if (next.classList.contains('manual-card') && next.style.display !== 'none') {
            hasVisible = true;
            break;
          }
          next = next.nextElementSibling;
        }
        heading.style.display = hasVisible ? '' : 'none';
      });
      document.getElementById('noResults').style.display = visible === 0 ? 'block' : 'none';
    }
  </script>
</body>
</html>
`;

fs.mkdirSync(outPublicDir, { recursive: true });
fs.writeFileSync(outDocs, fullHtml, 'utf8');
fs.writeFileSync(outPublic, fullHtml, 'utf8');
console.log(`Generated standalone manual:\n - ${outDocs}\n - ${outPublic} (${(Buffer.byteLength(fullHtml) / 1024).toFixed(1)} KB)`);
