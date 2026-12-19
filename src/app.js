/* ============ ADPC Customer Hub - core ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const inr = n => '₹' + (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const p2 = n => String(n).padStart(2, '0');
const isoOf = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const todayISO = () => isoOf(new Date());
const fdate = iso => { if (!iso) return '—'; const [y, m, d] = String(iso).slice(0, 10).split('-'); return `${d}-${m}-${y}`; };
const fdt = ts => { const d = new Date(ts); return fdate(isoOf(d)) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()); };
const daysFromToday = iso => Math.round((new Date(iso + 'T00:00:00') - new Date(todayISO() + 'T00:00:00')) / 864e5);
const fbytes = n => { n = Number(n) || 0; if (n < 1024) return n + ' B'; if (n < 1048576) return (n / 1024).toFixed(1) + ' KB'; if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB'; return (n / 1073741824).toFixed(2) + ' GB'; };
const initials = s => String(s || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();

const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  brief: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  card: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  award: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
  db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  dl: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  ul: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  pkg: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  rupee: '<path d="M6 3h12"/><path d="M6 8h12"/><path d="M6 13l8.5 8"/><path d="M6 13h3a4 4 0 0 0 0-8"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  trend: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24">${ICONS[n] || ''}</svg>`;

/* ---------- constants ---------- */
const PROJECT_STATUS = ['Planning', 'In Progress', 'Testing', 'Built', 'Delivered', 'Maintenance', 'On Hold'];
const STATUS_LABEL = { Built: 'Built / Ready' };
const STATUS_BADGE = { Planning: 'b-gray', 'In Progress': 'b-amber', Testing: 'b-purple', Built: 'b-blue', Delivered: 'b-green', Maintenance: 'b-blue', 'On Hold': 'b-red' };
const STEPS = ['Planning', 'In Progress', 'Testing', 'Built', 'Delivered'];
const PROJECT_TYPES = ['Desktop Software (EXE)', 'Web Application', 'Mobile App (Android)', 'Mobile App (iOS)', 'Website', 'API / Backend', 'IoT / Firmware', 'Other'];
const PAY_MODES = ['UPI', 'Cash', 'Bank Transfer', 'Cheque', 'Card', 'Other'];
const CATS = ['Company Document', 'Source Code (Final)', 'Source Code (Last / WIP)', 'Software / Build', 'License Certificate', 'Invoice / Bill', 'Payment Proof', 'Agreement / Other'];
const CAT_ICON = { 'Company Document': 'file', 'Source Code (Final)': 'code', 'Source Code (Last / WIP)': 'code', 'Software / Build': 'pkg', 'License Certificate': 'award', 'Invoice / Bill': 'card', 'Payment Proof': 'rupee', 'Agreement / Other': 'folder' };
const WIP = 'Source Code (Last / WIP)';
const TEXT_EXT = ['txt', 'md', 'js', 'ts', 'jsx', 'tsx', 'json', 'html', 'css', 'py', 'java', 'kt', 'dart', 'xml', 'sql', 'php', 'cs', 'c', 'cpp', 'h', 'go', 'rs', 'yml', 'yaml', 'ini', 'log', 'csv', 'sh', 'bat', 'ino', 'gradle', 'cfg', 'env', 'vue', 'swift'];
const MAX_BACKUP_FILE = 50 * 1024 * 1024;

const DEFAULTS = {
  company: {
    name: 'DHINESHKUMAR ADPC – MURUGAN TRADER', owner: 'Dinesh Kumar A', role: 'CEO & Founder',
    gstin: '33DWCPA3567HZ1S', phone1: '+91 97860 33425', phone2: '+91 95852 98480',
    email: 'dhineshkumaradpcmurugantrader@gmail.com', website: 'www.adpc.shop',
    address: '2/26, Pachangulam Street, Vanduvancheri, Vedaranyam TK, Nagapattinam Dist, Tamil Nadu – 614714',
    bank: '', upi: ''
  },
  logo: null, alertDays: 3, autoBackup: false, backupFiles: true, lastBackup: null, pass: null, autoLockMin: 0
};

/* ---------- state ---------- */
const S = { customers: [], projects: [], payments: [], files: [], activity: [], settings: JSON.parse(JSON.stringify(DEFAULTS)), route: { name: 'dashboard' }, locked: false };
const byId = (store, id) => S[store].find(x => x.id === id);
const cust = id => byId('customers', id);
const proj = id => byId('projects', id);

async function loadAll() {
  for (const s of ['customers', 'projects', 'payments', 'files', 'activity']) S[s] = await DB.all(s);
  const m = await DB.get('meta', 'settings');
  S.settings = Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), m ? m.value : {});
  S.settings.company = Object.assign({}, DEFAULTS.company, S.settings.company || {});
}
async function saveSettings(silent) {
  await DB.put('meta', { key: 'settings', value: S.settings });
  if (!silent) changed();
}
async function upsert(store, obj) {
  const arr = S[store], i = arr.findIndex(x => x.id === obj.id);
  if (i >= 0) arr[i] = obj; else arr.push(obj);
  await DB.put(store, obj);
  changed();
  return obj;
}
async function removeRec(store, id) {
  S[store] = S[store].filter(x => x.id !== id);
  await DB.del(store, id);
  changed();
}
const log = (customerId, text) => upsert('activity', { id: uid(), ts: Date.now(), customerId, text });

/* ---------- derived money ---------- */
const sum = (arr, f) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);
const pPaid = p => sum(S.payments.filter(x => x.projectId === p.id), x => x.amount);
const pBal = p => Math.max(0, (Number(p.cost) || 0) - pPaid(p));
const payState = p => { const c = Number(p.cost) || 0, paid = pPaid(p); if (c <= 0) return 'none'; if (paid >= c) return 'paid'; return paid > 0 ? 'partial' : 'unpaid'; };
const isOverdue = p => pBal(p) > 0 && p.payDue && daysFromToday(p.payDue) < 0;
function payBadge(p) {
  const s = payState(p);
  let b = { paid: '<span class="badge b-green">Paid</span>', partial: '<span class="badge b-amber">Partial</span>', unpaid: '<span class="badge b-red">Unpaid</span>', none: '<span class="badge b-gray">No amount</span>' }[s];
  if (isOverdue(p)) b += ' <span class="badge b-red">Overdue</span>';
  return b;
}
const statusBadge = s => `<span class="badge ${STATUS_BADGE[s] || 'b-gray'}">${esc(STATUS_LABEL[s] || s)}</span>`;
function getAlerts() {
  const out = [], lim = Number(S.settings.alertDays) || 3;
  S.projects.forEach(p => {
    const bal = pBal(p); if (bal <= 0) return;
    if (p.payDue) {
      const d = daysFromToday(p.payDue);
      if (d < 0) out.push({ p, kind: 'over', days: -d, bal });
      else if (d <= lim) out.push({ p, kind: 'soon', days: d, bal });
    } else if (p.status === 'Delivered') out.push({ p, kind: 'nodue', days: 0, bal });
  });
  return out.sort((a, b) => (a.kind === 'over' ? 0 : 1) - (b.kind === 'over' ? 0 : 1) || b.days - a.days);
}

/* ---------- toast / modal ---------- */
function toast(msg, type) {
  const t = document.createElement('div'); t.className = 'toast ' + (type || ''); t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3500);
}
function modal({ title, body, footer = '', size = '', onClose }) {
  const w = document.createElement('div'); w.className = 'overlay';
  w.innerHTML = `<div class="modal ${size}"><div class="m-head"><h3>${title}</h3><button class="icon-btn sm" data-close>${ic('x')}</button></div><div class="m-body">${body}</div>${footer ? `<div class="m-foot">${footer}</div>` : ''}</div>`;
  const close = () => { w.remove(); onClose && onClose(); };
  w.close = close;
  w.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  $('#modals').appendChild(w);
  return w;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = $$('#modals .overlay').pop(); if (m) m.close(); } });

function confirmBox(msg, okText = 'Delete') {
  return new Promise(res => {
    const m = modal({ title: 'Please confirm', body: `<p style="line-height:1.6">${msg}</p>`, footer: `<button class="btn" data-close>Cancel</button><button class="btn danger" id="cf-ok">${okText}</button>`, onClose: () => res(false) });
    $('#cf-ok', m).onclick = () => { m.remove(); res(true); };
  });
}

const fieldHTML = vals => f => {
  const v = vals[f.name] ?? f.value ?? '', req = f.required ? 'required' : '';
  let inp;
  if (f.type === 'select') inp = `<select name="${f.name}" ${req}>${(f.options || []).map(o => { const ov = typeof o === 'object' ? o.v : o, ol = typeof o === 'object' ? o.l : o; return `<option value="${esc(ov)}" ${String(ov) === String(v) ? 'selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`;
  else if (f.type === 'textarea') inp = `<textarea name="${f.name}" rows="${f.rows || 3}" ${req} placeholder="${esc(f.placeholder || '')}">${esc(v)}</textarea>`;
  else if (f.type === 'file') inp = `<input type="file" name="${f.name}" accept="${f.accept || ''}">`;
  else inp = `<input type="${f.type || 'text'}" name="${f.name}" value="${esc(v)}" ${req} ${f.step ? `step="${f.step}"` : ''} ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''} placeholder="${esc(f.placeholder || '')}" ${f.type === 'password' ? 'autocomplete="new-password"' : ''}>`;
  return `<label class="fld ${f.full ? 'full' : ''}"><span>${f.label}${f.required ? ' *' : ''}</span>${inp}${f.hint ? `<small>${f.hint}</small>` : ''}</label>`;
};
function formModal({ title, fields, values = {}, submit = 'Save', size = '', onSubmit }) {
  const m = modal({ title, size, body: `<form id="mf" class="grid2" novalidate>${fields.map(fieldHTML(values)).join('')}</form>`, footer: `<button class="btn" data-close>Cancel</button><button class="btn primary" id="mf-ok">${submit}</button>` });
  const form = $('#mf', m), ok = $('#mf-ok', m);
  const go = async () => {
    if (!form.reportValidity()) return;
    const data = {};
    fields.forEach(f => { const el = form.elements[f.name]; if (!el) return; data[f.name] = f.type === 'file' ? (el.files[0] || null) : (typeof el.value === 'string' ? el.value.trim() : el.value); });
    ok.disabled = true;
    try { const r = await onSubmit(data, m); if (r !== false) m.close(); else ok.disabled = false; }
    catch (e) { console.error(e); toast(e.message || 'Error', 'err'); ok.disabled = false; }
  };
  ok.onclick = go; form.onsubmit = e => { e.preventDefault(); go(); };
  return m;
}

/* ---------- files ---------- */
const guessMime = n => ({ pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', zip: 'application/zip', json: 'application/json', txt: 'text/plain' }[(n.split('.').pop() || '').toLowerCase()] || 'application/octet-stream');
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
const blobUrls = new Map();
function blobURL(key, blob) { const o = blobUrls.get(key); if (o && o.blob === blob) return o.url; if (o) URL.revokeObjectURL(o.url); const url = URL.createObjectURL(blob); blobUrls.set(key, { blob, url }); return url; }

// Reads the file in chunks (real progress) then stores it in the local database
async function ingestFile(file, meta, onProg) {
  const chunks = []; let read = 0; const total = file.size || 1;
  const reader = file.stream().getReader();
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    chunks.push(value); read += value.length; onProg('Reading', Math.min(99, Math.round(read / total * 100)));
  }
  onProg('Saving', 99);
  const blob = new Blob(chunks, { type: file.type || guessMime(file.name) });
  const rec = Object.assign({ id: uid(), name: file.name, size: file.size, type: blob.type, addedAt: Date.now(), status: 'Saved', blob }, meta);
  await upsert('files', rec);
  onProg('Done', 100);
  return rec;
}

/* ---------- backup / restore ---------- */
const blobToB64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
const b64ToBlob = (b64, type) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: type || 'application/octet-stream' }); };

async function buildBackup(withFiles, onStep) {
  const step = onStep || (() => {});
  const data = { format: 'adpc-customerhub', version: 1, exportedAt: new Date().toISOString(), withFiles: !!withFiles, settings: S.settings, projects: S.projects, payments: S.payments, activity: S.activity, customers: [], files: [], skipped: [] };
  let i = 0;
  for (const c of S.customers) {
    const o = Object.assign({}, c);
    if (c.logo instanceof Blob) o.logo = { name: 'logo', type: c.logo.type, data: await blobToB64(c.logo) };
    data.customers.push(o);
  }
  for (const f of S.files) {
    i++; step(`Packing files ${i}/${S.files.length}`);
    const o = Object.assign({}, f); delete o.blob;
    if (withFiles && f.blob && f.size <= MAX_BACKUP_FILE) o.data = await blobToB64(f.blob);
    else { o.noData = true; data.skipped.push(f.name); }
    data.files.push(o);
  }
  return data;
}
async function restoreBackup(data, mode, onStep) {
  const step = onStep || (() => {});
  if (!data || data.format !== 'adpc-customerhub') throw new Error('This is not an ADPC Customer Hub backup file');
  if (mode === 'replace') for (const s of ['customers', 'projects', 'payments', 'files', 'activity']) await DB.clear(s);
  const have = {}; for (const s of ['customers', 'projects', 'payments', 'files', 'activity']) have[s] = new Set(mode === 'merge' ? (await DB.all(s)).map(x => x.id) : []);
  let n = 0;
  for (const s of ['customers', 'projects', 'payments', 'activity']) {
    for (const r of (data[s] || [])) {
      if (have[s].has(r.id)) continue;
      if (s === 'customers' && r.logo && r.logo.data) r.logo = b64ToBlob(r.logo.data, r.logo.type);
      await DB.put(s, r); n++;
    }
    step(`Restored ${s}`);
  }
  let fi = 0;
  for (const f of (data.files || [])) {
    fi++; step(`Restoring files ${fi}/${data.files.length}`);
    if (have.files.has(f.id)) continue;
    const r = Object.assign({}, f);
    if (r.data) { r.blob = b64ToBlob(r.data, r.type); delete r.data; }
    else { r.blob = new Blob([], { type: r.type }); r.status = 'Missing (not in backup)'; }
    delete r.noData; await DB.put('files', r);
  }
  if (mode === 'replace' && data.settings) await DB.put('meta', { key: 'settings', value: data.settings });
  await loadAll();
  return n;
}
let abTimer = null;
function changed() {
  if (!S.settings.autoBackup || !window.native) return;
  clearTimeout(abTimer); abTimer = setTimeout(runAutoBackup, 15000);
}
async function runAutoBackup() {
  if (!window.native || !S.settings.autoBackup) return;
  try {
    const data = await buildBackup(S.settings.backupFiles);
    const d = new Date();
    const r = await native.saveBackup(`auto-${isoOf(d)}.json`, JSON.stringify(data));
    S.settings.lastBackup = { at: Date.now(), path: r.path, size: r.size, auto: true, skipped: data.skipped.length };
    await saveSettings(true);
    if (S.route.name === 'backup') render();
  } catch (e) { console.error(e); toast('Auto backup failed: ' + e.message, 'err'); }
}

/* ---------- password / lock ---------- */
const bytesToB64 = u => btoa(String.fromCharCode(...u));
const b64ToBytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function hashPw(pw, saltB64) {
  const enc = new TextEncoder();
  if (window.crypto && crypto.subtle) {
    const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: b64ToBytes(saltB64), iterations: 150000, hash: 'SHA-256' }, key, 256);
    return bytesToB64(new Uint8Array(bits));
  }
  let h = 5381; const s = saltB64 + pw; for (let r = 0; r < 5000; r++) for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return String(h);
}
async function setPassword(pw) {
  const salt = bytesToB64(crypto.getRandomValues(new Uint8Array(16)));
  S.settings.pass = { salt, hash: await hashPw(pw, salt) };
  await saveSettings();
}
function showLock(first) {
  const L = $('#lock'), co = S.settings.company;
  S.locked = true; $('#app').classList.add('hidden'); L.classList.remove('hidden');
  L.innerHTML = `<div class="lock-box" id="lbox"><img src="${logoSrc()}" alt=""><h2>${esc(co.name)}</h2><p>Customer Hub is locked</p><input id="lpw" type="password" placeholder="Enter password" autofocus><div class="lock-err" id="lerr"></div><button class="btn primary" id="lgo">Unlock</button></div>`;
  const go = async () => {
    const pw = $('#lpw').value, p = S.settings.pass;
    if (p && await hashPw(pw, p.salt) === p.hash) { L.classList.add('hidden'); $('#app').classList.remove('hidden'); S.locked = false; render(); }
    else { $('#lerr').textContent = 'Wrong password'; $('#lbox').classList.remove('shake'); void $('#lbox').offsetWidth; $('#lbox').classList.add('shake'); $('#lpw').select(); }
  };
  $('#lgo').onclick = go; $('#lpw').onkeydown = e => { if (e.key === 'Enter') go(); };
  setTimeout(() => $('#lpw') && $('#lpw').focus(), 50);
}
let idleT = null;
function resetIdle() {
  clearTimeout(idleT);
  const m = Number(S.settings.autoLockMin) || 0;
  if (m > 0 && S.settings.pass && !S.locked) idleT = setTimeout(() => showLock(), m * 60000);
}
['mousemove', 'keydown', 'click'].forEach(ev => document.addEventListener(ev, resetIdle, { passive: true }));
const logoSrc = () => S.settings.logo || 'assets/logo.png';

/* ---------- router ---------- */
const TITLES = { dashboard: ['Dashboard', 'Business overview'], customers: ['Customers', 'Companies you build software for'], customer: ['Customer', ''], projects: ['Projects', 'Software & app builds'], project: ['Project', ''], payments: ['Payments', 'Dues, collections & history'], documents: ['Documents', 'All uploaded files, code & PDFs'], license: ['License Certificate', 'Generate & auto-save license PDFs'], invoice: ['Invoice Generator', 'Create bills & auto-save PDFs'], backup: ['Backup & Restore', 'Protect your data'], settings: ['Settings', 'Company profile, security & alerts'] };
function go(name, id, tab) { S.route = { name, id, tab }; render(); const v = $('#view'); if (v) v.scrollTop = 0; }
function render() {
  if (S.locked) return;
  const r = S.route;
  const t = TITLES[r.name] || TITLES.dashboard;
  $('#pageTitle').textContent = t[0]; $('#pageSub').textContent = t[1];
  const isTool = r.name === 'license' || r.name === 'invoice';
  $('#view').classList.toggle('hidden', isTool);
  ['license', 'invoice'].forEach(k => $('#tool-' + k).classList.toggle('hidden', r.name !== k));
  renderNav(); renderBell();
  if (isTool) { showTool(r.name); return; }
  const fn = { dashboard: vDashboard, customers: vCustomers, customer: vCustomer, projects: vProjects, project: vProject, payments: vPayments, documents: vDocuments, backup: vBackup, settings: vSettings }[r.name] || vDashboard;
  $('#view').innerHTML = fn();
  if (typeof afterRender === 'function') afterRender();
}
function renderNav() {
  const al = getAlerts().length, cur = S.route.name === 'customer' ? 'customers' : S.route.name === 'project' ? 'projects' : S.route.name;
  const items = [['Overview'], ['dashboard', 'Dashboard', 'grid'], ['customers', 'Customers', 'users'], ['projects', 'Projects', 'brief'], ['payments', 'Payments', 'card', al], ['documents', 'Documents', 'file'], ['Tools'], ['license', 'License Certificate', 'award'], ['invoice', 'Invoice Generator', 'file'], ['System'], ['backup', 'Backup & Restore', 'db'], ['settings', 'Settings', 'sliders']];
  $('#nav').innerHTML = items.map(i => i.length === 1 ? `<div class="nav-sec">${i[0]}</div>` : `<button class="nav-i ${cur === i[0] ? 'on' : ''}" data-act="nav" data-to="${i[0]}">${ic(i[2])}<span>${i[1]}</span>${i[3] ? `<span class="cnt">${i[3]}</span>` : ''}</button>`).join('');
  const co = S.settings.company;
  $('#brandName').textContent = co.name.replace('DHINESHKUMAR ADPC – ', '').replace('Dhineshkumar Adpc - ', '') || co.name;
  $('#brandLogo').src = logoSrc();
  $('#sideCo').innerHTML = `<b>${esc(co.owner)}</b><br>${esc(co.role)}<br>${esc(co.phone1)}`;
}
function renderBell() {
  const n = getAlerts().length;
  $('#bellBtn').innerHTML = ic('bell') + (n ? `<span class="dot">${n}</span>` : '');
}

/* ---------- action dispatcher ---------- */
const ACT = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  e.stopPropagation(); fn(el.dataset, el, e);
});
ACT.nav = d => go(d.to);

/* ---------- boot ---------- */
async function boot() {
  try { await DB.open(); await loadAll(); }
  catch (e) { document.body.innerHTML = '<p style="padding:30px">Database error: ' + esc(e.message) + '</p>'; return; }
  $('#icSearch').innerHTML = ic('search');
  $('#lockBtn').innerHTML = ic('lock');
  $('#bellBtn').onclick = () => go('payments');
  $('#lockBtn').onclick = () => { if (S.settings.pass) showLock(); else { toast('Set a password in Settings first'); go('settings'); } };
  $('#gsearch').onkeydown = e => { if (e.key === 'Enter') { S.q = e.target.value; go('customers'); const i = $('#q-cust'); if (i) i.value = S.q; } };
  if (S.settings.pass) { showLock(true); } else { $('#app').classList.remove('hidden'); render(); }
  const run = () => {
    const al = getAlerts();
    if (al.length) { toast(`${al.length} payment alert${al.length > 1 ? 's' : ''} need attention`); try { new Notification('ADPC Customer Hub', { body: `${al.length} pending payment alert(s)` }); } catch (e) {} }
    const lb = S.settings.lastBackup;
    if (S.settings.autoBackup && window.native && (!lb || Date.now() - lb.at > 864e5)) runAutoBackup();
  };
  setTimeout(run, 1200);
  resetIdle();
}
