/* Gloow Base: leitura da exportação do Notion (Markdown & CSV) e limpeza do que é colado.
   Funções puras, sem estado do app. Expostas em window.GloowNotion. */
(() => {
'use strict';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const pad = (n) => String(n).padStart(2, '0');

/* ───────── Nomes de arquivo do Notion ───────── */
// "Minha página 1a2b...32hex.md" → "Minha página"
const ID_RE = /\s+[0-9a-f]{32}$/i;
const stripId = (name) => name.replace(ID_RE, '').trim();
const dirname = (p) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');
const basename = (p) => p.slice(p.lastIndexOf('/') + 1);
const noExt = (p) => p.replace(/\.[^./]+$/, '');

/* ───────── CSV ───────── */
function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const rows = [];
  let row = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const clean = rows.filter((r) => r.some((x) => x.trim() !== ''));
  const header = (clean.shift() || []).map((h) => h.trim());
  return { header, rows: clean };
}

/* ───────── Colunas de uma tabela de tarefas ───────── */
const COLS = {
  status: ['status', 'situacao', 'estado', 'etapa', 'fase', 'andamento'],
  assignee: ['responsavel', 'responsaveis', 'pessoa', 'assignee', 'assign', 'dono', 'atribuido', 'owner', 'quem'],
  due: ['prazo', 'data', 'due', 'entrega', 'vencimento', 'date', 'deadline', 'quando'],
  sector: ['setor', 'area', 'categoria', 'departamento', 'time', 'equipe', 'tags', 'tag', 'tipo', 'projeto'],
  priority: ['prioridade', 'priority', 'urgencia', 'importancia'],
  desc: ['descricao', 'description', 'detalhes', 'notas', 'observacoes', 'obs'],
  done: ['feito', 'concluido', 'concluida', 'done', 'finalizado', 'check'],
};
function detectColumns(header) {
  const map = { title: 0 };
  const used = new Set([0]);
  for (const [key, names] of Object.entries(COLS)) {
    const i = header.findIndex((h, idx) => !used.has(idx) && names.some((n) => fold(h).replace(/[^a-z]/g, '').startsWith(n)));
    if (i >= 0) { map[key] = i; used.add(i); }
  }
  return map;
}
function mapStatus(v, doneFlag) {
  const f = fold(v || '');
  if (doneFlag && /^(yes|sim|true|x|✓|☑)$/i.test(String(doneFlag).trim())) return 'done';
  if (/conclu|feito|done|finaliz|entregue|complet|pronto|publicad/.test(f)) return 'done';
  if (/revis|review|aprova|validac/.test(f)) return 'review';
  if (/andamento|fazendo|progress|doing|execu|produc|desenvolv|em curso/.test(f)) return 'doing';
  return 'todo';
}
function mapPriority(v) {
  const f = fold(v || '');
  if (/alta|high|urgent|critic|p1|importante/.test(f)) return 'alta';
  if (/media|medium|normal|p2/.test(f)) return 'media';
  if (/baixa|low|p3/.test(f)) return 'baixa';
  return '';
}
const MONTHS = { jan: 1, janeiro: 1, january: 1, fev: 2, fevereiro: 2, feb: 2, february: 2, mar: 3, marco: 3, march: 3, abr: 4, abril: 4, apr: 4, april: 4, mai: 5, maio: 5, may: 5, jun: 6, junho: 6, june: 6, jul: 7, julho: 7, july: 7, ago: 8, agosto: 8, aug: 8, august: 8, set: 9, setembro: 9, sep: 9, sept: 9, september: 9, out: 10, outubro: 10, oct: 10, october: 10, nov: 11, novembro: 11, november: 11, dez: 12, dezembro: 12, dec: 12, december: 12 };
// "December 6, 2026 3:00 PM", "06/12/2026", "2026-12-06", "6 de dezembro de 2026" → { due, time }
function parseDate(v) {
  if (!v) return { due: '', time: '' };
  const s = fold(String(v).split('→')[0]).trim();
  let y; let m; let d;
  let mt = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (mt) [, y, m, d] = mt.map(Number);
  if (!mt && (mt = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/))) { [, d, m, y] = mt.map(Number); if (y < 100) y += 2000; }
  if (!mt && (mt = s.match(/([a-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})/)) && MONTHS[mt[1]]) { m = MONTHS[mt[1]]; d = +mt[2]; y = +mt[3]; }
  else if (!y && (mt = s.match(/(\d{1,2})\s+(?:de\s+)?([a-z]+)\.?\s+(?:de\s+)?(\d{4})/)) && MONTHS[mt[2]]) { d = +mt[1]; m = MONTHS[mt[2]]; y = +mt[3]; }
  if (!y || !m || !d || m > 12 || d > 31) return { due: '', time: '' };
  let time = '';
  const tm = s.match(/(\d{1,2}):(\d{2})\s*(am|pm)?/);
  if (tm) { let h = +tm[1]; if (tm[3] === 'pm' && h < 12) h += 12; if (tm[3] === 'am' && h === 12) h = 0; if (h < 24) time = `${pad(h)}:${tm[2]}`; }
  return { due: `${y}-${pad(m)}-${pad(d)}`, time };
}

/* ───────── Markdown → HTML do editor ───────── */
function safeUrl(u) {
  const t = String(u).trim();
  return /^(https?:|mailto:)/i.test(t) ? t : '';
}
// ctx.link(href) devolve um link interno (#/pagina/id) ou ''.
function inline(text, ctx = {}) {
  const codes = [];
  let s = text.replace(/`([^`]+)`/g, (m, c) => { codes.push(`<code>${esc(c)}</code>`); return `\u0000${codes.length - 1}\u0000`; });
  // imagens não vêm junto: fica um aviso no lugar
  s = s.replace(/!\[([^\]]*)\]\(([^)]*)\)/g, (m, alt, src) => `\u0001${alt || decodeSafe(basename(src))}\u0001`);
  const links = [];
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (m, label, href) => {
    const internal = ctx.link ? ctx.link(href) : '';
    const ext = internal ? '' : safeUrl(href);
    links.push(internal || ext ? `<a href="${esc(internal || ext)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(label)}</a>` : esc(label));
    return `\u0002${links.length - 1}\u0002`;
  });
  s = esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/__([^_]+)__/g, '<b>$1</b>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>')
    .replace(/(^|[^\w])_([^_\s][^_]*)_(?!\w)/g, '$1<i>$2</i>')
    .replace(/~~([^~]+)~~/g, '<s>$1</s>');
  s = s.replace(/\u0002(\d+)\u0002/g, (m, i) => links[+i])
    .replace(/\u0000(\d+)\u0000/g, (m, i) => codes[+i])
    .replace(/\u0001([^\u0001]*)\u0001/g, (m, alt) => `<span class="img-missing">Imagem não importada${alt ? `: ${esc(alt)}` : ''}</span>`);
  return s;
}
function decodeSafe(s) { try { return decodeURIComponent(s); } catch { return s; } }

const LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(?:\[( |x|X)\]\s+)?(.*)$/;
function renderList(items, ctx) {
  let html = '';
  let i = 0;
  while (i < items.length) {
    const base = items[i];
    const type = base.check !== undefined ? 'check' : base.ordered ? 'ol' : 'ul';
    const tag = type === 'ol' ? 'ol' : 'ul';
    html += `<${tag}${type === 'check' ? ' class="checklist"' : ''}>`;
    while (i < items.length && items[i].indent === base.indent) {
      const it = items[i];
      const itType = it.check !== undefined ? 'check' : it.ordered ? 'ol' : 'ul';
      if (itType !== type) break;
      i++;
      const kids = [];
      while (i < items.length && items[i].indent > base.indent) kids.push(items[i++]);
      html += `<li${it.check === true ? ' class="checked"' : ''}>${inline(it.text, ctx)}${kids.length ? renderList(kids, ctx) : ''}</li>`;
    }
    html += `</${tag}>`;
    if (i < items.length && items[i].indent < base.indent) break;
  }
  return html;
}
function mdToHtml(md, ctx = {}) {
  const lines = String(md).replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let i = 0;
  let para = [];
  const flush = () => { if (para.length) { out.push(`<p>${para.map((l) => inline(l, ctx)).join('<br>')}</p>`); para = []; } };
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) { flush(); i++; continue; }
    if (/^```/.test(t)) {
      flush();
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trim())) buf.push(lines[i++]);
      i++;
      out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`);
      continue;
    }
    if (/^<\/?aside>$/i.test(t)) { flush(); i++; continue; }
    const h = t.match(/^(#{1,6})\s+(.*)$/);
    if (h) { flush(); out.push(h[1].length === 1 ? `<h2>${inline(h[2], ctx)}</h2>` : `<h3>${inline(h[2], ctx)}</h3>`); i++; continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) { flush(); out.push('<hr>'); i++; continue; }
    if (/^>/.test(t)) {
      flush();
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''));
      out.push(`<blockquote>${buf.map((l) => inline(l, ctx)).join('<br>')}</blockquote>`);
      continue;
    }
    if (/^\|.*\|$/.test(t) && i + 1 < lines.length && /^\|?\s*:?-{2,}/.test(lines[i + 1].trim())) {
      flush();
      const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(t);
      i += 2;
      const body = [];
      while (i < lines.length && /^\|.*\|$/.test(lines[i].trim())) body.push(cells(lines[i++]));
      out.push(`<table><thead><tr>${head.map((c) => `<th>${inline(c, ctx)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c, ctx)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
      continue;
    }
    if (LIST_RE.test(line)) {
      flush();
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(LIST_RE);
        if (m) {
          items.push({ indent: m[1].replace(/\t/g, '    ').length, ordered: /\d/.test(m[2]), check: m[3] === undefined ? undefined : m[3].toLowerCase() === 'x', text: m[4] });
          i++;
        } else if (lines[i].trim() && /^\s{2,}/.test(lines[i]) && items.length) {
          items[items.length - 1].text += ` ${lines[i].trim()}`; i++;
        } else break;
      }
      out.push(renderList(items, ctx));
      continue;
    }
    para.push(t);
    i++;
  }
  flush();
  return out.join('');
}
const htmlToText = (html) => html.replace(/<(br|\/p|\/li|\/h\d|\/tr|\/t[dh]|\/blockquote|\/pre)>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

/* ───────── Limpeza do HTML colado ───────── */
const KEEP = { P: 'p', H1: 'h2', H2: 'h3', H3: 'h3', H4: 'h3', UL: 'ul', OL: 'ol', LI: 'li', B: 'b', STRONG: 'b', I: 'i', EM: 'i', S: 's', DEL: 's', STRIKE: 's', A: 'a', BLOCKQUOTE: 'blockquote', PRE: 'pre', CODE: 'code', BR: 'br', TABLE: 'table', THEAD: 'thead', TBODY: 'tbody', TR: 'tr', TH: 'th', TD: 'td', HR: 'hr' };
function sanitizeHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const walk = (node) => {
    let s = '';
    node.childNodes.forEach((n) => {
      if (n.nodeType === 3) { s += esc(n.textContent); return; }
      if (n.nodeType !== 1) return;
      const tag = n.tagName;
      if (['SCRIPT', 'STYLE', 'META', 'LINK', 'TITLE', 'HEAD', 'SVG', 'BUTTON'].includes(tag)) return;
      if (tag === 'IMG') { s += `<span class="img-missing">Imagem não importada${n.alt ? `: ${esc(n.alt)}` : ''}</span>`; return; }
      if (tag === 'INPUT') return;
      const inner = walk(n);
      // estilos em linha do Google Docs/Notion: negrito e itálico
      const st = n.getAttribute('style') || '';
      let wrapped = inner;
      if (tag === 'SPAN' && /font-weight:\s*(bold|[6-9]00)/.test(st)) wrapped = `<b>${inner}</b>`;
      if (tag === 'SPAN' && /font-style:\s*italic/.test(st)) wrapped = `<i>${wrapped}</i>`;
      const k = KEEP[tag];
      if (!k) { s += tag === 'DIV' && inner.trim() && !/<(p|h2|h3|ul|ol|table|blockquote|pre)[\s>]/.test(inner) ? `<p>${wrapped}</p>` : wrapped; return; }
      if (k === 'br' || k === 'hr') { s += `<${k}>`; return; }
      if (k === 'a') { const u = safeUrl(n.getAttribute('href') || ''); s += u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${inner}</a>` : inner; return; }
      const cls = n.getAttribute('class') || '';
      if (k === 'ul' && (/to-do|todo|checklist/i.test(cls) || n.querySelector(':scope > li input[type=checkbox], :scope > li .checkbox'))) { s += `<ul class="checklist">${inner}</ul>`; return; }
      if (k === 'li') {
        const box = n.querySelector('input[type=checkbox], .checkbox');
        const on = box && (box.checked || box.hasAttribute('checked') || /checkbox-on/.test(box.getAttribute('class') || ''));
        s += `<li${on ? ' class="checked"' : ''}>${inner}</li>`; return;
      }
      s += `<${k}>${inner}</${k}>`;
    });
    return s;
  };
  return walk(doc.body).replace(/(<p>\s*<\/p>)+/g, '');
}
// Texto puro com cara de Markdown (o Notion copia assim também)
const looksMarkdown = (t) => /(^|\n)\s*(#{1,3}\s|[-*+]\s|\d+\.\s|>\s|- \[[ xX]\]|\|.*\|)/.test(t) || /\*\*[^*]+\*\*/.test(t);

/* ───────── Leitura da pasta exportada ───────── */
// files: lista de File (com webkitRelativePath). Devolve o plano da importação, sem ler as páginas ainda.
async function analyze(fileList) {
  const files = [...fileList];
  const path = (f) => (f.webkitRelativePath || f.name).replace(/\\/g, '/');
  const md = files.filter((f) => /\.md$/i.test(f.name));
  let csv = files.filter((f) => /\.csv$/i.test(f.name));
  const allVersions = new Set(csv.filter((f) => /_all\.csv$/i.test(f.name)).map((f) => path(f).replace(/_all\.csv$/i, '.csv')));
  csv = csv.filter((f) => /_all\.csv$/i.test(f.name) || !allVersions.has(path(f)));
  const skipped = files.filter((f) => !/\.(md|csv)$/i.test(f.name));
  const zips = files.filter((f) => /\.zip$/i.test(f.name));
  // tira a pasta raiz comum (ex.: "Export-123/")
  const paths = [...md, ...csv].map(path);
  let prefix = paths.length ? dirname(paths[0]) : '';
  while (prefix && !paths.every((p) => p.startsWith(`${prefix}/`))) prefix = dirname(prefix);
  const rel = (f) => (prefix ? path(f).slice(prefix.length + 1) : path(f));

  const tables = [];
  for (const f of csv) {
    const parsed = parseCSV(await f.text());
    const base = noExt(rel(f)).replace(/_all$/i, '');
    const cols = detectColumns(parsed.header);
    const looksTasks = cols.status !== undefined || cols.due !== undefined || cols.assignee !== undefined || cols.done !== undefined;
    tables.push({ base, name: stripId(basename(base)), header: parsed.header, rows: parsed.rows, cols, mode: looksTasks ? 'demandas' : 'tabela' });
  }
  return {
    pages: md.map((f) => ({ file: f, rel: rel(f) })),
    tables,
    skippedCount: skipped.length,
    skippedBytes: skipped.reduce((a, f) => a + f.size, 0),
    textBytes: [...md, ...csv].reduce((a, f) => a + f.size, 0),
    zips: zips.length,
  };
}

// Lê as páginas e monta a árvore. onProgress(lidos, total).
async function readPages(plan, onProgress) {
  const out = [];
  const total = plan.pages.length;
  let done = 0;
  const queue = [...plan.pages];
  const worker = async () => {
    while (queue.length) {
      const p = queue.shift();
      const text = await p.file.text();
      out.push({ rel: p.rel, text });
      done++;
      if (done % 25 === 0 || done === total) onProgress?.(done, total);
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  return out;
}

// Monta os nós: { key, title, md, parentKey, tableKey } a partir dos arquivos lidos.
function buildTree(readFiles, tables) {
  const byKey = new Map();
  readFiles.forEach((f) => {
    const key = noExt(f.rel);
    let md = f.text.replace(/^﻿/, '');
    let title = stripId(basename(key));
    const first = md.match(/^\s*#\s+(.+)\n?/);
    if (first) { title = first[1].trim(); md = md.slice(first[0].length); }
    byKey.set(key, { key, title, md, props: [] });
  });
  const tableKeys = new Set(tables.map((t) => t.base));
  byKey.forEach((n) => {
    let dir = dirname(n.key);
    n.parentKey = null; n.tableKey = null;
    while (dir) {
      if (tableKeys.has(dir)) { n.tableKey = dir; break; }
      if (byKey.has(dir)) { n.parentKey = dir; break; }
      dir = dirname(dir);
    }
    // linhas de banco de dados começam com "Propriedade: valor"
    if (n.tableKey) {
      const lines = n.md.replace(/^\s+/, '').split('\n');
      while (lines.length && /^[^:\n]{1,40}:\s.+$/.test(lines[0])) {
        const [k, ...v] = lines.shift().split(':');
        n.props.push([k.trim(), v.join(':').trim()]);
      }
      n.md = lines.join('\n');
    }
  });
  // tabela também tem um "pai" na árvore
  const tableParent = new Map();
  tables.forEach((t) => {
    let dir = dirname(t.base);
    let parent = null;
    while (dir) { if (byKey.has(dir)) { parent = dir; break; } dir = dirname(dir); }
    tableParent.set(t.base, parent);
  });
  return { nodes: byKey, tableParent };
}

// Resolve um link relativo da exportação para a chave de um nó.
function resolveLink(fromKey, href) {
  if (/^[a-z]+:/i.test(href) || href.startsWith('#')) return null;
  const clean = decodeSafe(href.split('#')[0]);
  if (!/\.(md|csv)$/i.test(clean)) return null;
  const parts = [...dirname(fromKey).split('/').filter(Boolean)];
  clean.split('/').forEach((seg) => { if (seg === '..') parts.pop(); else if (seg && seg !== '.') parts.push(seg); });
  return noExt(parts.join('/')).replace(/_all$/i, '');
}

window.GloowNotion = { parseCSV, detectColumns, mapStatus, mapPriority, parseDate, mdToHtml, htmlToText, sanitizeHtml, looksMarkdown, analyze, readPages, buildTree, resolveLink, stripId, COLS };
})();
