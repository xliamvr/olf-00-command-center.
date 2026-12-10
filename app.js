/* =====================================================
   OLYMPUS FORGE • COMMAND CENTER (OLF-00) — app.js
   Prototype: semua data = DEMO, tidak terhubung backend.
   ===================================================== */
(() => {
'use strict';
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;

/* ---------- state ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('olf.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('olf.' + k, JSON.stringify(v)); } catch {} }
};
const state = {
  theme: store.get('theme', 'gold'),
  tab: 'home',
  ares: 'paused',                       // paused | running (demo)
  quota: { used: 6200, limit: 10000 },
  approvals: [
    { id: 'APR-0412', cat: 'Brief', unit: 'Odin',   title: 'Brief website landing', by: 'Mimir',  prio: 'Normal', note: 'Checklist: tujuan, file, deadline.' },
    { id: 'APR-0413', cat: 'Konten', unit: 'Apollo', title: 'Hook batch #08',         by: 'Muses',  prio: 'Tinggi', note: 'Draft ditandai AI-assisted. Tidak auto-publish.' },
    { id: 'APR-0414', cat: 'Akses', unit: 'Ares',   title: 'Izin sesi London/NY',    by: 'Hermes', prio: 'Normal', note: 'Perlu validasi risk gate & News Gate.' }
  ],
  log: [],
  unitIndex: 0, unitTab: 0,
  pick: null
};

const UNITS = {
  ares:   { name: 'ARES',   role: 'TRADING',        code: 'OLF-TRD / Liamvtrade', team: 'Manajer Ares • Hermes & Thor',        motto: 'Disiplin di medan pasar', metric: 'London / NY • News Gate',
            tabs: ['Overview', 'Signals', 'Positions', 'Logs', 'Settings'],
            kv: [['Sesi', 'London / NY'], ['News Gate', 'Clear'], ['Sinyal terakhir', 'XAUUSD • detail'], ['Posisi terbuka', '0 (Demo)']] },
  apollo: { name: 'APOLLO', role: 'CONTENT',        code: 'OLF-CNT',              team: 'Manajer Apollo • Muses & Bragi',       motto: 'Cahaya, irama, kreasi',   metric: 'Hook 08 • Clip 03',
            tabs: ['Ideas', 'Hooks', 'Clips', 'Calendar', 'Archive'],
            kv: [['Riset tren', 'Siap'], ['Draft hook', '08'], ['Clip queue', '03'], ['Publikasi', 'Manual (tidak auto-publish)']] },
  odin:   { name: 'ODIN',   role: 'TASK & DIGITAL', code: 'OLF-DIG',              team: 'Manajer Odin • Mimir & Hephaestus',    motto: 'Hikmat dan rune',         metric: 'Brief 04 • Web 02',
            tabs: ['Briefs', 'Documents', 'Web Builder', 'Deliverables', 'History'],
            kv: [['Brief Check', '04 siap'], ['Web Build', 'Draft → Preview → QA → Ready'], ['Staging', 'Tersedia'], ['Deliverable', 'Butuh checklist']] }
};

/* ---------- util ---------- */
const now = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
const rid = p => p + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
function logAct(text) { state.log.unshift({ t: now(), text, id: rid('EVT') }); }
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2600);
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- tema ---------- */
const THEME_COLOR = { gold: '#F8F7F2', purple: '#241538', tartarus: '#08090D' };
function setTheme(t, silent) {
  state.theme = t; html.dataset.theme = t; store.set('theme', t);
  $('#meta-theme').content = THEME_COLOR[t];
  $$('.realm button').forEach(b => b.classList.toggle('on', b.dataset.realm === t));
  $$('#realm-pick .rp').forEach(b => b.classList.toggle('sel', b.dataset.pick === (state.pick || t)));
  if (!silent) logAct('Tema diganti: ' + t.toUpperCase());
}
$$('.realm button').forEach(b => b.addEventListener('click', () => { setTheme(b.dataset.realm); toast('Realm: ' + b.textContent.trim()); }));
$$('#realm-pick .rp').forEach(b => b.addEventListener('click', () => {
  state.pick = b.dataset.pick; html.dataset.theme = state.pick;          // preview
  $$('#realm-pick .rp').forEach(x => x.classList.toggle('sel', x === b));
  toast('Preview: ' + b.querySelector('span').textContent + ' — tekan Terapkan Tema');
}));
$('#apply-theme').addEventListener('click', () => { setTheme(state.pick || state.theme); state.pick = null; toast('Tema diterapkan'); });

/* ---------- navigasi + dock morph ---------- */
const TABS = ['home', 'divisi', 'kas', 'sop', 'profil'];
function movePill() {
  const i = TABS.indexOf(state.tab), btn = $$('#dock button')[i], pill = $('#dock-pill');
  pill.style.transform = `translateX(${btn.offsetLeft}px)`;
  pill.style.width = btn.offsetWidth + 'px';
}
function go(tab, opts = {}) {
  if (!TABS.includes(tab)) return;
  const same = tab === state.tab;
  state.tab = tab;
  $$('.view').forEach(v => v.classList.toggle('active', v.dataset.tab === tab));
  $$('#dock button').forEach(b => b.classList.toggle('on', b.dataset.tabGo === tab));
  movePill();
  const v = $('#view-' + tab);
  if (same || opts.top !== false) v.scrollTo({ top: 0, behavior: same ? 'smooth' : 'auto' });   // tap tab aktif → ke atas
  onScroll(v);
  if (tab === 'kas') animateBars();
  if (tab === 'divisi' && opts.unit) scrollToUnit(opts.unit);
}
document.addEventListener('click', e => {
  const g = e.target.closest('[data-tab-go]');
  if (g) go(g.dataset.tabGo, { unit: g.dataset.unit });
});

/* ---------- efek: parallax + pinned ---------- */
const reduce = () => html.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
function onScroll(v) {
  const y = v.scrollTop;
  if (!reduce()) {
    $('#screen').style.setProperty('--py', (-y * 0.12).toFixed(1) + 'px');           // latar: lambat
    if (v.id === 'view-home') $('#ruler').style.setProperty('--fy', (y * 0.18).toFixed(1) + 'px'); // figur: sedang
  } else { $('#screen').style.setProperty('--py', '0px'); }
  if (v.id === 'view-home') {                                                          // pinned: bar Core Health
    const r = $('#ruler'); $('#pinbar').classList.toggle('show', y > r.offsetTop + r.offsetHeight - 40);
  }
}
$$('.view').forEach(v => v.addEventListener('scroll', () => onScroll(v), { passive: true }));

/* ---------- Divisi: carousel horizontal ---------- */
function buildUnits() {
  const box = $('#units');
  box.innerHTML = Object.entries(UNITS).map(([k, u]) => `
    <article class="card ucard u-${k}" data-unit-card="${k}">
      <div class="h"><span class="hl"><svg class="ic sg"><use href="#i-${k}"/></svg><b class="un">${u.name}</b></span>
        <span class="pill ${k === 'ares' ? 'wn' : k === 'apollo' ? 'in' : 'ok'}" ${k === 'ares' ? 'data-ares-pill' : ''}>${k === 'ares' ? 'Paused' : k === 'apollo' ? 'Review' : 'Ready'}</span></div>
      <div class="motto">${u.motto}</div><small class="gl">${u.role}</small>
      <div class="mono">${u.code}</div><small class="mu">${u.team}</small>
      <div class="metric">${u.metric}</div><div class="btn2">GESER / BUKA ›</div>
    </article>`).join('');
  box.addEventListener('scroll', () => {
    const w = box.firstElementChild.offsetWidth + 10;
    const i = Math.max(0, Math.min(2, Math.round(box.scrollLeft / w)));
    if (i !== state.unitIndex) { state.unitIndex = i; state.unitTab = 0; renderUnit(); }
  }, { passive: true });
  renderUnit();
}
function scrollToUnit(k) {
  const i = Object.keys(UNITS).indexOf(k), box = $('#units');
  if (i < 0) return;
  box.scrollTo({ left: i * (box.firstElementChild.offsetWidth + 10), behavior: reduce() ? 'auto' : 'smooth' });
  state.unitIndex = i; state.unitTab = 0; renderUnit();
}
function renderUnit() {
  const k = Object.keys(UNITS)[state.unitIndex], u = UNITS[k];
  $$('#unit-dots i').forEach((d, i) => d.classList.toggle('on', i === state.unitIndex));
  $('#unit-tabs').innerHTML = u.tabs.map((t, i) => `<button class="${i === state.unitTab ? 'on' : ''}" data-ut="${i}">${t}</button>`).join('');
  const det = $('#unit-detail'); det.className = 'card u-' + k;
  const controls = {
    ares: `<div class="row2"><button class="cta xs" data-act="ares-play">▶ PLAY</button><button class="ghost" data-act="ares-pause">❚❚ PAUSE</button><button class="ghost danger" data-act="ares-kill">KILL</button></div>`,
    apollo: `<div class="row2"><button class="cta xs" data-act="apollo-new">NEW HOOK</button><button class="ghost" data-act="apollo-gen">GENERATE</button><button class="ghost" data-open="approval">APPROVE</button></div>`,
    odin: `<div class="row2"><button class="cta xs" data-act="odin-brief">BRIEF READY</button><button class="ghost" data-act="odin-web">WEB BUILD</button><button class="ghost" data-act="odin-deliver">DELIVER</button></div>`
  }[k];
  const status = k === 'ares' ? `<span class="pill ${state.ares === 'running' ? 'ok' : 'wn'}" data-ares-pill>${state.ares === 'running' ? 'Running (Demo)' : 'Paused'}</span>` : '<span class="pill in">Demo</span>';
  det.innerHTML = `<div class="h"><span class="hl"><svg class="ic sg"><use href="#i-${k}"/></svg><b class="un">${u.name} • ${u.tabs[state.unitTab]}</b></span>${status}</div>` +
    u.kv.map(([a, b]) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`).join('') + controls;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-ut]');
  if (t) { state.unitTab = +t.dataset.ut; renderUnit(); }
});

/* ---------- bottom sheet ---------- */
function openSheet(content) {
  $('#sheet-body').innerHTML = content;
  $('#scrim').classList.add('show'); $('#sheet').classList.add('show'); $('#sheet').scrollTop = 0;
}
function closeSheet() { $('#scrim').classList.remove('show'); $('#sheet').classList.remove('show'); }
$('#scrim').addEventListener('click', closeSheet);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
const sh = (title, body) => `<h3 class="disp">${title}</h3>${body}`;
const closeBtn = (label = 'TUTUP') => `<button class="ghost w" style="width:100%" data-close>${label}</button>`;
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });

function receipt(rows) { return `<div class="receipt">${rows.map(r => esc(r)).join('<br>')}</div>`; }
function refreshCounts() {
  const n = state.approvals.length;
  $$('.cnt').forEach(c => c.textContent = n);
  $$('.bell .dot').forEach(d => d.style.display = n ? '' : 'none');
}

/* ---------- Approval workflow ---------- */
function approvalInbox() {
  if (!state.approvals.length) return openSheet(sh('Approval Inbox', '<p>Tidak ada item menunggu. Semua sudah ditinjau (Demo).</p>' + closeBtn()));
  openSheet(sh('Approval Inbox', '<p>Pilih item untuk ditinjau. Tidak ada aksi yang dijalankan sebelum konfirmasi.</p>' +
    state.approvals.map(a => `<button class="li" style="width:100%" data-apr="${a.id}"><span><b>${esc(a.title)}</b><small>${a.unit} • ${a.cat} • ${a.by}</small></span><span class="pill ${a.prio === 'Tinggi' ? 'wn' : 'in'}">${a.prio}</span></button>`).join('') + '<br>' + closeBtn()));
}
function approvalDetail(id) {
  const a = state.approvals.find(x => x.id === id); if (!a) return;
  openSheet(sh(esc(a.title), `<p>${a.unit} • ${a.cat} • diajukan ${a.by} • ${a.id}</p><p>${esc(a.note)}</p>
    <div class="step ok"><i>✓</i>Ringkasan &amp; file tersedia (Demo)</div><div class="step ok"><i>✓</i>Checklist kriteria lengkap</div>
    <p><b>Dampak:</b> approval mencatat versi deliverable dan tidak mengeksekusi publish / trading / deploy.</p>
    <div class="row2"><button class="cta xs" data-apr-do="approve" data-id="${a.id}">APPROVE</button><button class="ghost" data-apr-do="reject" data-id="${a.id}">REJECT</button><button class="ghost" data-apr-do="changes" data-id="${a.id}">REVISI</button></div>
    <br><button class="ghost" data-open="approval">‹ KEMBALI</button>`));
}
function approvalDo(kind, id) {
  const a = state.approvals.find(x => x.id === id); if (!a) return;
  if (kind === 'approve') {
    openSheet(sh('Konfirmasi akhir', `<p>Setujui <b>${esc(a.title)}</b>? Keputusan dicatat di Activity Log.</p><div class="row2"><button class="cta xs" data-final="approve" data-id="${id}">YA, SETUJUI</button><button class="ghost" data-apr="${id}">BATAL</button></div>`));
  } else {
    const label = kind === 'reject' ? 'Alasan penolakan (wajib)' : 'Catatan revisi (wajib)';
    openSheet(sh(kind === 'reject' ? 'Tolak item' : 'Minta perubahan', `<p>${esc(a.title)}</p><textarea id="reason" rows="3" placeholder="${label}"></textarea><p id="err" style="color:#E5565B"></p>
      <div class="row2"><button class="cta xs" data-final="${kind}" data-id="${id}">KIRIM</button><button class="ghost" data-apr="${id}">BATAL</button></div>`));
  }
}
function approvalFinal(kind, id) {
  let reason = '';
  if (kind !== 'approve') {
    reason = ($('#reason') || {}).value?.trim() || '';
    if (!reason) { $('#err').textContent = 'Wajib diisi.'; return; }
  }
  const a = state.approvals.find(x => x.id === id); if (!a) return;
  state.approvals = state.approvals.filter(x => x.id !== id);
  const decision = { approve: 'DISETUJUI', reject: 'DITOLAK', changes: 'MINTA REVISI' }[kind];
  const evt = rid('EVT'); logAct(`${decision}: ${a.title} (${a.id})`);
  refreshCounts();
  openSheet(sh('Receipt', '<p>Keputusan tercatat (Demo).</p>' + receipt([`Keputusan : ${decision}`, `Item      : ${a.title}`, `Pelaku    : Liam (OLF-00)`, `Waktu     : ${now()}`, `ID        : ${evt}`, reason ? `Catatan   : ${reason}` : '']) + '<br>' +
    `<div class="row2"><button class="cta xs" data-open="approval">INBOX</button><button class="ghost" data-close>TUTUP</button></div>`));
}

/* ---------- Trading controls (demo) ---------- */
function aresPlay() {
  const checks = ['Akun / environment: DEMO', 'Koneksi broker (simulasi)', 'News Gate: Clear', 'Risk limit: dalam batas'];
  openSheet(sh('Play Trading', '<p>Validasi risk gate sebelum Start Bot aktif. <b>Demo — tidak ada order nyata.</b></p><div id="checks">' + checks.map((c, i) => `<div class="step" data-c="${i}"><i>·</i>${c}</div>`).join('') + '</div><div class="row2"><button class="cta xs" id="start-bot" disabled style="opacity:.5">START BOT (DEMO)</button><button class="ghost" data-close>BATAL</button></div>'));
  checks.forEach((_, i) => {
    setTimeout(() => { const el = $(`[data-c="${i}"]`); if (el) { el.className = 'step run'; el.firstChild.textContent = '…'; } }, 300 + i * 650);
    setTimeout(() => { const el = $(`[data-c="${i}"]`); if (el) { el.className = 'step ok'; el.firstChild.textContent = '✓'; }
      if (i === checks.length - 1) { const b = $('#start-bot'); if (b) { b.disabled = false; b.style.opacity = 1; } } }, 750 + i * 650);
  });
}
function setAres(s) { state.ares = s; $$('[data-ares-pill]').forEach(p => { p.className = 'pill ' + (s === 'running' ? 'ok' : 'wn'); p.textContent = s === 'running' ? 'Running (Demo)' : 'Paused'; }); renderUnit(); }
function aresKill() {
  openSheet(sh('Kill Switch', `<p><b>Konsekuensi:</b> semua sesi Ares dihentikan dan posisi aktif ditangani sesuai SOP. Scope: Ares • Liamvtrade (Demo).</p>
    <textarea id="reason" rows="2" placeholder="Alasan (wajib)"></textarea><input type="text" id="kw" placeholder='Ketik "KILL" untuk re-autentikasi (demo)'><p id="err" style="color:#E5565B"></p>
    <div class="row2"><button class="ghost danger" id="kill-go">EKSEKUSI KILL</button><button class="ghost" data-close>BATAL</button></div>`));
}

/* ---------- generic actions ---------- */
const ACTIONS = {
  'ares-play': aresPlay,
  'ares-pause': () => { setAres('paused'); logAct('Ares: Pause (hentikan posisi baru)'); toast('Ares dijeda • tidak membuka posisi baru'); },
  'ares-kill': aresKill,
  'apollo-new': () => openSheet(sh('New Hook', '<p>Form brief (Demo).</p><input type="text" placeholder="Platform"><input type="text" placeholder="Audiens"><input type="text" placeholder="Tujuan & tone"><br><br><button class="cta w" data-toast="Draft dibuat (Demo) • ditandai AI-assisted" data-close>GENERATE DRAFT</button>')),
  'apollo-gen': () => { logAct('Apollo: Generate Draft (AI-assisted)'); toast('Draft dibuat • ditandai AI-assisted • tidak auto-publish'); },
  'odin-brief': () => openSheet(sh('Brief Ready', '<div class="step ok"><i>✓</i>Kebutuhan jelas</div><div class="step ok"><i>✓</i>File lengkap</div><div class="step ok"><i>✓</i>Tujuan &amp; deadline</div>' + closeBtn())),
  'odin-web': () => openSheet(sh('Web Build', '<div class="step ok"><i>✓</i>Draft</div><div class="step ok"><i>✓</i>Preview</div><div class="step run"><i>3</i>QA</div><div class="step"><i>4</i>Ready</div>' + closeBtn())),
  'odin-deliver': () => openSheet(sh('Deliver', '<p>Konfirmasi penerima dan paket final (Demo).</p><input type="text" placeholder="Penerima"><br><br><button class="cta w" data-toast="Deliver dicatat (Demo)" data-close>KONFIRMASI</button>'))
};
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (a && ACTIONS[a.dataset.act]) ACTIONS[a.dataset.act]();
  const t = e.target.closest('[data-toast]'); if (t) { toast(t.dataset.toast); if (!t.hasAttribute('data-close')) return; }
  const apr = e.target.closest('[data-apr]'); if (apr) approvalDetail(apr.dataset.apr);
  const ad = e.target.closest('[data-apr-do]'); if (ad) approvalDo(ad.dataset.aprDo, ad.dataset.id);
  const fin = e.target.closest('[data-final]'); if (fin) approvalFinal(fin.dataset.final, fin.dataset.id);
  if (e.target.id === 'start-bot') { setAres('running'); logAct('Ares: Play (Demo) setelah risk gate'); closeSheet(); toast('Ares berjalan (Demo) • tidak ada order nyata'); }
  if (e.target.id === 'kill-go') {
    const r = $('#reason').value.trim(), k = $('#kw').value.trim().toUpperCase();
    if (!r || k !== 'KILL') { $('#err').textContent = 'Isi alasan dan ketik KILL.'; return; }
    setAres('paused'); const evt = rid('EVT'); logAct('Ares: KILL SWITCH — ' + r);
    openSheet(sh('Kill Switch tercatat', receipt(['Aksi  : KILL SWITCH (Demo)', 'Scope : Ares', 'Alasan: ' + r, 'Waktu : ' + now(), 'ID    : ' + evt]) + '<br>' + closeBtn()));
  }
});

/* ---------- sheet 'open' ---------- */
const OPEN = {
  approval: approvalInbox,
  notif: () => openSheet(sh('Notifikasi', ['Approval Needed • 3 item menunggu|09:30', 'Unit Alert • Ares dijeda|09:12', 'Budget / API • kuota 62%|09:00', 'Risk Shield • scan sehat|09:35'].map(x => { const [a, b] = x.split('|'); return `<div class="li"><span>${a}</span><small>${b}</small></div>`; }).join('') + '<p>Notifikasi berupa ringkasan, bukan tiap event kecil.</p>' + closeBtn())),
  health: () => openSheet(sh('System Health', `<div class="li"><span>Core</span><span class="pill ok">98%</span></div><div class="li"><span>Athena / COO</span><span class="pill ok">Connected (Demo)</span></div><div class="li"><span>Layanan</span><span class="pill in">Sample data</span></div><p>Angka produksi wajib dari backend. Update terakhir 09:41.</p>` + closeBtn())),
  about: () => openSheet(sh('About OLF', '<p>Olympus Forge Autonomous Systems (OLF) • Est. 9 Des 2026 • Private project / repo.</p><p>Owner &amp; CEO: Liam (OLF-00). Versi prototype 1.0 • Demo only.</p>' + closeBtn())),
  log: () => openSheet(sh('Activity Log', (state.log.length ? state.log.map(l => `<div class="li"><span>${esc(l.text)}<small>${l.id}</small></span><small>${l.t}</small></div>`).join('') : '<p>Belum ada aksi pada sesi ini.</p>') + '<br>' + closeBtn())),
  security: () => openSheet(sh('Security & Access', '<div class="li"><span>Sesi ini (browser)</span><span class="pill ok">Aktif</span></div><div class="li"><span>Perangkat lain</span><span class="pill in">Demo</span></div><p>Revoke Session wajib konfirmasi dan menampilkan perangkat terdampak.</p><button class="ghost danger" data-toast="Revoke = demo, tidak ada sesi nyata">REVOKE SESSION (DEMO)</button><br><br>' + closeBtn())),
  usage: () => openSheet(sh('Usage Detail', `<div class="li"><span>Total</span><b>${state.quota.used.toLocaleString('id-ID')} / ${state.quota.limit.toLocaleString('id-ID')}</b></div><div class="li"><span>Ares</span><span>2,900</span></div><div class="li"><span>Apollo</span><span>2,100</span></div><div class="li"><span>Odin</span><span>1,200</span></div><p>Periode reset 18 hari • data Demo.</p>` + closeBtn())),
  limit: () => openSheet(sh('Set Limit', `<p>Nilai lama: <b>${state.quota.limit.toLocaleString('id-ID')}</b> token / periode</p><input type="number" id="newlimit" placeholder="Nilai baru"><textarea id="reason" rows="2" placeholder="Alasan (wajib)"></textarea><p id="err" style="color:#E5565B"></p><div class="row2"><button class="cta xs" id="limit-go">KONFIRMASI</button><button class="ghost" data-close>BATAL</button></div>`)),
  audit: () => openSheet(sh('Audit Log', (state.log.length ? state.log.slice(0, 8).map(l => `<div class="li"><span>${esc(l.text)}</span><small>${l.id}</small></div>`).join('') : '<div class="li"><span>Scan Risk Shield</span><small>09:35</small></div>') + '<p>Event bersifat immutable (read-only).</p>' + closeBtn())),
  export: () => openSheet(sh('Export Report', '<p>Pilih rentang &amp; format dulu (Demo).</p><div class="row2"><button class="ghost" data-toast="Ekspor = demo">7 HARI</button><button class="ghost" data-toast="Ekspor = demo">30 HARI</button></div><br>' + closeBtn()))
};
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o && OPEN[o.dataset.open]) OPEN[o.dataset.open]();
  if (e.target.id === 'limit-go') {
    const v = +$('#newlimit').value, r = $('#reason').value.trim();
    if (!v || v < state.quota.used || !r) { $('#err').textContent = 'Isi nilai ≥ pemakaian saat ini dan alasan.'; return; }
    const old = state.quota.limit; state.quota.limit = v; logAct(`Limit API ${old} → ${v}: ${r}`); animateBars(); closeSheet(); toast('Limit diperbarui (Demo)');
  }
});

/* ---------- SOP dokumen ---------- */
const DOCS = {
  charter: ['Akta & Charter', 'Identitas OLF, mandat unit, struktur kepemimpinan, versi dokumen. Dokumen resmi tidak diedit role biasa.'],
  sop: ['SOP per Divisi', 'Prosedur Ares, Apollo, Odin, Plutus, Heimdall. Amandemen dibuat sebagai versi baru.'],
  risk: ['Risk Limits', 'Risk cap, budget cap, approval threshold, batas akses. Perubahan = permintaan (Request Change), bukan edit langsung.'],
  org: ['Organization', 'Owner Liam (OLF-00) • COO Athena (OLF-01) • CFO Plutus (OLF-02) • Auditor Heimdall (OLF-03) • Manajer Ares, Apollo, Odin.']
};
document.addEventListener('click', e => {
  const d = e.target.closest('[data-doc]'); if (!d) return;
  const [t, b] = DOCS[d.dataset.doc];
  openSheet(sh(t, `<p>${b}</p><p><b>Versi:</b> v01 • 10 Des 2026</p>` + (d.dataset.doc === 'risk' ? '<button class="ghost" data-toast="Request Change terkirim (Demo)">REQUEST CHANGE</button><br><br>' : '') + closeBtn()));
});

/* ---------- bar kuota ---------- */
function animateBars() {
  const pct = Math.round(state.quota.used / state.quota.limit * 100);
  $$('.quota-bar').forEach(b => b.style.width = pct + '%');
  $$('.quota-pct').forEach(b => b.textContent = pct);
  $('#quota-pct').textContent = pct; $('#quota-limit').textContent = state.quota.limit.toLocaleString('id-ID');
  $('#quota-used').textContent = state.quota.used.toLocaleString('id-ID');
  const st = $('#quota-status'); st.className = 'pill ' + (pct >= 100 ? 'er' : pct >= 85 ? 'wn' : 'ok'); st.textContent = pct >= 100 ? 'Melewati batas' : pct >= 85 ? 'Mendekati batas' : 'Normal';
  $$('[data-w]').forEach(b => b.style.width = b.dataset.w + '%');
}

/* ---------- preferensi ---------- */
$('#pref-motion').checked = store.get('reduceMotion', false);
$('#pref-notif').checked = store.get('notif', true);
html.classList.toggle('reduce-motion', $('#pref-motion').checked);
$('#pref-motion').addEventListener('change', e => { html.classList.toggle('reduce-motion', e.target.checked); onScroll($('#view-' + state.tab)); });
$('#save-prefs').addEventListener('click', () => {
  store.set('reduceMotion', $('#pref-motion').checked); store.set('notif', $('#pref-notif').checked);
  logAct('Preferensi disimpan'); toast('Preferensi disimpan di perangkat ini');
});

/* ---------- skala perangkat di desktop ---------- */
function fit() {
  const p = $('#phone');
  if (matchMedia('(max-width:520px)').matches) { p.style.transform = ''; return; }
  const s = Math.min(1, (innerHeight - 40) / 864, (innerWidth - 20) / 410);
  p.style.transform = `scale(${s})`; p.style.marginBottom = `${(864 * s) - 864}px`;
}
addEventListener('resize', () => { fit(); movePill(); });

/* ---------- jam ---------- */
function tick() { const d = new Date(); $('#clock').textContent = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); }

/* ---------- init ---------- */
buildUnits(); refreshCounts(); setTheme(state.theme, true); fit(); tick(); setInterval(tick, 30000);
addEventListener('load', () => { movePill(); animateBars(); });
requestAnimationFrame(() => { movePill(); animateBars(); });
// deep link: index.html#kas  atau  #tartarus
const h = location.hash.replace('#', '');
if (TABS.includes(h)) go(h); else if (THEME_COLOR[h]) setTheme(h, true);
})();
