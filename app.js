/* Gloow Base: gestão de demandas da equipe Gloow.
   Protótipo: os dados ficam no navegador de quem usa (IndexedDB, com localStorage de reserva). */
(() => {
'use strict';

/* ───────── Utilidades ───────── */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const now = () => Date.now();
const pad = (n) => String(n).padStart(2, '0');
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayISO = () => isoOf(new Date());
const addDaysISO = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return isoOf(d); };
const dayDiff = (iso) => Math.round((Date.parse(`${iso}T12:00`) - Date.parse(`${todayISO()}T12:00`)) / 864e5);
const dayNum = (iso) => Number(iso.split('-')[2]);
const fmtDay = (iso) => `dia ${dayNum(iso)}`;
const fmtTime = (t) => { if (!t) return ''; const [h, m] = t.split(':'); return `${Number(h)}h${m === '00' ? '' : m}`; };
const nowHHMM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
function dayLabel(iso) {
  const d = dayDiff(iso);
  if (d === 0) return 'Hoje';
  if (d === 1) return 'Amanhã';
  if (d === -1) return 'Ontem';
  return `Dia ${dayNum(iso)}`;
}
// Dia digitado ("21") vira a próxima data com esse dia: ainda este mês, ou no mês seguinte se já passou.
function resolveDay(value, keepIso) {
  const n = parseInt(String(value).replace(/\D/g, ''), 10);
  if (!n || n < 1 || n > 31) return null;
  if (keepIso && dayNum(keepIso) === n) return keepIso;
  const t = new Date();
  const start = n < t.getDate() ? 1 : 0;
  for (let i = start; i < start + 12; i++) {
    const d = new Date(t.getFullYear(), t.getMonth() + i, n);
    if (d.getDate() === n) return isoOf(d);
  }
  return null;
}
function relTime(ts) {
  const s = (now() - ts) / 1000;
  if (s < 60) return 'agora mesmo';
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  if (s < 172800) return 'ontem';
  const d = new Date(ts);
  return `${d.getDate()} ${MESES[d.getMonth()]}`;
}
const plainText = (html) => { const d = document.createElement('div'); d.innerHTML = html || ''; $$('li, p, h2, h3, div, br', d).forEach((n) => n.append(' ')); return d.textContent.replace(/\s+/g, ' ').trim(); };
const fold = (s) => [...String(s)].map((c) => (c.normalize('NFD').replace(/[̀-ͯ]/g, '')[0] || c).toLowerCase()).join('');
const slug = (s) => fold(s).replace(/[^a-z0-9]/g, '');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const ICONS = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  board: '<rect x="3.5" y="4" width="5" height="16" rx="1.5"/><rect x="9.5" y="4" width="5" height="11" rx="1.5"/><rect x="15.5" y="4" width="5" height="7" rx="1.5"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  team: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M16.5 14.2c2.3.2 3.7 1.8 4 4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="m14.5 6-6 6 6 6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
  more: '<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  note: '<path d="M6 4h9l4 4v12H6z"/><path d="M14.5 4v4.5H19M9 13h6M9 16.5h4"/>',
  db: '<ellipse cx="12" cy="6.5" rx="7" ry="2.8"/><path d="M5 6.5v11c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-11M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8"/>',
  pin: '<path d="M9 3h6l-1 6 4 3v2H6v-2l4-3z" /><path d="M12 14v7"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  star: '<path d="M12 3.5 14.6 9l6 .6-4.5 4 1.3 5.9L12 16.4 6.6 19.5l1.3-5.9-4.5-4 6-.6z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

const STATUS = [
  ['todo', 'A fazer', '#C9C3CF'],
  ['doing', 'Fazendo', '#6550C8'],
  ['review', 'Em revisão', '#D99A2B'],
  ['done', 'Feito', '#C8336E'],
];
const ST = Object.fromEntries(STATUS.map(([k, l, c]) => [k, { label: l, color: c }]));
const PRIO = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };
const PERSON_COLORS = [['Rosa', '#F4B6CB'], ['Lavanda', '#CFC5F5'], ['Pêssego', '#F9CFAE'], ['Menta', '#B5E3CB'], ['Céu', '#B9D5F3'], ['Mel', '#F2DE96']];
const SECTOR_COLORS = [['Rosa Gloow', '#C8336E'], ['Azul', '#2F6FD6'], ['Violeta', '#6550C8'], ['Âmbar', '#D98A1C'], ['Verde', '#23845F'], ['Petróleo', '#0E8C9B'], ['Terra', '#8A5A44'], ['Grafite', '#5E6B7A']];
const NOTE_COLORS = [['Branco', '#FFFFFF'], ['Rosa', '#FCEAF1'], ['Lavanda', '#EFECFB'], ['Pêssego', '#FDEEE2'], ['Menta', '#E5F4EC'], ['Céu', '#E6F0FB']];
const EMOJIS = ['📄', '📋', '📌', '🎯', '🚀', '💡', '🧠', '🛠️', '📊', '💬', '📣', '🎬', '📸', '🗓️', '✅', '⭐',
  '🔥', '🎨', '📚', '🤝', '🧾', '📝', '🔒', '⚙️', '📱', '💰', '📈', '🧪', '🗂️', '🔔', '✨', '🌸'];

/* ───────── Dados ───────── */
const KEY = 'gloow-base-v1';

function seed() {
  const t = now();
  const sector = (name, color, fronts) => ({ id: uid(), name, color, ms: {}, fronts: fronts.map((f) => ({ id: uid(), name: f })) });
  const sectors = [
    sector('Aplicativo', '#C8336E', ['Melhorias', 'Sugestões', 'Bugs']),
    sector('Tráfego', '#2F6FD6', ['Tráfego pago', 'Relatórios']),
    sector('Criativos e Copy', '#6550C8', ['Criativos', 'Copy']),
    sector('Social', '#D98A1C', ['Posts diários', 'Stories e Reels']),
    sector('Gestão', '#23845F', ['Estrutura', 'Processos']),
  ];
  const fr = (s, i) => sectors[s].fronts[i].id;
  const tasks = [];
  const task = (s, f, title, status, extra = {}) => {
    const o = { id: uid(), title, sectorId: sectors[s].id, frontId: fr(s, f), assignee: null, status, priority: extra.p || '', due: extra.d === undefined ? '' : addDaysISO(extra.d), time: extra.h || '', desc: extra.desc || '', created: t - 864e5 * 3 - tasks.length * 6e5, doneAt: status === 'done' ? t - 3600e3 * (2 + tasks.length % 20) : null, example: true };
    tasks.push(o);
  };
  // Aplicativo
  task(0, 0, 'Nova tela inicial do app', 'doing', { p: 'alta', d: 2, h: '15:00', desc: 'Layout aprovado no Figma. Falta implementar os cards de destaque e testar no Android.' });
  task(0, 0, 'Melhorar fluxo de cadastro', 'review', { d: 1, h: '12:00' });
  task(0, 0, 'Atualizar prints da loja de apps', 'todo', { p: 'media', d: -2 });
  task(0, 0, 'Ajustar tempo de carregamento da home', 'done');
  task(0, 1, 'Modo escuro (pedido da comunidade)', 'todo', { p: 'baixa' });
  task(0, 1, 'Favoritar conteúdos', 'todo', { d: 12 });
  task(0, 1, 'Lembrete diário opcional', 'done');
  task(0, 2, 'Corrigir login com Google no Android', 'doing', { p: 'alta', d: 0, h: '18:00' });
  task(0, 2, 'Erro ao salvar foto de perfil', 'done');
  // Tráfego
  task(1, 0, 'Subir campanha de dezembro no Meta Ads', 'doing', { p: 'alta', d: 1, h: '10:00' });
  task(1, 0, 'Testar 3 públicos novos', 'todo', { d: 4 });
  task(1, 0, 'Pausar anúncios com CPA alto', 'done');
  task(1, 1, 'Relatório semanal de resultados', 'review', { d: -1, h: '17:00' });
  task(1, 1, 'Comparativo novembro e outubro', 'done');
  // Criativos e Copy
  task(2, 0, '5 criativos para a campanha de Natal', 'doing', { p: 'alta', d: 3, h: '18:00' });
  task(2, 0, 'Adaptar criativos para stories', 'todo', { d: 5 });
  task(2, 0, 'Thumbnail do vídeo de lançamento', 'done');
  task(2, 1, 'Copy da landing de dezembro', 'review', { d: 1, h: '12:00' });
  task(2, 1, 'Roteiro do anúncio em vídeo', 'done');
  task(2, 1, 'Sequência de e-mails de boas-vindas', 'todo', { d: 8 });
  // Social
  task(3, 0, 'Carrossel: 5 funções que pouca gente usa', 'done');
  task(3, 0, 'Post: novidades da semana no app', 'done');
  task(3, 0, 'Post: bastidores da equipe', 'doing', { d: 1, h: '09:00' });
  task(3, 0, 'Post: pergunta para a comunidade', 'todo', { d: 2, h: '09:00' });
  task(3, 1, 'Reels: antes e depois com o app', 'todo', { d: 3 });
  task(3, 1, 'Stories de enquete', 'done');
  // Gestão
  task(4, 0, 'Definir responsáveis por setor', 'doing', { p: 'alta', d: 2 });
  task(4, 0, 'Passar as demandas do Keep para o Gloow Base', 'doing', { d: 1 });
  task(4, 0, 'Montar rotina de reunião semanal', 'todo', { d: 5 });
  task(4, 1, 'Checklist de publicação de posts', 'done');
  task(4, 1, 'Processo de aprovação de criativos', 'review', { d: 3 });

  const st = { version: 2, me: null, lastSeen: t, people: [], sectors, tasks, activity: [], folders: [] };
  // conquistas já alcançadas pelos dados de exemplo não disparam aviso
  sectors.forEach((s) => syncMilestones(s, st, true));
  tasks.filter((x) => x.status === 'done').sort((a, b) => a.doneAt - b.doneAt).slice(-6).forEach((x) => {
    st.activity.unshift({ id: uid(), ts: x.doneAt, kind: 'done', actor: 'A equipe', task: x.title, taskId: x.id, sector: x.sectorId, example: true });
  });

  const page = (ic, title, html, ago = 0) => ({ id: uid(), icon: ic, title, html, updated: t - ago });
  st.folders = [
    { id: uid(), name: 'Comece aqui', open: true, pages: [
      page('📋', 'Como usar o Gloow Base',
        '<p>O Gloow Base organiza as demandas da empresa por <b>setor</b> e por <b>frente de trabalho</b>. Cada demanda tem responsável, status, prazo e prioridade.</p>' +
        '<h2>Captura rápida</h2><p>Escreva a demanda numa linha só e o app separa o resto:</p>' +
        '<blockquote>Roteiro do lançamento @Vitor #criativos dia 21 15h !alta</blockquote>' +
        '<ul><li><b>@nome</b> define o responsável</li><li><b>#setor</b> ou <b>#frente</b> define onde ela fica</li><li><b>dia 21</b>, <b>hoje</b> ou <b>amanhã</b> define o dia</li><li><b>15h</b> ou <b>15h30</b> define o horário</li><li><b>!alta</b>, <b>!media</b> ou <b>!baixa</b> define a prioridade</li></ul>' +
        '<h2>Status</h2><p>A fazer, Fazendo, Em revisão e Feito. No quadro, arraste a demanda entre as colunas.</p>' +
        '<h2>Atividade</h2><p>Toda conclusão aparece em <b>Atividade</b>. Quando um setor chega a 50%, 80% ou 100% das demandas concluídas, o app avisa.</p>', 3600e3 * 2),
    ] },
    { id: uid(), name: 'Processos', open: false, pages: [
      page('✅', 'Checklist de publicação',
        '<ul class="checklist"><li>Arte revisada e no tamanho certo</li><li>Legenda revisada</li><li>Link na bio atualizado</li><li>Horário de publicação confirmado</li></ul>', 3600e3 * 30),
    ] },
  ];
  return st;
}

// Liga ou desliga as conquistas conforme o progresso atual. silent: não avisa.
function syncMilestones(sec, st = state, silent = false) {
  const s = stats(st.tasks.filter((t) => t.sectorId === sec.id));
  sec.ms = sec.ms || {};
  let hit = null;
  for (const th of [50, 80, 100]) {
    if (s.total >= 3 && s.pct >= th && !sec.ms[th]) { sec.ms[th] = true; hit = th; }
    if (s.pct < th - 10 || (th === 100 && s.pct < 100)) delete sec.ms[th];
  }
  sec.fronts.forEach((f) => {
    const fs = stats(st.tasks.filter((t) => t.frontId === f.id));
    if (fs.total >= 2 && fs.pct === 100 && !f.ms100) {
      f.ms100 = true;
      if (!silent && !hit) {
        const msg = `${f.name}, em ${sec.name}, está com todas as demandas concluídas`;
        logAct({ kind: 'milestone', extra: msg, sector: sec.id }); celebrate(msg);
      }
    }
    if (fs.pct < 100) f.ms100 = false;
  });
  if (hit && !silent) {
    const msg = hit === 100 ? `${sec.name} concluiu todas as demandas` : `${sec.name} chegou a ${hit}% das demandas concluídas`;
    logAct({ kind: 'milestone', extra: msg, sector: sec.id });
    celebrate(msg);
  }
}

function migrate(d) {
  if (d && d.version === 2 && Array.isArray(d.tasks)) return d;
  const s = seed();
  if (d && Array.isArray(d.people)) {
    s.people = d.people.map((p) => ({ id: p.id, name: p.name, color: p.color || PERSON_COLORS[0][1], meetings: p.meetings || [], notes: p.notes || [] }));
    d.people.forEach((p) => (p.tasks || []).forEach((t) => s.tasks.push({
      id: t.id || uid(), title: t.title, sectorId: null, frontId: null, assignee: p.id, status: t.done ? 'done' : 'todo',
      priority: '', due: t.due || '', time: t.time || '', desc: '', created: t.created || now(), doneAt: t.doneAt || null,
    })));
    if (s.people.length === 1) s.me = s.people[0].id;
  }
  if (d && Array.isArray(d.folders) && d.folders.length) s.folders = [...s.folders, ...d.folders.filter((f) => !s.folders.some((x) => x.name === f.name))];
  return s;
}

let state;
// IndexedDB aguenta centenas de MB (o localStorage só uns 5 MB). Sem ele, cai no localStorage.
let db = null;
function openDB() {
  return new Promise((res) => {
    try {
      const rq = indexedDB.open('gloow-base', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => res(null);
      rq.onblocked = () => res(null);
    } catch (e) { res(null); }
  });
}
function dbGet(key) {
  return new Promise((res) => {
    try { const rq = db.transaction('kv').objectStore('kv').get(key); rq.onsuccess = () => res(rq.result ?? null); rq.onerror = () => res(null); } catch (e) { res(null); }
  });
}
async function load() {
  db = await openDB();
  let raw = db ? await dbGet('state') : null;
  if (!raw) { try { raw = localStorage.getItem(KEY); } catch (e) { /* sem armazenamento */ } }
  try { if (raw) return migrate(JSON.parse(raw)); } catch (e) { /* dados corrompidos */ }
  return seed();
}
let saveTimer;
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 400); }
function flush() {
  clearTimeout(saveTimer);
  if (!state) return;
  const json = JSON.stringify(state);
  const toLocal = () => { try { localStorage.setItem(KEY, json); } catch (e) { warnFull(); } };
  if (!db) { toLocal(); return; }
  try {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(json, 'state');
    tx.oncomplete = () => { try { localStorage.removeItem(KEY); } catch (e) { /* ok */ } };
    tx.onerror = toLocal;
  } catch (e) { toLocal(); }
}
let warned = false;
function warnFull() { if (warned) return; warned = true; toast('O navegador não deixou salvar tudo. Exporte um backup em Dados e backup.'); }
window.addEventListener('beforeunload', flush);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
const snapshot = () => JSON.stringify(state);
const restore = (snap) => { state = JSON.parse(snap); flush(); render(); };

const findPerson = (id) => state.people.find((p) => p.id === id);
const findSector = (id) => state.sectors.find((s) => s.id === id);
const findFront = (sec, id) => sec?.fronts.find((f) => f.id === id);
const findTask = (id) => state.tasks.find((t) => t.id === id);
// Páginas podem ter subpáginas (page.children). Devolve a página, a pasta, a lista onde ela está e os ancestrais.
function findPage(id) {
  const walk = (list, folder, parent, path) => {
    for (const p of list) {
      if (p.id === id) return { page: p, folder, parent, list, path };
      if (p.children?.length) { const r = walk(p.children, folder, p, [...path, p]); if (r) return r; }
    }
    return null;
  };
  for (const f of state.folders) { const r = walk(f.pages, f, null, []); if (r) return r; }
  return {};
}
const countPages = (list) => list.reduce((a, p) => a + 1 + countPages(p.children || []), 0);
function eachPage(list, fn, path = []) { list.forEach((p) => { fn(p, path); if (p.children?.length) eachPage(p.children, fn, [...path, p]); }); }
const newPage = (title = '') => ({ id: uid(), icon: '📄', title, html: '', updated: now(), children: [], open: false });
const me = () => findPerson(state.me);

const isLate = (t) => t.status !== 'done' && !!t.due && (dayDiff(t.due) < 0 || (dayDiff(t.due) === 0 && !!t.time && t.time < nowHHMM()));
const isToday = (t) => t.status !== 'done' && !!t.due && dayDiff(t.due) === 0 && !isLate(t);
function stats(list) {
  const c = { todo: 0, doing: 0, review: 0, done: 0 };
  list.forEach((t) => { c[t.status] = (c[t.status] || 0) + 1; });
  const total = list.length;
  return { ...c, total, open: total - c.done, late: list.filter(isLate).length, today: list.filter(isToday).length, pct: total ? Math.round((c.done / total) * 100) : 0 };
}

function logAct(a) {
  state.activity.unshift({ id: uid(), ts: now(), actor: me()?.name || 'Alguém', ...a });
  state.activity = state.activity.slice(0, 300);
}

/* ───────── Rotas ───────── */
let current = location.hash;
function route() {
  const p = current.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  switch (p[0]) {
    case 'minhas': return { type: 'mine' };
    case 'demandas': return { type: 'all' };
    case 'atividade': return { type: 'activity' };
    case 'equipe': return { type: 'team' };
    case 'setor': { const s = findSector(p[1]); if (s) return { type: 'sector', id: s.id, front: findFront(s, p[2]) ? p[2] : '' }; break; }
    case 'pessoa': if (findPerson(p[1])) return { type: 'person', id: p[1], tab: ['demandas', 'reunioes', 'anotacoes'].includes(p[2]) ? p[2] : 'demandas' }; break;
    case 'pagina': if (findPage(p[1]).page) return { type: 'doc', kind: 'page', id: p[1] }; break;
    case 'nota': if (findPerson(p[1])?.notes.some((n) => n.id === p[2])) return { type: 'doc', kind: 'note', personId: p[1], id: p[2] }; break;
    default:
  }
  return { type: 'home' };
}
function go(hash) {
  const changed = hash !== current;
  current = hash;
  if (changed) { try { history.pushState(null, '', hash); } catch (e) { /* frame sem histórico */ } }
  render();
  if (changed) $('#main').scrollTop = 0;
}
window.addEventListener('popstate', () => { current = location.hash; render(); });
window.addEventListener('hashchange', () => { if (location.hash !== current) { current = location.hash; render(); } });

const ui = { view: 'lista', who: '', sector: '', doneOpen: false };

/* ───────── Peças visuais ───────── */
const avatar = (p, size = '') => (p
  ? `<span class="avatar ${size}" style="--av:${p.color}" title="${esc(p.name)}" aria-hidden="true">${esc((p.name.trim()[0] || '?').toUpperCase())}</span>`
  : `<span class="avatar none ${size}" title="Sem responsável" aria-hidden="true">?</span>`);
const sectorChip = (sec, front) => (sec ? `<span class="chip sector" style="--c:${sec.color}">${esc(front ? `${sec.name} / ${front.name}` : sec.name)}</span>` : '<span class="chip">Sem setor</span>');
function dueChip(t) {
  if (!t.due) return '';
  const late = isLate(t);
  const cls = late ? ' late' : t.status !== 'done' && dayDiff(t.due) === 0 ? ' today' : '';
  const label = `${late ? `Atrasada, ${dayLabel(t.due).toLowerCase()}` : dayLabel(t.due)}${t.time ? `, até ${fmtTime(t.time)}` : ''}`;
  return `<span class="chip due${cls}" title="Prazo">${icon('clock')}${label}</span>`;
}
const prioChip = (t) => (t.priority ? `<span class="chip prio-${t.priority}">${PRIO[t.priority]}</span>` : '');
function taskChips(t, ctx = {}) {
  const sec = findSector(t.sectorId);
  return [
    ctx.hideSector ? '' : sectorChip(sec, ctx.showFront ? findFront(sec, t.frontId) : null),
    ctx.hideSector && !ctx.hideFront && t.frontId ? `<span class="chip">${esc(findFront(sec, t.frontId)?.name || '')}</span>` : '',
    prioChip(t), dueChip(t),
    ctx.hidePerson || !t.assignee ? '' : avatar(findPerson(t.assignee)),
  ].join('');
}
const statusSelect = (t) => `<select class="pill-select" data-status="${t.id}" aria-label="Status de ${esc(t.title)}" style="color:${t.status === 'todo' ? 'var(--tinta-2)' : ST[t.status].color}">${STATUS.map(([k, l]) => `<option value="${k}"${k === t.status ? ' selected' : ''}>${l}</option>`).join('')}</select>`;

function taskRow(t, ctx) {
  return `<div class="row${t.status === 'done' ? ' done' : ''}" data-task="${t.id}">
    <button class="check" data-act="toggle-done" data-id="${t.id}" aria-pressed="${t.status === 'done'}" aria-label="${t.status === 'done' ? 'Reabrir' : 'Concluir'}: ${esc(t.title)}">${icon('check')}</button>
    <button class="title" data-act="open-task" data-id="${t.id}">${esc(t.title)}</button>
    <div class="meta">${taskChips(t, ctx)}${statusSelect(t)}</div>
  </div>`;
}
const sortTasks = (a, b) => `${a.due || '9999'}${a.time || '99'}`.localeCompare(`${b.due || '9999'}${b.time || '99'}`) || (({ alta: 0, media: 1, baixa: 2 }[a.priority] ?? 3) - ({ alta: 0, media: 1, baixa: 2 }[b.priority] ?? 3)) || a.created - b.created;

function taskList(list, ctx = {}) {
  if (!list.length) return emptyTasks(ctx);
  const order = ['doing', 'review', 'todo', 'done'];
  return order.map((st) => {
    const items = list.filter((t) => t.status === st).sort(st === 'done' ? (a, b) => (b.doneAt || 0) - (a.doneAt || 0) : sortTasks);
    if (!items.length) return '';
    const collapsible = st === 'done';
    const open = !collapsible || ui.doneOpen;
    return `<section class="group${open ? ' open' : ''}">
      <${collapsible ? 'button type="button" data-act="toggle-done-group" aria-expanded="' + open + '"' : 'div'} class="group-head">${collapsible ? `<span class="chev">${icon('chev')}</span>` : ''}<span class="st-dot" style="--c:${ST[st].color}"></span>${ST[st].label}<span class="n">${items.length}</span></${collapsible ? 'button' : 'div'}>
      ${open ? `<div class="rows">${items.map((t) => taskRow(t, ctx)).join('')}</div>` : ''}
    </section>`;
  }).join('');
}
function taskBoard(list, ctx = {}) {
  return `<div class="board">${STATUS.map(([st, label, color]) => {
    const items = list.filter((t) => t.status === st).sort(st === 'done' ? (a, b) => (b.doneAt || 0) - (a.doneAt || 0) : sortTasks);
    return `<div class="col" data-col="${st}" aria-label="${label}">
      <div class="col-head"><span class="st-dot" style="--c:${color}"></span>${label}<span class="n">${items.length}</span></div>
      ${items.map((t) => `<button class="card${st === 'done' ? ' done' : ''}" draggable="true" data-act="open-task" data-id="${t.id}" data-drag="${t.id}">
        <div class="t">${esc(t.title)}</div><div class="meta">${taskChips(t, ctx)}</div></button>`).join('')}
    </div>`;
  }).join('')}</div>`;
}
const emptyTasks = (ctx) => `<div class="empty"><h3>${ctx.emptyTitle || 'Nenhuma demanda por aqui'}</h3><p>${ctx.emptyText || 'Escreva a primeira demanda na caixa acima e aperte Enter.'}</p></div>`;
const tasksView = (list, ctx) => (ui.view === 'quadro' ? taskBoard(list, ctx) : taskList(list, ctx));

const viewToggle = () => `<div class="seg" role="group" aria-label="Modo de visualização">
  <button class="${ui.view === 'lista' ? 'on' : ''}" data-act="set-view" data-v="lista" aria-pressed="${ui.view === 'lista'}">${icon('list')}Lista</button>
  <button class="${ui.view === 'quadro' ? 'on' : ''}" data-act="set-view" data-v="quadro" aria-pressed="${ui.view === 'quadro'}">${icon('board')}Quadro</button></div>`;
const whoFilter = () => `<select class="input" data-filter="who" aria-label="Filtrar por responsável">
  <option value="">Todos os responsáveis</option><option value="none"${ui.who === 'none' ? ' selected' : ''}>Sem responsável</option>
  ${state.people.map((p) => `<option value="${p.id}"${ui.who === p.id ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`;
const applyWho = (list) => (ui.who === 'none' ? list.filter((t) => !t.assignee) : ui.who ? list.filter((t) => t.assignee === ui.who) : list);

function captureBar(ctx = {}) {
  return `<form class="capture" data-form="capture" data-sector="${ctx.sector || ''}" data-front="${ctx.front || ''}" data-person="${ctx.person || ''}">
    <div class="capture-row">${icon('plus')}<input name="q" placeholder="${esc(ctx.placeholder || 'Nova demanda')}" aria-label="Nova demanda" autocomplete="off"><button class="btn primary small">Adicionar</button></div>
    <div class="capture-hint" data-hint>Atalhos: <code>@pessoa</code> <code>#setor</code> <code>dia 21</code> <code>15h</code> <code>!alta</code></div>
  </form>`;
}

/* ───────── Captura rápida: lê @pessoa #setor dia 21 15h !alta ───────── */
function parseCapture(raw, ctx = {}) {
  let s = ` ${raw} `;
  const out = { sectorId: ctx.sector || null, frontId: ctx.front || null, assignee: ctx.person || null, due: '', time: '', priority: '' };
  s = s.replace(/\s@([\p{L}\d_-]+)/gu, (m, w) => {
    const p = state.people.find((x) => slug(x.name).startsWith(slug(w)));
    if (!p) return m;
    out.assignee = p.id; return ' ';
  });
  s = s.replace(/\s#([\p{L}\d_-]+)/gu, (m, w) => {
    const k = slug(w);
    if (!k) return m;
    const sec = state.sectors.find((x) => slug(x.name).startsWith(k));
    if (sec) { out.sectorId = sec.id; out.frontId = null; return ' '; }
    for (const x of state.sectors) {
      const f = x.fronts.find((y) => slug(y.name).startsWith(k));
      if (f) { out.sectorId = x.id; out.frontId = f.id; return ' '; }
    }
    return m;
  });
  s = s.replace(/\s!(alta|urgente|m[eé]dia|baixa)(?=\s)/giu, (m, w) => { const f = fold(w); out.priority = f === 'urgente' ? 'alta' : f; return ' '; });
  s = s.replace(/\s(hoje|amanh[ãa])(?=\s)/giu, (m, w) => { out.due = fold(w) === 'hoje' ? todayISO() : addDaysISO(1); return ' '; });
  s = s.replace(/\sdia\s+(\d{1,2})(?=\s)/giu, (m, d) => { const iso = resolveDay(d); if (!iso) return m; out.due = iso; return ' '; });
  s = s.replace(/\s(?:at[ée]\s+(?:[àa]s\s+)?|[àa]s\s+)?(\d{1,2})(?:h(\d{2})?|:(\d{2}))(?=\s)/giu, (m, h, m1, m2) => {
    const mi = m1 || m2 || '00';
    if (+h > 23 || +mi > 59) return m;
    out.time = `${pad(+h)}:${mi}`; return ' ';
  });
  if (out.time && !out.due) out.due = todayISO();
  out.title = s.replace(/\s+/g, ' ').trim();
  return out;
}
function capturePreview(p) {
  const sec = findSector(p.sectorId);
  const chips = [
    p.sectorId ? sectorChip(sec, findFront(sec, p.frontId)) : '',
    p.assignee ? `<span class="chip person">${avatar(findPerson(p.assignee))}${esc(findPerson(p.assignee).name)}</span>` : '',
    p.priority ? `<span class="chip prio-${p.priority}">${PRIO[p.priority]}</span>` : '',
    p.due ? `<span class="chip due">${icon('clock')}${dayLabel(p.due)}${p.time ? `, até ${fmtTime(p.time)}` : ''}</span>` : '',
  ].join('');
  return chips ? `Vai ficar assim: ${chips}` : 'Atalhos: <code>@pessoa</code> <code>#setor</code> <code>dia 21</code> <code>15h</code> <code>!alta</code>';
}

/* ───────── Render ───────── */
function render() {
  const r = route();
  renderSidebar(r);
  const main = $('#main');
  const views = { home: viewHome, all: viewAll, activity: viewActivity, team: viewTeam, sector: viewSector, person: viewPerson, mine: viewMine, doc: viewDoc };
  main.innerHTML = views[r.type](r);
  if (r.type === 'doc') setupEditor(r);
  if (r.type === 'activity') { state.lastSeen = now(); save(); renderSidebar(r); }
  document.title = `${titleFor(r)} | Gloow Base`;
  closeSidebar();
}
function titleFor(r) {
  switch (r.type) {
    case 'home': return 'Visão geral';
    case 'all': return 'Todas as demandas';
    case 'activity': return 'Atividade';
    case 'team': return 'Equipe';
    case 'mine': return 'Minhas demandas';
    case 'sector': return findSector(r.id).name;
    case 'person': return findPerson(r.id).name;
    default: return r.kind === 'page' ? findPage(r.id).page.title || 'Sem título' : findPerson(r.personId).notes.find((n) => n.id === r.id).title || 'Anotação';
  }
}

function renderSidebar(r = route()) {
  const act = (cond) => (cond ? ' active" aria-current="page' : '');
  const unread = state.activity.filter((a) => a.ts > (state.lastSeen || 0)).length;
  const m = me();
  const mineActive = r.type === 'mine' || (r.type === 'person' && r.id === state.me);
  const sectors = state.sectors.map((s) => {
    const open = state.tasks.filter((t) => t.sectorId === s.id && t.status !== 'done').length;
    const active = r.type === 'sector' && r.id === s.id;
    return `<a class="nav-item${act(active && !r.front)}" href="#/setor/${s.id}"><span class="dot" style="--c:${s.color}"></span><span class="grow">${esc(s.name)}</span>${open ? `<span class="count">${open}</span>` : ''}</a>
      ${active ? s.fronts.map((f) => `<a class="nav-item sub${act(r.front === f.id)}" href="#/setor/${s.id}/${f.id}"><span class="grow">${esc(f.name)}</span></a>`).join('') : ''}`;
  }).join('');
  const activePath = new Set(r.kind === 'page' ? (findPage(r.id).path || []).map((p) => p.id) : []);
  const LIMIT = 150;
  const pageTree = (list, d) => list.slice(0, LIMIT).map((p) => {
    const kids = p.children?.length || 0;
    const open = kids && (p.open || activePath.has(p.id));
    return `<a class="nav-item sub pg${act(r.kind === 'page' && r.id === p.id)}" href="#/pagina/${p.id}" style="--d:${d}">
      ${kids ? `<span class="tw${open ? ' open' : ''}" role="button" tabindex="0" data-act="toggle-page" data-id="${p.id}" aria-label="${open ? 'Recolher' : 'Mostrar'} subpáginas de ${esc(p.title || 'Sem título')}" aria-expanded="${!!open}">${icon('chev')}</span>` : '<span class="tw none"></span>'}
      <span class="emoji">${p.icon}</span><span class="grow">${esc(p.title || 'Sem título')}</span></a>
      ${open ? pageTree(p.children, d + 1) : ''}`;
  }).join('') + (list.length > LIMIT ? `<div class="folder-empty" style="--d:${d}">e mais ${list.length - LIMIT} páginas (use a busca)</div>` : '');
  const folders = state.folders.map((f) => `
    <div class="folder${f.open ? ' open' : ''}">
      <div class="nav-item folder-row" role="button" tabindex="0" data-act="toggle-folder" data-id="${f.id}" aria-expanded="${f.open}">
        <span class="chev">${icon('chev')}</span><span class="grow">${esc(f.name)}</span>
        <span class="row-actions">
          <button class="icon-btn sm" data-act="add-page" data-id="${f.id}" aria-label="Nova página em ${esc(f.name)}">${icon('plus')}</button>
          <button class="icon-btn sm" data-act="edit-folder" data-id="${f.id}" aria-label="Editar pasta ${esc(f.name)}">${icon('more')}</button>
        </span>
      </div>
      ${f.open ? (f.pages.length ? pageTree(f.pages, 0) : '<div class="folder-empty">Nenhuma página ainda</div>') : ''}
    </div>`).join('');

  $('#sidebar').innerHTML = `
    <div class="brand"><img src="assets/logo.png" alt=""><span>Gloow Base</span></div>
    <button class="search-btn" data-act="search">${icon('search')}<span>Buscar</span><kbd>Ctrl K</kbd></button>
    <a class="nav-item${act(r.type === 'home')}" href="#/">${icon('grid')}<span class="grow">Visão geral</span></a>
    <a class="nav-item${act(mineActive)}" href="#/minhas">${icon('user')}<span class="grow">Minhas demandas</span></a>
    <a class="nav-item${act(r.type === 'all')}" href="#/demandas">${icon('list')}<span class="grow">Todas as demandas</span></a>
    <a class="nav-item${act(r.type === 'activity')}" href="#/atividade">${icon('bell')}<span class="grow">Atividade</span>${unread ? `<span class="badge" aria-label="${unread} novas">${unread > 99 ? '99+' : unread}</span>` : ''}</a>
    <a class="nav-item${act(r.type === 'team' || (r.type === 'person' && r.id !== state.me))}" href="#/equipe">${icon('team')}<span class="grow">Equipe</span></a>
    <div class="side-section">
      <div class="side-head"><span>Setores</span><button class="icon-btn sm" data-act="add-sector" aria-label="Novo setor">${icon('plus')}</button></div>
      ${sectors}
    </div>
    <div class="side-section">
      <div class="side-head"><span>Páginas</span><span><button class="icon-btn sm" data-act="import-notion" aria-label="Importar do Notion" title="Importar do Notion">${icon('upload')}</button><button class="icon-btn sm" data-act="add-folder" aria-label="Nova pasta" title="Nova pasta">${icon('plus')}</button></span></div>
      ${folders}
    </div>
    <div class="side-foot">
      <button class="me-chip" data-act="choose-me">${avatar(m, 'md')}<span class="grow">${m ? esc(m.name) : 'Quem é você?'}<span class="sub">${m ? 'Trocar pessoa' : 'Escolha seu perfil'}</span></span></button>
      <button class="icon-btn" data-act="settings" aria-label="Dados e backup" title="Dados e backup">${icon('db')}</button>
    </div>`;
}

/* Visão geral */
function viewHome() {
  const d = new Date();
  const all = stats(state.tasks);
  const attention = state.tasks.filter((t) => isLate(t) || isToday(t)).sort(sortTasks).slice(0, 8);
  const hasExample = state.tasks.some((t) => t.example);
  return `<div class="page">
    <div class="head"><div class="grow"><h1 class="h1">Visão geral</h1><p class="sub-line">${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES_LONGOS[d.getMonth()]}</p></div></div>
    ${captureBar({ placeholder: 'Nova demanda para a empresa' })}
    <div class="kpis">
      <div class="kpi"><div class="kpi-num">${all.done}<small> de ${all.total}</small></div><div class="kpi-label">demandas concluídas</div><div class="bar" role="progressbar" aria-valuenow="${all.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso geral"><i style="width:${all.pct}%"></i></div></div>
      <div class="kpi"><div class="kpi-num">${all.doing + all.review}</div><div class="kpi-label">em andamento ou revisão</div></div>
      <div class="kpi${all.late ? ' alert' : ''}"><div class="kpi-num">${all.late}</div><div class="kpi-label">${all.late === 1 ? 'atrasada' : 'atrasadas'}</div></div>
      <div class="kpi accent"><div class="kpi-num">${all.today}</div><div class="kpi-label">para hoje</div></div>
    </div>
    <section class="section">
      <h2 class="h2">Progresso por setor</h2>
      <div class="legend">${['done', 'review', 'doing', 'todo'].map((k) => `<span><i style="--c:${ST[k].color}"></i>${ST[k].label}</span>`).join('')}</div>
      <div class="sector-rows">${state.sectors.map((s) => {
        const st = stats(state.tasks.filter((t) => t.sectorId === s.id));
        const seg = (k) => (st.total && st[k] ? `<i style="--c:${ST[k].color};flex-basis:${(st[k] / st.total) * 100}%" title="${ST[k].label}: ${st[k]}"></i>` : '');
        return `<a class="sector-row" href="#/setor/${s.id}">
          <span class="name"><span class="dot" style="--c:${s.color}"></span><span>${esc(s.name)}</span></span>
          <span class="stack" role="img" aria-label="${esc(s.name)}: ${st.done} feitas, ${st.review} em revisão, ${st.doing} fazendo, ${st.todo} a fazer">${seg('done')}${seg('review')}${seg('doing')}${seg('todo')}</span>
          <span class="frac">${st.done} de ${st.total}</span><span class="pct">${st.pct}%</span></a>`;
      }).join('')}</div>
    </section>
    <div class="two-col">
      <section class="section">
        <h2 class="h2">Precisam de atenção <a href="#/demandas">Ver todas</a></h2>
        ${attention.length ? `<div class="mini-list">${attention.map((t) => `<button class="mini" data-act="open-task" data-id="${t.id}">${t.assignee ? avatar(findPerson(t.assignee)) : ''}<span class="grow"><span class="t">${esc(t.title)}</span><span class="s">${esc(findSector(t.sectorId)?.name || 'Sem setor')}</span></span>${dueChip(t)}</button>`).join('')}</div>`
          : '<div class="empty"><h3>Nada atrasado</h3><p>Nenhuma demanda vencida ou para hoje.</p></div>'}
      </section>
      <section class="section">
        <h2 class="h2">Atividade recente <a href="#/atividade">Ver tudo</a></h2>
        ${feed(state.activity.slice(0, 6))}
      </section>
    </div>
    ${hasExample ? '<p class="example-note">As demandas mostradas são exemplos. <button data-act="clear-examples">Remover exemplos</button></p>' : ''}
  </div>`;
}

function feed(items) {
  if (!items.length) return '<div class="empty"><h3>Sem atividade ainda</h3><p>Conclusões e conquistas da equipe aparecem aqui.</p></div>';
  const seen = state.lastSeen || 0;
  return `<ul class="feed">${items.map((a) => {
    const sec = findSector(a.sector);
    const text = {
      done: `<b>${esc(a.actor)}</b> concluiu <b>${esc(a.task)}</b>`,
      created: `<b>${esc(a.actor)}</b> criou <b>${esc(a.task)}</b>`,
      status: `<b>${esc(a.task)}</b> foi para ${esc(a.extra)}`,
      reopen: `<b>${esc(a.actor)}</b> reabriu <b>${esc(a.task)}</b>`,
      milestone: `<b>${esc(a.extra)}</b> 🎉`,
      person: `<b>${esc(a.actor)}</b> entrou na equipe`,
    }[a.kind] || esc(a.extra);
    const ic = { done: 'check', milestone: 'star', created: 'plus', status: 'arrow', reopen: 'undo', person: 'user' }[a.kind] || 'bolt';
    return `<li class="${a.kind}${a.ts > seen ? ' unread' : ''}"><span class="ico">${icon(ic)}</span><div class="txt">${text}<div class="when">${relTime(a.ts)}${sec ? `, em ${esc(sec.name)}` : ''}</div></div></li>`;
  }).join('')}</ul>`;
}

/* Todas as demandas */
function viewAll() {
  let list = state.tasks;
  if (ui.sector) list = list.filter((t) => (ui.sector === 'none' ? !t.sectorId : t.sectorId === ui.sector));
  list = applyWho(list);
  const s = stats(list);
  return `<div class="page">
    <div class="head"><div class="grow"><h1 class="h1">Todas as demandas</h1><p class="sub-line">${plural(s.open, 'aberta', 'abertas')}, ${plural(s.late, 'atrasada', 'atrasadas')} e ${s.pct}% concluído.</p></div></div>
    ${captureBar({ placeholder: 'Nova demanda (use #setor para escolher onde fica)' })}
    <div class="toolbar-row">
      <select class="input" data-filter="sector" aria-label="Filtrar por setor"><option value="">Todos os setores</option>${state.sectors.map((x) => `<option value="${x.id}"${ui.sector === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="none"${ui.sector === 'none' ? ' selected' : ''}>Sem setor</option></select>
      ${whoFilter()}<span class="spacer"></span>${viewToggle()}
    </div>
    ${tasksView(list, { showFront: true })}
  </div>`;
}

/* Setor */
function viewSector(r) {
  const sec = findSector(r.id);
  const all = state.tasks.filter((t) => t.sectorId === sec.id);
  let list = r.front ? all.filter((t) => t.frontId === r.front) : all;
  list = applyWho(list);
  const s = stats(r.front ? all.filter((t) => t.frontId === r.front) : all);
  const front = findFront(sec, r.front);
  return `<div class="page">
    <div class="head">
      <div class="grow"><h1 class="h1"><span class="dot" style="--c:${sec.color}"></span>${esc(sec.name)}${front ? `<span style="color:var(--tinta-3);font-weight:500">/ ${esc(front.name)}</span>` : ''}</h1>
      <p class="sub-line">${plural(s.open, 'demanda aberta', 'demandas abertas')}${s.late ? `, ${plural(s.late, 'atrasada', 'atrasadas')}` : ''}. ${s.done} de ${s.total} concluídas (${s.pct}%).</p></div>
      <button class="btn ghost small" data-act="edit-sector" data-id="${sec.id}">${icon('edit')}Editar setor</button>
    </div>
    <nav class="tabs" aria-label="Frentes de ${esc(sec.name)}">
      <a class="tab${!r.front ? ' active' : ''}" href="#/setor/${sec.id}"${!r.front ? ' aria-current="page"' : ''}>Todas<span class="n">${all.filter((t) => t.status !== 'done').length}</span></a>
      ${sec.fronts.map((f) => { const n = all.filter((t) => t.frontId === f.id && t.status !== 'done').length; return `<a class="tab${r.front === f.id ? ' active' : ''}" href="#/setor/${sec.id}/${f.id}"${r.front === f.id ? ' aria-current="page"' : ''}>${esc(f.name)}<span class="n">${n}</span></a>`; }).join('')}
      <button class="tab add" data-act="add-front" data-id="${sec.id}">${icon('plus')}Frente</button>
    </nav>
    ${captureBar({ sector: sec.id, front: r.front, placeholder: `Nova demanda em ${front ? front.name : sec.name}` })}
    <div class="toolbar-row">${whoFilter()}<span class="spacer"></span>${viewToggle()}</div>
    ${tasksView(list, { hideSector: true, hideFront: !!r.front })}
  </div>`;
}

/* Atividade */
function viewActivity() {
  return `<div class="page narrow">
    <div class="head"><div class="grow"><h1 class="h1">Atividade</h1><p class="sub-line">Conclusões, mudanças de status e conquistas dos setores.</p></div></div>
    ${feed(state.activity.slice(0, 120))}
  </div>`;
}

/* Equipe */
function viewTeam() {
  return `<div class="page">
    <div class="head"><div class="grow"><h1 class="h1">Equipe</h1><p class="sub-line">Carga de demandas de cada pessoa.</p></div><button class="btn primary" data-act="add-person">${icon('plus')}Adicionar pessoa</button></div>
    ${state.people.length ? `<div class="member team-head"><span>Pessoa</span><span>Abertas</span><span>Fazendo</span><span>Atrasadas</span><span class="bar-cell">Concluídas</span></div>
    <div class="team">${state.people.map((p) => {
      const s = stats(state.tasks.filter((t) => t.assignee === p.id));
      return `<a class="member" href="#/pessoa/${p.id}"><span class="who">${avatar(p, 'md')}${esc(p.name)}${p.id === state.me ? ' <span class="chip">Você</span>' : ''}</span>
        <span class="num">${s.open}</span><span class="num">${s.doing + s.review}</span><span class="num${s.late ? ' alert' : ''}">${s.late}</span>
        <span class="bar-cell"><span class="bar"><i style="width:${s.pct}%"></i></span><span style="font-size:12px;color:var(--tinta-3)">${s.done} de ${s.total}</span></span></a>`;
    }).join('')}</div>` : `<div class="empty"><h3>Ninguém na equipe ainda</h3><p>Cada pessoa cria o próprio perfil para receber demandas e acompanhar o que entregou.</p><button class="btn primary" data-act="add-person">${icon('plus')}Criar meu perfil</button></div>`}
  </div>`;
}

/* Minhas demandas */
function viewMine() {
  if (me()) { setTimeout(() => go(`#/pessoa/${state.me}`)); return '<div class="page"></div>'; }
  return `<div class="page narrow">
    <div class="head"><div class="grow"><h1 class="h1">Minhas demandas</h1><p class="sub-line">Escolha quem é você para ver as demandas que estão com você.</p></div></div>
    ${state.people.length ? `<div class="mini-list">${state.people.map((p) => `<button class="mini" data-act="set-me" data-id="${p.id}">${avatar(p, 'md')}<span class="grow"><span class="t">${esc(p.name)}</span></span>${icon('arrow')}</button>`).join('')}</div>
      <p style="margin-top:16px"><button class="btn ghost" data-act="add-person">${icon('plus')}Não estou na lista</button></p>`
    : `<div class="empty"><h3>Crie seu perfil</h3><p>Com o perfil, você recebe demandas e acompanha o que já entregou.</p><button class="btn primary" data-act="add-person">${icon('plus')}Criar meu perfil</button></div>`}
  </div>`;
}

/* Perfil */
function viewPerson(r) {
  const p = findPerson(r.id);
  const mine = state.tasks.filter((t) => t.assignee === p.id);
  const s = stats(mine);
  const upcoming = p.meetings.filter((m) => !m.done).length;
  const tabs = [['demandas', 'Demandas', s.open], ['reunioes', 'Reuniões', upcoming], ['anotacoes', 'Anotações', p.notes.length]];
  const body = r.tab === 'reunioes' ? panelMeetings(p) : r.tab === 'anotacoes' ? panelNotes(p) : `
    ${captureBar({ person: p.id, placeholder: `Nova demanda para ${p.name} (use #setor)` })}
    <div class="toolbar-row"><span class="spacer"></span>${viewToggle()}</div>
    ${tasksView(mine, { hidePerson: true, showFront: true, emptyTitle: 'Nenhuma demanda com essa pessoa', emptyText: 'Adicione acima ou atribua uma demanda existente pelo painel da demanda.' })}`;
  return `<div class="page">
    <div class="head">
      ${avatar(p, 'lg')}
      <div class="grow"><h1 class="h1">${esc(p.name)}${p.id === state.me ? ' <span class="chip">Você</span>' : ''}</h1><p class="sub-line">${s.open ? plural(s.open, 'demanda aberta', 'demandas abertas') : 'Nenhuma demanda aberta'}${s.late ? `, ${plural(s.late, 'atrasada', 'atrasadas')}` : ''}.</p></div>
      <button class="btn ghost small" data-act="edit-person" data-id="${p.id}">${icon('edit')}Editar perfil</button>
    </div>
    <div class="kpis">
      <div class="kpi"><div class="kpi-num">${s.done}<small> de ${s.total}</small></div><div class="kpi-label">demandas concluídas</div><div class="bar"><i style="width:${s.pct}%"></i></div></div>
      <div class="kpi"><div class="kpi-num">${s.doing + s.review}</div><div class="kpi-label">em andamento</div></div>
      <div class="kpi${s.late ? ' alert' : ''}"><div class="kpi-num">${s.late}</div><div class="kpi-label">${s.late === 1 ? 'atrasada' : 'atrasadas'}</div></div>
      <div class="kpi"><div class="kpi-num">${p.meetings.filter((m) => m.done).length}</div><div class="kpi-label">reuniões realizadas</div></div>
    </div>
    <nav class="tabs" aria-label="Seções do perfil" style="margin-top:26px">
      ${tabs.map(([k, label, n]) => `<a class="tab${r.tab === k ? ' active' : ''}" href="#/pessoa/${p.id}/${k}"${r.tab === k ? ' aria-current="page"' : ''}>${label}${n ? `<span class="n">${n}</span>` : ''}</a>`).join('')}
    </nav>
    ${body}
  </div>`;
}

function panelMeetings(p) {
  const up = p.meetings.filter((m) => !m.done).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const held = p.meetings.filter((m) => m.done).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  const card = (m) => `<article class="meet${m.done ? ' done' : ''}">
      <div class="meet-date" aria-hidden="true"><b>${dayNum(m.date)}</b><span>${DIAS_CURTOS[new Date(`${m.date}T12:00`).getDay()]}</span></div>
      <div class="meet-body"><h4>${esc(m.title)}</h4><div class="meet-when">${dayLabel(m.date)}${m.time ? `, às ${fmtTime(m.time)}` : ''}${m.with ? `, com ${esc(m.with)}` : ''}</div>${m.agenda ? `<p class="meet-agenda">${esc(m.agenda)}</p>` : ''}</div>
      <div class="actions">
        ${m.done ? `<span class="badge-done">Realizada</span><button class="btn ghost small" data-act="toggle-meet" data-p="${p.id}" data-id="${m.id}">Reabrir</button>`
          : `<button class="btn ghost small" data-act="toggle-meet" data-p="${p.id}" data-id="${m.id}">${icon('check')}Marcar como realizada</button>`}
        <button class="icon-btn sm" data-act="edit-meet" data-p="${p.id}" data-id="${m.id}" aria-label="Editar reunião">${icon('edit')}</button>
        <button class="icon-btn sm" data-act="del-meet" data-p="${p.id}" data-id="${m.id}" aria-label="Apagar reunião">${icon('trash')}</button>
      </div></article>`;
  return `<div class="toolbar-row"><span class="spacer"></span><button class="btn primary" data-act="add-meet" data-p="${p.id}">${icon('calendar')}Agendar reunião</button></div>
    ${!p.meetings.length ? '<div class="empty"><h3>Nenhuma reunião agendada</h3><p>Agende com dia, hora e pauta. Depois marque como realizada.</p></div>' : ''}
    ${up.length ? `<h3 class="sub-title">Próximas</h3>${up.map(card).join('')}` : ''}
    ${held.length ? `<h3 class="sub-title">Realizadas</h3>${held.map(card).join('')}` : ''}`;
}

function panelNotes(p) {
  const notes = [...p.notes].sort((a, b) => (b.pinned - a.pinned) || b.updated - a.updated);
  return `<button class="quick-note" data-act="add-note" data-p="${p.id}">${icon('note')}Escreva uma anotação</button>
    ${notes.length ? `<div class="notes-grid">${notes.map((n) => `<a class="note-card" href="#/nota/${p.id}/${n.id}" style="--note:${n.color}">
        ${n.pinned ? `<span class="pin" title="Fixada">${icon('pin')}</span>` : ''}${n.title ? `<h4>${esc(n.title)}</h4>` : ''}
        <p>${esc(plainText(n.html).slice(0, 320)) || '<span style="color:var(--tinta-3)">Anotação vazia</span>'}</p><div class="when">${relTime(n.updated)}</div></a>`).join('')}</div>`
      : '<div class="empty"><h3>Nenhuma anotação ainda</h3><p>Guarde ideias, links e lembretes rápidos. Cada anotação pode ter uma cor.</p></div>'}`;
}

/* Página e anotação */
function docFor(r) {
  if (r.kind === 'page') { const { page, folder } = findPage(r.id); return { doc: page, folder }; }
  const person = findPerson(r.personId);
  return { doc: person.notes.find((n) => n.id === r.id), person };
}
function viewDoc(r) {
  const { doc, folder, person } = docFor(r);
  const isNote = r.kind === 'note';
  const crumbs = isNote
    ? `<a class="back-btn" href="#/pessoa/${person.id}/anotacoes" aria-label="Voltar para as anotações de ${esc(person.name)}" title="Voltar">${icon('back')}</a><a href="#/pessoa/${person.id}">${esc(person.name)}</a><span>/</span><a href="#/pessoa/${person.id}/anotacoes">Anotações</a>`
    : [`<span>${esc(folder.name)}</span>`, ...findPage(r.id).path.map((p) => `<a href="#/pagina/${p.id}">${esc(p.title || 'Sem título')}</a>`)].join('<span>/</span>');
  const kids = isNote ? [] : (doc.children || []);
  const tools = [['bold', '<b>B</b>', 'Negrito (Ctrl B)'], ['italic', '<i>I</i>', 'Itálico (Ctrl I)'], ['strikeThrough', '<s>S</s>', 'Riscado'], 'sep',
    ['h2', 'Título', 'Título'], ['h3', 'Subtítulo', 'Subtítulo'], ['p', 'Texto', 'Texto normal'], 'sep',
    ['ul', '• Lista', 'Lista'], ['ol', '1. Lista', 'Lista numerada'], ['check', '☑ Checklist', 'Checklist'], ['quote', '❝ Citação', 'Citação']];
  return `<div class="page narrow">
    <nav class="crumbs" aria-label="Você está em">${crumbs}</nav>
    ${isNote ? '' : `<button class="doc-icon" data-act="pick-icon" aria-label="Trocar ícone da página">${doc.icon}</button>`}
    <h1 class="doc-title" contenteditable="plaintext-only" spellcheck="false" data-placeholder="${isNote ? 'Título da anotação' : 'Sem título'}" role="textbox" aria-label="Título">${esc(doc.title)}</h1>
    <div class="doc-meta"><span id="edited">Editado ${relTime(doc.updated)}</span><span class="spacer"></span>
      ${isNote ? `<span class="swatches" role="group" aria-label="Cor da anotação">${NOTE_COLORS.map(([n, c]) => `<button class="swatch${doc.color === c ? ' on' : ''}" style="--sw:${c}" data-act="note-color" data-c="${c}" aria-label="${n}" aria-pressed="${doc.color === c}"></button>`).join('')}</span>
        <button class="btn ghost small" data-act="pin-note" aria-pressed="${!!doc.pinned}">${icon('pin')}${doc.pinned ? 'Desafixar' : 'Fixar'}</button>` : ''}
      ${isNote ? '' : `<button class="btn ghost small" data-act="add-subpage">${icon('plus')}Subpágina</button>`}
      <button class="btn danger small" data-act="del-doc">${icon('trash')}Apagar</button></div>
    ${kids.length ? `<details class="subpages" ${kids.length <= 12 ? 'open' : ''}><summary>${plural(kids.length, 'subpágina', 'subpáginas')}</summary>
      <div class="subpage-list">${kids.map((p) => `<a href="#/pagina/${p.id}"><span class="emoji">${p.icon}</span><span class="grow">${esc(p.title || 'Sem título')}</span>${p.children?.length ? `<span class="count">${countPages(p.children)}</span>` : ''}</a>`).join('')}</div></details>` : ''}
    <div class="ed-toolbar" role="toolbar" aria-label="Formatação">${tools.map((t) => (t === 'sep' ? '<span class="sep"></span>' : `<button type="button" data-cmd="${t[0]}" title="${t[2]}" aria-label="${t[2]}">${t[1]}</button>`)).join('')}</div>
    <div class="editor" contenteditable="true" data-placeholder="Comece a escrever…" role="textbox" aria-multiline="true" aria-label="Conteúdo">${doc.html}</div>
  </div>`;
}

function setupEditor(r) {
  const { doc } = docFor(r);
  const editor = $('.editor');
  const title = $('.doc-title');
  const touch = () => { doc.updated = now(); save(); $('#edited').textContent = 'Editado agora mesmo'; };
  const checkEmpty = () => editor.classList.toggle('is-empty', !editor.textContent.trim() && !editor.querySelector('li, h2, h3'));
  checkEmpty();
  document.execCommand('defaultParagraphSeparator', false, 'p');
  title.addEventListener('input', () => { doc.title = title.textContent.replace(/\n/g, ' '); touch(); renderSidebar(r); document.title = `${doc.title || 'Sem título'} | Gloow Base`; });
  title.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); editor.focus(); } });
  editor.addEventListener('input', (e) => {
    if (e.inputType === 'insertParagraph') {
      const n = getSelection().anchorNode;
      const b = n?.nodeType === 1 ? n.closest('h2, h3, blockquote') : n?.parentElement?.closest('h2, h3, blockquote');
      if (b && !b.textContent.replace(/​/g, '').trim()) document.execCommand('formatBlock', false, '<p>');
    }
    doc.html = editor.innerHTML; delete doc.text; checkEmpty(); touch();
  });
  // Colar do Notion, Google Docs ou de um texto em Markdown mantém títulos, listas, checklists e tabelas.
  editor.addEventListener('paste', (e) => {
    const dt = e.clipboardData;
    if (!dt || !window.GloowNotion) return;
    const N = window.GloowNotion;
    const html = dt.getData('text/html');
    const text = dt.getData('text/plain');
    let out = html ? N.sanitizeHtml(html) : '';
    if (!out.replace(/<[^>]+>/g, '').trim() && text && N.looksMarkdown(text)) out = N.mdToHtml(text);
    if (!out.replace(/<[^>]+>/g, '').trim()) return;
    e.preventDefault();
    document.execCommand('insertHTML', false, out);
    unwrapLists();
    doc.html = editor.innerHTML; delete doc.text; checkEmpty(); touch();
  });
  editor.addEventListener('keydown', (e) => {
    if (e.key !== ' ') return;
    const sel = getSelection();
    if (!sel.rangeCount || !sel.isCollapsed) return;
    const node = sel.anchorNode;
    if (!node || node.nodeType !== 3) return;
    const before = node.textContent.slice(0, sel.anchorOffset);
    const cmd = { '#': 'h2', '##': 'h3', '-': 'ul', '*': 'ul', '1.': 'ol', '[]': 'check', '>': 'quote' }[before];
    if (!cmd) return;
    const block = node.parentElement.closest('p, h2, h3, div, li, blockquote');
    if (block && block !== editor && !block.textContent.startsWith(before)) return;
    e.preventDefault();
    sel.setBaseAndExtent(node, 0, node, before.length);
    document.execCommand('delete');
    runCmd(cmd);
  });
  editor.addEventListener('click', (e) => {
    const li = e.target.closest('ul.checklist > li');
    if (!li || e.clientX - li.getBoundingClientRect().left > 26) return;
    li.classList.toggle('checked'); doc.html = editor.innerHTML; touch();
  });
  $$('.ed-toolbar [data-cmd]').forEach((b) => {
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => { if (!editor.contains(getSelection().anchorNode)) editor.focus(); runCmd(b.dataset.cmd); });
  });
  function runCmd(cmd) {
    const block = (tag) => document.execCommand('formatBlock', false, `<${tag}>`);
    const inList = () => getSelection().anchorNode?.parentElement?.closest('ul, ol');
    const inHead = getSelection().anchorNode?.parentElement?.closest('h2, h3, blockquote');
    if (['ul', 'ol', 'check'].includes(cmd) && inHead && editor.contains(inHead)) block('p');
    switch (cmd) {
      case 'h2': case 'h3': case 'p': block(cmd); break;
      case 'quote': block('blockquote'); break;
      case 'ul': { const l = inList(); if (l?.classList.contains('checklist')) l.classList.remove('checklist'); else document.execCommand('insertUnorderedList'); break; }
      case 'ol': document.execCommand('insertOrderedList'); break;
      case 'check': {
        let l = inList();
        if (l?.classList.contains('checklist')) { document.execCommand('insertUnorderedList'); break; }
        if (!l || l.tagName !== 'UL') { document.execCommand('insertUnorderedList'); l = inList(); }
        l?.classList.add('checklist'); break;
      }
      default: document.execCommand(cmd);
    }
    unwrapLists();
    doc.html = editor.innerHTML; checkEmpty(); touch();
  }
  // O Chrome às vezes cria <p><ul>…</ul></p>; isso quebra o Enter. Desembrulha mantendo o cursor.
  function unwrapLists() {
    const bad = $$('p > ul, p > ol, h2 > ul, h2 > ol, h3 > ul, h3 > ol', editor);
    if (!bad.length) return;
    const sel = getSelection(); const node = sel.anchorNode; const off = sel.anchorOffset;
    bad.forEach((l) => { const w = l.parentElement; if (w.isConnected) w.replaceWith(...w.childNodes); });
    if (node && editor.contains(node)) sel.collapse(node, off);
  }
  if (!doc.title) title.focus();
}

/* ───────── Demandas: ações ───────── */
function addTask(fields) {
  const t = { id: uid(), title: fields.title, sectorId: fields.sectorId || null, frontId: fields.frontId || null, assignee: fields.assignee || null, status: 'todo', priority: fields.priority || '', due: fields.due || '', time: fields.time || '', desc: '', created: now(), doneAt: null };
  state.tasks.push(t);
  logAct({ kind: 'created', task: t.title, taskId: t.id, sector: t.sectorId });
  const sec = findSector(t.sectorId);
  if (sec) syncMilestones(sec, state, true);
  save();
  return t;
}
function setStatus(t, status) {
  const was = t.status;
  if (was === status) return;
  t.status = status;
  t.doneAt = status === 'done' ? now() : null;
  if (status === 'done') logAct({ kind: 'done', task: t.title, taskId: t.id, sector: t.sectorId });
  else if (was === 'done') logAct({ kind: 'reopen', task: t.title, taskId: t.id, sector: t.sectorId });
  else logAct({ kind: 'status', task: t.title, taskId: t.id, sector: t.sectorId, extra: ST[status].label });
  const sec = findSector(t.sectorId);
  if (sec) syncMilestones(sec, state, status !== 'done');
  save();
}
function deleteTask(t) {
  const snap = snapshot();
  state.tasks = state.tasks.filter((x) => x !== t);
  const sec = findSector(t.sectorId);
  if (sec) syncMilestones(sec, state, true);
  save(); render(); toast('Demanda apagada', snap);
}

/* Painel lateral da demanda */
function openTask(id) {
  const t = findTask(id);
  if (!t) return;
  closeDrawer();
  const dlg = document.createElement('dialog');
  dlg.className = 'modal drawer';
  dlg.setAttribute('aria-label', 'Demanda');
  const opt = (v, l, sel) => `<option value="${v}"${v === sel ? ' selected' : ''}>${esc(l)}</option>`;
  const frontOpts = () => { const sec = findSector(t.sectorId); return opt('', 'Nenhuma', t.frontId || '') + (sec ? sec.fronts.map((f) => opt(f.id, f.name, t.frontId)).join('') : ''); };
  dlg.innerHTML = `
    <div class="drawer-head"><span class="grow">Demanda</span><button class="icon-btn" data-close aria-label="Fechar">${icon('x')}</button></div>
    <div class="drawer-body">
      <textarea class="drawer-title" rows="1" aria-label="Título da demanda">${esc(t.title)}</textarea>
      <div class="props">
        <label class="k" for="d-st">Status</label><select id="d-st" class="input">${STATUS.map(([k, l]) => opt(k, l, t.status)).join('')}</select>
        <label class="k" for="d-who">Responsável</label><select id="d-who" class="input">${opt('', 'Sem responsável', t.assignee || '')}${state.people.map((p) => opt(p.id, p.name, t.assignee)).join('')}</select>
        <label class="k" for="d-sec">Setor</label><select id="d-sec" class="input">${opt('', 'Sem setor', t.sectorId || '')}${state.sectors.map((s) => opt(s.id, s.name, t.sectorId)).join('')}</select>
        <label class="k" for="d-fr">Frente</label><select id="d-fr" class="input">${frontOpts()}</select>
        <label class="k" for="d-pr">Prioridade</label><select id="d-pr" class="input">${opt('', 'Sem prioridade', t.priority || '')}${Object.entries(PRIO).map(([k, l]) => opt(k, l, t.priority)).join('')}</select>
        <span class="k">Prazo</span><div class="due-pair">${dayField('d-day', t.due ? dayNum(t.due) : '', 'aria-label="Dia do prazo"')}${clockField('d-time', t.time, 'Até que horas')}</div>
      </div>
      <div class="field"><label for="d-desc">Descrição</label><textarea id="d-desc" placeholder="Contexto, links, o que precisa ser entregue">${esc(t.desc)}</textarea></div>
    </div>
    <div class="drawer-foot"><span>Criada ${relTime(t.created)}${t.doneAt ? `, concluída ${relTime(t.doneAt)}` : ''}</span><button class="btn danger small" data-del>${icon('trash')}Apagar</button></div>`;
  document.body.append(dlg);
  const refresh = () => { save(); renderBehind(); };
  const ta = $('.drawer-title', dlg);
  const grow = () => { ta.style.height = 'auto'; ta.style.height = `${ta.scrollHeight}px`; };
  ta.addEventListener('input', () => { grow(); const v = ta.value.replace(/\n/g, ' ').trim(); if (v) { t.title = v; refresh(); } });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ta.blur(); } });
  $('#d-st', dlg).addEventListener('change', (e) => { setStatus(t, e.target.value); renderBehind(); });
  $('#d-who', dlg).addEventListener('change', (e) => { t.assignee = e.target.value || null; refresh(); });
  $('#d-sec', dlg).addEventListener('change', (e) => {
    const old = findSector(t.sectorId);
    t.sectorId = e.target.value || null; t.frontId = null;
    $('#d-fr', dlg).innerHTML = frontOpts();
    if (old) syncMilestones(old, state, true);
    if (findSector(t.sectorId)) syncMilestones(findSector(t.sectorId), state, true);
    refresh();
  });
  $('#d-fr', dlg).addEventListener('change', (e) => { t.frontId = e.target.value || null; refresh(); });
  $('#d-pr', dlg).addEventListener('change', (e) => { t.priority = e.target.value; refresh(); });
  $('input[name="d-day"]', dlg).addEventListener('change', (e) => {
    const v = e.target.value.trim();
    if (!v) { t.due = ''; t.time = ''; refresh(); return; }
    const iso = resolveDay(v, t.due);
    if (!iso) { toast('Digite um dia entre 1 e 31, por exemplo 21.'); e.target.value = t.due ? dayNum(t.due) : ''; return; }
    t.due = iso; refresh();
  });
  $('input[name="d-time"]', dlg).addEventListener('change', (e) => {
    t.time = e.target.value;
    if (t.time && !t.due) { t.due = todayISO(); $('input[name="d-day"]', dlg).value = dayNum(t.due); }
    refresh();
  });
  $('#d-desc', dlg).addEventListener('input', (e) => { t.desc = e.target.value; save(); });
  $('[data-close]', dlg).addEventListener('click', () => dlg.close());
  $('[data-del]', dlg).addEventListener('click', async () => {
    const ok = await confirmBox('Apagar esta demanda?', `"${t.title}" será apagada. Você pode desfazer logo em seguida.`, 'Apagar demanda');
    if (!ok) return;
    dlg.close(); deleteTask(t);
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { dlg.remove(); render(); });
  dlg.showModal();
  grow();
  ta.focus();
  ta.setSelectionRange(ta.value.length, ta.value.length);
}
function closeDrawer() { $$('dialog.drawer').forEach((d) => d.close()); }
function renderBehind() {
  const r = route();
  renderSidebar(r);
  if (r.type !== 'doc') { const sc = $('#main').scrollTop; $('#main').innerHTML = ({ home: viewHome, all: viewAll, activity: viewActivity, team: viewTeam, sector: viewSector, person: viewPerson, mine: viewMine })[r.type](r); $('#main').scrollTop = sc; }
}

/* ───────── Campos de dia e reloginho ───────── */
const dayField = (name, value = '', extra = '') => `<input class="input day" name="${name}" value="${value}" inputmode="numeric" maxlength="2" placeholder="Dia" autocomplete="off" ${extra}>`;
const clockField = (name, value = '', label = 'Horário') => `<div class="clock">
  <input type="hidden" name="${name}" value="${value || ''}">
  <button type="button" class="input clock-btn${value ? ' has' : ''}" data-act="clock-open" aria-haspopup="dialog" aria-expanded="false" aria-label="${label}">${icon('clock')}<span>${value ? fmtTime(value) : label}</span></button>
</div>`;
function openClock(el) {
  const wrap = el.closest('.clock');
  const open = $('.clock-pop', wrap);
  closeClocks();
  if (open) return;
  const input = $('input', wrap);
  const ROW = 40;
  const [h0, m0] = (input.value || '09:00').split(':');
  const hours = Array.from({ length: 24 }, (_, i) => pad(i));
  const mins = Array.from({ length: 60 }, (_, i) => pad(i));
  const wheel = (items, cur, label, key) => `<div class="wheel" data-w="${key}" tabindex="0" role="listbox" aria-label="${label}">
    <div class="wheel-pad"></div>${items.map((x) => `<div class="wheel-item${x === cur ? ' on' : ''}" role="option" data-v="${x}" aria-selected="${x === cur}">${x}</div>`).join('')}<div class="wheel-pad"></div></div>`;
  const pop = document.createElement('div');
  pop.className = 'clock-pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'Escolher horário');
  pop.innerHTML = `<div class="wheel-title">${esc(el.getAttribute('aria-label'))}</div>
    <div class="wheels">${wheel(hours, h0, 'Hora', 'h')}<span class="wheel-colon" aria-hidden="true">:</span>${wheel(mins, m0, 'Minutos', 'm')}</div>
    <div class="clock-foot"><button type="button" data-clear>Sem horário</button><button type="button" data-ok class="ok">Pronto</button></div>`;
  wrap.append(pop);
  el.setAttribute('aria-expanded', 'true');
  const wheels = $$('.wheel', pop);
  const val = { h: h0, m: m0 };
  let ready = false;
  const set = (v) => {
    if (input.value === v) return;
    input.value = v;
    el.classList.toggle('has', !!v);
    $('span', el).textContent = v ? fmtTime(v) : el.getAttribute('aria-label');
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const paint = (w) => {
    const center = w.scrollTop + w.clientHeight / 2;
    $$('.wheel-item', w).forEach((it) => {
      const d = (it.offsetTop + ROW / 2 - center) / ROW;
      it.style.transform = `rotateX(${Math.max(-70, Math.min(70, -d * 22))}deg)`;
      it.style.opacity = Math.max(0.18, 1 - Math.abs(d) * 0.3);
    });
  };
  wheels.forEach((w) => {
    const key = w.dataset.w;
    const items = $$('.wheel-item', w);
    w.scrollTop = items.findIndex((it) => it.dataset.v === val[key]) * ROW;
    paint(w);
    let tmr;
    w.addEventListener('scroll', () => {
      paint(w);
      const i = Math.max(0, Math.min(items.length - 1, Math.round(w.scrollTop / ROW)));
      const v = items[i].dataset.v;
      if (v !== val[key]) {
        items.forEach((it) => { const on = it === items[i]; it.classList.toggle('on', on); it.setAttribute('aria-selected', on); });
        val[key] = v;
      }
      clearTimeout(tmr);
      tmr = setTimeout(() => { if (ready) set(`${val.h}:${val.m}`); }, 120);
    }, { passive: true });
    w.addEventListener('click', (e) => { const it = e.target.closest('.wheel-item'); if (it) w.scrollTo({ top: items.indexOf(it) * ROW, behavior: 'smooth' }); });
    w.addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[e.key];
      if (step) { e.preventDefault(); w.scrollTo({ top: w.scrollTop + step * ROW, behavior: 'smooth' }); }
      if (e.key === 'Enter') { e.preventDefault(); set(`${val.h}:${val.m}`); closeClocks(); el.focus(); }
    });
  });
  requestAnimationFrame(() => { ready = true; });
  pop.addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('button');
    if (!b) return;
    set('clear' in b.dataset ? '' : `${val.h}:${val.m}`);
    closeClocks(); el.focus();
  });
  wheels[0].focus();
}
function closeClocks() {
  $$('.clock-pop').forEach((pop) => { pop.parentElement.querySelector('.clock-btn')?.setAttribute('aria-expanded', 'false'); pop.replaceWith(); });
}

/* ───────── Janelas ───────── */
function modal({ title, body, actions = [], wide = false }) {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = `modal ${wide ? 'wide' : ''}`;
    dlg.innerHTML = `<form method="dialog">
      <div class="modal-body">${title ? `<h2>${title}</h2>` : ''}${body}</div>
      ${actions.length ? `<div class="modal-actions">${actions.map((a, i) => `<button class="btn ${a.kind || 'ghost'} ${a.left ? 'left' : ''}" type="${a.submit ? 'submit' : 'button'}" data-i="${i}">${a.label}</button>`).join('')}</div>` : ''}
    </form>`;
    document.body.append(dlg);
    let result = null;
    const finish = (val) => { result = val; dlg.close(); };
    $('form', dlg).addEventListener('submit', (e) => {
      e.preventDefault();
      const a = actions.find((x) => x.submit);
      if (!a) return;
      const v = a.onClick ? a.onClick(dlg) : true;
      if (v !== false) finish(v);
    });
    $$('.modal-actions button[type=button]', dlg).forEach((b) => b.addEventListener('click', () => {
      const a = actions[+b.dataset.i];
      const v = a.onClick ? a.onClick(dlg) : null;
      if (v !== false) finish(v);
    }));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { dlg.remove(); resolve(result); });
    dlg._finish = finish;
    dlg.showModal();
    const first = $('input:not([type=radio]):not([type=file]):not([type=hidden]), textarea', dlg);
    if (first) { first.focus(); first.select?.(); }
  });
}
const confirmBox = (title, text, cta) => modal({
  title: esc(title), body: `<p>${esc(text)}</p>`,
  actions: [{ label: 'Cancelar' }, { label: esc(cta), kind: 'primary', submit: true, onClick: () => true }],
});
const askText = (title, label, value = '', cta = 'Salvar') => modal({
  title: esc(title),
  body: `<div class="field"><label for="ask">${esc(label)}</label><input id="ask" value="${esc(value)}" required maxlength="80" autocomplete="off"></div>`,
  actions: [{ label: 'Cancelar' }, { label: esc(cta), kind: 'primary', submit: true, onClick: (d) => $('#ask', d).value.trim() || false }],
});

function toast(msg, undoSnap) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${esc(msg)}</span>${undoSnap ? '<button type="button">Desfazer</button>' : ''}`;
  $('#toasts').replaceChildren(el);
  if (undoSnap) $('button', el).addEventListener('click', () => { restore(undoSnap); el.remove(); });
  setTimeout(() => el.remove(), 5000);
}
function celebrate(msg) {
  setTimeout(() => {
    const el = document.createElement('div');
    el.className = 'toast celebrate';
    el.setAttribute('role', 'status');
    el.innerHTML = `<span class="big" aria-hidden="true">🎉</span><span>${esc(msg)}</span>`;
    $('#toasts').replaceChildren(el);
    setTimeout(() => el.remove(), 6500);
  }, 350);
}

/* Pessoa */
async function personForm(p) {
  const color = p?.color || PERSON_COLORS[state.people.length % PERSON_COLORS.length][1];
  const actions = [];
  if (p) actions.push({ label: 'Apagar perfil', kind: 'danger', left: true, onClick: () => 'delete' });
  actions.push({ label: 'Cancelar' });
  actions.push({ label: p ? 'Salvar' : 'Criar perfil', kind: 'primary', submit: true, onClick: (d) => {
    const name = $('#pname', d).value.trim();
    if (!name) { $('#pname', d).focus(); return false; }
    return { name, color: $('input[name=color]:checked', d).value, isMe: $('#pme', d)?.checked };
  } });
  const res = await modal({
    title: p ? 'Editar perfil' : 'Nova pessoa',
    body: `<div class="field"><label for="pname">Nome</label><input id="pname" value="${esc(p?.name || '')}" placeholder="Como a equipe te chama" maxlength="40" required autocomplete="off"></div>
      <div class="field"><span class="lbl" id="clabel">Cor</span><div class="color-pick" role="radiogroup" aria-labelledby="clabel">${PERSON_COLORS.map(([n, c]) => `<label title="${n}"><input type="radio" name="color" value="${c}" aria-label="${n}" ${c === color ? 'checked' : ''}><span style="--sw:${c}"></span></label>`).join('')}</div></div>
      ${!p ? `<label style="display:flex;gap:8px;align-items:center;font-size:13.5px"><input type="checkbox" id="pme" ${state.me ? '' : 'checked'}> Este perfil sou eu</label>` : ''}`,
    actions,
  });
  if (!res) return null;
  if (res === 'delete') {
    const ok = await confirmBox(`Apagar o perfil de ${p.name}?`, 'As demandas dessa pessoa ficam sem responsável. Reuniões e anotações dela são apagadas.', 'Apagar perfil');
    if (!ok) return null;
    const snap = snapshot();
    state.people = state.people.filter((x) => x.id !== p.id);
    state.tasks.forEach((t) => { if (t.assignee === p.id) t.assignee = null; });
    if (state.me === p.id) state.me = null;
    save(); go('#/equipe'); toast('Perfil apagado', snap);
    return null;
  }
  if (p) { p.name = res.name; p.color = res.color; save(); render(); toast('Perfil salvo'); return p; }
  const np = { id: uid(), name: res.name, color: res.color, meetings: [], notes: [] };
  state.people.push(np);
  if (res.isMe) state.me = np.id;
  state.activity.unshift({ id: uid(), ts: now(), kind: 'person', actor: np.name });
  save(); go(`#/pessoa/${np.id}`); toast('Perfil criado');
  return np;
}
async function chooseMe() {
  if (!state.people.length) { personForm(); return; }
  const res = await modal({
    title: 'Quem é você?',
    body: `<p>Suas demandas aparecem em Minhas demandas, e o que você fizer fica registrado com seu nome na Atividade.</p>
      <div class="mini-list">${state.people.map((p) => `<button type="button" class="mini" data-pick="${p.id}">${avatar(p, 'md')}<span class="grow"><span class="t">${esc(p.name)}</span></span>${p.id === state.me ? '<span class="chip">Você</span>' : ''}</button>`).join('')}</div>`,
    actions: [{ label: 'Criar novo perfil', left: true, onClick: () => 'new' }, { label: 'Fechar' }],
  });
  if (res === 'new') personForm();
  else if (res) { state.me = res; save(); go(`#/pessoa/${res}`); toast(`Agora você está como ${findPerson(res).name}`); }
}

/* Setor */
async function sectorForm(sec) {
  const color = sec?.color || SECTOR_COLORS[state.sectors.length % SECTOR_COLORS.length][1];
  const fronts = sec ? sec.fronts.map((f) => ({ ...f })) : [];
  const res = await modal({
    title: sec ? 'Editar setor' : 'Novo setor',
    wide: true,
    body: `<div class="field"><label for="sname">Nome do setor</label><input id="sname" value="${esc(sec?.name || '')}" placeholder="Ex.: Financeiro" maxlength="40" required autocomplete="off"></div>
      <div class="field"><span class="lbl" id="sclabel">Cor</span><div class="color-pick" role="radiogroup" aria-labelledby="sclabel">${SECTOR_COLORS.map(([n, c]) => `<label title="${n}"><input type="radio" name="scolor" value="${c}" aria-label="${n}" ${c === color ? 'checked' : ''}><span style="--sw:${c}"></span></label>`).join('')}</div></div>
      <div class="field"><span class="lbl">Frentes de trabalho</span><div class="front-list" id="flist">${fronts.map((f) => `<div class="fr"><input class="input" data-fid="${f.id}" value="${esc(f.name)}" aria-label="Nome da frente" maxlength="40"><button type="button" class="icon-btn" data-rm aria-label="Remover frente">${icon('trash')}</button></div>`).join('')}</div>
      <button type="button" class="btn ghost small" id="addfr">${icon('plus')}Adicionar frente</button></div>`,
    actions: [...(sec ? [{ label: 'Apagar setor', kind: 'danger', left: true, onClick: () => 'delete' }] : []), { label: 'Cancelar' },
      { label: sec ? 'Salvar' : 'Criar setor', kind: 'primary', submit: true, onClick: (d) => {
        const name = $('#sname', d).value.trim();
        if (!name) { $('#sname', d).focus(); return false; }
        return { name, color: $('input[name=scolor]:checked', d).value, fronts: $$('#flist input', d).map((i) => ({ id: i.dataset.fid || uid(), name: i.value.trim() })).filter((f) => f.name) };
      } }],
  });
  if (!res) return;
  if (res === 'delete') {
    const n = state.tasks.filter((t) => t.sectorId === sec.id).length;
    const ok = await confirmBox(`Apagar o setor ${sec.name}?`, n ? `${plural(n, 'demanda fica', 'demandas ficam')} sem setor. Nada é apagado além do setor.` : 'O setor está vazio.', 'Apagar setor');
    if (!ok) return;
    const snap = snapshot();
    state.sectors = state.sectors.filter((s) => s !== sec);
    state.tasks.forEach((t) => { if (t.sectorId === sec.id) { t.sectorId = null; t.frontId = null; } });
    save(); go('#/'); toast('Setor apagado', snap);
    return;
  }
  if (sec) {
    sec.name = res.name; sec.color = res.color;
    const keep = new Set(res.fronts.map((f) => f.id));
    state.tasks.forEach((t) => { if (t.sectorId === sec.id && t.frontId && !keep.has(t.frontId)) t.frontId = null; });
    sec.fronts = res.fronts.map((f) => ({ ...(findFront(sec, f.id) || {}), id: f.id, name: f.name }));
    save(); render(); toast('Setor salvo');
  } else {
    const ns = { id: uid(), name: res.name, color: res.color, ms: {}, fronts: res.fronts.map((f) => ({ id: f.id, name: f.name })) };
    state.sectors.push(ns); save(); go(`#/setor/${ns.id}`); toast('Setor criado');
  }
}
document.addEventListener('click', (e) => {
  if (e.target.closest('#addfr')) {
    const div = document.createElement('div');
    div.className = 'fr';
    div.innerHTML = `<input class="input" value="" placeholder="Nome da frente" aria-label="Nome da frente" maxlength="40"><button type="button" class="icon-btn" data-rm aria-label="Remover frente">${icon('trash')}</button>`;
    $('#flist').append(div); $('input', div).focus();
  }
  const rm = e.target.closest('#flist [data-rm]');
  if (rm) rm.parentElement.replaceWith();
});

/* Reunião */
async function meetingForm(p, m) {
  const res = await modal({
    title: m ? 'Editar reunião' : 'Agendar reunião',
    wide: true,
    body: `<div class="field"><label for="mt">Assunto</label><input id="mt" value="${esc(m?.title || '')}" placeholder="Ex.: Alinhamento de conteúdo" required maxlength="100" autocomplete="off"></div>
      <div class="field-row">
        <div class="field"><label for="md">Dia</label>${dayField('md', m ? dayNum(m.date) : '', 'id="md" placeholder="Ex.: 21" required')}</div>
        <div class="field"><span class="lbl">Hora</span>${clockField('mh', m?.time || '', 'Escolher hora')}</div>
      </div>
      <div class="field"><label for="mw">Com quem (opcional)</label><input id="mw" value="${esc(m?.with || '')}" placeholder="Ex.: time de tráfego" maxlength="80" autocomplete="off"></div>
      <div class="field"><label for="ma">Pauta (opcional)</label><textarea id="ma" placeholder="O que vai ser conversado">${esc(m?.agenda || '')}</textarea></div>`,
    actions: [{ label: 'Cancelar' }, { label: m ? 'Salvar' : 'Agendar', kind: 'primary', submit: true, onClick: (d) => {
      const title = $('#mt', d).value.trim();
      const dayInput = $('#md', d);
      const date = resolveDay(dayInput.value, m?.date);
      if (!title) return false;
      if (!date) { dayInput.setCustomValidity('Digite um dia entre 1 e 31'); dayInput.reportValidity(); dayInput.addEventListener('input', () => dayInput.setCustomValidity(''), { once: true }); return false; }
      return { title, date, time: $('input[name=mh]', d).value, with: $('#mw', d).value.trim(), agenda: $('#ma', d).value.trim() };
    } }],
  });
  if (!res) return;
  if (m) { Object.assign(m, res); toast('Reunião salva'); } else { p.meetings.push({ id: uid(), done: false, ...res }); toast('Reunião agendada'); }
  save(); render();
}

/* Busca */
function openSearch() {
  if ($('dialog.search')) return;
  const items = [
    ...state.tasks.map((t) => ({ g: 'Demandas', ic: icon(t.status === 'done' ? 'check' : 'list'), t: t.title, s: [findSector(t.sectorId)?.name || 'Sem setor', ST[t.status].label, findPerson(t.assignee)?.name].filter(Boolean).join(', '), body: t.desc, href: t.sectorId ? `#/setor/${t.sectorId}` : '#/demandas', task: t.id })),
    ...state.sectors.map((s) => ({ g: 'Setores', ic: `<span class="dot" style="--c:${s.color}"></span>`, t: s.name, s: s.fronts.map((f) => f.name).join(', '), href: `#/setor/${s.id}` })),
    ...state.people.map((p) => ({ g: 'Pessoas', ic: avatar(p), t: p.name, s: 'Perfil', href: `#/pessoa/${p.id}` })),
    ...state.people.flatMap((p) => p.meetings.map((m) => ({ g: 'Reuniões', ic: icon('calendar'), t: m.title, s: `${p.name}, ${fmtDay(m.date)}${m.time ? ` às ${fmtTime(m.time)}` : ''}`, body: `${m.agenda || ''} ${m.with || ''}`, href: `#/pessoa/${p.id}/reunioes` }))),
    ...state.people.flatMap((p) => p.notes.map((n) => ({ g: 'Anotações', ic: icon('note'), t: n.title || 'Anotação sem título', s: `Anotações de ${p.name}`, body: plainText(n.html), href: `#/nota/${p.id}/${n.id}` }))),
    ...state.folders.flatMap((f) => { const out = []; eachPage(f.pages, (pg, path) => out.push({ g: 'Páginas', ic: pg.icon, t: pg.title || 'Sem título', s: [f.name, ...path.map((x) => x.title)].join(' / '), body: pg.text ?? (pg.text = plainText(pg.html)), href: `#/pagina/${pg.id}` })); return out; }),
  ];
  const dlg = document.createElement('dialog');
  dlg.className = 'modal search';
  dlg.setAttribute('aria-label', 'Buscar');
  dlg.innerHTML = `<div class="search-box">${icon('search')}<input placeholder="Buscar demandas, setores, pessoas e páginas" aria-label="Buscar" role="combobox" aria-controls="results" aria-expanded="true" autocomplete="off"><kbd>Esc</kbd></div><ul class="results" id="results" role="listbox"></ul>`;
  document.body.append(dlg);
  const input = $('input', dlg);
  const out = $('.results', dlg);
  let sel = 0;
  let list = [];
  const hl = (text, q) => { if (!q) return esc(text); const i = fold(text).indexOf(q); if (i < 0) return esc(text); return `${esc(text.slice(0, i))}<mark>${esc(text.slice(i, i + q.length))}</mark>${esc(text.slice(i + q.length))}`; };
  const snippet = (body, q) => { const i = fold(body).indexOf(q); if (i < 0) return null; const st = Math.max(0, i - 30); return (st ? '…' : '') + hl(body.slice(st, i + q.length + 50), q); };
  function update() {
    const q = fold(input.value.trim());
    list = q ? items.filter((x) => fold(x.t).includes(q) || (x.body && fold(x.body).includes(q)) || (x.g === 'Demandas' && fold(x.s).includes(q))).slice(0, 60)
      : items.filter((x) => x.g === 'Setores' || x.g === 'Pessoas').slice(0, 10);
    sel = 0;
    if (!list.length) { out.innerHTML = `<li class="none">Nada encontrado para "${esc(input.value)}". Tente outra palavra.</li>`; return; }
    let g = '';
    out.innerHTML = list.map((x, i) => {
      const head = x.g !== g ? `<li class="grp" role="presentation">${x.g}</li>` : '';
      g = x.g;
      const sub = (q && x.body && !fold(x.t).includes(q) && snippet(x.body, q)) || esc(x.s);
      return `${head}<li role="option"><a href="${x.href}" data-i="${i}"><span class="ic">${x.ic}</span><span class="grow"><span class="t">${hl(x.t, q)}</span><span class="s">${sub}</span></span></a></li>`;
    }).join('');
    mark();
  }
  const links = () => $$('a', out);
  function mark() { links().forEach((a, i) => { a.classList.toggle('sel', i === sel); a.setAttribute('aria-selected', i === sel); }); links()[sel]?.scrollIntoView({ block: 'nearest' }); }
  const choose = (i) => { const x = list[i]; dlg.close(); go(x.href); if (x.task) openTask(x.task); };
  input.addEventListener('input', update);
  input.addEventListener('keydown', (e) => {
    const n = links().length;
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % n; mark(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + n) % n; mark(); }
    if (e.key === 'Enter' && n) { e.preventDefault(); choose(sel); }
  });
  out.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { e.preventDefault(); e.stopPropagation(); choose(+a.dataset.i); } });
  out.addEventListener('mousemove', (e) => { const a = e.target.closest('a'); if (a && +a.dataset.i !== sel) { sel = +a.dataset.i; mark(); } });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => dlg.remove());
  dlg.showModal();
  update();
}

/* Importar do Notion */
const fmtBytes = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(1).replace('.', ',')} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
function openNotionImport() {
  const N = window.GloowNotion;
  if (!N) { toast('O importador não carregou. Recarregue a página.'); return; }
  modal({
    title: 'Importar do Notion',
    wide: true,
    body: `<div id="nimp">
      <ol class="steps">
        <li>No Notion, abra a página principal, clique em <b>•••</b> no canto de cima e em <b>Exportar</b>.</li>
        <li>Escolha <b>Markdown e CSV</b>, ligue <b>Incluir subpáginas</b> e <b>Criar pastas para subpáginas</b>. Em conteúdo, escolha <b>sem arquivos e imagens</b>: a exportação fica muito menor.</li>
        <li>Descompacte o .zip. Se vierem vários .zip, descompacte todos dentro da mesma pasta.</li>
        <li>Escolha essa pasta aqui. O Gloow Base lê só os textos e as tabelas; imagens e anexos ficam de fora.</li>
      </ol>
      <label class="btn primary" for="nfolder" style="cursor:pointer">${icon('folder')}Escolher pasta</label>
      <input type="file" id="nfolder" webkitdirectory directory multiple hidden>
      <div id="nstage" aria-live="polite"></div>
    </div>`,
    actions: [{ label: 'Fechar' }],
  });
  const box = $('#nimp');
  const stage = $('#nstage');
  let plan = null;
  $('#nfolder').addEventListener('change', async (e) => {
    const files = e.target.files;
    if (!files?.length) return;
    stage.innerHTML = '<p class="muted">Lendo a pasta…</p>';
    try { plan = await N.analyze(files); } catch (err) { stage.innerHTML = '<p class="warn">Não consegui ler essa pasta. Tente de novo ou escolha a pasta descompactada.</p>'; return; }
    if (!plan.pages.length && !plan.tables.length) {
      stage.innerHTML = plan.zips
        ? '<p class="warn">Essa pasta só tem arquivos .zip. Descompacte cada um dentro da mesma pasta e escolha a pasta de novo.</p>'
        : '<p class="warn">Não achei páginas do Notion aqui (arquivos .md ou .csv). Confira se exportou em Markdown e CSV.</p>';
      return;
    }
    const secOpts = (t) => `<option value="new">Criar setor "${esc(t.name)}"</option>${state.sectors.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}<option value="">Sem setor</option>`;
    const colNames = (t) => Object.entries(t.cols).filter(([k]) => k !== 'title').map(([k, i]) => `<span class="chip">${{ status: 'Status', assignee: 'Responsável', due: 'Prazo', sector: 'Setor', priority: 'Prioridade', desc: 'Descrição', done: 'Feito' }[k]}: ${esc(t.header[i])}</span>`).join('');
    const d = new Date();
    stage.innerHTML = `<div class="nsum">
        <div><b>${plan.pages.length.toLocaleString('pt-BR')}</b><span>páginas</span></div>
        <div><b>${plan.tables.length}</b><span>${plan.tables.length === 1 ? 'tabela' : 'tabelas'}</span></div>
        <div><b>${fmtBytes(plan.textBytes)}</b><span>de texto</span></div>
        ${plan.skippedCount ? `<div><b>${plan.skippedCount.toLocaleString('pt-BR')}</b><span>imagens e anexos ignorados (${fmtBytes(plan.skippedBytes)})</span></div>` : ''}
      </div>
      ${plan.zips ? '<p class="warn">Ainda tem arquivo .zip nessa pasta. O que estiver dentro dele não entra; descompacte se tiver mais páginas lá.</p>' : ''}
      ${plan.textBytes > 150e6 ? '<p class="warn">É muito texto para um navegador. Se ficar lento, importe por partes (uma página principal de cada vez).</p>' : ''}
      ${plan.tables.length ? `<h3 class="nh">Tabelas</h3><div class="ntables">${plan.tables.map((t, i) => `<div class="ntable">
          <div class="nt-head"><b>${esc(t.name)}</b><span class="muted">${plural(t.rows.length, 'linha', 'linhas')}</span></div>
          <div class="nt-cols">${colNames(t) || '<span class="muted">Sem colunas de tarefa reconhecidas</span>'}</div>
          <div class="nt-opts">
            <select class="input" data-tmode="${i}" aria-label="Como importar ${esc(t.name)}">
              <option value="demandas" ${t.mode === 'demandas' ? 'selected' : ''}>Virar demandas</option>
              <option value="tabela" ${t.mode === 'tabela' ? 'selected' : ''}>Página com tabela</option>
              <option value="skip">Não importar</option>
            </select>
            <select class="input" data-tsector="${i}" aria-label="Setor das demandas de ${esc(t.name)}" ${t.mode === 'demandas' ? '' : 'hidden'}>${secOpts(t)}</select>
          </div></div>`).join('')}</div>` : ''}
      <div class="field"><label for="nname">Nome da pasta no Gloow Base</label><input id="nname" value="Notion (importado em ${d.getDate()} ${MESES[d.getMonth()]})" maxlength="60" autocomplete="off"></div>
      <div class="nprog" hidden><div class="bar"><span></span></div><p class="muted">Importando…</p></div>
      <button type="button" class="btn primary" id="ngo">Importar agora</button>`;
    $$('[data-tmode]', stage).forEach((sel) => sel.addEventListener('change', () => { $(`[data-tsector="${sel.dataset.tmode}"]`, stage).hidden = sel.value !== 'demandas'; }));
    $('#ngo', stage).addEventListener('click', async () => {
      plan.tables.forEach((t, i) => { t.mode = $(`[data-tmode="${i}"]`, stage).value; t.sector = $(`[data-tsector="${i}"]`, stage).value; });
      const name = $('#nname', stage).value.trim() || 'Notion';
      $('#ngo', stage).disabled = true;
      $$('select, input', box).forEach((x) => { x.disabled = true; });
      const prog = $('.nprog', stage); prog.hidden = false;
      const bar = $('.bar span', prog); const txt = $('p', prog);
      try {
        const res = await importNotion(plan, name, (done, total) => { bar.style.width = `${Math.round((done / total) * 100)}%`; txt.textContent = `Lendo páginas: ${done.toLocaleString('pt-BR')} de ${total.toLocaleString('pt-BR')}`; });
        box.closest('dialog').close();
        go(res.first ? `#/pagina/${res.first}` : '#/demandas');
        toast(`Importado: ${[res.pages && plural(res.pages, 'página', 'páginas'), res.tasks && plural(res.tasks, 'demanda', 'demandas')].filter(Boolean).join(' e ') || 'nada novo'}`, res.snap);
      } catch (err) {
        console.error(err);
        txt.textContent = 'Algo deu errado no meio da importação. Nada foi alterado. Tente de novo.';
        $('#ngo', stage).disabled = false;
      }
    });
  });
}

async function importNotion(plan, folderName, onProgress) {
  const N = window.GloowNotion;
  const read = await N.readPages(plan, onProgress);
  const { nodes, tableParent } = N.buildTree(read, plan.tables);
  const tables = new Map(plan.tables.map((t) => [t.base, t]));
  const kept = (n) => !n.tableKey || tables.get(n.tableKey).mode === 'tabela';
  const t0 = now();
  // ids primeiro, para os links internos
  nodes.forEach((n) => { if (kept(n)) n.page = { id: uid(), icon: '📄', title: n.title, html: '', updated: t0, children: [], open: false }; });
  plan.tables.forEach((t) => { if (t.mode === 'tabela') t.page = { id: uid(), icon: '🗂️', title: t.name, html: '', updated: t0, children: [], open: false }; });
  const targetOf = (key) => { const n = nodes.get(key); if (n?.page) return n.page; const t = tables.get(key); return t?.page || null; };
  const order = new Map();
  const ctxFor = (key) => ({ link: (href) => {
    const k = N.resolveLink(key, href);
    const p = k && targetOf(k);
    if (!p) return '';
    if (!order.has(p.id)) order.set(p.id, order.size);
    return `#/pagina/${p.id}`;
  } });
  const propsTable = (props) => (props.length ? `<table><tbody>${props.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>` : '');
  nodes.forEach((n) => {
    if (!n.page) return;
    n.page.html = propsTable(n.props) + N.mdToHtml(n.md, ctxFor(n.key));
    n.page.text = N.htmlToText(n.page.html).slice(0, 20000);
  });
  // onde cada página fica: na página-mãe guardada mais próxima
  const parentOf = (start) => {
    let cur = start;
    for (let guard = 0; guard < 500 && cur; guard++) {
      if (cur.parentKey) { const p = nodes.get(cur.parentKey); if (p.page) return p.page; cur = p; continue; }
      if (cur.tableKey) {
        const t = tables.get(cur.tableKey);
        if (t.page) return t.page;
        const tp = tableParent.get(t.base);
        if (!tp) return null;
        const p = nodes.get(tp); if (p.page) return p.page; cur = p; continue;
      }
      return null;
    }
    return null;
  };
  const roots = [];
  const place = (page, parent) => (parent ? parent.children : roots).push(page);
  nodes.forEach((n) => { if (n.page) place(n.page, parentOf(n)); });
  plan.tables.forEach((t) => { if (!t.page) return; const tp = tableParent.get(t.base); const n = tp && nodes.get(tp); place(t.page, n ? (n.page || parentOf(n)) : null); });

  // tabelas: conteúdo da página com tabela
  plan.tables.forEach((t) => {
    if (!t.page) return;
    const byTitle = new Map();
    nodes.forEach((n) => { if (n.tableKey === t.base && n.page) byTitle.set(fold(n.title), n.page); });
    const cell = (c, i, row) => {
      if (i === t.cols.title) { const p = byTitle.get(fold(row[i] || '')); return p ? `<a href="#/pagina/${p.id}">${esc(c)}</a>` : esc(c); }
      return esc(c);
    };
    t.page.html = `<table><thead><tr>${t.header.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((row) => `<tr>${t.header.map((_, i) => `<td>${cell(row[i] || '', i, row)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    t.page.text = N.htmlToText(t.page.html).slice(0, 20000);
    // linhas na ordem da tabela
    const pos = new Map(t.rows.map((r, i) => [fold(r[t.cols.title] || ''), i]));
    t.page.children.sort((a, b) => (pos.get(fold(a.title)) ?? 1e9) - (pos.get(fold(b.title)) ?? 1e9));
  });
  // subpáginas na ordem em que aparecem no texto da mãe
  const sortKids = (list) => { list.sort((a, b) => (order.get(a.id) ?? 1e9) - (order.get(b.id) ?? 1e9)); list.forEach((p) => p.children.length && !p.icon.startsWith('🗂') && sortKids(p.children)); };
  sortKids(roots);
  roots.forEach((p) => { p.open = true; });

  // tabelas de tarefas viram demandas
  const snap = snapshot();
  const newTasks = [];
  const personByName = (raw) => {
    const name = String(raw || '').split(',')[0].replace(/@.*$/, '').trim();
    if (!name) return null;
    let p = state.people.find((x) => fold(x.name) === fold(name) || fold(x.name).split(' ')[0] === fold(name).split(' ')[0]);
    if (!p) { p = { id: uid(), name, color: PERSON_COLORS[state.people.length % PERSON_COLORS.length][1], meetings: [], notes: [] }; state.people.push(p); }
    return p.id;
  };
  plan.tables.forEach((t) => {
    if (t.mode !== 'demandas') return;
    let fallback = t.sector ? findSector(t.sector) : null;
    if (t.sector === 'new') {
      fallback = state.sectors.find((s) => fold(s.name) === fold(t.name));
      if (!fallback) { fallback = { id: uid(), name: t.name, color: SECTOR_COLORS[state.sectors.length % SECTOR_COLORS.length][1], ms: {}, fronts: [] }; state.sectors.push(fallback); }
    }
    const rowPage = new Map();
    nodes.forEach((n) => { if (n.tableKey === t.base) rowPage.set(fold(n.title), n); });
    const used = new Set(Object.values(t.cols));
    t.rows.forEach((row) => {
      const title = (row[t.cols.title] || '').trim();
      if (!title) return;
      const get = (k) => (t.cols[k] === undefined ? '' : (row[t.cols[k]] || '').trim());
      const status = N.mapStatus(get('status'), get('done'));
      const { due, time } = N.parseDate(get('due'));
      let sec = fallback;
      const sv = get('sector');
      if (sv) { const m = state.sectors.find((s) => fold(sv).split(',').some((v) => v.trim() && (fold(s.name) === v.trim() || fold(s.name).startsWith(v.trim()) || v.trim().startsWith(fold(s.name))))); if (m) sec = m; }
      const extra = t.header.map((h, i) => (!used.has(i) && (row[i] || '').trim() ? `${h}: ${row[i].trim()}` : '')).filter(Boolean);
      const page = rowPage.get(fold(title));
      const body = page ? N.htmlToText(N.mdToHtml(page.md)) : '';
      const desc = [get('desc'), body, extra.join('\n')].filter(Boolean).join('\n\n').slice(0, 6000);
      newTasks.push({ id: uid(), title, sectorId: sec?.id || null, frontId: null, assignee: personByName(get('assignee')), status, priority: N.mapPriority(get('priority')), due, time, desc, created: t0, doneAt: status === 'done' ? t0 : null, imported: true });
    });
  });
  state.tasks.push(...newTasks);
  state.sectors.forEach((s) => syncMilestones(s, state, true));
  const pages = countPages(roots);
  if (pages) state.folders.push({ id: uid(), name: folderName, open: true, pages: roots });
  if (newTasks.length) logAct({ kind: 'milestone', extra: `${plural(newTasks.length, 'demanda importada', 'demandas importadas')} do Notion` });
  flush();
  return { pages, tasks: newTasks.length, first: roots[0]?.id, snap };
}

/* Dados e backup */
async function openSettings() {
  const res = await modal({
    title: 'Dados e backup',
    body: `<p>Por enquanto, tudo fica salvo neste navegador (até centenas de MB). Para guardar uma cópia ou levar para outro computador, exporte ou copie um backup.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <button type="button" class="btn ghost" id="exp">Exportar backup</button>
        <button type="button" class="btn ghost" id="copy-bk">Copiar backup</button>
        <label class="btn ghost" for="imp" style="cursor:pointer">Importar backup</label>
        <input type="file" id="imp" accept="application/json,.json" hidden>
      </div>
      <p>Vindo do Notion? Traga páginas, subpáginas e tabelas de uma vez.</p>
      <button type="button" class="btn ghost" id="go-notion">${icon('upload')}Importar do Notion</button>`,
    actions: [{ label: 'Apagar tudo', kind: 'danger', left: true, onClick: () => 'reset' }, { label: 'Fechar', kind: 'primary' }],
  });
  if (res === 'reset') {
    const ok = await confirmBox('Apagar todos os dados?', 'Demandas, setores, pessoas, reuniões, anotações e páginas serão apagados deste navegador. Os exemplos voltam.', 'Apagar tudo');
    if (!ok) return;
    const snap = snapshot();
    state = seed(); flush(); go('#/'); toast('Dados apagados', snap);
  }
}
document.addEventListener('click', (e) => {
  if (e.target.closest('#go-notion')) { e.target.closest('dialog').close(); setTimeout(openNotionImport, 0); return; }
  if (e.target.id === 'exp') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    a.download = `gloow-base-backup-${todayISO()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Backup exportado');
  }
  if (e.target.id === 'copy-bk') {
    navigator.clipboard.writeText(JSON.stringify(state, null, 2))
      .then(() => toast('Backup copiado. Cole num arquivo .json para guardar.'))
      .catch(() => toast('O navegador bloqueou a cópia. Use Exportar backup.'));
  }
});
document.addEventListener('change', (e) => {
  if (e.target.id !== 'imp' || !e.target.files[0]) return;
  e.target.files[0].text().then((txt) => {
    try {
      const snap = snapshot();
      state = migrate(JSON.parse(txt)); flush();
      e.target.closest('dialog')?.close();
      go('#/'); toast('Backup importado', snap);
    } catch { toast('Esse arquivo não é um backup do Gloow Base. Escolha o arquivo .json exportado aqui.'); }
  });
});

/* ───────── Ações ───────── */
const actions = {
  'toggle-sidebar': () => { $('#sidebar').classList.toggle('open'); $('.scrim').classList.toggle('show'); },
  search: openSearch,
  settings: openSettings,
  'choose-me': chooseMe,
  'set-me': (el) => { state.me = el.dataset.id; save(); go(`#/pessoa/${el.dataset.id}`); },
  'add-person': () => personForm(),
  'edit-person': (el) => personForm(findPerson(el.dataset.id)),
  'add-sector': () => sectorForm(),
  'edit-sector': (el) => sectorForm(findSector(el.dataset.id)),
  'add-front': async (el) => {
    const sec = findSector(el.dataset.id);
    const name = await askText(`Nova frente em ${sec.name}`, 'Nome da frente', '', 'Criar frente');
    if (!name) return;
    const f = { id: uid(), name };
    sec.fronts.push(f); save(); go(`#/setor/${sec.id}/${f.id}`);
  },
  'open-task': (el) => openTask(el.dataset.id),
  'toggle-done': (el) => {
    const t = findTask(el.dataset.id);
    setStatus(t, t.status === 'done' ? 'todo' : 'done');
    render();
    if (t.status === 'done') { $(`.row[data-task="${t.id}"]`)?.classList.add('just-done'); toast('Demanda concluída'); }
  },
  'toggle-done-group': () => { ui.doneOpen = !ui.doneOpen; render(); },
  'set-view': (el) => { ui.view = el.dataset.v; render(); },
  'clear-examples': async () => {
    const ok = await confirmBox('Remover as demandas de exemplo?', 'Os setores e frentes continuam. Só as demandas de exemplo e a atividade delas saem.', 'Remover exemplos');
    if (!ok) return;
    const snap = snapshot();
    state.tasks = state.tasks.filter((t) => !t.example);
    state.activity = state.activity.filter((a) => !a.example);
    state.sectors.forEach((s) => syncMilestones(s, state, true));
    save(); render(); toast('Exemplos removidos', snap);
  },
  'clock-open': (el) => openClock(el),

  'toggle-page': (el, e) => { e?.preventDefault(); e?.stopPropagation(); const { page } = findPage(el.dataset.id); page.open = el.getAttribute('aria-expanded') !== 'true'; save(); renderSidebar(); },
  'add-subpage': () => {
    const { page } = findPage(route().id);
    const pg = newPage();
    (page.children = page.children || []).push(pg); page.open = true; save(); go(`#/pagina/${pg.id}`);
  },
  'import-notion': () => openNotionImport(),
  'toggle-folder': (el) => { const f = state.folders.find((x) => x.id === el.dataset.id); f.open = !f.open; save(); renderSidebar(); },
  'add-folder': async () => {
    const name = await askText('Nova pasta', 'Nome da pasta', '', 'Criar pasta');
    if (!name) return;
    state.folders.push({ id: uid(), name, open: true, pages: [] }); save(); renderSidebar();
  },
  'edit-folder': async (el) => {
    const f = state.folders.find((x) => x.id === el.dataset.id);
    const res = await modal({
      title: 'Editar pasta',
      body: `<div class="field"><label for="fname">Nome da pasta</label><input id="fname" value="${esc(f.name)}" required maxlength="60" autocomplete="off"></div>`,
      actions: [{ label: 'Apagar pasta', kind: 'danger', left: true, onClick: () => 'delete' }, { label: 'Cancelar' }, { label: 'Salvar', kind: 'primary', submit: true, onClick: (d) => $('#fname', d).value.trim() || false }],
    });
    if (!res) return;
    if (res === 'delete') {
      const n = countPages(f.pages);
      const ok = await confirmBox(`Apagar a pasta "${f.name}"?`, n ? `${plural(n, 'página dentro dela também será apagada', 'páginas dentro dela também serão apagadas')}.` : 'A pasta está vazia.', 'Apagar pasta');
      if (!ok) return;
      const snap = snapshot();
      const r = route();
      state.folders = state.folders.filter((x) => x !== f);
      save();
      if (r.kind === 'page' && !findPage(r.id).page) go('#/'); else render();
      toast('Pasta apagada', snap);
      return;
    }
    f.name = res; save(); render();
  },
  'add-page': (el) => {
    const f = state.folders.find((x) => x.id === el.dataset.id);
    const pg = newPage();
    f.pages.push(pg); f.open = true; save(); go(`#/pagina/${pg.id}`);
  },
  'pick-icon': async () => {
    const { doc } = docFor(route());
    const pick = await modal({ title: 'Escolha um ícone', body: `<div class="emoji-grid">${EMOJIS.map((e) => `<button type="button" data-emoji="${e}" aria-label="${e}">${e}</button>`).join('')}</div>`, actions: [{ label: 'Cancelar' }] });
    if (pick) { doc.icon = pick; doc.updated = now(); save(); render(); }
  },
  'del-doc': async () => {
    const r = route(); const { doc, person } = docFor(r);
    const what = r.kind === 'note' ? 'anotação' : 'página';
    const sub = r.kind === 'page' ? countPages(doc.children || []) : 0;
    const ok = await confirmBox(`Apagar esta ${what}?`, `"${doc.title || 'Sem título'}"${sub ? ` e ${plural(sub, 'subpágina', 'subpáginas')}` : ''} ${sub ? 'serão apagadas' : 'será apagada'}. Você pode desfazer logo em seguida.`, `Apagar ${what}`);
    if (!ok) return;
    const snap = snapshot();
    let back = '#/';
    if (person) { person.notes = person.notes.filter((x) => x !== doc); back = `#/pessoa/${person.id}/anotacoes`; } else {
      const { list, parent } = findPage(doc.id);
      list.splice(list.indexOf(doc), 1);
      if (parent) back = `#/pagina/${parent.id}`;
    }
    save(); go(back);
    toast(r.kind === 'note' ? 'Anotação apagada' : 'Página apagada', snap);
  },
  'add-meet': (el) => meetingForm(findPerson(el.dataset.p)),
  'edit-meet': (el) => { const p = findPerson(el.dataset.p); meetingForm(p, p.meetings.find((x) => x.id === el.dataset.id)); },
  'toggle-meet': (el) => { const m = findPerson(el.dataset.p).meetings.find((x) => x.id === el.dataset.id); m.done = !m.done; save(); render(); toast(m.done ? 'Reunião marcada como realizada' : 'Reunião reaberta'); },
  'del-meet': (el) => { const p = findPerson(el.dataset.p); const snap = snapshot(); p.meetings = p.meetings.filter((x) => x.id !== el.dataset.id); save(); render(); toast('Reunião apagada', snap); },
  'add-note': (el) => { const p = findPerson(el.dataset.p); const n = { id: uid(), title: '', html: '', color: '#FFFFFF', pinned: false, updated: now() }; p.notes.push(n); save(); go(`#/nota/${p.id}/${n.id}`); },
  'note-color': (el) => { const { doc } = docFor(route()); doc.color = el.dataset.c; save(); render(); },
  'pin-note': () => { const { doc } = docFor(route()); doc.pinned = !doc.pinned; save(); render(); toast(doc.pinned ? 'Anotação fixada no topo' : 'Anotação desafixada'); },
};

/* ───────── Eventos ───────── */
document.addEventListener('click', (e) => {
  const emoji = e.target.closest('[data-emoji]');
  if (emoji) { emoji.closest('dialog')._finish(emoji.dataset.emoji); return; }
  const pick = e.target.closest('[data-pick]');
  if (pick) { pick.closest('dialog')._finish(pick.dataset.pick); return; }
  if (!e.target.closest('.clock')) closeClocks();
  const el = e.target.closest('[data-act]');
  if (el && actions[el.dataset.act]) {
    if (el.tagName === 'A') e.preventDefault();
    actions[el.dataset.act](el, e);
    return;
  }
  const a = e.target.closest('a[href^="#"]');
  if (a && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); go(a.getAttribute('href')); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('.clock-pop')) { e.preventDefault(); e.stopPropagation(); const b = $('.clock-pop').parentElement.querySelector('.clock-btn'); closeClocks(); b?.focus(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
  const el = e.target.closest?.('[data-act][role=button]');
  if (el && (e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); actions[el.dataset.act](el, e); }
  if (e.key === 'Escape' && $('#sidebar').classList.contains('open')) closeSidebar();
}, true);
document.addEventListener('submit', (e) => {
  const form = e.target.closest('[data-form="capture"]');
  if (!form) return;
  e.preventDefault();
  const raw = form.q.value.trim();
  if (!raw) return;
  const p = parseCapture(raw, { sector: form.dataset.sector, front: form.dataset.front, person: form.dataset.person });
  if (!p.title) { toast('Escreva o que precisa ser feito antes dos atalhos.'); return; }
  const t = addTask(p);
  render();
  toast(`Demanda criada${findSector(t.sectorId) ? ` em ${findSector(t.sectorId).name}` : ''}`);
  $('[data-form="capture"] input[name=q]')?.focus();
});
document.addEventListener('input', (e) => {
  const form = e.target.closest?.('[data-form="capture"]');
  if (!form) return;
  $('[data-hint]', form).innerHTML = capturePreview(parseCapture(form.q.value, { sector: form.dataset.sector, front: form.dataset.front, person: form.dataset.person }));
});
document.addEventListener('change', (e) => {
  const st = e.target.closest?.('[data-status]');
  if (st && !st.closest('dialog')) {
    const t = findTask(st.dataset.status);
    setStatus(t, st.value);
    render();
    toast(st.value === 'done' ? 'Demanda concluída' : `Status: ${ST[st.value].label}`);
    return;
  }
  const f = e.target.closest?.('[data-filter]');
  if (f) { ui[f.dataset.filter] = f.value; render(); }
});
// arrastar no quadro
document.addEventListener('dragstart', (e) => {
  const c = e.target.closest?.('[data-drag]');
  if (!c) return;
  e.dataTransfer.setData('text/plain', c.dataset.drag);
  e.dataTransfer.effectAllowed = 'move';
  c.classList.add('dragging');
});
document.addEventListener('dragend', (e) => { e.target.closest?.('[data-drag]')?.classList.remove('dragging'); $$('.col.over').forEach((c) => c.classList.remove('over')); });
document.addEventListener('dragover', (e) => {
  const col = e.target.closest?.('[data-col]');
  if (!col) return;
  e.preventDefault();
  $$('.col.over').forEach((c) => c !== col && c.classList.remove('over'));
  col.classList.add('over');
});
document.addEventListener('drop', (e) => {
  const col = e.target.closest?.('[data-col]');
  if (!col) return;
  e.preventDefault();
  const t = findTask(e.dataTransfer.getData('text/plain'));
  if (!t || t.status === col.dataset.col) { col.classList.remove('over'); return; }
  setStatus(t, col.dataset.col);
  render();
  toast(t.status === 'done' ? 'Demanda concluída' : `Status: ${ST[t.status].label}`);
});
function closeSidebar() { $('#sidebar').classList.remove('open'); $('.scrim').classList.remove('show'); }

(async () => {
  state = await load();
  flush();
  render();
  try { navigator.storage?.persist?.(); } catch (e) { /* opcional */ }
})();
})();
