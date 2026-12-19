/* ============ License Certificate + Invoice tabs (your two original HTML tools, embedded) ============ */
const TOOLS = {
  license: { file: 'license-certificate-generator.html', title: 'License certificate', cat: 'License Certificate' },
  invoice: { file: 'invoice-generator.html', title: 'Invoice', cat: 'Invoice / Bill' }
};
const toolLoaded = {};

async function loadToolHTML(key) {
  if (window.native) return native.readTool(key);
  const r = await fetch('tools/' + TOOLS[key].file); return r.text();
}
const tbSel = (key, id) => $(`#tb-${id}-${key}`);

function toolbarHTML(key) {
  return `<div class="tool-bar">
    <b>${TOOLS[key].title}</b>
    <select id="tb-cust-${key}"></select>
    <select id="tb-proj-${key}"></select>
    <button class="btn sm" data-act="tool-fill" data-k="${key}">${ic('users')} Fill from customer</button>
    ${key === 'invoice' ? `<button class="btn sm primary" data-act="tool-savepdf" data-k="${key}">${ic('file')} Save PDF to customer</button>` : ''}
    <button class="btn sm" data-act="tool-attach" data-k="${key}">${ic('ul')} Attach a PDF file</button>
    <span class="grow"></span>
    <label><input type="checkbox" id="tb-auto-${key}" checked> Auto-save PDF to customer documents</label>
    <label><input type="checkbox" id="tb-dl-${key}"> also download a copy</label>
  </div>`;
}
function refreshToolbar(key) {
  const cs = tbSel(key, 'cust'), ps = tbSel(key, 'proj'); if (!cs) return;
  const cur = cs.value || (S.route.name === 'customer' ? S.route.id : ''), pcur = ps.value;
  cs.innerHTML = optsHTML(custOptions('— choose customer —'), cur);
  ps.innerHTML = optsHTML(projOptions(cs.value, '— no project —'), pcur);
  cs.onchange = () => { ps.innerHTML = optsHTML(projOptions(cs.value, '— no project —'), ''); };
}
async function showTool(key) {
  const host = $('#tool-' + key);
  if (!toolLoaded[key]) {
    toolLoaded[key] = true;
    host.innerHTML = toolbarHTML(key) + `<div class="tool-frame-wrap"><div class="tool-loading">Loading ${TOOLS[key].title} tool…</div><iframe id="if-${key}" class="tool-frame"></iframe></div>`;
    const fr = $('#if-' + key);
    fr.onload = () => { const l = $('.tool-loading', host); if (l) l.remove(); try { patchTool(key, fr.contentWindow); } catch (e) { console.error(e); } };
    try { fr.srcdoc = await loadToolHTML(key); } catch (e) { toolLoaded[key] = false; $('.tool-loading', host).textContent = 'Could not load tool: ' + e.message; }
  }
  refreshToolbar(key);
}
const frameWin = key => { const f = $('#if-' + key); return f && f.contentWindow; };

/* Save a generated PDF into the selected customer's documents */
async function savePdfToCustomer(key, name, blob, note) {
  const cid = tbSel(key, 'cust').value;
  if (!tbSel(key, 'auto').checked) return false;
  if (!cid) { toast('Choose a customer in the top bar to auto-save this PDF', 'err'); return false; }
  const pid = tbSel(key, 'proj').value || null;
  await upsert('files', { id: uid(), customerId: cid, projectId: pid, category: TOOLS[key].cat, name, size: blob.size, type: 'application/pdf', addedAt: Date.now(), status: 'Saved', note, blob });
  await log(cid, `${TOOLS[key].title} PDF saved: ${name}`);
  toast(`${TOOLS[key].title} saved to ${cust(cid).company}`);
  renderNav();
  return true;
}

function serializeDoc(doc) {
  const clone = doc.documentElement.cloneNode(true);
  const src = doc.querySelectorAll('input,textarea,select'), dst = clone.querySelectorAll('input,textarea,select');
  src.forEach((el, i) => {
    const d = dst[i];
    if (el.tagName === 'TEXTAREA') d.textContent = el.value;
    else if (el.tagName === 'SELECT') [...d.options].forEach((o, k) => k === el.selectedIndex ? o.setAttribute('selected', '') : o.removeAttribute('selected'));
    else if (el.type === 'checkbox' || el.type === 'radio') el.checked ? d.setAttribute('checked', '') : d.removeAttribute('checked');
    else d.setAttribute('value', el.value);
  });
  clone.querySelectorAll('script').forEach(s => s.remove());
  return '<!DOCTYPE html>' + clone.outerHTML;
}
const safeName = s => String(s || '').replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '');

async function saveInvoice(w, origPrint) {
  if (!window.native) { origPrint(); return; }   // browser: normal print dialog -> "Save as PDF", then use "Attach a PDF file"
  const doc = w.document, no = doc.getElementById('inv-num').value || 'Invoice', toastId = 'Preparing invoice PDF…';
  toast(toastId);
  try {
    const bytes = await native.htmlToPdf(serializeDoc(doc));
    const blob = new Blob([bytes], { type: 'application/pdf' }), name = `Invoice_${safeName(no)}.pdf`;
    const note = `Invoice ${no} · Total ₹${doc.getElementById('grand').textContent} · ${doc.getElementById('status-sel').value}`;
    const saved = await savePdfToCustomer('invoice', name, blob, note);
    if (!saved || tbSel('invoice', 'dl').checked) download(blob, name);
  } catch (e) { console.error(e); toast('Could not create PDF: ' + e.message, 'err'); }
}

function patchTool(key, w) {
  if (key === 'license') {
    const Orig = w.jspdf && w.jspdf.jsPDF; if (!Orig) return;
    // jsPDF returns a plain object per document, so wrap the constructor and hook each document's save()
    const Wrapped = function (...args) {
      const doc = new Orig(...args), origSave = doc.save;
      doc.save = function (name) {
        (async () => {
          let saved = false;
          try {
            const d = w.document, val = id => (d.getElementById(id) || {}).value || '';
            saved = await savePdfToCustomer('license', name, doc.output('blob'), `${val('f_software')} · ${val('f_licno')} · Key ${val('f_key')}`);
          } catch (e) { console.error(e); }
          if (!saved || tbSel('license', 'dl').checked) origSave.call(doc, name);
        })();
        return doc;
      };
      return doc;
    };
    Wrapped.prototype = Orig.prototype; Object.assign(Wrapped, Orig);
    w.jspdf.jsPDF = Wrapped;
  } else {
    const orig = w.print.bind(w);
    w.print = () => saveInvoice(w, orig);
  }
}

/* ---------- fill from customer ---------- */
function setVal(w, id, v) {
  const el = w.document.getElementById(id); if (!el) return;
  el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); el.dispatchEvent(new w.Event('change', { bubbles: true }));
}
function fillTool(key) {
  const c = cust(tbSel(key, 'cust').value), p = proj(tbSel(key, 'proj').value), w = frameWin(key);
  if (!c) return toast('Choose a customer first', 'err');
  if (!w) return toast('Tool is still loading', 'err');
  if (key === 'license') {
    setVal(w, 'f_company', c.company); setVal(w, 'f_phone', c.phone || c.email || ''); setVal(w, 'f_addr', addrLine(c)); setVal(w, 'f_gst', c.gstin || '');
    if (p) { setVal(w, 'f_software', p.name); setVal(w, 'f_version', p.version || '1.0'); }
    if (c.logo instanceof Blob) {
      try { const dt = new w.DataTransfer(); dt.items.add(new w.File([c.logo], 'logo.png', { type: c.logo.type })); const fi = w.document.getElementById('f_logo'); fi.files = dt.files; fi.dispatchEvent(new w.Event('change', { bubbles: true })); } catch (e) { console.error(e); }
    }
  } else {
    const co = S.settings.company, lines = [c.company, c.contactPerson, c.address, [c.city, c.state, c.pincode].filter(Boolean).join(', '), c.gstin ? 'GSTIN: ' + c.gstin : '', c.phone ? 'Ph: ' + c.phone : ''].filter(Boolean).join('\n');
    const bt = w.document.getElementById('bill-to'); bt.value = lines; w.autoGrow && w.autoGrow(bt);
    const n = S.files.filter(f => f.category === 'Invoice / Bill').length + 1;
    setVal(w, 'inv-num', `INV-${new Date().getFullYear()}-${String(n).padStart(3, '0')}`);
    if (p) {
      const body = w.document.getElementById('items-body'); let tr = body.querySelector('tr'); if (!tr) { w.addRow(); tr = body.querySelector('tr'); }
      const i = tr.querySelectorAll('input'); i[0].value = p.name + (p.version ? ` (v${p.version})` : '') + ' – ' + (p.type || 'Software'); i[1].value = 1; i[2].value = p.cost || 0; w.calc();
    }
    const notes = w.document.getElementById('notes');
    if (!notes.value && (co.bank || co.upi)) { notes.value = [co.bank, co.upi ? 'UPI: ' + co.upi : ''].filter(Boolean).join('\n'); w.autoGrow && w.autoGrow(notes); }
  }
  toast('Customer details filled');
}
ACT['tool-fill'] = d => fillTool(d.k);
ACT['tool-savepdf'] = d => { const w = frameWin(d.k); if (w) w.print(); };
ACT['tool-attach'] = d => {
  const cid = tbSel(d.k, 'cust').value; if (!cid) return toast('Choose a customer first', 'err');
  openUpload({ cust: cid, proj: tbSel(d.k, 'proj').value, cat: TOOLS[d.k].cat });
};
