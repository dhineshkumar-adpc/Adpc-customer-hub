/* ============ ADPC Customer Hub - screens ============ */
const empty = (t, s) => `<div class="empty"><b>${t}</b>${s || ''}</div>`;
const optsHTML = (opts, sel) => opts.map(o => { const v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o; return `<option value="${esc(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${esc(l)}</option>`; }).join('');
const custOptions = (first) => (first ? [{ v: '', l: first }] : []).concat(S.customers.slice().sort((a, b) => a.company.localeCompare(b.company)).map(c => ({ v: c.id, l: c.company })));
const projOptions = (cid, first) => (first ? [{ v: '', l: first }] : []).concat(S.projects.filter(p => p.customerId === cid).map(p => ({ v: p.id, l: p.name })));
const addrLine = c => [c.address, c.city, c.state, c.pincode].filter(Boolean).join(', ');
const digits = s => String(s || '').replace(/\D/g, '');

function avatar(c, lg) {
  if (c && c.logo instanceof Blob) return `<img class="avatar ${lg ? 'lg' : ''}" src="${blobURL('c' + c.id, c.logo)}" alt="">`;
  return `<span class="avatar ${lg ? 'lg' : ''}">${esc(initials(c ? c.company : '?'))}</span>`;
}
const iconBtn = (act, icon, title, data = '', cls = '') => `<button class="icon-btn sm ${cls}" title="${title}" data-act="${act}" ${data}>${ic(icon)}</button>`;

/* ---------- charts ---------- */
const shortINR = n => n >= 1e7 ? (n / 1e7).toFixed(1) + 'Cr' : n >= 1e5 ? (n / 1e5).toFixed(1) + 'L' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n));
function barChart(labels, series) {
  const W = 640, H = 250, pl = 46, pb = 28, pt = 12, iw = W - pl - 10, ih = H - pb - pt;
  const max = Math.max(1, ...series.flatMap(s => s.values)), gw = iw / labels.length, bw = Math.min(34, gw * 0.7 / series.length);
  let g = '';
  for (let i = 0; i <= 4; i++) { const y = pt + ih - ih * i / 4; g += `<line x1="${pl}" x2="${W - 10}" y1="${y}" y2="${y}" stroke="#eee5cc"/><text x="${pl - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#8b8268">${shortINR(max * i / 4)}</text>`; }
  labels.forEach((l, li) => {
    const cx = pl + gw * li + gw / 2;
    series.forEach((s, si) => {
      const h = ih * s.values[li] / max, x = cx - bw * series.length / 2 + bw * si, y = pt + ih - h;
      g += `<rect x="${x + 1}" y="${y}" width="${bw - 2}" height="${Math.max(h, 0)}" rx="4" fill="${s.color}"><title>${s.name}: ${inr(s.values[li])}</title></rect>`;
    });
    g += `<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#6b6244">${l}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">${g}</svg>`;
}
function ring(pct, color) {
  const r = 52, c = 2 * Math.PI * r, d = c * Math.min(100, pct) / 100;
  return `<svg viewBox="0 0 140 140" style="width:150px;height:150px"><circle cx="70" cy="70" r="${r}" fill="none" stroke="#efe7d0" stroke-width="14"/><circle cx="70" cy="70" r="${r}" fill="none" stroke="${color}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${d} ${c}" transform="rotate(-90 70 70)"/><text x="70" y="68" text-anchor="middle" font-size="26" font-weight="800" fill="#2a2418">${Math.round(pct)}%</text><text x="70" y="88" text-anchor="middle" font-size="10" fill="#8b8268" letter-spacing="1">COLLECTED</text></svg>`;
}

/* ---------- Dashboard ---------- */
function alertRow(a) {
  const c = cust(a.p.customerId), cls = a.kind === 'over' ? 'over' : a.kind === 'soon' ? 'soon' : 'info';
  const msg = a.kind === 'over' ? `Overdue by ${a.days} day${a.days > 1 ? 's' : ''} (due ${fdate(a.p.payDue)})` : a.kind === 'soon' ? (a.days === 0 ? 'Payment due today' : `Due in ${a.days} day${a.days > 1 ? 's' : ''} (${fdate(a.p.payDue)})`) : 'Delivered – no payment due date set';
  return `<div class="alert ${cls}">${ic('alert')}<div class="grow"><b data-act="proj-open" data-id="${a.p.id}" style="cursor:pointer">${esc(a.p.name)}</b> · ${esc(c ? c.company : '')}<small>${msg}</small></div><b>${inr(a.bal)}</b><button class="btn sm primary" data-act="pay-add" data-proj="${a.p.id}">Collect</button></div>`;
}
function vDashboard() {
  const P = S.projects, billed = sum(P, p => p.cost), coll = sum(S.payments, x => x.amount), pend = sum(P, pBal), ovr = sum(P.filter(isOverdue), pBal);
  const active = P.filter(p => ['Planning', 'In Progress', 'Testing'].includes(p.status)).length;
  const months = []; for (let i = 5; i >= 0; i--) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); months.push({ key: d.getFullYear() + '-' + p2(d.getMonth() + 1), label: d.toLocaleString('en', { month: 'short' }) }); }
  const mc = months.map(m => sum(S.payments.filter(x => (x.date || '').slice(0, 7) === m.key), x => x.amount));
  const mb = months.map(m => sum(P.filter(p => (p.startDate || isoOf(new Date(p.createdAt || Date.now()))).slice(0, 7) === m.key), p => p.cost));
  const al = getAlerts(), pct = billed > 0 ? coll / billed * 100 : 0;
  const recent = S.payments.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt).slice(0, 6);
  const upcoming = P.filter(p => p.dueDate && p.status !== 'Delivered' && p.status !== 'Maintenance' && daysFromToday(p.dueDate) <= 21).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5);
  const lb = S.settings.lastBackup, storage = sum(S.files, f => f.size);
  const maxS = Math.max(1, ...PROJECT_STATUS.map(s => P.filter(p => p.status === s).length));
  return `
  <div class="grid g4">
    <div class="card kpi k1">${ic('users')}<div class="l">Customers</div><div class="v">${S.customers.length}</div><div class="s">${S.customers.filter(c => c.status === 'Active').length} active</div></div>
    <div class="card kpi k5">${ic('brief')}<div class="l">Projects</div><div class="v">${P.length}</div><div class="s">${active} in progress · ${P.filter(p => p.status === 'Delivered').length} delivered</div></div>
    <div class="card kpi k2">${ic('trend')}<div class="l">Collected</div><div class="v">${inr(coll)}</div><div class="s">of ${inr(billed)} billed</div></div>
    <div class="card kpi k4">${ic('alert')}<div class="l">Pending</div><div class="v">${inr(pend)}</div><div class="s">${inr(ovr)} overdue</div></div>
  </div>
  <div class="grid g21 mt">
    <div class="card"><h3>${ic('trend')}<span class="grow">Billed vs collected – last 6 months</span><span class="badge b-amber">Billed</span><span class="badge b-green">Collected</span></h3>${barChart(months.map(m => m.label), [{ name: 'Billed', color: '#e2a21f', values: mb }, { name: 'Collected', color: '#2f8f5b', values: mc }])}</div>
    <div class="card" style="text-align:center"><h3>${ic('rupee')}Collection rate</h3>${ring(pct, '#c8860a')}<div class="stat-line"><span>Billed</span><b>${inr(billed)}</b></div><div class="stat-line"><span>Collected</span><b class="pos">${inr(coll)}</b></div><div class="stat-line"><span>Balance</span><b class="neg">${inr(pend)}</b></div></div>
  </div>
  <div class="grid g2 mt">
    <div class="card"><h3>${ic('bell')}<span class="grow">Pending payment alerts</span>${al.length ? `<span class="badge b-red">${al.length}</span>` : ''}</h3>${al.length ? al.slice(0, 6).map(alertRow).join('') + (al.length > 6 ? `<button class="btn sm" data-act="nav" data-to="payments">View all ${al.length}</button>` : '') : empty('All clear', 'No overdue or upcoming payments right now.')}</div>
    <div class="card"><h3>${ic('code')}Software build status</h3>${P.length ? PROJECT_STATUS.map(s => { const n = P.filter(p => p.status === s).length; return `<div class="row" style="margin-bottom:9px"><span style="width:110px">${statusBadge(s)}</span><div class="grow prog"><i style="width:${n / maxS * 100}%"></i></div><b style="width:24px;text-align:right">${n}</b></div>`; }).join('') : empty('No projects yet', 'Add a project to track build status.')}</div>
  </div>
  <div class="grid g3 mt">
    <div class="card"><h3>${ic('card')}Recent payments</h3>${recent.length ? recent.map(x => { const c = cust(x.customerId), p = proj(x.projectId); return `<div class="stat-line"><span><b>${esc(c ? c.company : '—')}</b><br><small class="muted">${esc(p ? p.name : '')} · ${fdate(x.date)} · ${esc(x.mode)}</small></span><b class="pos">${inr(x.amount)}</b></div>`; }).join('') : empty('No payments yet')}</div>
    <div class="card"><h3>${ic('brief')}Upcoming deliveries</h3>${upcoming.length ? upcoming.map(p => { const d = daysFromToday(p.dueDate), c = cust(p.customerId); return `<div class="stat-line"><span data-act="proj-open" data-id="${p.id}" style="cursor:pointer"><b>${esc(p.name)}</b><br><small class="muted">${esc(c ? c.company : '')} · ${statusBadge(p.status)}</small></span><span class="${d < 0 ? 'neg' : ''}">${d < 0 ? Math.abs(d) + 'd late' : d === 0 ? 'Today' : d + 'd left'}</span></div>`; }).join('') : empty('Nothing due soon')}</div>
    <div class="card"><h3>${ic('db')}Data & backup</h3>
      <div class="stat-line"><span>Documents stored</span><b>${S.files.length}</b></div><div class="stat-line"><span>Storage used</span><b>${fbytes(storage)}</b></div>
      <div class="stat-line"><span>Auto backup</span><b>${S.settings.autoBackup ? '<span class="pos">ON</span>' : '<span class="neg">OFF</span>'}</b></div>
      <div class="stat-line"><span>Last backup</span><b>${lb ? fdt(lb.at) : 'Never'}</b></div>
      <div class="stat-line"><span>Password lock</span><b>${S.settings.pass ? '<span class="pos">Enabled</span>' : 'Not set'}</b></div>
      <button class="btn sm mt" data-act="nav" data-to="backup">${ic('db')} Open backup</button></div>
  </div>`;
}

/* ---------- Customers ---------- */
function custTable() {
  const q = (S.q || '').toLowerCase(), st = S.cst || '';
  const list = S.customers.filter(c => (!st || c.status === st) && (!q || [c.company, c.contactPerson, c.phone, c.email, c.city, c.gstin].join(' ').toLowerCase().includes(q))).sort((a, b) => a.company.localeCompare(b.company));
  if (!list.length) return empty(S.customers.length ? 'No customers match' : 'No customers yet', S.customers.length ? 'Try a different search.' : 'Click “Add Customer” to create your first customer.');
  return `<div class="tbl-wrap"><table class="t"><thead><tr><th>Company</th><th>Contact</th><th>Projects</th><th class="r">Billed</th><th class="r">Paid</th><th class="r">Balance</th><th>Status</th><th></th></tr></thead><tbody>${list.map(c => {
    const ps = S.projects.filter(p => p.customerId === c.id), billed = sum(ps, p => p.cost), paid = sum(S.payments.filter(x => x.customerId === c.id), x => x.amount), bal = sum(ps, pBal);
    return `<tr class="clk" data-act="cust-open" data-id="${c.id}"><td><div class="who">${avatar(c)}<div><b>${esc(c.company)}</b><small>${esc(c.city || '')}${c.gstin ? ' · ' + esc(c.gstin) : ''}</small></div></div></td><td>${esc(c.contactPerson || '—')}<br><small class="muted">${esc(c.phone || '')} ${esc(c.email || '')}</small></td><td>${ps.length}</td><td class="r">${inr(billed)}</td><td class="r pos">${inr(paid)}</td><td class="r ${bal > 0 ? 'neg' : ''}">${inr(bal)}</td><td><span class="badge ${c.status === 'Active' ? 'b-green' : c.status === 'Lead' ? 'b-amber' : 'b-gray'}">${esc(c.status || 'Active')}</span></td><td class="act">${iconBtn('cust-edit', 'edit', 'Edit', `data-id="${c.id}"`)}${iconBtn('cust-del', 'trash', 'Delete', `data-id="${c.id}"`, 'danger')}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function vCustomers() {
  return `<div class="bar"><input id="q-cust" placeholder="Search company, person, phone, GSTIN…" value="${esc(S.q || '')}" style="min-width:300px"><select id="st-cust">${optsHTML([{ v: '', l: 'All status' }, 'Active', 'Lead', 'Inactive'], S.cst || '')}</select><span class="grow"></span><button class="btn primary" data-act="cust-add">${ic('plus')} Add Customer</button></div><div id="cust-list">${custTable()}</div>`;
}
function customerForm(c) {
  const edit = !!c;
  formModal({
    title: edit ? 'Edit Customer' : 'Add Customer', size: 'wide', values: c || { status: 'Active' }, submit: edit ? 'Save Changes' : 'Add Customer',
    fields: [
      { name: 'company', label: 'Company name', required: true, full: true },
      { name: 'contactPerson', label: 'Contact person' }, { name: 'designation', label: 'Designation' },
      { name: 'phone', label: 'Phone', type: 'tel', required: true }, { name: 'altPhone', label: 'Alternate phone', type: 'tel' },
      { name: 'email', label: 'Email', type: 'email' }, { name: 'website', label: 'Website' },
      { name: 'address', label: 'Address', full: true }, { name: 'city', label: 'City / Town' }, { name: 'state', label: 'State' },
      { name: 'pincode', label: 'Pincode' }, { name: 'gstin', label: 'GSTIN' },
      { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Lead', 'Inactive'] },
      { name: 'logoFile', label: 'Company logo', type: 'file', accept: 'image/*', hint: 'Used on license certificates' },
      { name: 'notes', label: 'Notes', type: 'textarea', full: true }
    ],
    onSubmit: async d => {
      const { logoFile, ...rest } = d;
      const rec = Object.assign({ id: uid(), createdAt: Date.now() }, c || {}, rest);
      if (logoFile) rec.logo = logoFile;
      await upsert('customers', rec);
      await log(rec.id, edit ? 'Customer details updated' : 'Customer created');
      toast(edit ? 'Customer updated' : 'Customer added');
      if (!edit) go('customer', rec.id); else render();
    }
  });
}
async function deleteCustomer(id) {
  const c = cust(id), ps = S.projects.filter(p => p.customerId === id), fs = S.files.filter(f => f.customerId === id), pys = S.payments.filter(x => x.customerId === id);
  if (!await confirmBox(`Delete <b>${esc(c.company)}</b>?<br>This also deletes <b>${ps.length}</b> project(s), <b>${pys.length}</b> payment(s) and <b>${fs.length}</b> document(s). This cannot be undone.`)) return;
  for (const x of ps) await removeRec('projects', x.id);
  for (const x of fs) await removeRec('files', x.id);
  for (const x of pys) await removeRec('payments', x.id);
  for (const x of S.activity.filter(a => a.customerId === id)) await removeRec('activity', x.id);
  await removeRec('customers', id);
  toast('Customer deleted'); go('customers');
}

/* ---------- Customer detail ---------- */
function vCustomer() {
  const c = cust(S.route.id); if (!c) return empty('Customer not found');
  const tab = S.route.tab || 'overview', ps = S.projects.filter(p => p.customerId === c.id);
  const billed = sum(ps, p => p.cost), paid = sum(S.payments.filter(x => x.customerId === c.id), x => x.amount), bal = sum(ps, pBal);
  const wa = digits(c.whatsapp || c.phone), links = [c.phone && `<a target="_blank" href="tel:${esc(c.phone)}">${esc(c.phone)}</a>`, c.email && `<a target="_blank" href="mailto:${esc(c.email)}">${esc(c.email)}</a>`, wa && `<a target="_blank" href="https://wa.me/${wa.length === 10 ? '91' + wa : wa}">WhatsApp</a>`].filter(Boolean).join(' · ');
  const tabs = [['overview', 'Overview'], ['projects', `Projects (${ps.length})`], ['documents', `Documents (${S.files.filter(f => f.customerId === c.id).length})`], ['payments', 'Payments'], ['timeline', 'History']];
  let body = '';
  if (tab === 'overview') {
    const al = getAlerts().filter(a => a.p.customerId === c.id);
    body = `<div class="grid g2"><div class="card"><h3>${ic('users')}Company & contact details</h3><dl class="kv">
      <dt>Company</dt><dd>${esc(c.company)}</dd><dt>Contact person</dt><dd>${esc(c.contactPerson || '—')} ${c.designation ? '· ' + esc(c.designation) : ''}</dd>
      <dt>Phone</dt><dd>${esc(c.phone || '—')} ${c.altPhone ? '· ' + esc(c.altPhone) : ''}</dd><dt>Email</dt><dd>${esc(c.email || '—')}</dd>
      <dt>Website</dt><dd>${c.website ? `<a target="_blank" href="${esc(/^https?:/.test(c.website) ? c.website : 'https://' + c.website)}">${esc(c.website)}</a>` : '—'}</dd>
      <dt>Address</dt><dd>${esc(addrLine(c) || '—')}</dd><dt>GSTIN</dt><dd>${esc(c.gstin || '—')}</dd><dt>Customer since</dt><dd>${fdate(isoOf(new Date(c.createdAt || Date.now())))}</dd>
      <dt>Notes</dt><dd>${esc(c.notes || '—').replace(/\n/g, '<br>')}</dd></dl></div>
      <div><div class="card"><h3>${ic('bell')}Payment alerts</h3>${al.length ? al.map(alertRow).join('') : empty('No pending alerts')}</div>
      <div class="card mt"><h3>${ic('brief')}Software for this customer</h3>${ps.length ? ps.map(p => `<div class="stat-line"><span data-act="proj-open" data-id="${p.id}" style="cursor:pointer"><b>${esc(p.name)}</b> ${p.version ? 'v' + esc(p.version) : ''}</span>${statusBadge(p.status)}</div>`).join('') : empty('No projects yet')}</div></div></div>`;
  } else if (tab === 'projects') {
    body = `<div class="bar"><span class="grow"></span><button class="btn primary" data-act="proj-add" data-cust="${c.id}">${ic('plus')} Add Project</button></div>${projTable(ps)}`;
  } else if (tab === 'documents') {
    body = `<div class="bar"><span class="grow"></span><button class="btn primary" data-act="file-up" data-cust="${c.id}">${ic('ul')} Upload Document</button></div>${filesTable(S.files.filter(f => f.customerId === c.id))}`;
  } else if (tab === 'payments') {
    body = `<div class="bar"><span class="grow"></span><button class="btn primary" data-act="pay-add" data-cust="${c.id}">${ic('plus')} Collect Payment</button></div>${duesTable(ps.filter(p => pBal(p) > 0))}<h3 style="margin:20px 0 10px">Payment history</h3>${historyTable(S.payments.filter(x => x.customerId === c.id))}`;
  } else {
    const acts = S.activity.filter(a => a.customerId === c.id).sort((a, b) => b.ts - a.ts);
    body = `<div class="card">${acts.length ? `<div class="tl">${acts.map(a => `<div class="tl-i">${esc(a.text)}<br><small>${fdt(a.ts)}</small></div>`).join('')}</div>` : empty('No history yet')}</div>`;
  }
  return `<div class="bar"><button class="btn sm" data-act="nav" data-to="customers">${ic('back')} All customers</button></div>
  <div class="hero">${avatar(c, true)}<div class="grow"><h2>${esc(c.company)} <span class="badge ${c.status === 'Active' ? 'b-green' : 'b-gray'}">${esc(c.status || 'Active')}</span></h2><div class="meta">${c.contactPerson ? `<span>${esc(c.contactPerson)}</span>` : ''}<span>${links}</span></div></div>
  <button class="btn sm" data-act="cust-edit" data-id="${c.id}">${ic('edit')} Edit</button><button class="btn sm danger" data-act="cust-del" data-id="${c.id}">${ic('trash')} Delete</button></div>
  <div class="grid g4 mt"><div class="card"><div class="muted">Projects</div><div style="font-size:24px;font-weight:800">${ps.length}</div></div><div class="card"><div class="muted">Total billed</div><div style="font-size:24px;font-weight:800">${inr(billed)}</div></div><div class="card"><div class="muted">Paid</div><div style="font-size:24px;font-weight:800" class="pos">${inr(paid)}</div></div><div class="card"><div class="muted">Balance</div><div style="font-size:24px;font-weight:800" class="${bal > 0 ? 'neg' : ''}">${inr(bal)}</div></div></div>
  <div class="tabs">${tabs.map(t => `<button class="tab ${tab === t[0] ? 'on' : ''}" data-act="ctab" data-tab="${t[0]}">${t[1]}</button>`).join('')}</div>${body}`;
}
ACT.ctab = d => go('customer', S.route.id, d.tab);

/* ---------- Projects ---------- */
function projTable(list) {
  if (!list.length) return empty('No projects', 'Add a project to track build status, files and payments.');
  return `<div class="tbl-wrap"><table class="t"><thead><tr><th>Project</th><th>Build status</th><th style="width:130px">Progress</th><th class="r">Cost</th><th class="r">Paid</th><th class="r">Balance</th><th>Payment</th><th>Pay due</th><th></th></tr></thead><tbody>${list.map(p => {
    const c = cust(p.customerId);
    return `<tr class="clk" data-act="proj-open" data-id="${p.id}"><td><b>${esc(p.name)}</b> ${p.version ? '<small class="muted">v' + esc(p.version) + '</small>' : ''}<br><small class="muted">${esc(c ? c.company : '—')} · ${esc(p.type || '')}</small></td><td>${statusBadge(p.status)}</td><td><div class="prog"><i style="width:${Number(p.progress) || 0}%"></i></div><small class="muted">${Number(p.progress) || 0}%</small></td><td class="r">${inr(p.cost)}</td><td class="r pos">${inr(pPaid(p))}</td><td class="r ${pBal(p) > 0 ? 'neg' : ''}">${inr(pBal(p))}</td><td>${payBadge(p)}</td><td>${fdate(p.payDue)}</td><td class="act">${iconBtn('proj-edit', 'edit', 'Edit', `data-id="${p.id}"`)}${iconBtn('proj-del', 'trash', 'Delete', `data-id="${p.id}"`, 'danger')}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function projList() {
  const q = (S.pq || '').toLowerCase(), st = S.pst || '', cu = S.pcu || '';
  return projTable(S.projects.filter(p => (!st || p.status === st) && (!cu || p.customerId === cu) && (!q || [p.name, p.type, p.techStack, (cust(p.customerId) || {}).company].join(' ').toLowerCase().includes(q))).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
}
function vProjects() {
  return `<div class="bar"><input id="q-proj" placeholder="Search projects…" value="${esc(S.pq || '')}"><select id="cu-proj">${optsHTML(custOptions('All customers'), S.pcu || '')}</select><select id="st-proj">${optsHTML([{ v: '', l: 'All build status' }].concat(PROJECT_STATUS), S.pst || '')}</select><span class="grow"></span><button class="btn primary" data-act="proj-add">${ic('plus')} Add Project</button></div><div id="proj-list">${projList()}</div>`;
}
function projectForm(p, preCust) {
  if (!S.customers.length) { toast('Add a customer first', 'err'); return; }
  const edit = !!p;
  formModal({
    title: edit ? 'Edit Project' : 'Add Project', size: 'wide', submit: edit ? 'Save Changes' : 'Add Project',
    values: p || { customerId: preCust || (S.route.name === 'customer' ? S.route.id : ''), status: 'Planning', progress: 0, type: PROJECT_TYPES[0], version: '1.0', startDate: todayISO() },
    fields: [
      { name: 'customerId', label: 'Customer', type: 'select', options: custOptions('— select customer —'), required: true },
      { name: 'name', label: 'Software / project name', required: true },
      { name: 'type', label: 'Type', type: 'select', options: PROJECT_TYPES }, { name: 'version', label: 'Version' },
      { name: 'status', label: 'Build status', type: 'select', options: PROJECT_STATUS }, { name: 'progress', label: 'Progress %', type: 'number', min: 0, max: 100 },
      { name: 'startDate', label: 'Start date', type: 'date' }, { name: 'dueDate', label: 'Delivery due date', type: 'date' },
      { name: 'cost', label: 'Project cost (₹)', type: 'number', step: '0.01', min: 0 }, { name: 'payDue', label: 'Payment due date', type: 'date', hint: 'Alerts fire before / after this date' },
      { name: 'techStack', label: 'Tech stack', full: true, placeholder: 'e.g. Flutter, Supabase, Electron' },
      { name: 'description', label: 'Description', type: 'textarea', full: true },
      { name: 'resumeNote', label: 'Code notes – where I stopped / next steps', type: 'textarea', full: true }
    ],
    onSubmit: async d => {
      const rec = Object.assign({ id: uid(), createdAt: Date.now() }, p || {}, d, { cost: Number(d.cost) || 0, progress: Math.min(100, Math.max(0, Number(d.progress) || 0)) });
      if (rec.status === 'Delivered' && !rec.deliveredDate) rec.deliveredDate = todayISO();
      await upsert('projects', rec);
      await log(rec.customerId, edit ? `Project “${rec.name}” updated (${rec.status})` : `Project “${rec.name}” created – cost ${inr(rec.cost)}`);
      toast(edit ? 'Project updated' : 'Project added');
      if (!edit) go('project', rec.id); else render();
    }
  });
}
async function deleteProject(id) {
  const p = proj(id), pys = S.payments.filter(x => x.projectId === id), fs = S.files.filter(f => f.projectId === id);
  if (!await confirmBox(`Delete project <b>${esc(p.name)}</b>?<br>Its <b>${pys.length}</b> payment record(s) will be deleted. Its <b>${fs.length}</b> document(s) stay in the customer's documents.`)) return;
  for (const x of pys) await removeRec('payments', x.id);
  for (const f of fs) await upsert('files', Object.assign({}, f, { projectId: null }));
  await removeRec('projects', id); await log(p.customerId, `Project “${p.name}” deleted`);
  toast('Project deleted'); go(S.route.name === 'project' ? 'projects' : S.route.name, S.route.id, S.route.tab);
}

function vProject() {
  const p = proj(S.route.id); if (!p) return empty('Project not found');
  const c = cust(p.customerId), fl = S.files.filter(f => f.projectId === p.id), bal = pBal(p), paid = pPaid(p);
  const idx = STEPS.indexOf(p.status);
  const tile = (cat, icon, title) => { const l = fl.filter(f => f.category === cat).sort((a, b) => b.addedAt - a.addedAt); return `<div class="card"><h3>${ic(icon)}${title}</h3><div style="font-size:22px;font-weight:800">${l.length} <small class="muted" style="font-size:12px;font-weight:400">file${l.length === 1 ? '' : 's'}</small></div><div class="muted" style="margin:4px 0 12px;font-size:12px">${l.length ? 'Last: ' + fdt(l[0].addedAt) + '<br>' + fbytes(sum(l, f => f.size)) : 'Nothing uploaded yet'}</div><button class="btn sm primary" data-act="file-up" data-cust="${p.customerId}" data-proj="${p.id}" data-cat="${cat}">${ic('ul')} Upload</button></div>`; };
  const al = getAlerts().filter(a => a.p.id === p.id);
  return `<div class="bar"><button class="btn sm" data-act="${c ? 'cust-open' : 'nav'}" data-id="${p.customerId}" data-to="projects">${ic('back')} ${c ? esc(c.company) : 'Projects'}</button></div>
  <div class="hero"><span class="avatar lg">${ic('brief')}</span><div class="grow"><h2>${esc(p.name)} ${p.version ? '<small>v' + esc(p.version) + '</small>' : ''} ${statusBadge(p.status)}</h2><div class="meta"><span>${esc(c ? c.company : '')}</span><span>${esc(p.type || '')}</span>${p.techStack ? `<span>${esc(p.techStack)}</span>` : ''}<span>Start ${fdate(p.startDate)}</span><span>Delivery ${fdate(p.dueDate)}</span></div></div>
  <button class="btn sm" data-act="proj-edit" data-id="${p.id}">${ic('edit')} Edit</button><button class="btn sm danger" data-act="proj-del" data-id="${p.id}">${ic('trash')} Delete</button></div>
  ${al.map(alertRow).join('') ? `<div class="mt">${al.map(alertRow).join('')}</div>` : ''}
  <div class="card mt"><h3>${ic('code')}Software build status</h3>
    <div class="stepper">${STEPS.map((s, i) => `<button class="step ${i < idx ? 'done' : ''} ${i === idx ? 'on' : ''}" data-act="set-status" data-id="${p.id}" data-s="${s}">${esc(STATUS_LABEL[s] || s)}</button>`).join('')}</div>
    ${idx < 0 ? `<div style="margin:8px 0">Current status: ${statusBadge(p.status)} <small class="muted">(click a step above to move back to the main flow)</small></div>` : ''}
    <div class="row" style="margin-top:12px"><span style="width:90px" class="muted">Progress</span><div class="grow"><input type="range" id="proj-prog" data-id="${p.id}" min="0" max="100" value="${Number(p.progress) || 0}" style="width:100%"></div><b id="prog-v" style="width:46px;text-align:right">${Number(p.progress) || 0}%</b></div>
    <div class="row" style="margin-top:8px">${['Maintenance', 'On Hold'].map(s => `<button class="btn sm" data-act="set-status" data-id="${p.id}" data-s="${s}">Mark ${s}</button>`).join('')}</div></div>
  <div class="grid g3 mt"><div class="card kpi k1"><div class="l">Project cost</div><div class="v">${inr(p.cost)}</div><div class="s">Pay due ${fdate(p.payDue)}</div></div><div class="card kpi k2"><div class="l">Collected</div><div class="v">${inr(paid)}</div><div class="s">${S.payments.filter(x => x.projectId === p.id).length} payment(s)</div></div><div class="card kpi ${bal > 0 ? 'k4' : 'k2'}"><div class="l">Balance</div><div class="v">${inr(bal)}</div><div class="s">${payBadge(p).replace(/badge/g, 'badge')}</div></div></div>
  <div class="card mt"><h3><span class="grow">${ic('card')} Payments (partial collection supported)</span><button class="btn sm primary" data-act="pay-add" data-proj="${p.id}" data-cust="${p.customerId}">${ic('plus')} Collect Payment</button></h3>${historyTable(S.payments.filter(x => x.projectId === p.id))}</div>
  <h3 style="margin:22px 0 10px">Code & software files</h3>
  <div class="grid g3">${tile('Software / Build', 'pkg', 'Software / Build')}${tile('Source Code (Final)', 'code', 'Source code – final')}${tile(WIP, 'code', 'Last / WIP code')}</div>
  <div class="card mt"><h3>${ic('code')}Unfinished code – resume note</h3><div class="muted" style="margin-bottom:8px">Last code upload: <b>${p.lastCodeAt ? fdt(p.lastCodeAt) : 'never'}</b></div><div style="white-space:pre-wrap;background:#faf6ea;border-radius:10px;padding:12px">${esc(p.resumeNote || 'No notes. Edit the project (or use “Upload Last / WIP code”) to write where you stopped.')}</div></div>
  <h3 style="margin:22px 0 10px">All project files</h3>${filesTable(fl)}`;
}
ACT['set-status'] = async d => {
  const p = proj(d.id); if (!p) return;
  p.status = d.s; if (d.s === 'Delivered') { p.deliveredDate = todayISO(); p.progress = 100; }
  await upsert('projects', p); await log(p.customerId, `Project “${p.name}” → ${d.s}`); render();
};
document.addEventListener('input', e => { if (e.target.id === 'proj-prog') $('#prog-v').textContent = e.target.value + '%'; });

/* ---------- Payments ---------- */
function duesTable(list) {
  list = list.slice().sort((a, b) => (isOverdue(b) ? 1 : 0) - (isOverdue(a) ? 1 : 0) || (a.payDue || '9').localeCompare(b.payDue || '9'));
  if (!list.length) return empty('No pending dues', 'Every project is fully paid.');
  return `<div class="tbl-wrap"><table class="t"><thead><tr><th>Project</th><th>Customer</th><th class="r">Cost</th><th class="r">Paid</th><th class="r">Balance</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>${list.map(p => {
    const c = cust(p.customerId), d = p.payDue ? daysFromToday(p.payDue) : null;
    return `<tr><td><b data-act="proj-open" data-id="${p.id}" style="cursor:pointer">${esc(p.name)}</b></td><td>${esc(c ? c.company : '—')}</td><td class="r">${inr(p.cost)}</td><td class="r pos">${inr(pPaid(p))}</td><td class="r neg">${inr(pBal(p))}</td><td>${fdate(p.payDue)}${d !== null ? `<br><small class="${d < 0 ? 'neg' : 'muted'}">${d < 0 ? Math.abs(d) + ' days overdue' : d === 0 ? 'today' : 'in ' + d + ' days'}</small>` : ''}</td><td>${payBadge(p)}</td><td class="act"><button class="btn sm primary" data-act="pay-add" data-proj="${p.id}">Collect</button></td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function historyTable(list) {
  list = list.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
  if (!list.length) return empty('No payments recorded');
  return `<div class="tbl-wrap"><table class="t"><thead><tr><th>Date</th><th>Customer</th><th>Project</th><th class="r">Amount</th><th>Mode</th><th>Reference</th><th>Note</th><th></th></tr></thead><tbody>${list.map(x => {
    const c = cust(x.customerId), p = proj(x.projectId);
    return `<tr><td>${fdate(x.date)}</td><td>${esc(c ? c.company : '—')}</td><td>${esc(p ? p.name : '—')}</td><td class="r pos">${inr(x.amount)}</td><td>${esc(x.mode || '')}</td><td>${esc(x.ref || '—')}</td><td>${esc(x.note || '')}</td><td class="act">${iconBtn('pay-edit', 'edit', 'Edit', `data-id="${x.id}"`)}${iconBtn('pay-del', 'trash', 'Delete', `data-id="${x.id}"`, 'danger')}</td></tr>`;
  }).join('')}<tr><td colspan="3" class="r"><b>Total</b></td><td class="r pos"><b>${inr(sum(list, x => x.amount))}</b></td><td colspan="4"></td></tr></tbody></table></div>`;
}
function payHistList() {
  const q = (S.hq || '').toLowerCase(), cu = S.hcu || '';
  return historyTable(S.payments.filter(x => (!cu || x.customerId === cu) && (!q || [x.ref, x.note, x.mode, (proj(x.projectId) || {}).name, (cust(x.customerId) || {}).company].join(' ').toLowerCase().includes(q))));
}
function vPayments() {
  const tab = S.payTab || 'dues', P = S.projects;
  const billed = sum(P, p => p.cost), coll = sum(S.payments, x => x.amount), pend = sum(P, pBal), ovr = sum(P.filter(isOverdue), pBal), al = getAlerts();
  return `<div class="grid g4"><div class="card kpi k1"><div class="l">Total billed</div><div class="v">${inr(billed)}</div></div><div class="card kpi k2"><div class="l">Collected</div><div class="v">${inr(coll)}</div></div><div class="card kpi k3"><div class="l">Pending</div><div class="v">${inr(pend)}</div></div><div class="card kpi k4"><div class="l">Overdue</div><div class="v">${inr(ovr)}</div></div></div>
  ${al.length ? `<div class="card mt"><h3>${ic('bell')}Pending payment alerts <span class="badge b-red">${al.length}</span></h3>${al.map(alertRow).join('')}</div>` : ''}
  <div class="tabs"><button class="tab ${tab === 'dues' ? 'on' : ''}" data-act="paytab" data-t="dues">Pending dues</button><button class="tab ${tab === 'history' ? 'on' : ''}" data-act="paytab" data-t="history">Payment history</button></div>
  ${tab === 'dues' ? `<div class="bar"><span class="grow"></span><button class="btn primary" data-act="pay-add">${ic('plus')} Collect Payment</button></div>${duesTable(P.filter(p => pBal(p) > 0))}` :
    `<div class="bar"><input id="q-pay" placeholder="Search reference, note, project…" value="${esc(S.hq || '')}" style="min-width:260px"><select id="cu-pay">${optsHTML(custOptions('All customers'), S.hcu || '')}</select><span class="grow"></span><button class="btn primary" data-act="pay-add">${ic('plus')} Add Payment</button></div><div id="pay-list">${payHistList()}</div>`}`;
}
ACT.paytab = d => { S.payTab = d.t; render(); };
function paymentForm(pay, pre = {}) {
  if (!S.projects.length) { toast('Add a project first', 'err'); return; }
  const edit = !!pay, v = pay ? Object.assign({}, pay) : { date: todayISO(), mode: 'UPI', projectId: pre.projectId || '', customerId: pre.customerId || '' };
  if (v.projectId && !v.customerId) v.customerId = (proj(v.projectId) || {}).customerId || '';
  const m = formModal({
    title: edit ? 'Edit Payment' : 'Collect Payment', values: v, submit: edit ? 'Save Changes' : 'Save Payment',
    fields: [
      { name: 'customerId', label: 'Customer', type: 'select', options: custOptions('— select customer —'), required: true },
      { name: 'projectId', label: 'Project', type: 'select', options: projOptions(v.customerId, '— select project —'), required: true },
      { name: 'amount', label: 'Amount received (₹)', type: 'number', step: '0.01', min: 0.01, required: true, hint: '<span id="pay-hint">Partial amounts are fine – balance stays pending.</span>' },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'mode', label: 'Mode', type: 'select', options: PAY_MODES }, { name: 'ref', label: 'Reference / UTR / cheque no.' },
      { name: 'note', label: 'Note', type: 'textarea', full: true }
    ],
    onSubmit: async d => {
      const p = proj(d.projectId), own = edit ? Number(pay.amount) : 0, amt = Number(d.amount);
      if (amt > pBal(p) + own + 0.005 && !await confirmBox(`Amount ${inr(amt)} is more than the balance ${inr(pBal(p) + own)}. Save anyway?`, 'Save anyway')) return false;
      const rec = Object.assign({ id: uid(), createdAt: Date.now() }, pay || {}, d, { amount: amt });
      await upsert('payments', rec);
      const left = pBal(p);
      await log(rec.customerId, `${edit ? 'Payment edited' : 'Payment received'}: ${inr(amt)} via ${rec.mode} for “${p.name}” – ${left > 0 ? 'balance ' + inr(left) : 'fully paid'}`);
      toast(left > 0 ? `Saved – balance ${inr(left)}` : 'Saved – fully paid'); render();
    }
  });
  const cs = $('[name=customerId]', m), ps = $('[name=projectId]', m), am = $('[name=amount]', m), hint = $('#pay-hint', m);
  const upd = () => { const p = proj(ps.value); if (!p) return; const own = edit && pay.projectId === p.id ? Number(pay.amount) : 0, bal = pBal(p) + own; hint.innerHTML = `Cost ${inr(p.cost)} · paid ${inr(pPaid(p) - own)} · <b>balance ${inr(bal)}</b> <a href="#" id="fill-bal">use balance</a>`; const f = $('#fill-bal', m); if (f) f.onclick = e => { e.preventDefault(); am.value = bal; }; if (!edit && !am.value && bal > 0) am.value = bal; };
  cs.onchange = () => { ps.innerHTML = optsHTML(projOptions(cs.value, '— select project —'), ''); hint.textContent = 'Partial amounts are fine – balance stays pending.'; };
  ps.onchange = () => { if (!edit) am.value = ''; upd(); };
  if (v.projectId) upd();
}
ACT['pay-add'] = d => paymentForm(null, { projectId: d.proj, customerId: d.cust });
ACT['pay-edit'] = d => paymentForm(byId('payments', d.id));
ACT['pay-del'] = async d => {
  const x = byId('payments', d.id); if (!x || !await confirmBox(`Delete this payment of <b>${inr(x.amount)}</b> (${fdate(x.date)})?`)) return;
  await removeRec('payments', x.id); await log(x.customerId, `Payment of ${inr(x.amount)} deleted`); toast('Payment deleted'); render();
};

/* ---------- Documents ---------- */
const fileBadge = f => f.status === 'Saved' ? '<span class="badge b-green">Saved</span>' : `<span class="badge b-amber">${esc(f.status)}</span>`;
function filesTable(list, showCust) {
  if (!list.length) return empty('No documents yet', 'Upload company documents, code, software builds, license certificates and bills.');
  list = list.slice().sort((a, b) => b.addedAt - a.addedAt);
  return `<div class="tbl-wrap"><table class="t"><thead><tr><th>File</th><th>Category</th>${showCust ? '<th>Customer</th>' : ''}<th>Project</th><th>Size</th><th>Added</th><th>Status</th><th></th></tr></thead><tbody>${list.map(f => {
    const p = f.projectId && proj(f.projectId), c = cust(f.customerId);
    return `<tr><td><div class="who"><span class="avatar" style="border-radius:10px">${ic(CAT_ICON[f.category] || 'file')}</span><div><b style="word-break:break-all">${esc(f.name)}</b><small>${esc(f.note || '')}</small></div></div></td><td><span class="badge b-gray">${esc(f.category)}</span></td>${showCust ? `<td>${esc(c ? c.company : '—')}</td>` : ''}<td>${esc(p ? p.name : '—')}</td><td>${fbytes(f.size)}</td><td>${fdt(f.addedAt)}</td><td>${fileBadge(f)}</td><td class="act">${iconBtn('file-view', 'eye', 'View', `data-id="${f.id}"`)}${iconBtn('file-dl', 'dl', 'Download', `data-id="${f.id}"`)}${iconBtn('file-edit', 'edit', 'Edit details', `data-id="${f.id}"`)}${iconBtn('file-del', 'trash', 'Delete', `data-id="${f.id}"`, 'danger')}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function docList() {
  const q = (S.dq || '').toLowerCase(), cu = S.dcu || '', ca = S.dca || '';
  return filesTable(S.files.filter(f => (!cu || f.customerId === cu) && (!ca || f.category === ca) && (!q || [f.name, f.note, f.category].join(' ').toLowerCase().includes(q))), true);
}
function vDocuments() {
  return `<div class="bar"><input id="q-doc" placeholder="Search files…" value="${esc(S.dq || '')}"><select id="cu-doc">${optsHTML(custOptions('All customers'), S.dcu || '')}</select><select id="ca-doc">${optsHTML([{ v: '', l: 'All categories' }].concat(CATS), S.dca || '')}</select><span class="grow"></span><button class="btn primary" data-act="file-up">${ic('ul')} Upload Files</button></div><div id="doc-list">${docList()}</div>`;
}
function openUpload(pre = {}) {
  if (!S.customers.length) { toast('Add a customer first', 'err'); return; }
  const cid = pre.cust || (S.route.name === 'customer' ? S.route.id : S.customers[0].id);
  let cat = pre.cat || CATS[0], queue = [], busy = false;
  const m = modal({
    title: 'Upload files', size: 'wide',
    body: `<div class="grid2"><label class="fld"><span>Customer *</span><select id="up-c">${optsHTML(custOptions(), cid)}</select></label>
      <label class="fld"><span>Project</span><select id="up-p"></select></label>
      <label class="fld"><span>Category *</span><select id="up-cat">${optsHTML(CATS, cat)}</select></label>
      <label class="fld"><span>Note</span><input id="up-note" placeholder="optional, e.g. version / backup date"></label>
      <div class="full grid2" id="up-wip" hidden><label class="fld"><span>Code progress % (project)</span><input id="up-prog" type="number" min="0" max="100" placeholder="leave empty to keep"></label><label class="fld"><span>Resume note – where I stopped</span><input id="up-resume" placeholder="e.g. login done, billing screen pending"></label></div>
      <div class="full"><div class="drop" id="up-drop"><b>Click to choose files</b> or drag &amp; drop here<br><small>Documents, PDFs, images, source code (zip), software builds (exe / apk / zip)</small><input type="file" id="up-file" multiple hidden></div><div id="up-q"></div></div></div>`,
    footer: `<button class="btn" data-close id="up-cancel">Close</button><button class="btn primary" id="up-go" disabled>${ic('ul')} Start upload</button>`
  });
  const $c = $('#up-c', m), $p = $('#up-p', m), $cat = $('#up-cat', m), $go = $('#up-go', m);
  const fillP = sel => { $p.innerHTML = optsHTML(projOptions($c.value, '— no project —'), sel || ''); };
  const wip = () => { $('#up-wip', m).hidden = !($cat.value === WIP || $cat.value === 'Source Code (Final)') || !$p.value; };
  fillP(pre.proj); wip();
  $c.onchange = () => { fillP(''); wip(); }; $p.onchange = wip; $cat.onchange = wip;
  const drop = $('#up-drop', m), inp = $('#up-file', m);
  drop.onclick = () => !busy && inp.click();
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); add([...e.dataTransfer.files]); };
  inp.onchange = () => { add([...inp.files]); inp.value = ''; };
  const paint = () => { $('#up-q', m).innerHTML = queue.map((q, i) => `<div class="q-i"><div><div class="nm">${esc(q.file.name)}</div><small>${fbytes(q.file.size)}</small><div class="prog ${q.st === 'Done' ? 'green' : ''}" style="margin-top:6px"><i id="qb${i}" style="width:${q.pct}%"></i></div></div><div style="text-align:right"><span class="badge ${q.st === 'Done' ? 'b-green' : q.st === 'Failed' ? 'b-red' : q.st === 'Queued' ? 'b-gray' : 'b-amber'}" id="qs${i}">${q.st}${q.st === 'Reading' ? ' ' + q.pct + '%' : ''}</span></div></div>`).join(''); $go.disabled = busy || !queue.some(q => q.st === 'Queued'); };
  function add(files) { files.forEach(f => queue.push({ file: f, st: 'Queued', pct: 0 })); paint(); }
  $go.onclick = async () => {
    busy = true; $go.disabled = true; $go.textContent = 'Processing…';
    const note = $('#up-note', m).value.trim(), pid = $p.value || null, catV = $cat.value, custV = $c.value;
    let ok = 0;
    for (let i = 0; i < queue.length; i++) {
      const q = queue[i]; if (q.st !== 'Queued') continue;
      try {
        await ingestFile(q.file, { customerId: custV, projectId: pid, category: catV, note }, (st, pct) => { q.st = st; q.pct = pct; const b = $('#qb' + i, m), s = $('#qs' + i, m); if (b) b.style.width = pct + '%'; if (s) s.textContent = st + (st === 'Reading' ? ' ' + pct + '%' : ''); });
        q.st = 'Done'; q.pct = 100; ok++;
      } catch (e) { console.error(e); q.st = 'Failed'; }
      paint();
    }
    if (ok) {
      await log(custV, `${ok} file(s) uploaded – ${catV}${pid ? ' · ' + proj(pid).name : ''}`);
      if (pid && (catV === WIP || catV === 'Source Code (Final)')) {
        const p = proj(pid), np = $('#up-prog', m).value, rn = $('#up-resume', m).value.trim();
        p.lastCodeAt = Date.now(); if (np !== '') p.progress = Math.min(100, Math.max(0, Number(np))); if (rn) p.resumeNote = rn;
        await upsert('projects', p);
      }
      toast(`${ok} file(s) saved`);
    }
    busy = false; $go.textContent = 'Done'; $go.disabled = true; $('#up-cancel', m).textContent = 'Close'; render();
  };
}
ACT['file-up'] = d => openUpload(d);
ACT['file-dl'] = d => { const f = byId('files', d.id); if (f) download(f.blob, f.name); };
ACT['file-view'] = async d => {
  const f = byId('files', d.id); if (!f) return;
  const url = blobURL('f' + f.id, f.blob), ext = (f.name.split('.').pop() || '').toLowerCase();
  let prev;
  if (f.size === 0) prev = empty('Empty file', 'This file has no data (it was not included in the imported backup).');
  else if (f.type === 'application/pdf' || ext === 'pdf') prev = `<iframe class="pv-frame" src="${url}"></iframe>`;
  else if ((f.type || '').startsWith('image/')) prev = `<img class="pv-img" src="${url}">`;
  else if (TEXT_EXT.includes(ext) || (f.type || '').startsWith('text/')) prev = f.size > 2e6 ? empty('File is large', 'Download it to open.') : `<pre class="pv-code">${esc(await f.blob.text())}</pre>`;
  else prev = empty('Preview not available for this file type', 'Use Download to open it (' + esc(f.name) + ').');
  modal({ title: esc(f.name), size: 'xl', body: prev, footer: `<button class="btn" data-close>Close</button><button class="btn primary" data-act="file-dl" data-id="${f.id}">${ic('dl')} Download</button>` });
};
ACT['file-edit'] = d => {
  const f = byId('files', d.id); if (!f) return;
  formModal({
    title: 'Edit document details', values: f, fields: [
      { name: 'name', label: 'File name', required: true, full: true }, { name: 'category', label: 'Category', type: 'select', options: CATS },
      { name: 'projectId', label: 'Project', type: 'select', options: projOptions(f.customerId, '— no project —') }, { name: 'note', label: 'Note', type: 'textarea', full: true }],
    onSubmit: async v => { await upsert('files', Object.assign({}, f, { name: v.name, category: v.category, projectId: v.projectId || null, note: v.note })); await log(f.customerId, `Document updated: ${v.name}`); toast('Document updated'); render(); }
  });
};
ACT['file-del'] = async d => {
  const f = byId('files', d.id); if (!f || !await confirmBox(`Delete <b>${esc(f.name)}</b>? The stored copy will be removed.`)) return;
  await removeRec('files', f.id); await log(f.customerId, `Document deleted: ${f.name}`); toast('Document deleted'); render();
};

/* ---------- Backup ---------- */
function vBackup() {
  const lb = S.settings.lastBackup, electron = !!window.native;
  return `<div class="grid g2">
  <div class="card"><h3>${ic('dl')}Backup now</h3><p class="muted" style="margin-bottom:12px;line-height:1.6">Exports everything – customers, projects, payments, history, settings <b>and uploaded documents, code files & software builds</b> – into one <code>.json</code> file. Files larger than 50 MB are listed but not packed.</p>
    <div class="row" style="margin-bottom:14px"><label class="switch"><input type="checkbox" id="sw-files" ${S.settings.backupFiles ? 'checked' : ''}><i></i></label><span>Include uploaded files (code & software)</span></div>
    <button class="btn primary" data-act="bk-export">${ic('dl')} Export backup file</button></div>
  <div class="card"><h3>${ic('ul')}Import backup</h3><p class="muted" style="margin-bottom:12px;line-height:1.6">Restore from a backup file. <b>Merge</b> adds only records that are missing. <b>Replace</b> wipes current data first.</p>
    <label class="fld"><span>Backup file</span><input type="file" id="bk-file" accept=".json,application/json"></label>
    <div class="row" style="margin:12px 0"><label><input type="radio" name="bkmode" value="merge" checked> Merge</label><label><input type="radio" name="bkmode" value="replace"> Replace everything</label></div>
    <button class="btn dark" data-act="bk-import">${ic('ul')} Import</button><div id="bk-status" class="muted" style="margin-top:10px"></div></div>
  <div class="card"><h3>${ic('shield')}Automatic backup</h3>
    <div class="row" style="margin-bottom:12px"><label class="switch"><input type="checkbox" id="sw-auto" ${S.settings.autoBackup ? 'checked' : ''}><i></i></label><b>${S.settings.autoBackup ? 'Auto backup is ON' : 'Auto backup is OFF'}</b></div>
    <p class="muted" style="line-height:1.6">${electron ? 'When ON, a backup is saved to your chosen backup folder (default: <b>Documents → ADPC CustomerHub Backups</b>) shortly after every change and on app start (last 7 days kept). “Export backup file” also saves there.' : 'Folder auto-backup works in the installed EXE. In the browser, use “Export backup file”.'}</p>
    <div class="stat-line"><span>Last backup</span><b>${lb ? fdt(lb.at) + (lb.auto ? ' (auto)' : ' (manual)') : 'Never'}</b></div>${lb ? `<div class="stat-line"><span>Size</span><b>${fbytes(lb.size || 0)}</b></div>` : ''}
    ${electron ? `<button class="btn sm mt" data-act="bk-choose">${ic('folder')} Choose backup folder</button> <button class="btn sm mt" data-act="bk-folder">${ic('folder')} Open backup folder</button> <button class="btn sm mt" data-act="bk-auto-now">Run auto backup now</button>` : ''}</div>
  <div class="card"><h3>${ic('db')}Data summary</h3>${[['Customers', S.customers.length], ['Projects', S.projects.length], ['Payments', S.payments.length], ['Documents', S.files.length], ['History entries', S.activity.length]].map(r => `<div class="stat-line"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}<div class="stat-line"><span>Files storage</span><b>${fbytes(sum(S.files, f => f.size))}</b></div>
    <div class="mt"><button class="btn sm danger" data-act="bk-reset">${ic('trash')} Erase all data…</button></div></div></div>
  <p class="muted mt" style="line-height:1.6">Backup files are not encrypted – keep them somewhere safe (they contain customer details and your uploaded code).</p>`;
}
ACT['bk-export'] = async () => {
  const m = modal({ title: 'Creating backup', body: '<div id="bkm">Preparing…</div><div class="prog mt"><i style="width:60%"></i></div>' });
  try {
    const data = await buildBackup(S.settings.backupFiles, t => { $('#bkm', m).textContent = t; });
    const json = JSON.stringify(data), d = new Date();
    const bname = `ADPC_CustomerHub_Backup_${isoOf(d)}_${p2(d.getHours())}${p2(d.getMinutes())}.json`;
    let bpath;
    if (window.native) bpath = (await native.saveBackup(bname, json)).path; else download(new Blob([json], { type: 'application/json' }), bname);
    S.settings.lastBackup = { at: Date.now(), path: bpath, size: json.length, auto: false, skipped: data.skipped.length }; await saveSettings(true);
    m.close(); toast(data.skipped.length ? `Backup created (${data.skipped.length} large file(s) not packed)` : 'Backup created'); render();
  } catch (e) { console.error(e); m.close(); toast('Backup failed: ' + e.message, 'err'); }
};
ACT['bk-import'] = async () => {
  const f = $('#bk-file').files[0]; if (!f) return toast('Choose a backup file first', 'err');
  const mode = $('input[name=bkmode]:checked').value;
  if (mode === 'replace' && !await confirmBox('Replace will <b>erase all current data</b> and load the backup. Continue?', 'Replace')) return;
  const st = $('#bk-status'); st.textContent = 'Reading file…';
  try { const data = JSON.parse(await f.text()); const n = await restoreBackup(data, mode, t => { st.textContent = t; }); toast(`Import complete (${n} records)`); S.route = { name: 'dashboard' }; render(); }
  catch (e) { console.error(e); st.textContent = ''; toast('Import failed: ' + e.message, 'err'); }
};
ACT['bk-choose'] = async () => { const p = await native.chooseBackupFolder(); if (p) toast('Backup folder set: ' + p); };
ACT['bk-folder'] = () => native.openBackupFolder();
ACT['bk-auto-now'] = async () => { const was = S.settings.autoBackup; S.settings.autoBackup = true; await runAutoBackup(); S.settings.autoBackup = was; toast('Backup saved'); render(); };
ACT['bk-reset'] = () => formModal({
  title: 'Erase all data', submit: 'Erase everything', fields: [{ name: 'c', label: 'Type DELETE to confirm', full: true, required: true, hint: 'All customers, projects, payments and uploaded files will be removed from this PC. Export a backup first!' }],
  onSubmit: async d => { if (d.c !== 'DELETE') { toast('Type DELETE exactly', 'err'); return false; } for (const s of ['customers', 'projects', 'payments', 'files', 'activity']) { await DB.clear(s); S[s] = []; } toast('All data erased'); go('dashboard'); }
});

/* ---------- Settings ---------- */
function vSettings() {
  const co = S.settings.company, has = !!S.settings.pass;
  const f = (n, l, full, t) => fieldHTML(co)({ name: n, label: l, full, type: t });
  return `<div class="grid g21"><div class="card"><h3>${ic('brief')}Your company profile <small class="muted" style="font-weight:400">(used across the app)</small></h3>
    <form id="co-form" class="grid2">${f('name', 'Company name', true)}${f('owner', 'Owner / signatory')}${f('role', 'Role')}${f('gstin', 'GSTIN')}${f('email', 'Email')}${f('phone1', 'Phone 1')}${f('phone2', 'Phone 2')}${f('website', 'Website')}${f('upi', 'UPI ID')}${f('address', 'Address', true, 'textarea')}${f('bank', 'Bank details (shown in invoice notes)', true, 'textarea')}</form>
    <div class="row mt"><button class="btn primary" data-act="co-save">${ic('check')} Save profile</button></div></div>
  <div><div class="card"><h3>Company logo</h3><div style="text-align:center"><img src="${logoSrc()}" style="width:120px;height:120px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 3px var(--gold2)"></div><label class="fld mt"><span>Change logo</span><input type="file" id="logo-file" accept="image/*"></label><button class="btn sm mt" data-act="logo-reset">Reset to default</button></div>
  <div class="card mt"><h3>${ic('lock')}Security</h3><div class="stat-line"><span>Password lock</span><b>${has ? '<span class="pos">Enabled</span>' : 'Not set'}</b></div>
    <div class="row mt"><button class="btn sm primary" data-act="pw-set">${has ? 'Change password' : 'Set password'}</button>${has ? `<button class="btn sm" data-act="pw-lock">Lock now</button><button class="btn sm danger" data-act="pw-remove">Remove</button>` : ''}</div>
    ${has ? `<label class="fld mt"><span>Auto-lock after idle</span><select id="set-lock">${optsHTML([{ v: 0, l: 'Never' }, { v: 5, l: '5 minutes' }, { v: 15, l: '15 minutes' }, { v: 30, l: '30 minutes' }, { v: 60, l: '1 hour' }], S.settings.autoLockMin || 0)}</select></label><p class="muted mt" style="font-size:12px">If you forget the password it cannot be recovered – keep a backup.</p>` : ''}</div>
  <div class="card mt"><h3>${ic('bell')}Payment alerts</h3><label class="fld"><span>Alert before due date (days)</span><input id="set-alert" type="number" min="0" max="30" value="${S.settings.alertDays}"></label></div></div></div>`;
}
ACT['co-save'] = async () => { const form = $('#co-form'); Object.keys(S.settings.company).forEach(k => { if (form.elements[k]) S.settings.company[k] = form.elements[k].value.trim(); }); await saveSettings(); toast('Company profile saved'); render(); };
ACT['logo-reset'] = async () => { S.settings.logo = null; await saveSettings(); render(); };
ACT['pw-lock'] = () => showLock();
ACT['pw-set'] = () => {
  const has = !!S.settings.pass;
  formModal({
    title: has ? 'Change password' : 'Set password', submit: 'Save password', fields: [
      ...(has ? [{ name: 'old', label: 'Current password', type: 'password', required: true, full: true }] : []),
      { name: 'p1', label: 'New password', type: 'password', required: true, full: true, hint: 'At least 4 characters' }, { name: 'p2', label: 'Confirm password', type: 'password', required: true, full: true }],
    onSubmit: async d => {
      if (has && await hashPw(d.old, S.settings.pass.salt) !== S.settings.pass.hash) { toast('Current password is wrong', 'err'); return false; }
      if (d.p1.length < 4) { toast('Use at least 4 characters', 'err'); return false; }
      if (d.p1 !== d.p2) { toast('Passwords do not match', 'err'); return false; }
      await setPassword(d.p1); toast('Password saved'); render();
    }
  });
};
ACT['pw-remove'] = () => formModal({
  title: 'Remove password', submit: 'Remove', fields: [{ name: 'old', label: 'Current password', type: 'password', required: true, full: true }],
  onSubmit: async d => { if (await hashPw(d.old, S.settings.pass.salt) !== S.settings.pass.hash) { toast('Wrong password', 'err'); return false; } S.settings.pass = null; await saveSettings(); toast('Password removed'); render(); }
});

/* ---------- global field listeners ---------- */
document.addEventListener('input', e => {
  const id = e.target.id;
  if (id === 'q-cust') { S.q = e.target.value; $('#cust-list').innerHTML = custTable(); }
  else if (id === 'q-proj') { S.pq = e.target.value; $('#proj-list').innerHTML = projList(); }
  else if (id === 'q-doc') { S.dq = e.target.value; $('#doc-list').innerHTML = docList(); }
  else if (id === 'q-pay') { S.hq = e.target.value; $('#pay-list').innerHTML = payHistList(); }
});
document.addEventListener('change', async e => {
  const t = e.target, id = t.id;
  if (id === 'st-cust') { S.cst = t.value; $('#cust-list').innerHTML = custTable(); }
  else if (id === 'cu-proj') { S.pcu = t.value; $('#proj-list').innerHTML = projList(); }
  else if (id === 'st-proj') { S.pst = t.value; $('#proj-list').innerHTML = projList(); }
  else if (id === 'cu-doc') { S.dcu = t.value; $('#doc-list').innerHTML = docList(); }
  else if (id === 'ca-doc') { S.dca = t.value; $('#doc-list').innerHTML = docList(); }
  else if (id === 'cu-pay') { S.hcu = t.value; $('#pay-list').innerHTML = payHistList(); }
  else if (id === 'proj-prog') { const p = proj(t.dataset.id); p.progress = Number(t.value); await upsert('projects', p); toast('Progress updated'); }
  else if (id === 'sw-auto') { S.settings.autoBackup = t.checked; await saveSettings(true); if (t.checked && window.native) runAutoBackup(); else if (t.checked) toast('Folder auto-backup works in the installed EXE'); render(); }
  else if (id === 'sw-files') { S.settings.backupFiles = t.checked; await saveSettings(true); }
  else if (id === 'set-alert') { S.settings.alertDays = Math.max(0, Number(t.value) || 0); await saveSettings(true); renderBell(); toast('Alert window saved'); }
  else if (id === 'set-lock') { S.settings.autoLockMin = Number(t.value); await saveSettings(true); resetIdle(); toast('Auto-lock saved'); }
  else if (id === 'logo-file' && t.files[0]) {
    const url = await new Promise(res => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 400 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = im.width * s; cv.height = im.height * s; cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/png')); }; im.src = r.result; }; r.readAsDataURL(t.files[0]); });
    S.settings.logo = url; await saveSettings(); toast('Logo updated'); render();
  }
});

/* ---------- entity actions ---------- */
ACT['cust-add'] = () => customerForm();
ACT['cust-edit'] = d => customerForm(cust(d.id));
ACT['cust-del'] = d => deleteCustomer(d.id);
ACT['cust-open'] = d => go('customer', d.id);
ACT['proj-add'] = d => projectForm(null, d.cust);
ACT['proj-edit'] = d => projectForm(proj(d.id));
ACT['proj-del'] = d => deleteProject(d.id);
ACT['proj-open'] = d => go('project', d.id);
