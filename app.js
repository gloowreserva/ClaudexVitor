/* Gloow Base: protótipo. Os dados ficam no localStorage do navegador de quem usa. */
(() => {
'use strict';

/* ───────── Utilidades ───────── */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const now = () => Date.now();
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const dayDiff = (iso) => Math.round((Date.parse(iso) - Date.parse(todayISO())) / 864e5);
const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const dayNum = (iso) => Number(iso.split('-')[2]);
const fmtDay = (iso) => `dia ${dayNum(iso)}`;
const fmtTime = (t) => { if (!t) return ''; const [h, m] = t.split(':'); return `${Number(h)}h${m === '00' ? '' : m}`; };
const nowHHMM = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
// "Hoje", "Amanhã", "Ontem" ou "Dia 6"
function dayLabel(iso) {
  const d = dayDiff(iso);
  if (d === 0) return 'Hoje';
  if (d === 1) return 'Amanhã';
  if (d === -1) return 'Ontem';
  return `Dia ${dayNum(iso)}`;
}
const pad = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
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
const dayField = (name, value = '', extra = '') => `<input class="input day" name="${name}" value="${value}" inputmode="numeric" maxlength="2" placeholder="Dia" autocomplete="off" ${extra}>`;
const clockField = (name, value = '', label = 'Horário') => `<div class="clock">
  <input type="hidden" name="${name}" value="${value}">
  <button type="button" class="input clock-btn${value ? ' has' : ''}" data-act="clock-open" aria-haspopup="dialog" aria-expanded="false" aria-label="${label}">${icon('clock')}<span>${value ? fmtTime(value) : label}</span></button>
</div>`;
const isLate = (t) => !t.done && !!t.due && (dayDiff(t.due) < 0 || (dayDiff(t.due) === 0 && !!t.time && t.time < nowHHMM()));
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

const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const ICONS = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  home: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
  more: '<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  note: '<path d="M6 4h9l4 4v12H6z"/><path d="M14.5 4v4.5H19M9 13h6M9 16.5h4"/>',
  db: '<ellipse cx="12" cy="6.5" rx="7" ry="2.8"/><path d="M5 6.5v11c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-11M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8"/>',
  pin: '<path d="M9 3h6l-1 6 4 3v2H6v-2l4-3z" /><path d="M12 14v7"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  back: '<path d="m14.5 6-6 6 6 6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  team: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M16.5 14.2c2.3.2 3.7 1.8 4 4.3"/>',
};
const SPARKLE = '<path d="M12 0C12.7 7 17 11.3 24 12 17 12.7 12.7 17 12 24 11.3 17 7 12.7 0 12 7 11.3 11.3 7 12 0Z"/>';
const sparkles = () => `<div class="sparkles" aria-hidden="true">${['s1', 's2', 's3'].map((c) => `<svg class="${c}" viewBox="0 0 24 24">${SPARKLE}</svg>`).join('')}</div>`;

const PERSON_COLORS = [
  ['Rosa', '#FFA8C5'], ['Lavanda', '#CBB8F2'], ['Pêssego', '#FFC6A5'],
  ['Menta', '#A9E2C6'], ['Céu', '#A9CEF2'], ['Mel', '#F5DA8A'],
];
const NOTE_COLORS = [
  ['Branco', '#FFFFFF'], ['Rosa', '#FFE3EC'], ['Lavanda', '#EFE8FC'],
  ['Pêssego', '#FFEADD'], ['Menta', '#E3F5EC'], ['Céu', '#E4EFFB'],
];
const EMOJIS = ['📄', '✨', '🌸', '💗', '🎬', '📸', '🗓️', '🚀', '💡', '📌', '🎯', '📣', '🧠', '🛠️', '📊', '💬',
  '🎨', '🎵', '📚', '✅', '⭐', '🔥', '🌙', '☕', '🧾', '🤝', '📝', '🎁', '🪄', '🦄', '🍓', '🌈'];

/* ───────── Dados ───────── */
const KEY = 'gloow-base-v1';

function seed() {
  const t = now();
  const page = (icon, title, html, ago = 0) => ({ id: uid(), icon, title, html, updated: t - ago });
  return {
    people: [],
    folders: [
      { id: uid(), name: 'Boas-vindas', open: true, pages: [
        page('✨', 'Como usar o Gloow Base',
          '<p>Este é o caderno da equipe Gloow. Tudo que você escreve aqui fica salvo neste navegador.</p>' +
          '<h2>Seu perfil</h2><p>Em <b>Equipe</b>, no menu, crie seu perfil com seu nome. Nele você tem três abas:</p>' +
          '<ul><li><b>Demandas</b>: o que você precisa entregar, com prazo.</li><li><b>Reuniões</b>: o que está agendado e o que já aconteceu.</li><li><b>Anotações</b>: ideias soltas, no estilo de bloco de notas.</li></ul>' +
          '<p>No topo do perfil aparecem os números: demandas concluídas e reuniões realizadas.</p>' +
          '<h2>Pastas</h2><p>As pastas guardam páginas da equipe toda, como processos e roteiros.</p>' +
          '<h2>Atalhos de escrita</h2><ul class="checklist"><li class="checked">Digite <b>#</b> e espaço para criar um título</li><li>Digite <b>-</b> e espaço para criar uma lista</li><li>Digite <b>[]</b> e espaço para criar um checklist</li><li>Use <b>Ctrl K</b> para buscar qualquer coisa</li></ul>', 3600e3 * 30),
      ] },
      { id: uid(), name: 'Conteúdo', open: true, pages: [
        page('🎬', 'Ideias de vídeos',
          '<p>Banco de ideias para os próximos vídeos do Gloow. Joga aqui sem filtro, a gente escolhe depois.</p>' +
          '<h2>Em alta</h2><ul><li>Antes e depois usando o app em 30 segundos</li><li>3 erros que todo mundo comete ao começar</li><li>Um dia na rotina da equipe Gloow</li></ul>' +
          '<h2>Para testar</h2><ul><li>Formato pergunta e resposta com a comunidade</li><li>Série curta de dicas, uma por dia</li></ul>', 3600e3 * 5),
        page('🗓️', 'Calendário de posts',
          '<h2>Esta semana</h2><ul class="checklist"><li class="checked">Segunda: carrossel de novidades</li><li class="checked">Quarta: vídeo curto de dica</li><li>Sexta: bastidores da equipe</li></ul>' +
          '<h2>Próxima semana</h2><ul class="checklist"><li>Definir tema da campanha</li><li>Gravar dois vídeos de tutorial</li></ul>', 3600e3 * 26),
      ] },
      { id: uid(), name: 'Produto', open: false, pages: [
        page('🚀', 'Roadmap do app',
          '<p>Visão geral do que vem por aí no Gloow App.</p>' +
          '<h2>Agora</h2><ul><li>Nova tela inicial</li><li>Melhorias no cadastro</li></ul>' +
          '<h2>Em seguida</h2><ul><li>Notificações personalizadas</li><li>Modo escuro</li></ul>' +
          '<blockquote>Prioridades revisadas na reunião de produto de toda segunda.</blockquote>', 3600e3 * 50),
      ] },
    ],
  };
}

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.folders) && Array.isArray(d.people)) return d;
  } catch (e) { /* dados corrompidos: volta ao início */ }
  return seed();
}
let state = load();
let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 200);
}
function flush() { clearTimeout(saveTimer); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* navegador sem armazenamento: segue só na memória */ } }
window.addEventListener('beforeunload', flush);
const snapshot = () => JSON.stringify(state);
const restore = (snap) => { state = JSON.parse(snap); flush(); render(); };

const findPerson = (id) => state.people.find((p) => p.id === id);
const findPage = (id) => { for (const f of state.folders) { const p = f.pages.find((x) => x.id === id); if (p) return { page: p, folder: f }; } return {}; };

function stats(p) {
  const total = p.tasks.length;
  const done = p.tasks.filter((t) => t.done).length;
  const late = p.tasks.filter(isLate).length;
  const held = p.meetings.filter((m) => m.done).length;
  const upcoming = p.meetings.filter((m) => !m.done).length;
  return { total, done, open: total - done, late, held, upcoming, pct: total ? Math.round((done / total) * 100) : 0 };
}
const initial = (name) => (name.trim()[0] || '?').toUpperCase();
const avatar = (p, size = '') => `<span class="avatar ${size}" style="--av:${p.color}" aria-hidden="true">${esc(initial(p.name))}</span>`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* ───────── Rotas ───────── */
function route() {
  const p = current.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (p[0] === 'pessoa' && findPerson(p[1])) return { type: 'person', id: p[1], tab: ['demandas', 'reunioes', 'anotacoes'].includes(p[2]) ? p[2] : 'demandas' };
  if (p[0] === 'pagina' && findPage(p[1]).page) return { type: 'doc', kind: 'page', id: p[1] };
  if (p[0] === 'nota' && findPerson(p[1])?.notes.some((n) => n.id === p[2])) return { type: 'doc', kind: 'note', personId: p[1], id: p[2] };
  return { type: 'home' };
}
// A tela atual fica numa variável; o endereço do navegador acompanha quando é possível.
let current = location.hash;
function go(hash) {
  const changed = hash !== current;
  current = hash;
  if (changed) { try { history.pushState(null, '', hash); } catch (e) { /* frame sem histórico */ } }
  render();
  if (changed) $('#main').scrollTop = 0;
}
window.addEventListener('popstate', () => { current = location.hash; render(); });
window.addEventListener('hashchange', () => { if (location.hash !== current) { current = location.hash; render(); } });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || a.dataset.act) return;
  e.preventDefault();
  go(a.getAttribute('href'));
});

const ui = { taskFilter: 'abertas' };

/* ───────── Render ───────── */
function render() {
  const r = route();
  renderSidebar(r);
  const main = $('#main');
  if (r.type === 'person') main.innerHTML = viewPerson(r);
  else if (r.type === 'doc') { main.innerHTML = viewDoc(r); setupEditor(r); }
  else main.innerHTML = viewHome();
  document.title = r.type === 'home' ? 'Gloow Base' : `${titleFor(r)} | Gloow Base`;
  closeSidebar();
}
function titleFor(r) {
  if (r.type === 'person') return findPerson(r.id).name;
  if (r.kind === 'page') return findPage(r.id).page.title || 'Sem título';
  return findPerson(r.personId).notes.find((n) => n.id === r.id).title || 'Anotação';
}

function renderSidebar(r = route()) {
  const isActive = (cond) => (cond ? ' active" aria-current="page' : '');
  const people = state.people.map((p) => {
    const s = stats(p);
    const activeP = (r.type === 'person' && r.id === p.id) || (r.kind === 'note' && r.personId === p.id);
    return `<a class="nav-item${isActive(activeP)}" href="#/pessoa/${p.id}">${avatar(p)}<span class="grow">${esc(p.name)}</span>${s.open ? `<span class="count" title="Demandas abertas">${s.open}</span>` : ''}</a>`;
  }).join('');

  const folders = state.folders.map((f) => `
    <div class="folder${f.open ? ' open' : ''}">
      <div class="nav-item folder-row" role="button" tabindex="0" data-act="toggle-folder" data-id="${f.id}" aria-expanded="${f.open}">
        <span class="chev">${icon('chev')}</span><span class="folder-ico">${icon('folder')}</span><span class="grow">${esc(f.name)}</span>
        <span class="row-actions">
          <button class="icon-btn sm" data-act="add-page" data-id="${f.id}" aria-label="Nova página em ${esc(f.name)}">${icon('plus')}</button>
          <button class="icon-btn sm" data-act="edit-folder" data-id="${f.id}" aria-label="Editar pasta ${esc(f.name)}">${icon('more')}</button>
        </span>
      </div>
      ${f.open ? (f.pages.length ? f.pages.map((p) => `<a class="nav-item page${isActive(r.kind === 'page' && r.id === p.id)}" href="#/pagina/${p.id}"><span class="emoji">${p.icon}</span><span class="grow">${esc(p.title || 'Sem título')}</span></a>`).join('') : '<div class="folder-empty">Nenhuma página ainda</div>') : ''}
    </div>`).join('');

  $('#sidebar').innerHTML = `
    <div class="brand"><img src="assets/logo.png" alt=""><span>Gloow Base</span></div>
    <button class="search-btn" data-act="search">${icon('search')}<span>Buscar</span><kbd>Ctrl K</kbd></button>
    <a class="nav-item${isActive(r.type === 'home')}" href="#/">${icon('home')}<span class="grow">Início</span></a>
    <div class="side-section">
      <div class="side-head"><span>Equipe</span><button class="icon-btn sm" data-act="add-person" aria-label="Adicionar pessoa">${icon('plus')}</button></div>
      ${people || `<button class="nav-ghost" data-act="add-person">${icon('plus')} Criar meu perfil</button>`}
    </div>
    <div class="side-section">
      <div class="side-head"><span>Pastas</span><button class="icon-btn sm" data-act="add-folder" aria-label="Nova pasta">${icon('plus')}</button></div>
      ${folders || `<button class="nav-ghost" data-act="add-folder">${icon('plus')} Nova pasta</button>`}
    </div>
    <div class="side-foot"><button class="nav-item" data-act="settings">${icon('db')}<span class="grow">Dados e backup</span></button></div>`;
}

/* Início */
function viewHome() {
  const d = new Date();
  const h = d.getHours();
  const hello = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const people = state.people;
  const tot = people.map(stats).reduce((a, s) => ({ done: a.done + s.done, total: a.total + s.total, held: a.held + s.held, upcoming: a.upcoming + s.upcoming }), { done: 0, total: 0, held: 0, upcoming: 0 });

  const team = people.length ? `
    <div class="stats">
      <div class="stat"><div class="stat-num">${tot.done}<small> de ${tot.total}</small></div><div class="stat-label">demandas concluídas pela equipe</div><div class="bar"><i style="width:${tot.total ? (tot.done / tot.total) * 100 : 0}%"></i></div></div>
      <div class="stat lav"><div class="stat-num">${tot.held}</div><div class="stat-label">${tot.held === 1 ? 'reunião realizada' : 'reuniões realizadas'}</div></div>
      <div class="stat"><div class="stat-num">${tot.upcoming}</div><div class="stat-label">${tot.upcoming === 1 ? 'reunião agendada' : 'reuniões agendadas'}</div></div>
    </div>
    <section class="section">
      <h2 class="section-title">Equipe</h2>
      <div class="team-grid">
        ${people.map((p) => { const s = stats(p); return `
          <a class="person-card" href="#/pessoa/${p.id}">
            <div class="top">${avatar(p, 'md')}<div><h3>${esc(p.name)}</h3><div class="meta">${s.open ? plural(s.open, 'demanda aberta', 'demandas abertas') : 'Nenhuma demanda aberta'}</div></div></div>
            <div class="line"><span>${s.done} de ${s.total} concluídas</span><span>${s.pct}%</span></div>
            <div class="bar"><i style="width:${s.pct}%"></i></div>
          </a>`; }).join('')}
        <button class="add-card" data-act="add-person">${icon('plus')}Adicionar pessoa</button>
      </div>
    </section>` : `
    <section class="section">
      <div class="empty">
        <h3>Ninguém da equipe por aqui ainda</h3>
        <p>Crie seu perfil para organizar suas demandas, reuniões e anotações num lugar só.</p>
        <button class="btn primary" data-act="add-person">${icon('plus')}Criar meu perfil</button>
      </div>
    </section>`;

  const recent = [
    ...state.folders.flatMap((f) => f.pages.map((p) => ({ emoji: p.icon, title: p.title || 'Sem título', where: f.name, updated: p.updated, href: `#/pagina/${p.id}` }))),
    ...people.flatMap((pe) => pe.notes.map((n) => ({ emoji: '📝', title: n.title || 'Anotação sem título', where: `Anotações de ${pe.name}`, updated: n.updated, href: `#/nota/${pe.id}/${n.id}` }))),
  ].sort((a, b) => b.updated - a.updated).slice(0, 6);

  return `
    <div class="view home">
      <header class="glow">${sparkles()}
        <div class="wrap">
          <p class="date-line">${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES_LONGOS[d.getMonth()]}</p>
          <h1 class="display">${hello}, equipe Gloow</h1>
          <p class="lede">Demandas, reuniões e anotações de cada pessoa, e as páginas que a equipe divide.</p>
        </div>
      </header>
      <div class="wrap">
        ${team}
        ${recent.length ? `<section class="section"><h2 class="section-title">Editados recentemente</h2><ul class="recent">${recent.map((x) => `
          <li><a href="${x.href}"><span class="emoji">${x.emoji}</span><span class="grow"><span>${esc(x.title)}</span><br><span class="where">${esc(x.where)}</span></span><time>${relTime(x.updated)}</time></a></li>`).join('')}</ul></section>` : ''}
      </div>
    </div>`;
}

/* Perfil */
function viewPerson(r) {
  const p = findPerson(r.id);
  const s = stats(p);
  const tabs = [['demandas', 'Demandas', s.open], ['reunioes', 'Reuniões', s.upcoming], ['anotacoes', 'Anotações', p.notes.length]];
  const lede = s.total
    ? `${s.open ? plural(s.open, 'demanda aberta', 'demandas abertas') : 'Tudo em dia por aqui'}${s.late ? `, ${s.late} ${s.late === 1 ? 'atrasada' : 'atrasadas'}` : ''}.`
    : 'Comece adicionando sua primeira demanda.';
  return `
    <div class="view person">
      <header class="glow">${sparkles()}
        <div class="wrap">
          <div class="person-head">
            ${avatar(p, 'xl')}
            <div class="grow"><h1 class="display">${esc(p.name)}</h1><p class="lede">${lede}</p></div>
            <button class="btn ghost small" data-act="edit-person" data-id="${p.id}">${icon('edit')}Editar perfil</button>
          </div>
        </div>
      </header>
      <div class="wrap">
        <div class="stats">
          <div class="stat"><div class="stat-num">${s.done}<small> de ${s.total}</small></div><div class="stat-label">demandas concluídas</div><div class="bar" role="progressbar" aria-valuenow="${s.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso das demandas"><i style="width:${s.pct}%"></i></div></div>
          <div class="stat lav"><div class="stat-num">${s.held}</div><div class="stat-label">${s.held === 1 ? 'reunião realizada' : 'reuniões realizadas'}</div></div>
          <div class="stat"><div class="stat-num">${s.upcoming}</div><div class="stat-label">${s.upcoming === 1 ? 'reunião agendada' : 'reuniões agendadas'}</div></div>
        </div>
        <nav class="tabs" aria-label="Seções do perfil">
          ${tabs.map(([k, label, n]) => `<a class="tab${r.tab === k ? ' active' : ''}" href="#/pessoa/${p.id}/${k}"${r.tab === k ? ' aria-current="page"' : ''}>${label}${n ? `<span class="pill">${n}</span>` : ''}</a>`).join('')}
        </nav>
        <div class="tab-panel">${r.tab === 'reunioes' ? panelMeetings(p) : r.tab === 'anotacoes' ? panelNotes(p) : panelTasks(p)}</div>
      </div>
    </div>`;
}

function panelTasks(p) {
  const f = ui.taskFilter;
  const open = p.tasks.filter((t) => !t.done);
  const done = p.tasks.filter((t) => t.done);
  const byDue = (a, b) => `${a.due || '9999'}${a.time || '99'}`.localeCompare(`${b.due || '9999'}${b.time || '99'}`) || a.created - b.created;
  const list = f === 'abertas' ? open.sort(byDue) : f === 'concluidas' ? done.sort((a, b) => b.doneAt - a.doneAt) : [...open.sort(byDue), ...done];
  const empties = {
    abertas: p.tasks.length ? ['Nada pendente', 'Todas as demandas foram concluídas. Adicione uma nova quando aparecer.'] : ['Nenhuma demanda ainda', 'Escreva acima o que precisa ser feito e aperte Enter.'],
    concluidas: ['Nada concluído ainda', 'Marque uma demanda como feita e ela aparece aqui.'],
    todas: ['Nenhuma demanda ainda', 'Escreva acima o que precisa ser feito e aperte Enter.'],
  };
  return `
    <form class="add-row" data-form="add-task" data-id="${p.id}">
      <input class="input" name="title" placeholder="Nova demanda" aria-label="Nova demanda" autocomplete="off" required>
      ${dayField('due', '', 'aria-label="Dia da entrega (opcional)" title="Dia da entrega, ex.: 21"')}
      ${clockField('time', '', 'Até que horas')}
      <button class="btn primary">${icon('plus')}Adicionar</button>
    </form>
    <div class="seg" role="group" aria-label="Filtrar demandas">
      ${[['abertas', `Abertas (${open.length})`], ['concluidas', `Concluídas (${done.length})`], ['todas', 'Todas']].map(([k, l]) => `<button class="${f === k ? 'on' : ''}" data-act="filter" data-f="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}
    </div>
    ${list.length ? `<ul class="task-list">${list.map((t) => {
      const d = t.due ? dayDiff(t.due) : null;
      const late = isLate(t);
      const cls = late ? ' late' : !t.done && d === 0 ? ' today' : '';
      const label = t.due ? `${late ? `Atrasada, ${dayLabel(t.due).toLowerCase()}` : dayLabel(t.due)}${t.time ? `, até ${fmtTime(t.time)}` : ''}` : '';
      return `<li class="task${t.done ? ' done' : ''}" data-id="${t.id}">
        <button class="check" data-act="toggle-task" data-p="${p.id}" data-id="${t.id}" aria-pressed="${!!t.done}" aria-label="${t.done ? 'Reabrir' : 'Concluir'}: ${esc(t.title)}">${icon('check')}</button>
        <span class="task-title" contenteditable="plaintext-only" spellcheck="false" data-edit="task" data-p="${p.id}" data-id="${t.id}" role="textbox" aria-label="Título da demanda">${esc(t.title)}</span>
        ${t.due ? `<span class="due${cls}" title="Prazo">${label}</span>` : ''}
        <button class="icon-btn sm" data-act="del-task" data-p="${p.id}" data-id="${t.id}" aria-label="Apagar demanda">${icon('trash')}</button>
      </li>`;
    }).join('')}</ul>` : `<div class="empty"><h3>${empties[f][0]}</h3><p>${empties[f][1]}</p></div>`}`;
}

function panelMeetings(p) {
  const up = p.meetings.filter((m) => !m.done).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const held = p.meetings.filter((m) => m.done).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  const card = (m) => {
    const da = dayNum(m.date);
    const wd = DIAS_CURTOS[new Date(`${m.date}T12:00`).getDay()].toLowerCase();
    const when = `${dayLabel(m.date)}${m.time ? `, às ${fmtTime(m.time)}` : ''}`;
    return `<article class="meet${m.done ? ' done' : ''}">
      <div class="meet-date" aria-hidden="true"><b>${da}</b><span>${wd}</span></div>
      <div class="meet-body">
        <h4>${esc(m.title)}</h4>
        <div class="meet-when">${when}${m.with ? `, com ${esc(m.with)}` : ''}</div>
        ${m.agenda ? `<p class="meet-agenda">${esc(m.agenda)}</p>` : ''}
      </div>
      <div class="actions">
        ${m.done ? `<span class="badge-done">Realizada</span><button class="btn ghost small" data-act="toggle-meet" data-p="${p.id}" data-id="${m.id}">Reabrir</button>`
          : `<button class="btn ghost small" data-act="toggle-meet" data-p="${p.id}" data-id="${m.id}">${icon('check')}Marcar como realizada</button>`}
        <button class="icon-btn sm" data-act="edit-meet" data-p="${p.id}" data-id="${m.id}" aria-label="Editar reunião">${icon('edit')}</button>
        <button class="icon-btn sm" data-act="del-meet" data-p="${p.id}" data-id="${m.id}" aria-label="Apagar reunião">${icon('trash')}</button>
      </div>
    </article>`;
  };
  return `
    <div class="panel-head"><span></span><button class="btn primary" data-act="add-meet" data-p="${p.id}">${icon('calendar')}Agendar reunião</button></div>
    ${!p.meetings.length ? `<div class="empty"><h3>Nenhuma reunião agendada</h3><p>Agende a próxima reunião com data, hora e pauta. Depois marque como realizada para ela entrar na contagem.</p></div>` : ''}
    ${up.length ? `<h3 class="sub-title">Próximas</h3>${up.map(card).join('')}` : ''}
    ${held.length ? `<h3 class="sub-title">Realizadas</h3>${held.map(card).join('')}` : ''}`;
}

function panelNotes(p) {
  const notes = [...p.notes].sort((a, b) => (b.pinned - a.pinned) || b.updated - a.updated);
  return `
    <button class="quick-note" data-act="add-note" data-p="${p.id}">${icon('note')}Escreva uma anotação</button>
    ${notes.length ? `<div class="notes-grid">${notes.map((n) => {
      const txt = plainText(n.html);
      return `<a class="note-card" href="#/nota/${p.id}/${n.id}" style="--note:${n.color}">
        ${n.pinned ? `<span class="pin" title="Fixada">${icon('pin')}</span>` : ''}
        ${n.title ? `<h4>${esc(n.title)}</h4>` : ''}
        <p>${esc(txt.slice(0, 320)) || '<span style="color:var(--tinta-2)">Anotação vazia</span>'}</p>
        <div class="when">${relTime(n.updated)}</div>
      </a>`;
    }).join('')}</div>` : `<div class="empty"><h3>Nenhuma anotação ainda</h3><p>Guarde ideias, links e lembretes rápidos. Cada anotação pode ter uma cor.</p></div>`}`;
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
    : `<span>${esc(folder.name)}</span>`;
  const tools = [
    ['bold', '<b>B</b>', 'Negrito (Ctrl B)'], ['italic', '<i>I</i>', 'Itálico (Ctrl I)'], ['strikeThrough', '<s>S</s>', 'Riscado'], 'sep',
    ['h2', 'Título', 'Título'], ['h3', 'Subtítulo', 'Subtítulo'], ['p', 'Texto', 'Texto normal'], 'sep',
    ['ul', '• Lista', 'Lista'], ['ol', '1. Lista', 'Lista numerada'], ['check', '☑ Checklist', 'Checklist'], ['quote', '❝ Citação', 'Citação'],
  ];
  return `
    <div class="view doc">
      <header class="glow${isNote ? ' tint-note' : ''}" ${isNote ? `style="--note:${doc.color === '#FFFFFF' ? 'var(--petala)' : doc.color}"` : ''}>${sparkles()}
        <div class="wrap narrow">
          <nav class="crumbs" aria-label="Você está em">${crumbs}</nav>
          ${isNote ? '' : `<button class="doc-icon" data-act="pick-icon" aria-label="Trocar ícone da página">${doc.icon}</button>`}
          <h1 class="display doc-title" contenteditable="plaintext-only" spellcheck="false" data-placeholder="${isNote ? 'Título da anotação' : 'Sem título'}" role="textbox" aria-label="Título">${esc(doc.title)}</h1>
          <div class="doc-meta">
            <span id="edited">Editado ${relTime(doc.updated)}</span>
            <span class="spacer"></span>
            ${isNote ? `
              <span class="swatches" role="group" aria-label="Cor da anotação">${NOTE_COLORS.map(([n, c]) => `<button class="swatch${doc.color === c ? ' on' : ''}" style="--sw:${c}" data-act="note-color" data-c="${c}" aria-label="${n}" aria-pressed="${doc.color === c}"></button>`).join('')}</span>
              <button class="btn ghost small" data-act="pin-note" aria-pressed="${!!doc.pinned}">${icon('pin')}${doc.pinned ? 'Desafixar' : 'Fixar'}</button>` : ''}
            <button class="btn danger small" data-act="del-doc">${icon('trash')}Apagar</button>
          </div>
        </div>
      </header>
      <div class="wrap narrow">
        <div class="toolbar" role="toolbar" aria-label="Formatação">
          ${tools.map((t) => (t === 'sep' ? '<span class="sep"></span>' : `<button type="button" data-cmd="${t[0]}" title="${t[2]}" aria-label="${t[2]}">${t[1]}</button>`)).join('')}
        </div>
        <div class="editor" contenteditable="true" data-placeholder="Comece a escrever…" role="textbox" aria-multiline="true" aria-label="Conteúdo">${doc.html}</div>
      </div>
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

  title.addEventListener('input', () => {
    doc.title = title.textContent.replace(/\n/g, ' ');
    touch();
    renderSidebar(r);
    document.title = `${doc.title || 'Sem título'} | Gloow Base`;
  });
  title.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); editor.focus(); } });
  editor.addEventListener('input', (e) => {
    if (e.inputType === 'insertParagraph') {
      const b = getSelection().anchorNode?.parentElement?.closest('h2, h3, blockquote') || (getSelection().anchorNode?.nodeType === 1 && getSelection().anchorNode.closest('h2, h3, blockquote'));
      if (b && !b.textContent.replace(/\u200B/g, '').trim()) document.execCommand('formatBlock', false, '<p>');
    }
    doc.html = editor.innerHTML; checkEmpty(); touch();
  });

  // Atalhos tipo Markdown no começo da linha: "# ", "## ", "- ", "1. ", "[] ", "> "
  editor.addEventListener('keydown', (e) => {
    if (e.key !== ' ') return;
    const sel = getSelection();
    if (!sel.rangeCount || !sel.isCollapsed) return;
    const node = sel.anchorNode;
    if (!node || node.nodeType !== 3) return;
    const before = node.textContent.slice(0, sel.anchorOffset);
    const map = { '#': 'h2', '##': 'h3', '-': 'ul', '*': 'ul', '1.': 'ol', '[]': 'check', '>': 'quote' };
    const cmd = map[before];
    if (!cmd) return;
    const block = node.parentElement.closest('p, h2, h3, div, li, blockquote');
    if (block && block !== editor && !block.textContent.startsWith(before)) return;
    e.preventDefault();
    sel.setBaseAndExtent(node, 0, node, before.length);
    document.execCommand('delete');
    runCmd(cmd);
  });

  // marcar itens do checklist clicando na caixinha
  editor.addEventListener('click', (e) => {
    const li = e.target.closest('ul.checklist > li');
    if (!li) return;
    if (e.clientX - li.getBoundingClientRect().left > 26) return;
    li.classList.toggle('checked');
    doc.html = editor.innerHTML; touch();
  });

  $$('.toolbar [data-cmd]').forEach((b) => {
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
      case 'ul': {
        const l = inList(); if (l?.classList.contains('checklist')) l.classList.remove('checklist');
        else document.execCommand('insertUnorderedList'); break;
      }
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
    const sel = getSelection();
    const node = sel.anchorNode; const off = sel.anchorOffset;
    bad.forEach((l) => { const wrap = l.parentElement; if (wrap.isConnected) wrap.replaceWith(...wrap.childNodes); });
    if (node && editor.contains(node)) sel.collapse(node, off);
  }

  if (!doc.title) title.focus();
}

/* ───────── Janelas ───────── */
function modal({ title, body, actions = [], wide = false, cls = '' }) {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = `modal ${wide ? 'wide' : ''} ${cls}`;
    dlg.innerHTML = `<form method="dialog">
      <div class="modal-body">${title ? `<h2>${title}</h2>` : ''}${body}</div>
      ${actions.length ? `<div class="modal-actions">${actions.map((a, i) => `<button class="btn ${a.kind || 'ghost'} ${a.left ? 'left' : ''}" value="${i}" ${a.submit ? '' : 'formnovalidate'} type="${a.submit ? 'submit' : 'button'}" data-i="${i}">${a.label}</button>`).join('')}</div>` : ''}
    </form>`;
    document.body.append(dlg);
    let result = null;
    const form = $('form', dlg);
    const finish = (val) => { result = val; dlg.close(); };
    form.addEventListener('submit', (e) => {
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
    dlg.showModal();
    const first = $('input:not([type=radio]):not([type=file]), textarea', dlg);
    if (first) { first.focus(); first.select?.(); }
    dlg._finish = finish;
  });
}
const confirmBox = (title, text, cta) => modal({
  title: esc(title), body: `<p>${esc(text)}</p>`,
  actions: [{ label: 'Cancelar' }, { label: esc(cta), kind: 'primary', submit: true, onClick: () => true }],
});
const askText = (title, label, value = '', cta = 'Salvar') => modal({
  title: esc(title),
  body: `<div class="field"><label for="ask">${esc(label)}</label><input id="ask" name="v" value="${esc(value)}" required maxlength="80" autocomplete="off"></div>`,
  actions: [{ label: 'Cancelar' }, { label: esc(cta), kind: 'primary', submit: true, onClick: (d) => $('#ask', d).value.trim() || false }],
});

function toast(msg, undoSnap) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${esc(msg)}</span>${undoSnap ? '<button type="button">Desfazer</button>' : ''}`;
  $('#toasts').replaceChildren(el);
  const kill = () => el.remove();
  if (undoSnap) $('button', el).addEventListener('click', () => { restore(undoSnap); kill(); });
  setTimeout(kill, 5000);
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
    return { name, color: $('input[name=color]:checked', d).value };
  } });
  const res = await modal({
    title: p ? 'Editar perfil' : 'Novo perfil',
    body: `<div class="field"><label for="pname">Nome</label><input id="pname" value="${esc(p?.name || '')}" placeholder="Como a equipe te chama" maxlength="40" required autocomplete="off"></div>
      <div class="field"><label id="clabel">Cor</label><div class="color-pick" role="radiogroup" aria-labelledby="clabel">${PERSON_COLORS.map(([n, c]) => `<label title="${n}"><input type="radio" name="color" value="${c}" aria-label="${n}" ${c === color ? 'checked' : ''}><span style="--sw:${c}"></span></label>`).join('')}</div></div>`,
    actions,
  });
  if (!res) return;
  if (res === 'delete') {
    const ok = await confirmBox(`Apagar o perfil de ${p.name}?`, 'As demandas, reuniões e anotações dessa pessoa também serão apagadas.', 'Apagar perfil');
    if (!ok) return;
    const snap = snapshot();
    state.people = state.people.filter((x) => x.id !== p.id);
    save(); go('#/'); toast('Perfil apagado', snap);
    return;
  }
  if (p) { Object.assign(p, res); save(); render(); toast('Perfil salvo'); }
  else {
    const np = { id: uid(), ...res, tasks: [], meetings: [], notes: [] };
    state.people.push(np); save(); go(`#/pessoa/${np.id}`); toast('Perfil criado');
  }
}

/* Reunião */
async function meetingForm(p, m) {
  const res = await modal({
    title: m ? 'Editar reunião' : 'Agendar reunião',
    wide: true,
    body: `
      <div class="field"><label for="mt">Assunto</label><input id="mt" value="${esc(m?.title || '')}" placeholder="Ex.: Alinhamento de conteúdo" required maxlength="100" autocomplete="off"></div>
      <div class="field-row">
        <div class="field"><label for="md">Dia</label>${dayField('md', m ? dayNum(m.date) : '', 'id="md" placeholder="Ex.: 21" required')}</div>
        <div class="field"><label>Hora</label>${clockField('mh', m?.time || '', 'Escolher hora')}</div>
      </div>
      <div class="field"><label for="mw">Com quem (opcional)</label><input id="mw" value="${esc(m?.with || '')}" placeholder="Ex.: equipe de design" maxlength="80" autocomplete="off"></div>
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
  if (m) { Object.assign(m, res); toast('Reunião salva'); }
  else { p.meetings.push({ id: uid(), done: false, ...res }); toast('Reunião agendada'); }
  save(); render();
}

/* Busca */
function openSearch() {
  if ($('dialog.search')) return;
  const items = [
    ...state.people.map((p) => ({ g: 'Pessoas', emoji: avatar(p), t: p.name, s: 'Perfil', href: `#/pessoa/${p.id}` })),
    ...state.people.flatMap((p) => p.tasks.map((t) => ({ g: 'Demandas', emoji: t.done ? '✅' : '⬜', t: t.title, s: `${p.name}${t.due ? `, entrega ${fmtDay(t.due)}${t.time ? ` até ${fmtTime(t.time)}` : ''}` : ''}`, href: `#/pessoa/${p.id}/demandas` }))),
    ...state.people.flatMap((p) => p.meetings.map((m) => ({ g: 'Reuniões', emoji: '📅', t: m.title, s: `${p.name}, ${fmtDay(m.date)}${m.time ? ` às ${fmtTime(m.time)}` : ''}`, body: `${m.agenda || ''} ${m.with || ''}`, href: `#/pessoa/${p.id}/reunioes` }))),
    ...state.people.flatMap((p) => p.notes.map((n) => ({ g: 'Anotações', emoji: '📝', t: n.title || 'Anotação sem título', s: `Anotações de ${p.name}`, body: plainText(n.html), href: `#/nota/${p.id}/${n.id}` }))),
    ...state.folders.flatMap((f) => f.pages.map((pg) => ({ g: 'Páginas', emoji: pg.icon, t: pg.title || 'Sem título', s: f.name, body: plainText(pg.html), href: `#/pagina/${pg.id}` }))),
  ];
  const dlg = document.createElement('dialog');
  dlg.className = 'modal search';
  dlg.setAttribute('aria-label', 'Buscar');
  dlg.innerHTML = `<div class="search-box">${icon('search')}<input placeholder="Buscar pessoas, demandas, reuniões, anotações e páginas" aria-label="Buscar" role="combobox" aria-controls="results" aria-expanded="true" autocomplete="off"><kbd>Esc</kbd></div><ul class="results" id="results" role="listbox"></ul>`;
  document.body.append(dlg);
  const input = $('input', dlg);
  const out = $('.results', dlg);
  let sel = 0;
  const hl = (text, q) => {
    if (!q) return esc(text);
    const i = fold(text).indexOf(q);
    if (i < 0) return esc(text);
    return `${esc(text.slice(0, i))}<mark>${esc(text.slice(i, i + q.length))}</mark>${esc(text.slice(i + q.length))}`;
  };
  const snippet = (body, q) => {
    const i = fold(body).indexOf(q);
    if (i < 0) return null;
    const start = Math.max(0, i - 30);
    return (start ? '…' : '') + hl(body.slice(start, i + q.length + 50), q);
  };
  function update() {
    const q = fold(input.value.trim());
    let list;
    if (!q) list = items.filter((x) => x.g === 'Pessoas' || x.g === 'Páginas').slice(0, 8);
    else list = items.filter((x) => fold(x.t).includes(q) || (x.body && fold(x.body).includes(q))).slice(0, 30);
    sel = 0;
    if (!list.length) { out.innerHTML = `<li class="none">Nada encontrado para "${esc(input.value)}". Tente outra palavra.</li>`; return; }
    let g = '';
    out.innerHTML = list.map((x, i) => {
      const head = x.g !== g ? `<li class="group" role="presentation">${q ? x.g : x.g === 'Pessoas' ? 'Equipe' : 'Páginas'}</li>` : '';
      g = x.g;
      const sub = (q && x.body && !fold(x.t).includes(q) && snippet(x.body, q)) || esc(x.s);
      return `${head}<li role="option"><a href="${x.href}" data-i="${i}"><span class="emoji">${x.emoji}</span><span class="grow"><span class="t">${hl(x.t, q)}</span><span class="s">${sub}</span></span></a></li>`;
    }).join('');
    mark();
  }
  const links = () => $$('a', out);
  function mark() { links().forEach((a, i) => { a.classList.toggle('sel', i === sel); a.setAttribute('aria-selected', i === sel); }); links()[sel]?.scrollIntoView({ block: 'nearest' }); }
  input.addEventListener('input', update);
  input.addEventListener('keydown', (e) => {
    const n = links().length;
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % n; mark(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + n) % n; mark(); }
    if (e.key === 'Enter' && n) { e.preventDefault(); const h = links()[sel].getAttribute('href'); dlg.close(); go(h); }
  });
  out.addEventListener('click', (e) => { if (e.target.closest('a')) dlg.close(); });
  out.addEventListener('mousemove', (e) => { const a = e.target.closest('a'); if (a && +a.dataset.i !== sel) { sel = +a.dataset.i; mark(); } });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => dlg.remove());
  dlg.showModal();
  update();
}

/* Dados e backup */
async function openSettings() {
  const res = await modal({
    title: 'Dados e backup',
    body: `<p>Tudo que a equipe escreve fica salvo neste navegador, neste computador. Para levar os dados para outro lugar ou guardar uma cópia, exporte um backup.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <button type="button" class="btn ghost" id="exp">Exportar backup</button>
        <button type="button" class="btn ghost" id="copy-bk">Copiar backup</button>
        <label class="btn ghost" for="imp" style="cursor:pointer">Importar backup</label>
        <input type="file" id="imp" accept="application/json,.json" hidden>
      </div>`,
    actions: [{ label: 'Apagar tudo', kind: 'danger', left: true, onClick: () => 'reset' }, { label: 'Fechar', kind: 'primary' }],
  }).then((r) => r);
  if (res === 'reset') {
    const ok = await confirmBox('Apagar todos os dados?', 'Perfis, demandas, reuniões, anotações e páginas serão apagados deste navegador. As páginas de exemplo voltam.', 'Apagar tudo');
    if (!ok) return;
    const snap = snapshot();
    state = seed(); flush(); go('#/'); toast('Dados apagados', snap);
  }
}
document.addEventListener('click', (e) => {
  if (e.target.id === 'exp') {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gloow-base-backup-${todayISO()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Backup exportado');
  }
});
document.addEventListener('click', (e) => {
  if (e.target.id !== 'copy-bk') return;
  navigator.clipboard.writeText(JSON.stringify(state, null, 2))
    .then(() => toast('Backup copiado. Cole num arquivo .json para guardar.'))
    .catch(() => toast('O navegador bloqueou a cópia. Use Exportar backup.'));
});
document.addEventListener('change', (e) => {
  if (e.target.id !== 'imp' || !e.target.files[0]) return;
  e.target.files[0].text().then((txt) => {
    try {
      const d = JSON.parse(txt);
      if (!Array.isArray(d.people) || !Array.isArray(d.folders)) throw new Error('formato');
      const snap = snapshot();
      state = d; flush();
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
  'add-person': () => personForm(),
  'edit-person': (el) => personForm(findPerson(el.dataset.id)),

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
      const ok = await confirmBox(`Apagar a pasta "${f.name}"?`, f.pages.length ? `${plural(f.pages.length, 'página dentro dela também será apagada', 'páginas dentro dela também serão apagadas')}.` : 'A pasta está vazia.', 'Apagar pasta');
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
    const pg = { id: uid(), icon: '📄', title: '', html: '', updated: now() };
    f.pages.push(pg); f.open = true; save(); go(`#/pagina/${pg.id}`);
  },
  'pick-icon': async () => {
    const r = route(); const { doc } = docFor(r);
    const pick = await modal({
      title: 'Escolha um ícone',
      body: `<div class="emoji-grid">${EMOJIS.map((e) => `<button type="button" data-emoji="${e}" aria-label="${e}">${e}</button>`).join('')}</div>`,
      actions: [{ label: 'Cancelar' }],
    });
    if (pick) { doc.icon = pick; doc.updated = now(); save(); render(); }
  },
  'del-doc': async () => {
    const r = route(); const { doc, folder, person } = docFor(r);
    const what = r.kind === 'note' ? 'anotação' : 'página';
    const ok = await confirmBox(`Apagar esta ${what}?`, `"${doc.title || 'Sem título'}" será apagada. Você pode desfazer logo em seguida.`, `Apagar ${what}`);
    if (!ok) return;
    const snap = snapshot();
    if (folder) folder.pages = folder.pages.filter((x) => x !== doc);
    else person.notes = person.notes.filter((x) => x !== doc);
    save();
    go(person ? `#/pessoa/${person.id}/anotacoes` : '#/');
    toast(r.kind === 'note' ? 'Anotação apagada' : 'Página apagada', snap);
  },

  'clock-open': (el) => {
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
    pop.className = 'clock-pop wheel-pop';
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
      input.value = v;
      el.classList.toggle('has', !!v);
      $('span', el).textContent = v ? fmtTime(v) : el.getAttribute('aria-label');
    };
    // efeito de rodinha: itens longe do centro giram e somem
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
      let t;
      w.addEventListener('scroll', () => {
        paint(w);
        const i = Math.max(0, Math.min(items.length - 1, Math.round(w.scrollTop / ROW)));
        const v = items[i].dataset.v;
        if (v !== val[key]) {
          items.forEach((it) => { const on = it === items[i]; it.classList.toggle('on', on); it.setAttribute('aria-selected', on); });
          val[key] = v;
        }
        clearTimeout(t);
        t = setTimeout(() => { if (ready) set(`${val.h}:${val.m}`); }, 80);
      }, { passive: true });
      w.addEventListener('click', (e) => {
        const it = e.target.closest('.wheel-item');
        if (it) w.scrollTo({ top: items.indexOf(it) * ROW, behavior: 'smooth' });
      });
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
  },
  filter: (el) => { ui.taskFilter = el.dataset.f; render(); },
  'toggle-task': (el) => {
    const t = findPerson(el.dataset.p).tasks.find((x) => x.id === el.dataset.id);
    t.done = !t.done; t.doneAt = t.done ? now() : null; save();
    render();
    if (t.done) $(`.task[data-id="${t.id}"]`)?.classList.add('just-done');
    toast(t.done ? 'Demanda concluída' : 'Demanda reaberta');
  },
  'del-task': (el) => {
    const p = findPerson(el.dataset.p); const snap = snapshot();
    p.tasks = p.tasks.filter((x) => x.id !== el.dataset.id); save(); render(); toast('Demanda apagada', snap);
  },
  'add-meet': (el) => meetingForm(findPerson(el.dataset.p)),
  'edit-meet': (el) => { const p = findPerson(el.dataset.p); meetingForm(p, p.meetings.find((x) => x.id === el.dataset.id)); },
  'toggle-meet': (el) => {
    const m = findPerson(el.dataset.p).meetings.find((x) => x.id === el.dataset.id);
    m.done = !m.done; save(); render(); toast(m.done ? 'Reunião marcada como realizada' : 'Reunião reaberta');
  },
  'del-meet': (el) => {
    const p = findPerson(el.dataset.p); const snap = snapshot();
    p.meetings = p.meetings.filter((x) => x.id !== el.dataset.id); save(); render(); toast('Reunião apagada', snap);
  },
  'add-note': (el) => {
    const p = findPerson(el.dataset.p);
    const n = { id: uid(), title: '', html: '', color: '#FFFFFF', pinned: false, updated: now() };
    p.notes.push(n); save(); go(`#/nota/${p.id}/${n.id}`);
  },
  'note-color': (el) => { const { doc } = docFor(route()); doc.color = el.dataset.c; save(); render(); },
  'pin-note': () => { const { doc } = docFor(route()); doc.pinned = !doc.pinned; save(); render(); toast(doc.pinned ? 'Anotação fixada no topo' : 'Anotação desafixada'); },
};

document.addEventListener('click', (e) => {
  const emoji = e.target.closest('[data-emoji]');
  if (emoji) { emoji.closest('dialog')._finish(emoji.dataset.emoji); return; }
  const el = e.target.closest('[data-act]');
  if (!el || !actions[el.dataset.act]) return;
  if (el.tagName === 'A') e.preventDefault();
  e.stopPropagation();
  actions[el.dataset.act](el, e);
});
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
  const el = e.target.closest?.('[data-act][role=button]');
  if (el && (e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); actions[el.dataset.act](el, e); }
  if (e.target.matches?.('[data-edit="task"]') && e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
  if (e.key === 'Escape' && $('#sidebar').classList.contains('open')) closeSidebar();
});
document.addEventListener('submit', (e) => {
  const form = e.target.closest('[data-form="add-task"]');
  if (!form) return;
  e.preventDefault();
  const title = form.title.value.trim();
  if (!title) return;
  const p = findPerson(form.dataset.id);
  const time = form.time.value || '';
  let due = '';
  if (form.due.value.trim()) {
    due = resolveDay(form.due.value);
    if (!due) { toast('Digite um dia entre 1 e 31, por exemplo 21.'); form.due.focus(); return; }
  } else if (time) due = todayISO();
  p.tasks.push({ id: uid(), title, due, time, done: false, created: now(), doneAt: null });
  if (ui.taskFilter === 'concluidas') ui.taskFilter = 'abertas';
  save(); render();
  $('[data-form="add-task"] input[name=title]').focus();
});
document.addEventListener('focusout', (e) => {
  if (!e.target.matches?.('[data-edit="task"]')) return;
  const t = findPerson(e.target.dataset.p)?.tasks.find((x) => x.id === e.target.dataset.id);
  if (!t) return;
  const v = e.target.textContent.trim();
  if (!v) { e.target.textContent = t.title; return; }
  if (v !== t.title) { t.title = v; save(); renderSidebar(); }
});
function closeClocks() {
  $$('.clock-pop').forEach((pop) => { pop.parentElement.querySelector('.clock-btn')?.setAttribute('aria-expanded', 'false'); pop.replaceWith(); });
}
document.addEventListener('click', (e) => { if (!e.target.closest('.clock')) closeClocks(); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('.clock-pop')) { e.preventDefault(); e.stopPropagation(); const b = $('.clock-pop').parentElement.querySelector('.clock-btn'); closeClocks(); b?.focus(); }
}, true);
function closeSidebar() { $('#sidebar').classList.remove('open'); $('.scrim').classList.remove('show'); }

render();
})();
