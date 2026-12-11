{
  const { IMG, PROPS, LAYOUTS, SLOTS, build, iso, TODAY } = window.DATA;
  const APTS = build();
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kr = (n) => Math.round(n).toLocaleString('sv-SE') + ' kr';
  const pct = (n) => n.toFixed(1).replace('.', ',') + ' %';
  const ICON_HOUSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V9l8-5 8 5v12"/><path d="M10 21v-6h4v6"/></svg>';
  const X = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  const STAT = {
    'Uthyrd': { fill: 'rgba(212,240,122,.20)', chip: 'background:var(--lime);color:var(--limeInk)' },
    'Felanmälan': { fill: 'rgba(242,178,92,.34)', chip: 'background:var(--warn);color:var(--warnInk)' },
    'Vakant': { fill: 'rgba(169,196,236,.26)', chip: 'background:var(--blue);color:var(--blueInk)' },
    'Uppsagd': { fill: 'rgba(211,182,236,.26)', chip: 'background:var(--lila);color:var(--lilaInk)' }
  };
  const INV = {
    'Betald': 'background:rgba(212,240,122,.18);color:#E6F5B3', 'Kommande': 'background:var(--blue);color:var(--blueInk)',
    'Förfallen': 'background:var(--warn);color:var(--warnInk)', 'Att attestera': 'background:var(--lila);color:var(--lilaInk)'
  };
  const chip = (txt, style) => '<span class="chip" style="' + style + '">' + esc(txt) + '</span>';

  const S = { view: 'map', area: 'Alla', sel: null, propId: null, floor: 1, aptId: null, tab: 'oversikt' };

  function refreshStatus(a) {
    a.status = a.tickets.some((t) => t.open) && a.base !== 'Vakant' ? 'Felanmälan' : a.base;
  }
  function stats(list) {
    const rented = list.filter((a) => a.base !== 'Vakant').length;
    const open = list.reduce((n, a) => n + a.tickets.filter((t) => t.open).length, 0);
    const rent = list.reduce((n, a) => n + (a.tenant ? a.rent : 0), 0);
    const late = list.reduce((n, a) => n + a.invoices.filter((i) => i.status === 'Förfallen').length, 0);
    return { n: list.length, rented, occ: rented / list.length * 100, open, rent, late };
  }
  const propById = (id) => PROPS.find((p) => p.id === id);
  const aptById = (id) => APTS.find((a) => a.id === id);


  /* ---------- Ritningar och handlingar (sparas i webbläsaren i demon) ---------- */
  const DOCS = [];
  let DB = null;
  const CATS = ['Handling', 'Ritning', 'Avtal', 'Protokoll', 'Foto'];
  const CAT_ICON = { Ritning: '<path d="M3 3h18v18H3z"/><path d="M3 9h18M9 9v12"/>', Handling: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/>', Avtal: '<path d="M6 2h9l5 5v15H6z"/><path d="M9 14l2 2 4-4"/>', Protokoll: '<path d="M8 4h8M6 2h12v20H6z"/><path d="M9 9h6M9 13h6M9 17h4"/>', Foto: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="m21 17-5-5-6 6"/>' };
  try {
    const rq = indexedDB.open('bestand-docs', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('docs', { keyPath: 'id' });
    rq.onsuccess = () => {
      DB = rq.result;
      try { const g = DB.transaction('docs').objectStore('docs').getAll(); g.onsuccess = () => { DOCS.push(...g.result); if (S.view !== 'map') setView(); }; } catch (e) { /* tom */ }
    };
  } catch (e) { DB = null; }
  function sampleDocs(scope) {
    const [kind, id] = scope.split(':');
    if (kind === 'prop') {
      const p = propById(id);
      return [['A-ritning plan 1–' + p.floors + '.pdf', 'Ritning', '2,4 MB', p.year + '-04-12'], ['Fasadritning.pdf', 'Ritning', '1,1 MB', p.year + '-04-12'], ['K-ritning bjälklag.pdf', 'Ritning', '3,0 MB', p.year + '-02-03'],
        ['Energideklaration.pdf', 'Handling', '0,6 MB', (TODAY.getFullYear() - 3) + '-09-21'], ['OVK-protokoll.pdf', 'Protokoll', '0,3 MB', (TODAY.getFullYear() - 1) + '-05-14'], ['Underhållsplan 10 år.xlsx', 'Handling', '0,2 MB', (TODAY.getFullYear() - 1) + '-11-30']];
    }
    if (kind === 'gem') { const o = objById(id), p = o.prop; return o.k === 'th' ? [['Städavtal Exempel Städ AB.pdf', 'Avtal', '0,3 MB', (TODAY.getFullYear() - 2) + '-01-15'], ['Brandskyddsdokumentation.pdf', 'Handling', '1,2 MB', p.year + '-04-12'], ['Hissbesiktning protokoll.pdf', 'Protokoll', '0,2 MB', (TODAY.getFullYear()) + '-02-20']] : [[o.unit + 'ritning.pdf', 'Ritning', '1,0 MB', p.year + '-04-12'], ['Besiktning ' + o.unit.toLowerCase() + '.pdf', 'Protokoll', '0,6 MB', (TODAY.getFullYear() - 1) + '-05-14'], ['Foto ' + o.unit.toLowerCase() + '.jpg', 'Foto', '2,8 MB', (TODAY.getFullYear() - 1) + '-05-14']]; }
    const a = aptById(id);
    return [['Planritning ' + a.short + '.pdf', 'Ritning', '0,4 MB', a.prop.year + '-04-12'], ['Hyreskontrakt ' + (a.tenant ? a.tenant.contract : '') + '.pdf', 'Avtal', '0,2 MB', a.tenant ? a.tenant.since : ''], ['Besiktningsprotokoll inflyttning.pdf', 'Protokoll', '0,5 MB', a.tenant ? a.tenant.since : '']].filter((d) => a.tenant || d[1] === 'Ritning');
  }
  const fmtSize = (n) => n > 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' kB';
  function docsHTML(scope, title) {
    const mine = DOCS.filter((d) => d.scope === scope).sort((x, y) => y.ts - x.ts);
    const row = (icon, name, cat, meta, actions, thumb) => '<div class="li t" style="gap:12px">' + (thumb || '<span class="ib" style="width:38px;height:38px;border-radius:10px"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icon + '</svg></span>') +
      '<span style="flex:1;min-width:0"><span style="display:block;font-weight:600;font-size:14px;overflow-wrap:anywhere">' + esc(name) + '</span><span class="mut" style="display:block;font-size:12px">' + esc(cat) + ' · ' + esc(meta) + '</span></span>' + actions + '</div>';
    const up = mine.map((d) => {
      if (!d._url && d.blob) d._url = URL.createObjectURL(d.blob);
      const thumb = d.type && d.type.startsWith('image/') && d._url ? '<img src="' + d._url + '" alt="" style="width:38px;height:38px;border-radius:10px;object-fit:cover;flex:none">' : '';
      return row(CAT_ICON[d.cat] || CAT_ICON.Handling, d.name, d.cat, fmtSize(d.size) + ' · uppladdad ' + d.date, (d._url ? '<a class="btn" style="height:34px;padding:0 12px;text-decoration:none;color:inherit" href="' + d._url + '" target="_blank" rel="noopener">Öppna</a>' : '') + '<button class="ib" style="width:34px;height:34px" data-del="' + d.id + '" aria-label="Ta bort ' + esc(d.name) + '">' + X + '</button>', thumb);
    }).join('');
    const ex = sampleDocs(scope).map(([n, c, sz, dt]) => row(CAT_ICON[c], n, c, sz + ' · ' + dt, chip('Exempel', 'background:rgba(255,255,255,.08);color:var(--mut)'))).join('');
    return '<div data-drop="' + scope + '" style="display:flex;flex-direction:column;gap:8px">' +
      (title ? '<h2 style="font-size:20px">' + title + '</h2>' : '') +
      '<div class="t" style="padding:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-style:dashed"><label class="btn pri" style="height:40px;cursor:pointer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 16V4M6 10l6-6 6 6M4 20h16"/></svg>Ladda upp<input type="file" multiple data-up="' + scope + '" style="display:none"></label>' +
      '<label class="mut" style="font-size:12px;display:flex;align-items:center;gap:6px">Typ<select data-cat="' + scope + '" style="height:36px;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.06);padding:0 8px;font-size:14px">' + CATS.map((c) => '<option>' + c + '</option>').join('') + '</select></label>' +
      '<span class="mut" style="font-size:12px">eller dra filer hit</span></div>' + up + ex +
      '<p class="mut" style="font-size:11px;margin:0">I demon sparas uppladdade filer bara i din webbläsare. I skarp drift lagras de i fastighetsbolagets dokumentarkiv.</p></div>';
  }
  function addFiles(scope, files) {
    const sel = document.querySelector('[data-cat="' + scope + '"]');
    const cat = sel ? sel.value : 'Handling';
    [...files].forEach((f) => {
      const d = { id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), scope, name: f.name, cat: f.type.startsWith('image/') && cat === 'Handling' ? 'Foto' : cat, size: f.size, type: f.type, date: iso(new Date()), ts: Date.now(), blob: f };
      DOCS.push(d);
      if (DB) { try { DB.transaction('docs', 'readwrite').objectStore('docs').put(d); } catch (e) { /* bara i minnet */ } }
    });
    toast(files.length + (files.length === 1 ? ' fil uppladdad' : ' filer uppladdade'));
    setView();
  }
  document.addEventListener('input', (e) => { if (e.target.id === 'tQ') { TF.q = e.target.value; const pos = e.target.selectionStart; renderTickets(); const q = $('tQ'); q.focus(); q.setSelectionRange(pos, pos); } });
  document.addEventListener('change', (e) => { if (e.target.id === 'tProp') { TF.prop = e.target.value; renderTickets(); return; } if (e.target.id === 'kProp') { KF.prop = e.target.value; renderKrav(); return; } if (e.target.id === 'aProp') { AF.prop = e.target.value; renderAvtal(); return; } if (e.target.id === 'uProp') { UF.prop = e.target.value; renderUH(); return; } if (e.target.id === 'uCap') { UF.cap = Math.max(0, +e.target.value || 0); renderUH(); return; } if (e.target.id === 'tPrio') { TF.prio = e.target.value; renderTickets(); return; } if (e.target.id === 'tkWho' || e.target.id === 'tkPrio') { const { a: ob, t: tk } = tkGet(SHEET.key); if (e.target.id === 'tkWho') { tk.who = e.target.value; tk.log.push({ d: iso(TODAY), who: 'Kent Jörgensson', txt: tk.who ? 'Tilldelad ' + tk.who : 'Tilldelning borttagen' }); if (tk.who && tk.status === 'Mottagen') tk.status = 'Tilldelad'; } else { tk.prio = e.target.value; tk.due = dPlus(tk.date, SLA[tk.prio]); tk.log.push({ d: iso(TODAY), who: 'Kent Jörgensson', txt: 'Prioritet ändrad till ' + tk.prio.toLowerCase() }); } refreshStatus(ob); sheetRender(); setView(); return; } const r = e.target.closest('[data-heat]'); if (r) { heatOf(propById(r.dataset.heat)).set = +r.value; toast('Börvärde ' + deg(+r.value) + ' skickat till undercentralen (simulerat)'); renderProp(); return; } const i = e.target.closest('[data-up]'); if (i && i.files.length) addFiles(i.dataset.up, i.files); });
  document.addEventListener('dragover', (e) => { const z = e.target.closest('[data-drop]'); if (z) { e.preventDefault(); z.style.outline = '2px dashed var(--lime)'; } });
  document.addEventListener('dragleave', (e) => { const z = e.target.closest('[data-drop]'); if (z) z.style.outline = ''; });
  document.addEventListener('drop', (e) => { const z = e.target.closest('[data-drop]'); if (!z) return; e.preventDefault(); z.style.outline = ''; if (e.dataTransfer.files.length) addFiles(z.dataset.drop, e.dataTransfer.files); });


  /* ---------- Värme och energi (simulerad koppling till fastigheternas styrsystem) ---------- */
  const DAYS = 30;
  const OUT = Array.from({ length: DAYS }, (_, i) => { const d = new Date(TODAY); d.setDate(d.getDate() - (DAYS - 1 - i)); const x = i / DAYS * 6.3; return { d, t: Math.round((3.2 + 2.6 * Math.sin(x) - 1.4 * Math.cos(x * 2.3) + ((i * 37) % 7 - 3) * 0.35) * 10) / 10 }; });
  const HEAT = {};
  function heatOf(p) {
    if (HEAT[p.id]) return HEAT[p.id];
    const area = p.apts.reduce((n, a) => n + a.m2, 0) * 1.18;
    const eff = ({ B: 0.72, C: 0.86, D: 1.0, E: 1.18 })[p.energy] || 1;
    const hsh = p.id.split('').reduce((n, c) => n + c.charCodeAt(0), 0);
    HEAT[p.id] = { area, eff, set: 21, night: hsh % 3 !== 0, base: 20.6 + (hsh % 9) / 10, alarm: p.id === 'eken' ? 'Låg inomhustemperatur i trapphus B' : (p.id === 'masen' ? 'Hög returtemperatur från undercentralen' : null) };
    return HEAT[p.id];
  }
  function heatDay(p, t) { // kWh per dygn vid utetemp t
    const h = heatOf(p), adj = 1 + (h.set - 21) * 0.05 - (h.night ? 0.04 : 0);
    return Math.max(0, h.area * h.eff * (0.06 + 0.0105 * (17 - t)) * adj * 24 / 10);
  }
  function heatNow(p) {
    const h = heatOf(p), t = OUT[DAYS - 1].t;
    const inne = Math.round((h.base + (h.set - 21) * 0.8 - (p.id === 'eken' ? 1.4 : 0)) * 10) / 10;
    const fram = Math.round((22 + (17 - t) * 1.45 + (h.set - 21) * 1.5) * 10) / 10;
    const yearKwh = Math.round(h.eff * (92 + (h.set - 21) * 4.5) * (h.night ? 0.96 : 1));
    return { ute: t, inne, fram, retur: Math.round((fram - (p.id === 'masen' ? 6 : 13)) * 10) / 10, yearKwh, month: OUT.reduce((n, o) => n + heatDay(p, o.t), 0) };
  }
  const deg = (v) => String(v).replace('.', ',') + ' °C';
  function barsSVG(vals, temps, w, h) {
    const mx = Math.max(...vals) * 1.1, bw = w / vals.length;
    const tmin = -6, tmax = 12, ty = (t) => h - 14 - (t - tmin) / (tmax - tmin) * (h - 24);
    const line = temps.map((t, i) => (i ? 'L' : 'M') + (i * bw + bw / 2).toFixed(1) + ' ' + ty(t).toFixed(1)).join(' ');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;display:block" role="img" aria-label="Energi per dygn och utetemperatur senaste 30 dagarna">' +
      vals.map((v, i) => '<rect x="' + (i * bw + bw * 0.22).toFixed(1) + '" y="' + (h - 14 - v / mx * (h - 24)).toFixed(1) + '" width="' + (bw * 0.56).toFixed(1) + '" height="' + (v / mx * (h - 24)).toFixed(1) + '" rx="2" fill="' + (i === vals.length - 1 ? '#D4F07A' : 'rgba(242,245,236,.55)') + '"/>').join('') +
      '<path d="' + line + '" fill="none" stroke="#A9C4EC" stroke-width="2"/>' +
      '<text x="0" y="' + (h - 2) + '" fill="rgba(235,242,228,.7)" font-size="10">' + OUT[0].d.getDate() + '/' + (OUT[0].d.getMonth() + 1) + '</text><text x="' + w + '" y="' + (h - 2) + '" fill="rgba(235,242,228,.7)" font-size="10" text-anchor="end">idag</text></svg>' +
      '<div style="display:flex;gap:14px;font-size:12px;margin-top:4px" class="mut"><span style="display:flex;align-items:center;gap:6px"><i style="width:10px;height:10px;border-radius:2px;background:rgba(242,245,236,.55)"></i>Energi per dygn</span><span style="display:flex;align-items:center;gap:6px"><i style="width:14px;height:2px;background:#A9C4EC"></i>Utetemperatur</span></div>';
  }
  function heatCard(p) {
    const h = heatOf(p), n = heatNow(p);
    const vals = OUT.map((o) => heatDay(p, o.t));
    const saving = Math.round((21 - h.set) * 5 + (h.night ? 4 : 0));
    return '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div><h2 style="font-size:20px">Värme och energi</h2><div class="mut" style="font-size:12px">Fjärrvärme · undercentral UC1 · uppkopplad</div></div>' + chip('Simulerad koppling', 'background:var(--blue);color:var(--blueInk)') + '</div>' +
      (h.alarm ? '<div class="li t" style="margin-top:10px;border-color:rgba(242,178,92,.5)"><span style="font-size:13px">⚠︎ ' + esc(h.alarm) + '</span>' + chip('Larm', 'background:var(--warn);color:var(--warnInk)') + '</div>' : '') +
      '<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px">' + [['Ute', deg(n.ute)], ['Inne snitt', deg(n.inne)], ['Framledning', deg(n.fram)], ['Retur', deg(n.retur)]].map(([l, v]) => '<div class="t" style="padding:9px 10px"><div class="mut" style="font-size:11px">' + l + '</div><div style="font-size:16px;font-weight:600;white-space:nowrap">' + v + '</div></div>').join('') + '</div>' +
      '<div style="margin-top:12px">' + barsSVG(vals, OUT.map((o) => o.t), 320, 110) + '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px"><div class="t" style="padding:9px 10px"><div class="mut" style="font-size:11px">Senaste 30 dagar</div><div style="font-weight:600">' + Math.round(n.month).toLocaleString('sv-SE') + ' kWh</div></div><div class="t" style="padding:9px 10px"><div class="mut" style="font-size:11px">Prognos helår</div><div style="font-weight:600">' + n.yearKwh + ' kWh/m² Atemp</div></div></div>' +
      '<div class="t" style="padding:12px;margin-top:10px;display:flex;flex-direction:column;gap:10px"><div style="display:flex;justify-content:space-between;align-items:center"><label for="hs-' + p.id + '" style="font-size:13px;font-weight:600">Börvärde inomhus</label><b>' + deg(h.set) + '</b></div><input id="hs-' + p.id + '" type="range" min="19" max="23" step="0.5" value="' + h.set + '" data-heat="' + p.id + '">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:13px">Nattsänkning 22–05</span><button class="sw' + (h.night ? ' on' : '') + '" data-night="' + p.id + '" aria-label="Nattsänkning" aria-pressed="' + h.night + '"></button></div>' +
      '<div class="mut" style="font-size:12px">' + (saving > 0 ? 'Beräknad besparing mot 21 °C utan nattsänkning: cirka ' + saving + ' %' : saving < 0 ? 'Beräknad merförbrukning mot 21 °C: cirka ' + -saving + ' %' : 'Normalinställning') + '</div></div>';
  }
  function renderEnergy() {
    const rows = PROPS.map((p) => ({ p, n: heatNow(p), h: heatOf(p) }));
    const month = rows.reduce((n, r) => n + r.n.month, 0);
    const avgIn = rows.reduce((n, r) => n + r.n.inne, 0) / rows.length;
    const avgY = rows.reduce((n, r) => n + r.n.yearKwh * r.h.area, 0) / rows.reduce((n, r) => n + r.h.area, 0);
    const alarms = rows.filter((r) => r.h.alarm);
    const total = OUT.map((o) => PROPS.reduce((n, p) => n + heatDay(p, o.t), 0));
    const mxY = Math.max(...rows.map((r) => r.n.yearKwh));
    $('vProp').innerHTML = '<div class="head g"><div><button class="btn" data-go="karta" style="height:36px;margin-bottom:8px">← Karta</button><h1 style="font-size:30px">Värme och energi i beståndet</h1><div class="mut">Data från fastigheternas styrsystem och energimätare. I demon är kopplingen simulerad.</div></div>' + chip('Simulerad koppling', 'background:var(--blue);color:var(--blueInk);padding:8px 12px') + '</div>' +
      '<div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))">' + [['Energi senaste 30 dagar', Math.round(month / 1000).toLocaleString('sv-SE') + ' MWh'], ['Snitt helår', Math.round(avgY) + ' kWh/m²'], ['Inomhustemperatur snitt', deg(Math.round(avgIn * 10) / 10)], ['Aktiva larm', alarms.length]].map(([l, v]) => '<div class="kpi g" style="min-height:96px"><div class="kh">' + l + '</div><b style="margin-top:8px">' + v + '</b></div>').join('') + '</div>' +
      '<div class="body"><section class="g" style="flex:3 1 520px;padding:20px"><h2 style="font-size:20px">Energi per dygn, hela beståndet</h2><div class="mut" style="font-size:12px;margin-bottom:10px">Senaste 30 dagarna mot utetemperatur</div>' + barsSVG(total, OUT.map((o) => o.t), 640, 200) +
      (alarms.length ? '<h3 style="font-size:15px;margin:16px 0 8px">Larm</h3>' + alarms.map((r) => '<button class="prow hv" data-open="' + r.p.id + '"><span class="ib" style="width:36px;height:36px;background:var(--warn);color:var(--warnInk)">!</span><span style="flex:1"><span style="display:block;font-weight:600;font-size:14px">' + esc(r.h.alarm) + '</span><span class="mut" style="display:block;font-size:12px">' + esc(r.p.name) + ' · ' + esc(r.p.addr) + '</span></span>' + chip('Åtgärda', 'background:var(--warn);color:var(--warnInk)') + '</button>').join('') : '') + '</section>' +
      '<section class="g" style="flex:2 1 360px;padding:12px 10px"><h2 style="font-size:20px;margin:6px 8px 8px">Per fastighet</h2>' + rows.sort((x, y) => y.n.yearKwh - x.n.yearKwh).map((r) => '<button class="prow hv" data-open="' + r.p.id + '"><span style="flex:1"><span style="display:block;font-weight:600;font-size:14px">' + esc(r.p.name) + '</span><span class="mut" style="display:block;font-size:12px">Inne ' + deg(r.n.inne) + ' · fram ' + deg(r.n.fram) + ' · energiklass ' + r.p.energy + '</span><span style="display:block;height:5px;border-radius:4px;background:rgba(255,255,255,.1);margin-top:6px"><span style="display:block;height:5px;border-radius:4px;width:' + (r.n.yearKwh / mxY * 100).toFixed(0) + '%;background:' + (r.h.alarm ? 'var(--warn)' : 'var(--lime)') + '"></span></span></span><span class="num" style="font-weight:600">' + r.n.yearKwh + '<span class="mut" style="font-weight:400;font-size:11px"> kWh/m²</span></span></button>').join('') + '</section></div>';
  }


  /* ---------- Gemensamt för ägarvyerna ---------- */
  const hs = (s) => { let x = 2166136261; for (const c of String(s)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
  const addY = (d, y) => { const n = new Date(d); n.setFullYear(n.getFullYear() + y); return n; };
  const addM = (d, m) => { const n = new Date(d); n.setMonth(n.getMonth() + m); return n; };
  const DAYMS = 86400000;
  const tkr = (n) => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' mkr' : Math.round(n / 1000).toLocaleString('sv-SE') + ' tkr';
  const area = (p) => p.apts.reduce((n, a) => n + a.m2, 0);
  const backHead = (title, sub, right) => '<div class="head g"><div><button class="btn" data-go="karta" style="height:36px;margin-bottom:8px">← Karta</button><h1 style="font-size:30px">' + title + '</h1><div class="mut">' + sub + '</div></div><div style="display:flex;gap:8px;flex-wrap:wrap">' + (right || '') + '</div></div>';
  const kpiRow = (items) => '<div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">' + items.map(([l, v, s]) => '<div class="kpi g" style="min-height:96px"><div class="kh">' + l + '</div><b style="margin-top:8px">' + v + '</b>' + (s ? '<div class="mut" style="font-size:12px">' + s + '</div>' : '') + '</div>').join('') + '</div>';
  const selProp = (id, cur) => '<label class="mut" style="font-size:12px;display:flex;align-items:center;gap:6px">Fastighet<select id="' + id + '" style="height:38px;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.06);padding:0 8px;font-size:14px"><option value="Alla">Alla</option>' + PROPS.map((p) => '<option value="' + p.id + '"' + (cur === p.id ? ' selected' : '') + '>' + esc(p.name) + ' · ' + esc(p.town) + '</option>').join('') + '</select></label>';
  const C_OK = 'background:rgba(212,240,122,.18);color:#E6F5B3', C_SOON = 'background:var(--lila);color:var(--lilaInk)', C_WARN = 'background:var(--warn);color:var(--warnInk)', C_BAD = 'background:var(--red);color:var(--redInk)', C_INFO = 'background:var(--blue);color:var(--blueInk)';

  /* ---------- Ärendehantering ---------- */
  const SUPS = ['Exempel Drift AB (fastighetsskötare)', 'Exempel Rör AB', 'Exempel El AB', 'Exempel Lås & Larm AB', 'Exempel Ventilation AB', 'Exempel Vitvaror AB'];
  const SLA = { Akut: 1, Hög: 5, Normal: 14 };
  const TSTEPS = ['Mottagen', 'Tilldelad', 'Pågår', 'Åtgärdad'];
  const TKS = { Mottagen: C_WARN, Tilldelad: C_INFO, Pågår: C_SOON, Åtgärdad: C_OK };
  const PRS = { Akut: C_BAD, Hög: C_WARN, Normal: 'background:rgba(255,255,255,.1);color:var(--ink)' };
  const dPlus = (s, n) => iso(new Date(new Date(s).getTime() + n * DAYMS));
  function decorate(t, a) {
    if (t.log) return;
    const r = hs(t.id + a.id);
    t.prio = t.prio || (/läcker|Fukt|Jordfel/.test(t.text) ? (r % 3 ? 'Hög' : 'Akut') : (r % 5 === 0 ? 'Hög' : 'Normal'));
    if (t.open && t.status === 'Mottagen' && r % 2) t.status = 'Tilldelad';
    t.who = t.status === 'Mottagen' ? '' : (t.sup || SUPS[0]);
    t.due = dPlus(t.date, SLA[t.prio]);
    t.log = [{ d: t.date, who: a.tenant ? a.tenant.name : 'Kent Jörgensson', txt: 'Felanmälan mottagen' + (a.tenant ? ' via hyresgästportalen' : '') }];
    if (t.who) t.log.push({ d: dPlus(t.date, 1), who: 'Kent Jörgensson', txt: 'Tilldelad ' + t.who });
    if (t.status === 'Pågår' || !t.open) t.log.push({ d: dPlus(t.date, 2), who: t.who, txt: 'Arbete påbörjat på plats' });
    if (!t.open) {
      t.closed = dPlus(t.date, 1 + r % (SLA[t.prio] + 5));
      const inv = a.invoices.find((i) => i.link && i.link.startsWith(t.id));
      t.cost = inv ? inv.amount : 0;
      t.log.push({ d: t.closed, who: t.who, txt: 'Åtgärdat och avslutat' + (t.cost ? ', kostnad ' + kr(t.cost) : '') });
    }
  }
  APTS.forEach((a) => a.tickets.forEach((t) => decorate(t, a)));
  const tkKey = (a, t) => a.id + '|' + t.id;
  const tkGet = (k) => { const [aid, tid] = k.split('|'); const a = aptById(aid); return { a, t: a.tickets.find((x) => x.id === tid) }; };
  const tkLate = (t) => t.open && new Date(t.due) < TODAY;
  const tkDays = (t) => Math.max(0, Math.round((new Date(t.closed) - new Date(t.date)) / DAYMS));
  function slaText(t) {
    if (!t.open) { const d = tkDays(t); return chip('Åtgärdat på ' + d + (d === 1 ? ' dag' : ' dagar'), d <= SLA[t.prio] ? C_OK : C_WARN); }
    const left = Math.round((new Date(t.due) - TODAY) / DAYMS);
    return left < 0 ? chip('Försenad ' + -left + ' d', C_BAD) : chip(left === 0 ? 'Åtgärdas idag' : left + ' d kvar', C_INFO);
  }
  const TF = { st: 'Öppna', prop: 'Alla', q: '', mode: 'Lista', prio: 'Alla' };
  function tkCard(a, t) {
    return '<div class="t tkc" draggable="true" data-tk="' + tkKey(a, t) + '" role="button" tabindex="0" style="padding:10px 12px;cursor:grab;display:flex;flex-direction:column;gap:6px"><div style="display:flex;gap:6px;flex-wrap:wrap">' + chip(t.prio, PRS[t.prio]) + slaText(t) + '</div><div style="font-weight:600;font-size:14px;line-height:1.3">' + esc(t.text) + '</div><div class="mut" style="font-size:12px">' + esc(a.prop.name) + ', ' + a.short + '<br>' + (t.who ? esc(t.who.replace(' (fastighetsskötare)', '')) : '<span style="color:var(--warn)">Ej tilldelad</span>') + '</div></div>';
  }
  function renderTickets() {
    const all = APTS.concat(GEM).flatMap((a) => a.tickets.map((t) => ({ t, a }))).sort((x, y) => y.t.date.localeCompare(x.t.date));
    const base = all.filter(({ t, a }) => (TF.prop === 'Alla' || a.prop.id === TF.prop) && (TF.prio === 'Alla' || t.prio === TF.prio) &&
      (!TF.q || (t.text + ' ' + t.id + ' ' + t.cat + ' ' + a.nr + ' ' + a.prop.name + ' ' + t.who + ' ' + (a.tenant ? a.tenant.name : '')).toLowerCase().includes(TF.q.toLowerCase())));
    const list = base.filter(({ t }) => TF.st === 'Alla' || (TF.st === 'Öppna' ? t.open : TF.st === 'Försenade' ? tkLate(t) : !t.open));
    const open = all.filter(({ t }) => t.open), late = open.filter(({ t }) => tkLate(t));
    const yearAgo = new Date(TODAY.getTime() - 365 * DAYMS);
    const closed = all.filter(({ t }) => !t.open && new Date(t.closed) > yearAgo);
    const avg = closed.length ? closed.reduce((n, { t }) => n + tkDays(t), 0) / closed.length : 0;
    const inSla = closed.length ? closed.filter(({ t }) => tkDays(t) <= SLA[t.prio]).length / closed.length * 100 : 100;
    const cats = {}; open.forEach(({ t }) => { cats[t.cat] = (cats[t.cat] || 0) + 1; });
    const cmx = Math.max(1, ...Object.values(cats));
    const sel = (id, label, opts, cur) => '<label class="mut" style="font-size:12px;display:flex;align-items:center;gap:6px">' + label + '<select id="' + id + '" style="height:38px;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.06);padding:0 8px;font-size:14px">' + opts.map(([v, l]) => '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select></label>';
    let body;
    if (TF.mode === 'Tavla') {
      const recent = new Date(TODAY.getTime() - 30 * DAYMS);
      body = '<div style="display:grid;grid-template-columns:repeat(4,minmax(230px,1fr));gap:12px;overflow:auto;padding-bottom:4px">' + TSTEPS.map((s) => {
        const items = base.filter(({ t }) => t.status === s && (s !== 'Åtgärdad' || new Date(t.closed) > recent));
        return '<div class="g kcol" data-col="' + s + '" style="padding:12px;display:flex;flex-direction:column;gap:8px;min-height:220px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px"><b style="font-size:15px">' + s + (s === 'Åtgärdad' ? ' <span class="mut" style="font-weight:400;font-size:12px">30 dagar</span>' : '') + '</b>' + chip(String(items.length), TKS[s]) + '</div>' + items.map(({ t, a }) => tkCard(a, t)).join('') + '</div>';
      }).join('') + '</div><div class="mut" style="font-size:12px;margin-top:8px">Dra ett kort till en annan kolumn för att byta status, eller klicka för att öppna ärendet.</div>';
    } else {
      body = '<div class="g" style="padding:6px 8px">' + (list.length ? list.map(({ t, a }) => '<button class="prow hv" data-tk="' + tkKey(a, t) + '" style="padding:10px"><span class="av" style="width:38px;height:38px;font-size:11px;' + PRS[t.prio] + '">' + esc(t.cat.slice(0, 2).toUpperCase()) + '</span>' +
        '<span style="flex:1;min-width:0"><span style="display:block;font-weight:600;font-size:14px">' + esc(t.text) + '</span><span class="mut" style="display:block;font-size:12px">' + t.id + ' · ' + esc(t.cat) + ' · ' + esc(a.prop.name) + ', ' + a.short + (a.tenant ? ' · ' + esc(a.tenant.name) : '') + '</span><span class="mut" style="display:block;font-size:12px">' + (t.who ? esc(t.who) : '<span style="color:var(--warn)">Ej tilldelad</span>') + ' · anmäld ' + t.date + '</span></span>' +
        '<span style="text-align:right;flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:4px">' + chip(t.status, TKS[t.status]) + slaText(t) + '</span></button>').join('') : '<p class="mut" style="padding:14px;margin:0">Inga ärenden matchar filtret.</p>') + '</div>';
    }
    $('vProp').innerHTML = backHead('Ärenden och felanmälningar', 'Alla ärenden i beståndet med prioritet, åtgärdstid och ansvarig. Klicka på ett ärende för att hantera det.', '<button class="btn pri" id="tkNew">Nytt ärende</button>') +
      kpiRow([['Öppna ärenden', open.length, open.filter(({ t }) => !t.who).length + ' ej tilldelade'], ['Försenade mot SLA', late.length, 'Akut 1 dag · Hög 5 · Normal 14'], ['Snitt åtgärdstid', avg.toFixed(1).replace('.', ',') + ' dagar', 'Senaste 12 månaderna'], ['Inom SLA', pct(inSla), closed.length + ' avslutade ärenden']]) +
      '<div class="g" style="padding:14px 18px"><div class="mut" style="font-size:12px;margin-bottom:8px">Öppna ärenden per kategori</div><div style="display:flex;flex-wrap:wrap;gap:8px 22px">' + Object.entries(cats).sort((x, y) => y[1] - x[1]).map(([c, n]) => '<div style="min-width:130px;flex:1"><div style="display:flex;justify-content:space-between;font-size:13px"><span>' + esc(c) + '</span><b>' + n + '</b></div><div style="height:5px;border-radius:4px;background:rgba(255,255,255,.1);margin-top:4px"><div style="height:5px;border-radius:4px;background:var(--warn);width:' + (n / cmx * 100) + '%"></div></div></div>').join('') + '</div></div>' +
      '<div class="g" style="padding:14px 16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center"><div class="tabs" role="tablist" aria-label="Visning">' + ['Lista', 'Tavla'].map((k) => '<button data-tmode="' + k + '" class="' + (TF.mode === k ? 'on' : '') + '">' + k + '</button>').join('') + '</div>' +
      (TF.mode === 'Lista' ? '<div class="tabs" role="tablist" aria-label="Status">' + ['Öppna', 'Försenade', 'Åtgärdade', 'Alla'].map((k) => '<button data-tst="' + k + '" class="' + (TF.st === k ? 'on' : '') + '">' + k + '</button>').join('') + '</div>' : '') +
      sel('tProp', 'Fastighet', [['Alla', 'Alla']].concat(PROPS.map((p) => [p.id, p.name])), TF.prop) + sel('tPrio', 'Prioritet', [['Alla', 'Alla'], ['Akut', 'Akut'], ['Hög', 'Hög'], ['Normal', 'Normal']], TF.prio) +
      '<label style="flex:1 1 200px;position:relative"><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Sök ärende</span><input id="tQ" type="search" value="' + esc(TF.q) + '" placeholder="Sök ärende, objekt, hyresgäst eller leverantör" style="width:100%;height:40px;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.06);padding:0 14px;font-size:16px"></label>' +
      (TF.mode === 'Lista' ? '<span class="mut" style="font-size:13px">' + list.length + ' ärenden</span>' : '') + '</div>' + body;
  }
  let SHEET = null;
  function sheetOpen(kind, key) { SHEET = { kind, key }; $('sheet').classList.add('open'); sheetRender(); const b = $('sheet').querySelector('#shX'); if (b) b.focus(); }
  function sheetClose() { SHEET = null; $('sheet').classList.remove('open'); }
  function sheetRender() { if (!SHEET) return; $('sheetIn').innerHTML = SHEET.kind === 'tk' ? tkHTML(SHEET.key) : SHEET.kind === 'gem' ? gemHTML(SHEET.key) : uhHTML(SHEET.key); }
  const shHead = (over, title, sub) => '<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start"><div><div class="mut" style="font-size:12px">' + over + '</div><h2 style="font-size:22px;margin:2px 0 4px">' + title + '</h2><div class="mut" style="font-size:13px">' + sub + '</div></div><button class="ib g" id="shX" aria-label="Stäng">' + X + '</button></div>';
  const fld = (label, inner) => '<label style="display:flex;flex-direction:column;gap:4px;font-size:12px" class="mut">' + label + inner + '</label>';
  const inpS = 'height:40px;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.06);padding:0 10px;font-size:15px;color:var(--ink)';
  function tkHTML(key) {
    const { a, t } = tkGet(key), T = a.tenant;
    const si = TSTEPS.indexOf(t.status);
    return shHead(t.id + ' · ' + esc(t.cat), esc(t.text), esc(a.prop.name) + ', ' + esc(a.prop.addr) + ' · ' + a.unit + ' ' + a.nr + ' · anmäld ' + t.date) +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:12px 0">' + chip('Prioritet ' + t.prio.toLowerCase(), PRS[t.prio]) + slaText(t) + (t.open ? chip('Klart senast ' + t.due, 'background:rgba(255,255,255,.08);color:var(--ink)') : '') + '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:14px" role="group" aria-label="Status">' + TSTEPS.map((s, i) => '<button data-tkst="' + s + '" aria-pressed="' + (i === si) + '" style="border:0;border-radius:12px;padding:10px 6px;font-size:13px;font-weight:600;' + (i <= si ? TKS[s] : 'background:rgba(255,255,255,.06);color:var(--mut)') + (i === si ? ';box-shadow:0 0 0 2px var(--ink)' : '') + '">' + (i + 1) + '. ' + s + '</button>').join('') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">' + fld('Tilldelad', '<select id="tkWho" style="' + inpS + '"><option value="">Ej tilldelad</option>' + SUPS.map((s) => '<option' + (t.who === s ? ' selected' : '') + '>' + esc(s) + '</option>').join('') + '</select>') + fld('Prioritet', '<select id="tkPrio" style="' + inpS + '">' + Object.keys(SLA).map((p) => '<option' + (t.prio === p ? ' selected' : '') + '>' + p + '</option>').join('') + '</select>') + '</div>' +
      '<div class="t" style="padding:12px 14px;display:flex;align-items:center;gap:12px;margin-bottom:14px"><span class="av">' + (T ? esc(T.initials) : '–') + '</span><span style="flex:1;min-width:0"><span style="display:block;font-weight:600">' + (T ? esc(T.name) : 'Vakant objekt') + '</span><span class="mut" style="font-size:12px">' + (T ? esc(T.contactName ? T.contactName + ' · ' : '') + T.phone : 'Anmält av förvaltare') + '</span></span>' + (T ? '<button class="btn" data-tkmsg="1" style="height:38px">Meddela hyresgäst</button>' : '') + '</div>' +
      '<h3 style="font-size:15px;margin:0 0 8px">Tidslinje</h3><div style="display:flex;flex-direction:column;gap:0;margin-bottom:12px">' + t.log.slice().reverse().map((l, i) => '<div style="display:flex;gap:12px"><div style="display:flex;flex-direction:column;align-items:center"><i style="width:10px;height:10px;border-radius:50%;margin-top:6px;background:' + (i === 0 ? 'var(--lime)' : 'rgba(255,255,255,.35)') + '"></i><i style="flex:1;width:2px;background:rgba(255,255,255,.12)"></i></div><div style="padding-bottom:12px"><div style="font-size:14px">' + esc(l.txt) + '</div><div class="mut" style="font-size:12px">' + l.d + (l.who ? ' · ' + esc(l.who) : '') + '</div></div></div>').join('') + '</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:14px"><label style="flex:1"><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Kommentar</span><input id="tkC" placeholder="Skriv en kommentar eller notering" style="' + inpS + ';width:100%"></label><button class="btn" id="tkCAdd" style="height:40px">Lägg till</button></div>' +
      (t.open ? '<div class="t" style="padding:12px 14px;display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end">' + fld('Kostnad för åtgärden, kr exkl. moms', '<input id="tkCost" type="number" min="0" step="100" inputmode="numeric" placeholder="0" style="' + inpS + ';width:200px">') + '<button class="btn pri" id="tkClose" style="height:40px">Avsluta ärendet</button><div class="mut" style="font-size:12px;flex-basis:100%">Med kostnad skapas en leverantörsfaktura att attestera, kopplad till ärendet och objektet.</div></div>'
        : '<div class="t" style="padding:12px 14px">Avslutat ' + t.closed + (t.cost ? ' · kostnad <b>' + kr(t.cost) + '</b> fakturerad av ' + esc(t.who) : '') + '</div>') +
      '<div style="display:flex;justify-content:flex-end;margin-top:14px"><button class="btn" data-a="' + a.id + '" data-tab="arenden" data-shclose="1" style="height:40px">Öppna ' + a.unit.toLowerCase() + 'en</button></div>';
  }
  function tkSetStatus(key, s) {
    const { a, t } = tkGet(key);
    if (t.status === s) return;
    t.status = s; t.open = s !== 'Åtgärdad';
    if (s === 'Tilldelad' && !t.who) { t.who = t.sup || SUPS[0]; t.log.push({ d: iso(TODAY), who: 'Kent Jörgensson', txt: 'Tilldelad ' + t.who }); }
    t.log.push({ d: iso(TODAY), who: 'Kent Jörgensson', txt: 'Status ändrad till ' + s.toLowerCase() });
    if (t.open) delete t.closed; else { t.closed = iso(TODAY); }
    refreshStatus(a);
  }

  /* ---------- Myndighetskrav och besiktningar ---------- */
  const KRAV_DEF = [
    { k: 'ovk', n: 'OVK', full: 'Obligatorisk ventilationskontroll', iv: (p) => (p.year >= 1985 ? 3 : 6), who: 'Exempel Ventilationskontroll AB', rem: 'Ej godkänd: för lågt frånluftsflöde i fyra lägenheter, ombesiktning krävs' },
    { k: 'ed', n: 'Energideklaration', full: 'Energideklaration enligt lag (2006:985)', iv: () => 10, who: 'Exempel Energiexpert AB' },
    { k: 'hiss', n: 'Hissbesiktning', full: 'Periodisk besiktning av hiss', iv: () => 1, when: (p) => p.floors >= 3, who: 'Exempel Besiktning AB', rem: 'Anmärkning: nödtelefonen ska åtgärdas inom tre månader' },
    { k: 'sba', n: 'Brandskydd', full: 'Systematiskt brandskyddsarbete, årlig egenkontroll', iv: () => 1, who: 'Egen kontroll, Kent Jörgensson', rem: 'Anmärkning: utrymningsskylt saknas på plan 2' },
    { k: 'el', n: 'Elrevision', full: 'Elrevision av fastighetens anläggning', iv: () => 3, who: 'Exempel El AB', rem: 'Anmärkning: jordfelsbrytare saknas i tvättstugan' },
    { k: 'rad', n: 'Radonmätning', full: 'Radonmätning i bostäder', iv: () => 10, who: 'Exempel Miljömätning AB' }
  ];
  const KRAV = {};
  PROPS.forEach((p) => {
    KRAV[p.id] = KRAV_DEF.map((d) => {
      if (d.when && !d.when(p)) return { d, na: true };
      const iv = d.iv(p), r = hs(p.id + d.k);
      const off = 25 + r % Math.round(iv * 365 * (iv === 1 ? 1.1 : 1.04));
      const last = new Date(TODAY.getTime() - off * DAYMS), next = addY(last, iv);
      const remark = d.rem && hs(p.id + d.k + 'r') % 100 < 11 ? d.rem : null;
      const left = Math.round((next - TODAY) / DAYMS);
      const st = remark ? 'Anmärkning' : left < 0 ? 'Försenad' : left < 90 ? 'Snart' : 'Godkänd';
      return { d, iv, last: iso(last), next: iso(next), left, remark, st };
    });
  });
  const KST = { 'Godkänd': C_OK, 'Snart': C_SOON, 'Anmärkning': C_WARN, 'Försenad': C_BAD };
  const kravAll = () => PROPS.flatMap((p) => KRAV[p.id].filter((x) => !x.na).map((x) => ({ ...x, p })));
  const KF = { st: 'Att hantera', prop: 'Alla' };
  function kravCell(x) {
    if (x.na) return '<span class="mut" style="font-size:12px">Ej aktuell</span>';
    return chip(x.st === 'Snart' ? x.left + ' dagar kvar' : x.st === 'Försenad' ? 'Försenad ' + -x.left + ' d' : x.st, KST[x.st]) + '<div class="mut" style="font-size:11px;margin-top:3px">Nästa ' + x.next + '</div>';
  }
  function renderKrav() {
    const all = kravAll();
    const cnt = (s) => all.filter((x) => x.st === s).length;
    const list = all.filter((x) => (KF.prop === 'Alla' || x.p.id === KF.prop) && (KF.st === 'Alla' || (KF.st === 'Att hantera' ? x.st !== 'Godkänd' : x.st === KF.st))).sort((a, b) => a.left - b.left);
    const grid = '<div style="overflow:auto"><div style="display:grid;grid-template-columns:minmax(170px,1.4fr) repeat(' + KRAV_DEF.length + ',minmax(118px,1fr));gap:2px;min-width:900px">' +
      '<div></div>' + KRAV_DEF.map((d) => '<div class="mut" style="font-size:12px;padding:6px 8px;font-weight:600">' + d.n + '</div>').join('') +
      PROPS.map((p) => '<button class="hv" data-open="' + p.id + '" style="text-align:left;border:0;background:transparent;border-radius:10px;padding:8px"><span style="display:block;font-weight:600;font-size:14px">' + esc(p.name) + '</span><span class="mut" style="font-size:12px">' + esc(p.town) + '</span></button>' +
        KRAV[p.id].map((x) => '<div class="t" style="padding:8px;border-radius:10px">' + kravCell(x) + '</div>').join('')).join('') + '</div></div>';
    $('vProp').innerHTML = backHead('Myndighetskrav och besiktningar', 'Lagkrav och återkommande kontroller för hela beståndet, med påminnelse innan något förfaller',
      chip(cnt('Försenad') + ' försenade', C_BAD + ';padding:8px 12px') + chip(cnt('Anmärkning') + ' med anmärkning', C_WARN + ';padding:8px 12px') + chip(cnt('Snart') + ' inom 90 dagar', C_SOON + ';padding:8px 12px')) +
      '<div class="g" style="padding:18px 20px"><h2 style="font-size:20px;margin-bottom:12px">Status per fastighet</h2>' + grid + '</div>' +
      '<div class="g" style="padding:14px 16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center"><div class="tabs" role="tablist">' + ['Att hantera', 'Försenad', 'Anmärkning', 'Snart', 'Alla'].map((k) => '<button data-kst="' + k + '" class="' + (KF.st === k ? 'on' : '') + '">' + k + '</button>').join('') + '</div>' + selProp('kProp', KF.prop) + '<span class="mut" style="font-size:13px">' + list.length + ' kontroller</span></div>' +
      '<div class="g" style="padding:6px 8px">' + (list.length ? list.map((x) => '<button class="prow hv" data-krav="' + x.p.id + '|' + x.d.k + '" style="padding:10px"><span class="av" style="width:38px;height:38px;font-size:11px;' + KST[x.st] + '">' + esc(x.d.n.slice(0, 3).toUpperCase()) + '</span><span style="flex:1;min-width:0"><span style="display:block;font-weight:600;font-size:14px">' + esc(x.d.full) + '</span><span class="mut" style="display:block;font-size:12px">' + esc(x.p.name) + ', ' + esc(x.p.town) + ' · senast ' + x.last + ' · intervall ' + x.iv + ' år · ' + esc(x.d.who) + '</span>' + (x.remark ? '<span style="display:block;font-size:12px;color:var(--warn)">' + esc(x.remark) + '</span>' : '') + '</span><span style="text-align:right;flex:none">' + kravCell(x) + '</span></button>').join('') : '<p class="mut" style="padding:14px;margin:0">Inget att hantera med det här filtret.</p>') + '</div>';
  }
  function kravCard(p) {
    return '<h2 style="font-size:20px;margin-bottom:10px">Myndighetskrav</h2>' + KRAV[p.id].filter((x) => !x.na).map((x) => '<div class="li t" style="margin-bottom:6px;align-items:flex-start"><span><span style="display:block;font-weight:600">' + esc(x.d.n) + '</span>' + (x.remark ? '<span style="display:block;font-size:12px;color:var(--warn)">' + esc(x.remark) + '</span>' : '<span class="mut" style="font-size:12px">Senast ' + x.last + '</span>') + '</span><span style="text-align:right">' + kravCell(x) + '</span></div>').join('') + '<button class="btn" data-go="krav" style="height:38px;margin-top:6px">Alla kontroller i beståndet</button>';
  }

  /* ---------- Underhållsplan 10 år ---------- */
  const UH_DEF = [
    { n: 'Takomläggning', g: 'Klimatskal', life: 40, kr: 1100, txt: 'Byte av taktäckning, underlagstäckning och takavvattning. Ställning och skyddstak ingår.' },
    { n: 'Fönsterbyte', g: 'Klimatskal', life: 35, kr: 1450, txt: 'Byte till treglasfönster med U-värde 0,9 eller bättre, inklusive smygar och fönsterbänkar.' },
    { n: 'Fasadrenovering', g: 'Klimatskal', life: 30, kr: 900, txt: 'Lagning och omfogning eller omputsning, målning av detaljer och plåtarbeten.' },
    { n: 'Balkongrenovering', g: 'Klimatskal', life: 35, kr: 420, txt: 'Betongrenovering av plattor, nya räcken och tätskikt.' },
    { n: 'Stambyte', g: 'Installationer', life: 50, kr: 5200, txt: 'Byte av tappvatten och avlopp samt nya badrum med tätskikt. Hyresgästerna bor kvar under arbetet.' },
    { n: 'Ventilation, byte till FTX', g: 'Installationer', life: 30, kr: 1600, txt: 'Nytt ventilationsaggregat med värmeåtervinning och injustering. Sänker energibehovet.' },
    { n: 'Undercentral fjärrvärme', g: 'Installationer', life: 25, kr: 160, txt: 'Byte av värmeväxlare, pumpar och styr, med uppkoppling till styrsystemet.' },
    { n: 'Hissmodernisering', g: 'Installationer', life: 25, kr: 380, when: (p) => p.floors >= 3, txt: 'Nytt maskineri, styrsystem och korg enligt gällande krav.' },
    { n: 'Elcentraler och belysning', g: 'Installationer', life: 30, kr: 380, txt: 'Byte av fastighetens centraler och belysning i allmänna utrymmen till närvarostyrd LED.' },
    { n: 'Trapphus, målning och golv', g: 'Invändigt', life: 15, kr: 170, txt: 'Målning av väggar och tak, slipning eller byte av golv i trapphus.' },
    { n: 'Tvättstuga, maskiner', g: 'Invändigt', life: 15, kr: 95, txt: 'Nya tvättmaskiner och torktumlare med bokningssystem.' },
    { n: 'Dränering och grund', g: 'Mark', life: 45, kr: 520, txt: 'Ny dränering och isolering av grund runt huset.' },
    { n: 'Gård och lekplats', g: 'Mark', life: 15, kr: 130, txt: 'Ny lekutrustning med fallskydd, planteringar och belysning.' }
  ];
  const UH_G = { 'Klimatskal': '#D4F07A', 'Installationer': '#A9C4EC', 'Invändigt': '#D3B6EC', 'Mark': '#F2B25C' };
  const Y0 = TODAY.getFullYear() + 1, YN = Y0 + 9;
  const UHS = ['Planerad', 'Upphandlas', 'Beställd', 'Utförd'];
  const UST = { Planerad: C_INFO, Upphandlas: C_SOON, Beställd: C_OK, Utförd: 'background:rgba(255,255,255,.12);color:var(--ink)' };
  let uhN = 0;
  const UH = PROPS.flatMap((p) => UH_DEF.filter((d) => !d.when || d.when(p)).flatMap((d) => {
    let due = p.year + d.life + (hs(p.id + d.n) % 9) - 4;
    while (due < Y0 - 3) due += d.life;
    const out = [];
    for (let y = due; y <= YN; y += d.life) {
      const late = y < Y0, year = late ? Y0 + (hs(p.id + d.n + 'y') % 2) : y;
      const apr = Math.round(d.kr * (0.85 + (hs(p.id + d.n + 'c') % 30) / 100));
      const cost = Math.round(area(p) * apr / 10000) * 10000;
      const st = year === Y0 ? (hs(p.id + d.n + 's') % 2 ? 'Upphandlas' : 'Beställd') : 'Planerad';
      out.push({ i: uhN++, p, d, year, cost, apr, st, late, from: late ? y : null, log: [] });
    }
    return out;
  }));
  const UH0 = UH.map((x) => ({ year: x.year, cost: x.cost, st: x.st }));
  const UF = { prop: 'Alla', mode: 'År', cap: 0, idx: false, grp: 'Alla' };
  const uCost = (x) => x.cost * (UF.idx ? Math.pow(1.03, x.year - TODAY.getFullYear()) : 1);
  const uScope = () => UH.filter((x) => (UF.prop === 'Alla' || x.p.id === UF.prop) && (UF.grp === 'Alla' || x.d.g === UF.grp));
  const yearSum = (items, y) => items.filter((x) => x.year === y).reduce((n, x) => n + uCost(x), 0);
  function uhChart(items) {
    const years = Array.from({ length: 10 }, (_, i) => Y0 + i);
    const by = years.map((y) => { const o = {}; Object.keys(UH_G).forEach((g) => { o[g] = items.filter((x) => x.year === y && x.d.g === g).reduce((n, x) => n + uCost(x), 0); }); return o; });
    const tot = by.map((o) => Object.values(o).reduce((a, b) => a + b, 0));
    const cap = UF.cap * 1e6, mx = Math.max(...tot, cap, 1), W = 720, H = 230, bw = W / 10, sc = (v) => v / mx * (H - 26);
    let s = '<svg viewBox="0 0 ' + W + ' ' + (H + 34) + '" style="width:100%;height:auto" role="img" aria-label="Underhållsbudget per år">';
    years.forEach((y, i) => {
      let yy = H;
      Object.keys(UH_G).forEach((g) => { const hh = sc(by[i][g]); if (hh > 0) { yy -= hh; s += '<rect x="' + (i * bw + 12) + '" y="' + yy + '" width="' + (bw - 24) + '" height="' + hh + '" rx="3" fill="' + UH_G[g] + '" opacity=".9"><title>' + y + ' · ' + g + ' ' + tkr(by[i][g]) + '</title></rect>'; } });
      const over = cap && tot[i] > cap;
      s += '<text x="' + (i * bw + bw / 2) + '" y="' + (yy - 6) + '" fill="' + (over ? '#F2937E' : '#F2F5EC') + '" font-size="11" font-weight="' + (over ? 700 : 400) + '" text-anchor="middle">' + (tot[i] ? tkr(tot[i]) : '') + '</text><text x="' + (i * bw + bw / 2) + '" y="' + (H + 20) + '" fill="rgba(235,242,228,.74)" font-size="12" text-anchor="middle">' + y + '</text>';
    });
    if (cap) { const cy = H - sc(cap); s += '<line x1="0" x2="' + W + '" y1="' + cy + '" y2="' + cy + '" stroke="#F2937E" stroke-width="2" stroke-dasharray="6 5"/><text x="' + (W - 4) + '" y="' + (cy - 5) + '" fill="#F2937E" font-size="11" text-anchor="end">Budgettak ' + tkr(cap) + '</text>'; }
    return s + '</svg><div style="display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12px;margin-top:6px">' + Object.keys(UH_G).map((g) => '<button data-ugrp="' + g + '" style="border:0;background:transparent;display:flex;align-items:center;gap:6px;font-size:12px;padding:4px 2px;opacity:' + (UF.grp === 'Alla' || UF.grp === g ? 1 : 0.45) + '"><i style="width:10px;height:10px;border-radius:3px;background:' + UH_G[g] + '"></i>' + g + '</button>').join('') + (UF.grp !== 'Alla' ? '<button data-ugrp="Alla" class="mut" style="border:0;background:transparent;font-size:12px;text-decoration:underline">Visa alla</button>' : '') + '</div>';
  }
  function uhMatrix(items) {
    const years = Array.from({ length: 10 }, (_, i) => Y0 + i);
    const props = PROPS.filter((p) => UF.prop === 'Alla' || p.id === UF.prop);
    const cells = props.map((p) => years.map((y) => items.filter((x) => x.p === p && x.year === y).reduce((n, x) => n + uCost(x), 0)));
    const mx = Math.max(1, ...cells.flat());
    return '<div style="overflow:auto"><div style="display:grid;grid-template-columns:minmax(150px,1.3fr) repeat(10,minmax(66px,1fr)) minmax(80px,1fr);gap:3px;min-width:900px;font-size:12px"><div></div>' + years.map((y) => '<div class="mut" style="text-align:center;padding:4px">' + y + '</div>').join('') + '<div class="mut" style="text-align:right;padding:4px">Summa</div>' +
      props.map((p, pi) => '<button class="hv" data-uprop="' + p.id + '" style="text-align:left;border:0;background:transparent;border-radius:8px;padding:6px 8px"><b style="font-size:13px">' + esc(p.name) + '</b><span class="mut" style="display:block">' + esc(p.town) + '</span></button>' +
        cells[pi].map((v) => '<div style="border-radius:8px;display:grid;place-items:center;padding:6px 2px;background:' + (v ? 'rgba(212,240,122,' + (0.08 + v / mx * 0.7).toFixed(2) + ')' : 'rgba(255,255,255,.03)') + ';color:' + (v / mx > 0.55 ? 'var(--limeInk)' : 'var(--ink)') + ';font-weight:600">' + (v ? tkr(v).replace(' tkr', 'k').replace(' mkr', ' m') : '') + '</div>').join('') +
        '<div style="text-align:right;padding:6px;font-weight:700">' + tkr(cells[pi].reduce((a, b) => a + b, 0)) + '</div>').join('') + '</div></div><div class="mut" style="font-size:12px;margin-top:8px">Belopp i tusentals kronor (k) och miljoner (m). Klicka på en fastighet för att se dess åtgärder.</div>';
  }
  function renderUH() {
    const items = uScope().sort((a, b) => a.year - b.year || uCost(b) - uCost(a));
    const props = UF.prop === 'Alla' ? PROPS : [propById(UF.prop)];
    const tot = items.reduce((n, x) => n + uCost(x), 0), m2 = props.reduce((n, p) => n + area(p), 0);
    const late = items.filter((x) => x.late && x.st !== 'Utförd');
    const over = UF.cap ? Array.from({ length: 10 }, (_, i) => Y0 + i).filter((y) => yearSum(items, y) > UF.cap * 1e6).length : 0;
    const years = [...new Set(items.map((x) => x.year))];
    const changed = UH.some((x, i) => x.year !== UH0[i].year || x.cost !== UH0[i].cost || x.st !== UH0[i].st);
    $('vProp').innerHTML = backHead('Underhållsplan ' + Y0 + '–' + YN, 'Beräknad från byggår, teknisk livslängd och yta. Klicka på en åtgärd för att flytta den, ändra kostnad eller starta upphandling.', '<button class="btn" id="uhCsv">Exportera till Excel</button>' + (changed ? '<button class="btn" id="uhReset">Återställ plan</button>' : '')) +
      kpiRow([['Underhåll 10 år', tkr(tot), UF.idx ? 'Indexerat 3 % per år' : 'I dagens penningvärde'], ['Snitt per år', tkr(tot / 10)], ['Per m² och år', Math.round(tot / 10 / m2) + ' kr', 'Uthyrbar yta ' + m2.toLocaleString('sv-SE') + ' m²'], ['Eftersatt underhåll', tkr(late.reduce((n, x) => n + uCost(x), 0)), late.length + ' åtgärder']]) +
      '<div class="g" style="padding:14px 16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center"><div class="tabs" role="tablist" aria-label="Visning">' + ['År', 'Fastighet'].map((k) => '<button data-umode="' + k + '" class="' + (UF.mode === k ? 'on' : '') + '">Per ' + k.toLowerCase() + '</button>').join('') + '</div>' + selProp('uProp', UF.prop) +
      '<label class="mut" style="font-size:12px;display:flex;align-items:center;gap:6px">Budgettak per år<input id="uCap" type="number" min="0" step="0.5" inputmode="decimal" value="' + (UF.cap || '') + '" placeholder="mkr" style="width:84px;height:38px;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.06);padding:0 8px;font-size:15px;color:var(--ink)"> mkr</label>' +
      '<button class="btn" id="uhLev" style="height:38px">Jämna ut mot taket</button>' +
      '<span style="display:flex;align-items:center;gap:8px;font-size:13px">Indexera 3 % per år<button class="sw' + (UF.idx ? ' on' : '') + '" id="uIdx" aria-pressed="' + UF.idx + '" aria-label="Indexera kostnader"></button></span>' +
      (over ? chip(over + ' år över taket', C_BAD) : UF.cap ? chip('Alla år inom taket', C_OK) : '') + '</div>' +
      '<div class="g" style="padding:18px 20px"><h2 style="font-size:20px;margin-bottom:10px">' + (UF.mode === 'År' ? 'Budget per år' : 'Kostnad per fastighet och år') + '</h2>' + (UF.mode === 'År' ? uhChart(items) : uhMatrix(items)) + '</div>' +
      '<div class="g" style="padding:8px 10px">' + years.map((y) => { const sum = yearSum(items, y), ov = UF.cap && sum > UF.cap * 1e6; return '<h3 style="font-size:16px;margin:12px 8px 4px">' + y + ' <span style="font-weight:400;font-size:13px;color:' + (ov ? 'var(--red)' : 'var(--mut)') + '">· ' + tkr(sum) + (ov ? ' · över taket' : '') + '</span></h3>' +
        items.filter((x) => x.year === y).map((x) => '<button class="prow hv" data-uh="' + x.i + '" style="padding:8px 10px"><i style="width:10px;height:10px;border-radius:3px;flex:none;background:' + UH_G[x.d.g] + '"></i><span style="flex:1;min-width:0"><span style="display:block;font-weight:600;font-size:14px;' + (x.st === 'Utförd' ? 'text-decoration:line-through;opacity:.7' : '') + '">' + esc(x.d.n) + '</span><span class="mut" style="display:block;font-size:12px">' + esc(x.p.name) + ', ' + esc(x.p.town) + ' · ' + esc(x.d.g) + (x.from ? ' · skulle gjorts ' + x.from : ' · livslängd ' + x.d.life + ' år') + (x.year !== UH0[x.i].year ? ' · flyttad från ' + UH0[x.i].year : '') + '</span></span><span class="num" style="font-weight:600">' + tkr(uCost(x)) + '</span>' + (x.late ? chip('Eftersatt', C_BAD) : '') + chip(x.st, UST[x.st]) + '</button>').join(''); }).join('') + '</div>';
  }
  function uhLevel() {
    if (!UF.cap) { toast('Ange ett budgettak per år först'); $('uCap') && $('uCap').focus(); return; }
    const cap = UF.cap * 1e6, items = uScope();
    let moved = 0;
    for (let y = Y0; y <= YN; y++) {
      let guard = 0;
      while (yearSum(items, y) > cap && guard++ < 60) {
        const cand = items.filter((x) => x.year === y && x.st === 'Planerad' && !x.late).sort((a, b) => uCost(b) - uCost(a));
        let done = false;
        for (const x of cand) {
          for (let y2 = y + 1; y2 <= YN; y2++) if (yearSum(items, y2) + uCost(x) <= cap) { x.log.push({ d: iso(TODAY), txt: 'Flyttad från ' + x.year + ' till ' + y2 + ' för att hålla budgettaket' }); x.year = y2; moved++; done = true; break; }
          if (done) break;
        }
        if (!done) break;
      }
    }
    const left = Array.from({ length: 10 }, (_, i) => Y0 + i).filter((y) => yearSum(items, y) > cap).length;
    toast(moved ? moved + ' åtgärder flyttade' + (left ? ', ' + left + ' år ligger fortfarande över taket' : ', alla år håller taket') : (left ? 'Inget kunde flyttas. Eftersatt och upphandlat ligger kvar.' : 'Alla år håller redan taket'));
    renderUH();
  }
  function uhCsv() {
    const rows = [['År', 'Fastighet', 'Ort', 'Åtgärd', 'Byggdel', 'Kostnad kr', 'Status', 'Eftersatt']].concat(uScope().sort((a, b) => a.year - b.year).map((x) => [x.year, x.p.name, x.p.town, x.d.n, x.d.g, Math.round(uCost(x)), x.st, x.late ? 'Ja' : 'Nej']));
    const csv = '﻿' + rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const l = document.createElement('a'); l.href = url; l.download = 'Underhallsplan ' + Y0 + '-' + YN + '.csv'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast('Underhållsplanen exporterad');
  }
  function uhHTML(i) {
    const x = UH[i], p = x.p, m2 = area(p);
    return shHead(esc(p.name) + ' · ' + esc(p.town) + ' · ' + esc(x.d.g), esc(x.d.n), esc(x.d.txt)) +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:12px 0">' + (x.late ? chip('Eftersatt sedan ' + x.from, C_BAD) : '') + chip(x.st, UST[x.st]) + chip('Teknisk livslängd ' + x.d.life + ' år', 'background:rgba(255,255,255,.08);color:var(--ink)') + '</div>' +
      '<div class="t" style="padding:14px;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px"><span><span class="mut" style="display:block;font-size:12px">Planerat år</span><b style="font-size:26px">' + x.year + '</b>' + (x.year !== UH0[i].year ? '<span class="mut" style="font-size:12px"> · ursprungligen ' + UH0[i].year + '</span>' : '') + '</span><span style="display:flex;gap:8px"><button class="btn" data-uhy="-1" aria-label="Ett år tidigare"' + (x.year <= Y0 ? ' disabled style="opacity:.4"' : '') + '>Tidigare</button><button class="btn" data-uhy="1" aria-label="Ett år senare"' + (x.year >= YN ? ' disabled style="opacity:.4"' : '') + '>Senare</button></span></div>' +
      '<h3 style="font-size:15px;margin:0 0 8px">Kalkyl</h3><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:8px"><div class="t" style="padding:10px 12px"><div class="mut" style="font-size:11px">Yta</div><b>' + m2.toLocaleString('sv-SE') + ' m²</b></div><div class="t" style="padding:10px 12px"><div class="mut" style="font-size:11px">Nyckeltal</div><b>' + x.apr.toLocaleString('sv-SE') + ' kr/m²</b></div><div class="t" style="padding:10px 12px"><div class="mut" style="font-size:11px">' + (UF.idx ? 'Indexerat ' + x.year : 'Dagens pris') + '</div><b>' + kr(uCost(x)) + '</b></div></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:14px">' + fld('Justera kostnad, kr i dagens penningvärde', '<input id="uhCost" type="number" min="0" step="10000" inputmode="numeric" value="' + x.cost + '" style="' + inpS + ';width:200px">') + '<button class="btn" id="uhCostB" style="height:40px">Spara kostnad</button></div>' +
      '<h3 style="font-size:15px;margin:0 0 8px">Status</h3><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px" role="group" aria-label="Status">' + UHS.map((s) => '<button data-uhst="' + s + '" aria-pressed="' + (x.st === s) + '" style="border:0;border-radius:12px;padding:10px 6px;font-size:13px;font-weight:600;' + (x.st === s ? UST[s] + ';box-shadow:0 0 0 2px var(--ink)' : 'background:rgba(255,255,255,.06);color:var(--mut)') + '">' + s + '</button>').join('') + '</div>' +
      (x.st === 'Planerad' ? '<button class="btn pri" id="uhRfq" style="height:40px;margin-bottom:12px">Starta upphandling</button>' : '') +
      (x.log.length ? '<h3 style="font-size:15px;margin:4px 0 8px">Historik</h3>' + x.log.slice().reverse().map((l) => '<div class="mut" style="font-size:13px;padding:4px 0">' + l.d + ' · ' + esc(l.txt) + '</div>').join('') : '') +
      '<div style="display:flex;justify-content:flex-end;margin-top:12px"><button class="btn" data-open="' + p.id + '" data-shclose="1" style="height:40px">Öppna fastigheten</button></div>';
  }
  const uhFor = (p) => UH.filter((x) => x.p === p).sort((a, b) => a.year - b.year).slice(0, 5);

  /* ---------- Gatuvy (Google Street View via Maps URLs) ---------- */
  const GMAPS_KEY = ''; // Lägg in en Maps Embed API-nyckel här för att visa gatuvyn inbäddad
  function streetView(p) {
    const kx = 111320 * Math.cos(p.ll[1] * Math.PI / 180), ky = 110540;
    const P = p.fp.slice(0, -1).map(([x, y]) => [(x - p.ll[0]) * kx, (y - p.ll[1]) * ky]);
    const sa = P.reduce((n, q, i) => { const r = P[(i + 1) % P.length]; return n + q[0] * r[1] - r[0] * q[1]; }, 0);
    let best = null;
    P.forEach((q, i) => { const r = P[(i + 1) % P.length], dx = r[0] - q[0], dy = r[1] - q[1], L = Math.hypot(dx, dy); if (!best || L > best.L) best = { L, mx: (q[0] + r[0]) / 2, my: (q[1] + r[1]) / 2, nx: (sa > 0 ? dy : -dy) / L, ny: (sa > 0 ? -dx : dx) / L }; });
    const vx = best.mx + best.nx * 16, vy = best.my + best.ny * 16;
    const lng = (p.ll[0] + vx / kx).toFixed(6), lat = (p.ll[1] + vy / ky).toFixed(6);
    const heading = Math.round((Math.atan2(-best.nx, -best.ny) * 180 / Math.PI + 360) % 360);
    return { lat, lng, heading,
      url: 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' + lat + ',' + lng + '&heading=' + heading + '&pitch=8&fov=80',
      embed: GMAPS_KEY ? 'https://www.google.com/maps/embed/v1/streetview?key=' + GMAPS_KEY + '&location=' + lat + ',' + lng + '&heading=' + heading + '&pitch=8&fov=80' : '' };
  }
  function streetViewHTML(p) {
    const sv = streetView(p);
    return '<h3 style="font-size:16px;margin:16px 0 8px">Gatuvy</h3>' + (sv.embed ? '<iframe title="Gatuvy ' + esc(p.name) + '" src="' + sv.embed + '" style="width:100%;aspect-ratio:16/10;border:0;border-radius:14px" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>' : '') +
      '<div class="t" style="padding:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1 1 220px;font-size:13px" class="mut">Fasaden från gatan i Google Street View, riktad mot huset. Öppnas i en ny flik.</span><a class="btn pri" href="' + sv.url + '" target="_blank" rel="noopener" style="height:40px;text-decoration:none">Öppna gatuvy</a></div>';
  }
  /* ---------- Gemensamma utrymmen och utvändigt ---------- */
  const GEM_DEF = {
    th: { n: 'Trapphus', uh: ['Trapphus, målning och golv', 'Hissmodernisering', 'Elcentraler och belysning'], iss: [['Belysningen trasig i trapphuset plan 2', 'El', 'Exempel El AB'], ['Entrédörren går inte i lås', 'Lås och dörrar', 'Exempel Lås & Larm AB'], ['Hissen stannar ojämnt', 'Hiss', 'Exempel Hiss AB'], ['Klotter i trapphuset', 'Städ', 'Exempel Städ AB']] },
    fasad: { n: 'Fasad', uh: ['Fasadrenovering', 'Fönsterbyte', 'Balkongrenovering'], iss: [['Lös puts vid entrén', 'Fasad', 'Exempel Bygg & Måleri AB'], ['Klotter på gavel', 'Fasad', 'Exempel Sanering AB'], ['Balkongplåt har lossnat', 'Fasad', 'Exempel Plåt AB']] },
    tak: { n: 'Tak', uh: ['Takomläggning'], iss: [['Hängränna läcker vid stuprör', 'Tak', 'Exempel Plåt AB'], ['Takpanna har lossnat', 'Tak', 'Exempel Tak AB'], ['Mossa i takavvattning', 'Tak', 'Exempel Tak AB']] },
    gard: { n: 'Gård och mark', uh: ['Gård och lekplats', 'Dränering och grund'], iss: [['Trasig gunga på lekplatsen', 'Mark', 'Exempel Mark AB'], ['Belysning på gångväg fungerar inte', 'El', 'Exempel El AB'], ['Sättning i plattor vid entrén', 'Mark', 'Exempel Mark AB']] }
  };
  const GEM = [];
  PROPS.forEach((p) => {
    p.gem = {};
    Object.entries(GEM_DEF).forEach(([k, d]) => {
      const o = { id: p.id + '~' + k, k, prop: p, unit: d.n, nr: '', short: d.n.toLowerCase(), typ: d.n, kind: 'gem', tenant: null, invoices: [], tickets: [], base: 'Gemensamt', log: [] };
      const r = hs(o.id);
      const n = r % 3 === 0 ? 2 : r % 3 === 1 ? 1 : 0;
      for (let i = 0; i < n; i++) {
        const [t, c, s] = d.iss[hs(o.id + i) % d.iss.length];
        const open = i === 0 && hs(o.id + 'o') % 100 < 55;
        const dt = new Date(TODAY.getTime() - (open ? 1 + hs(o.id + 'd') % 9 : 30 + hs(o.id + 'q' + i) % 200) * DAYMS);
        const tk = { id: 'FA-' + (1000 + hs(o.id + 'n' + i) % 9000), text: t, cat: c, sup: s, date: iso(dt), status: open ? (hs(o.id + 'p') % 2 ? 'Pågår' : 'Mottagen') : 'Åtgärdad', open };
        if (!open) o.invoices.push({ kind: 'lev', no: 'LF-' + (40000 + hs(tk.id) % 60000), title: s, date: dPlus(tk.date, 6), amount: Math.round((1500 + hs(tk.id + 'a') % 9000) / 10) * 10, status: 'Betald', link: tk.id + ' · ' + t });
        if (!o.tickets.some((x) => x.text === t)) o.tickets.push(tk);
      }
      o.tickets.forEach((t) => decorate(t, o));
      p.gem[k] = o; GEM.push(o);
    });
    // Städning och skötsel
    const r = hs(p.id + 'stad');
    const WD = ['måndagar', 'tisdagar', 'onsdagar', 'torsdagar', 'fredagar'];
    const last = new Date(TODAY.getTime() - (1 + r % 6) * DAYMS);
    p.gem.th.clean = { who: 'Exempel Städ AB', freq: 'Varje vecka, ' + WD[r % 5], last: iso(last), next: iso(new Date(last.getTime() + 7 * DAYMS)), score: 3 + r % 3, tasks: ['Golv i trapphus och entré våttorkas', 'Ledstänger, dörrar och tryckknappar avtorkas', 'Hissen städas invändigt', 'Entrémattor skakas', 'Fönster i trapphus putsas två gånger per år'] };
    p.gem.gard.care = { who: 'Exempel Mark AB', items: [['Gräsklippning', 'Varannan vecka maj–september'], ['Snöröjning och halkbekämpning', 'Vid behov, utlarmning från 5 cm'], ['Lekplatsbesiktning', 'Årlig huvudbesiktning'], ['Lövblåsning', 'Oktober och november']] };
    const roofs = ['Betongpannor', 'Lertegel', 'Plåt, falsad', 'Papp på råspont'];
    p.gem.tak.info = [['Takmaterial', roofs[hs(p.id + 'tak') % 4]], ['Takyta, ungefär', Math.round(area(p) / p.floors * 1.15) + ' m²'], ['Takbesiktning', 'Årligen i april'], ['Takskottning', p.floors >= 3 ? 'Avtal med Exempel Tak AB' : 'Ej aktuellt']];
    p.gem.fasad.info = [['Fasadmaterial', p.facade && /^#(c|b|9|a|8)/i.test(p.facade) ? 'Tegel' : 'Puts'], ['Fasadyta, ungefär', Math.round(Math.sqrt(area(p) / p.floors) * 4 * p.floors * 2.8 * 0.8) + ' m²'], ['Fönster', 'Treglas, ' + (p.year < 1990 ? 'bytta ' + (p.year + 30 + hs(p.id) % 6) : 'original')], ['Senaste fasadbesiktning', (TODAY.getFullYear() - 1 - hs(p.id + 'fb') % 2) + '-05-' + String(10 + hs(p.id) % 18)]];
  });
  const objById = (id) => aptById(id) || GEM.find((o) => o.id === id);
  function gemPlanBtn(p) { return '<button class="stairs" data-gem="' + p.gem.th.id + '" aria-label="Trapphus, städning och ärenden"><span class="chip" style="background:rgba(30,44,28,.9)">Trapphus · Hiss' + (p.gem.th.tickets.some((t) => t.open) ? ' <i style="width:8px;height:8px;border-radius:50%;background:var(--warn);display:inline-block"></i>' : '') + '</span></button>'; }
  function exteriorHTML(p) {
    const fl = p.floors, W = 640, H = 400, top = 120, gy = 340;
    const fh = (gy - top) / fl, bx = 110, bw = 420;
    const g = (k) => p.gem[k], hot = (k) => g(k).tickets.some((t) => t.open);
    const dot = (k, x, y) => hot(k) ? '<circle cx="' + x + '" cy="' + y + '" r="8" fill="#F2B25C"/>' : '';
    let win = '';
    for (let f = 0; f < fl; f++) for (let i = 0; i < 6; i++) win += '<rect x="' + (bx + 26 + i * 64) + '" y="' + (top + f * fh + fh * 0.28) + '" width="34" height="' + fh * 0.44 + '" rx="2" fill="rgba(20,30,18,.75)" stroke="rgba(242,245,236,.5)"/>';
    const col = p.facade || '#cfb79a';
    return '<div style="position:relative;width:100%;aspect-ratio:16/10;border-radius:6px;overflow:hidden;background:linear-gradient(#24341f,#18231a)"><svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:100%;display:block" role="img" aria-label="Utvändigt, ' + esc(p.name) + '">' +
      '<g class="ext" data-gem="' + g('tak').id + '" tabindex="0" role="button" aria-label="Tak"><polygon points="' + (bx - 18) + ',' + top + ' ' + (bx + bw / 2) + ',' + (top - 78) + ' ' + (bx + bw + 18) + ',' + top + '" fill="#5d4a3c" stroke="#F2F5EC" stroke-width="2"/><text x="' + (bx + bw / 2) + '" y="' + (top - 22) + '" fill="#F2F5EC" font-size="17" font-weight="600" text-anchor="middle">Tak</text>' + dot('tak', bx + bw / 2 + 34, top - 28) + '</g>' +
      '<g class="ext" data-gem="' + g('fasad').id + '" tabindex="0" role="button" aria-label="Fasad"><rect x="' + bx + '" y="' + top + '" width="' + bw + '" height="' + (gy - top) + '" fill="' + col + '" opacity=".88" stroke="#F2F5EC" stroke-width="2"/>' + win + '<rect x="' + (bx + bw / 2 - 22) + '" y="' + (gy - fh * 0.75) + '" width="44" height="' + fh * 0.75 + '" fill="#2a3a26" stroke="#F2F5EC"/><text x="' + (bx + 18) + '" y="' + (top + 24) + '" fill="#1B2612" font-size="17" font-weight="700">Fasad</text>' + dot('fasad', bx + 80, top + 18) + '</g>' +
      '<g class="ext" data-gem="' + g('gard').id + '" tabindex="0" role="button" aria-label="Gård och mark"><rect x="0" y="' + gy + '" width="' + W + '" height="' + (H - gy) + '" fill="#3f5a2e" stroke="#F2F5EC" stroke-width="2"/><circle cx="60" cy="' + (gy - 26) + '" r="30" fill="#4f7a37"/><rect x="57" y="' + (gy - 4) + '" width="6" height="6" fill="#4f7a37"/><circle cx="585" cy="' + (gy - 22) + '" r="24" fill="#4f7a37"/><text x="' + (W / 2) + '" y="' + (gy + 36) + '" fill="#F2F5EC" font-size="16" font-weight="600" text-anchor="middle">Gård och mark</text>' + dot('gard', W / 2 + 78, gy + 31) + '</g>' +
      '</svg></div>';
  }
  function gemCards(p) {
    return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">' + ['fasad', 'tak', 'gard', 'th'].map((k) => {
      const o = p.gem[k], op = o.tickets.filter((t) => t.open).length, nx = UH.filter((x) => x.p === p && GEM_DEF[k].uh.includes(x.d.n)).sort((a, b) => a.year - b.year)[0];
      return '<button class="t hv" data-gem="' + o.id + '" style="text-align:left;padding:12px;border-radius:14px;display:flex;flex-direction:column;gap:4px"><b style="font-size:15px">' + o.unit + '</b><span class="mut" style="font-size:12px">' + (op ? op + ' öppna ärenden' : 'Inga öppna ärenden') + '</span><span class="mut" style="font-size:12px">' + (nx ? esc(nx.d.n) + ' ' + nx.year : 'Inget planerat') + '</span></button>';
    }).join('') + '</div>';
  }
  const GTAB = { k: 'oversikt' };
  function gemHTML(id) {
    const o = objById(id), p = o.prop, k = o.k;
    const tabs = [['oversikt', 'Översikt'], ['arenden', 'Ärenden (' + o.tickets.filter((t) => t.open).length + ')'], ['underhall', 'Underhåll'], ['dokument', 'Dokument']];
    let body = '';
    const kv = (rows) => '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">' + rows.map(([l, v]) => '<div class="t" style="padding:10px 12px"><div class="mut" style="font-size:11px">' + l + '</div><div style="font-weight:600;font-size:14px">' + v + '</div></div>').join('') + '</div>';
    if (GTAB.k === 'oversikt') {
      if (k === 'th') {
        const c = p.gem.th.clean, hiss = KRAV[p.id].find((x) => x.d.k === 'hiss'), sba = KRAV[p.id].find((x) => x.d.k === 'sba');
        body = '<h3 style="font-size:16px;margin:0 0 8px">Städning</h3>' + kv([['Städbolag', esc(c.who)], ['Schema', esc(c.freq)], ['Senaste städning', c.last], ['Nästa städning', c.next]]) +
          '<div class="t" style="padding:12px;margin-top:8px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b style="font-size:14px">Senaste städkontroll</b><span aria-label="Betyg ' + c.score + ' av 5" style="letter-spacing:2px;color:var(--lime)">' + '★'.repeat(c.score) + '<span style="color:rgba(255,255,255,.25)">' + '★'.repeat(5 - c.score) + '</span></span></div><ul style="margin:0;padding-left:18px;font-size:13px" class="mut">' + c.tasks.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn" data-gact="kontroll" style="height:38px">Registrera städkontroll</button><button class="btn" data-gact="extra" style="height:38px">Beställ extra städning</button></div>' +
          '<h3 style="font-size:16px;margin:16px 0 8px">Hiss och brandskydd</h3>' + kv([['Hissbesiktning', hiss && !hiss.na ? hiss.st + ' · nästa ' + hiss.next : 'Ingen hiss'], ['Brandskydd SBA', sba.st + ' · nästa ' + sba.next], ['Belysning', 'Närvarostyrd LED'], ['Porttelefon', 'Digital, kodlås och tagg']]);
      } else if (k === 'gard') {
        const c = p.gem.gard.care;
        body = '<h3 style="font-size:16px;margin:0 0 8px">Skötsel</h3><div class="mut" style="font-size:13px;margin-bottom:8px">Utförs av ' + esc(c.who) + '</div>' + kv(c.items.map(([a, b]) => [esc(a), esc(b)])) + '<div style="margin-top:8px"><button class="btn" data-gact="extra" style="height:38px">Beställ extra insats</button></div>';
      } else {
        body = kv(p.gem[k].info.map(([a, b]) => [esc(a), esc(String(b))])) + (k === 'fasad' ? streetViewHTML(p) : '');
      }
      const nx = UH.filter((x) => x.p === p && GEM_DEF[k].uh.includes(x.d.n)).sort((a, b) => a.year - b.year)[0];
      body += '<div class="t" style="padding:12px;margin-top:12px;display:flex;justify-content:space-between;gap:10px;align-items:center"><span><span class="mut" style="font-size:12px;display:block">Nästa planerade åtgärd</span><b>' + (nx ? esc(nx.d.n) + ' ' + nx.year + ' · ' + tkr(uCost(nx)) : 'Inget inom tio år') + '</b></span>' + (nx ? '<button class="btn" data-uh="' + nx.i + '" style="height:36px">Öppna</button>' : '') + '</div>';
    } else if (GTAB.k === 'arenden') {
      body = '<button class="btn pri" data-gnew="' + o.id + '" style="height:40px;margin-bottom:8px">Ny felanmälan</button>' + (o.tickets.length ? o.tickets.map((t) => '<button class="prow hv t" data-tk="' + tkKey(o, t) + '" style="margin-bottom:6px;padding:10px"><span style="flex:1;min-width:0"><span style="display:block;font-weight:600;font-size:14px">' + esc(t.text) + '</span><span class="mut" style="display:block;font-size:12px">' + t.id + ' · ' + t.date + (t.who ? ' · ' + esc(t.who) : '') + '</span></span><span style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">' + chip(t.status, TKS[t.status]) + slaText(t) + '</span></button>').join('') : '<p class="mut">Inga ärenden registrerade.</p>');
    } else if (GTAB.k === 'underhall') {
      const items = UH.filter((x) => x.p === p && GEM_DEF[k].uh.includes(x.d.n)).sort((a, b) => a.year - b.year);
      body = items.length ? items.map((x) => '<button class="prow hv t" data-uh="' + x.i + '" style="margin-bottom:6px;padding:10px"><span style="flex:1"><span style="display:block;font-weight:600;font-size:14px">' + esc(x.d.n) + '</span><span class="mut" style="font-size:12px">' + x.year + ' · ' + tkr(uCost(x)) + '</span></span>' + (x.late ? chip('Eftersatt', C_BAD) : '') + chip(x.st, UST[x.st]) + '</button>').join('') : '<p class="mut">Inga åtgärder inom tio år.</p>';
      body += '<button class="btn" data-go="underhall" data-shclose="1" style="height:38px;margin-top:6px">Hela underhållsplanen</button>';
    } else body = docsHTML('gem:' + o.id, '');
    return shHead(esc(p.name) + ' · ' + esc(p.addr) + ', ' + esc(p.town), o.unit, k === 'th' ? 'Gemensamt utrymme med städning, hiss och brandskydd' : 'Utvändigt') +
      '<div class="tabs" role="tablist" style="margin:14px 0">' + tabs.map(([t, l]) => '<button data-gtab="' + t + '" class="' + (GTAB.k === t ? 'on' : '') + '">' + l + '</button>').join('') + '</div>' + body;
  }

  /* ---------- Avtal och uthyrning ---------- */
  const AF = { tab: 'Alla', prop: 'Alla', idx: 2.5 };
  function lokalEnd(a) {
    let end = addY(new Date(a.tenant.since), 3);
    while (end < TODAY) end = addY(end, 3);
    end = new Date(end.getTime() - DAYMS);
    return { end, notice: addM(end, -9) };
  }
  function contracts() {
    return APTS.map((a) => {
      const yr = a.rent * 12 / a.m2;
      let st = a.base, end = null, notice = null, note = '';
      if (a.kind === 'lokal' && a.tenant) { const e = lokalEnd(a); end = iso(e.end); notice = iso(e.notice); if (e.notice - TODAY < 365 * DAYMS) { st = 'Förfaller'; note = 'Sista uppsägningsdag ' + notice; } }
      if (a.tenant && a.tenant.leaving) { end = a.tenant.leaving; note = 'Avflyttning ' + a.tenant.leaving; }
      return { a, yr, st, end, note };
    });
  }
  const AST = { 'Uthyrd': C_OK, 'Vakant': C_INFO, 'Uppsagd': C_SOON, 'Förfaller': C_WARN };
  function renderAvtal() {
    const all = contracts();
    const vac = all.filter((c) => c.st === 'Vakant'), upp = all.filter((c) => c.st === 'Uppsagd'), forf = all.filter((c) => c.st === 'Förfaller');
    const rentAll = all.reduce((n, c) => n + c.a.rent, 0), rentVac = vac.reduce((n, c) => n + c.a.rent, 0);
    const bost = all.filter((c) => c.a.kind === 'lgh' && c.a.tenant);
    const bostYear = bost.reduce((n, c) => n + c.a.rent * 12, 0);
    const list = all.filter((c) => (AF.prop === 'Alla' || c.a.prop.id === AF.prop) && (AF.tab === 'Alla' || (AF.tab === 'Bostäder' ? c.a.kind === 'lgh' : AF.tab === 'Lokaler' ? c.a.kind === 'lokal' : c.st === ({ 'Vakanta': 'Vakant', 'Uppsagda': 'Uppsagd', 'Förfaller': 'Förfaller' })[AF.tab])))
      .sort((x, y) => (x.a.prop.name + x.a.nr).localeCompare(y.a.prop.name + y.a.nr));
    const perProp = PROPS.map((p) => { const b = all.filter((c) => c.a.prop === p && c.a.kind === 'lgh'); return { p, v: b.reduce((n, c) => n + c.a.rent * 12, 0) / b.reduce((n, c) => n + c.a.m2, 0) }; }).sort((x, y) => y.v - x.v);
    const mx = Math.max(...perProp.map((x) => x.v));
    $('vProp').innerHTML = backHead('Avtal och uthyrning', 'Hyreskontrakt för bostäder och lokaler, vakanser, uppsägningar och lokalavtal som närmar sig förlängning') +
      kpiRow([['Ekonomisk uthyrningsgrad', pct((1 - rentVac / rentAll) * 100), all.length + ' objekt'], ['Vakanta objekt', vac.length, 'Hyresbortfall ' + kr(rentVac) + ' per månad'], ['Uppsagda kontrakt', upp.length, 'Inom tre månader'], ['Lokalavtal att bevaka', forf.length, 'Uppsägningsdag inom 12 månader']]) +
      '<div class="body"><section class="g" style="flex:3 1 520px;padding:8px 8px">' +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:8px"><div class="tabs" role="tablist">' + ['Alla', 'Bostäder', 'Lokaler', 'Vakanta', 'Uppsagda', 'Förfaller'].map((k) => '<button data-atab="' + k + '" class="' + (AF.tab === k ? 'on' : '') + '">' + k + '</button>').join('') + '</div>' + selProp('aProp', AF.prop) + '<span class="mut" style="font-size:13px">' + list.length + ' objekt</span></div>' +
      list.map((c) => '<button class="prow hv" data-a="' + c.a.id + '" data-tab="hyresgast" style="padding:9px 10px"><span class="av" style="width:38px;height:38px;font-size:11px;' + (c.a.tenant ? '' : 'background:var(--blue);color:var(--blueInk)') + '">' + (c.a.tenant ? esc(c.a.tenant.initials) : '–') + '</span><span style="flex:1;min-width:0"><span style="display:block;font-weight:600;font-size:14px">' + (c.a.tenant ? esc(c.a.tenant.name) : 'Vakant ' + c.a.unit.toLowerCase()) + '</span><span class="mut" style="display:block;font-size:12px">' + esc(c.a.prop.name) + ', ' + c.a.short + ' · ' + esc(c.a.typ) + ' · ' + c.a.m2 + ' m²' + (c.a.tenant ? ' · ' + c.a.tenant.contract + ' sedan ' + c.a.tenant.since : '') + '</span>' + (c.note ? '<span style="display:block;font-size:12px;color:' + (c.st === 'Förfaller' ? 'var(--warn)' : 'var(--lila)') + '">' + esc(c.note) + '</span>' : '') + '</span><span style="text-align:right;flex:none"><span class="num" style="display:block;font-weight:600">' + kr(c.a.rent) + '<span class="mut" style="font-weight:400;font-size:11px"> /mån</span></span><span class="mut num" style="display:block;font-size:11px">' + Math.round(c.yr).toLocaleString('sv-SE') + ' kr/m² år</span></span>' + chip(c.st, AST[c.st]) + '</button>').join('') + '</section>' +
      '<div style="flex:2 1 340px;display:flex;flex-direction:column;gap:14px">' +
      '<div class="g" style="padding:20px"><h2 style="font-size:20px">Hyresförhandling ' + Y0 + '</h2><div class="mut" style="font-size:12px;margin-bottom:12px">Kalkyl för bostäder med ' + bost.length + ' uthyrda lägenheter</div><div style="display:flex;justify-content:space-between;align-items:center"><label for="idx" style="font-size:13px;font-weight:600">Höjning</label><b id="idxV">' + String(AF.idx).replace('.', ',') + ' %</b></div><input id="idx" type="range" min="0" max="6" step="0.1" value="' + AF.idx + '" style="width:100%;margin:8px 0 12px">' +
      '<div class="kpis"><div class="kpi t" style="min-height:0"><div class="mut" style="font-size:12px">Ökad hyresintäkt per år</div><b id="idxK" style="font-size:20px">' + kr(bostYear * AF.idx / 100) + '</b></div><div class="kpi t" style="min-height:0"><div class="mut" style="font-size:12px">Snitt per lägenhet och månad</div><b id="idxL" style="font-size:20px">' + kr(bostYear * AF.idx / 100 / 12 / bost.length) + '</b></div></div></div>' +
      '<div class="g" style="padding:20px"><h2 style="font-size:20px;margin-bottom:10px">Hyresnivå bostäder</h2>' + perProp.map((x) => '<button class="prow hv" data-open="' + x.p.id + '" style="min-height:44px;padding:6px 8px"><span style="flex:1"><span style="display:block;font-size:13px;font-weight:600">' + esc(x.p.name) + ' <span class="mut" style="font-weight:400">· ' + esc(x.p.town) + '</span></span><span style="display:block;height:5px;border-radius:4px;background:rgba(255,255,255,.1);margin-top:5px"><span style="display:block;height:5px;border-radius:4px;background:var(--lime);width:' + (x.v / mx * 100).toFixed(0) + '%"></span></span></span><span class="num" style="font-size:13px;font-weight:600">' + Math.round(x.v).toLocaleString('sv-SE') + ' <span class="mut" style="font-weight:400;font-size:11px">kr/m²</span></span></button>').join('') + '</div>' +
      '</div></div>';
    $('idx').addEventListener('input', (e) => { AF.idx = +e.target.value; $('idxV').textContent = String(AF.idx).replace('.', ',') + ' %'; $('idxK').textContent = kr(bostYear * AF.idx / 100); $('idxL').textContent = kr(bostYear * AF.idx / 100 / 12 / bost.length); });
  }

  /* ---------- Guidad visning ---------- */
  const TOUR_APT = (APTS.find((a) => a.prop.id === 'svanen' && a.kind === 'lgh' && a.tenant && a.floor === 2) || APTS.find((a) => a.tenant)).id;
  const TOUR = [
    { h: 'karta', t: 'Hela beståndet på en karta', x: 'Varje fastighet ligger på sin riktiga plats. Uthyrning, öppna felanmälningar och hyresintäkter för hela portföljen syns direkt. Filtrera per ort till höger.' },
    { h: 'karta', sel: 'svanen', t: 'Klicka på en fastighet', x: 'Kartan vinklas mot fasaden och kortet till höger visar förvaltare, uthyrning och genvägar. Zoomar du ut kommer du tillbaka till kartan.' },
    { h: 'fastighet-svanen', t: 'Fastigheten i detalj', x: 'Planritning per våning där varje lägenhet och lokal är klickbar och färgad efter status. Till höger finns värme, ritningar och handlingar, ekonomi, myndighetskrav och underhållsplan.' },
    { h: 'lgh-' + TOUR_APT, tab: 'oversikt', t: 'En lägenhet', x: 'Hyresgäst med kontaktuppgifter, kontrakt, hyresavier och leverantörsfakturor kopplade till lägenheten, ärenden och dokument. Planlösningen kan öppnas i 3D.' },
    { h: 'felanmalningar', t: 'Felanmälningar', x: 'Alla ärenden i beståndet i en lista. Filtrera på status och fastighet eller sök på hyresgäst. Fakturan från leverantören kopplas till ärendet.' },
    { h: 'avtal', t: 'Avtal och uthyrning', x: 'Kontrakt, vakanser och uppsägningar. Lokalavtal som närmar sig sista uppsägningsdag lyfts fram, och hyresförhandlingen kan räknas direkt.' },
    { h: 'krav', t: 'Myndighetskrav', x: 'OVK, energideklaration, hiss, brandskydd, elrevision och radon för varje fastighet. Det som är försenat eller har anmärkning hamnar överst.' },
    { h: 'underhall', t: 'Underhållsplan 10 år', x: 'Planen räknas fram från byggår, teknisk livslängd och yta och blir underlag för budget och upphandling. Eftersatt underhåll syns tydligt.' },
    { h: 'energi', t: 'Värme och energi', x: 'Koppling till fastigheternas styrsystem: förbrukning mot utetemperatur, larm och börvärde per fastighet. I demon är kopplingen simulerad.' },
    { h: 'karta', t: 'Nästa steg', x: 'Allt här är exempeldata. Med era fastigheter laddas ritningar, kontrakt och ärenden in från ert befintliga system, och portalen anpassas efter hur ni förvaltar.' }
  ];
  let tourI = -1;
  function tourShow() {
    const s = TOUR[tourI], el = $('tour');
    if (s.tab) S.tab = s.tab;
    if (location.hash !== '#' + s.h) location.hash = s.h; else route();
    setTimeout(() => {
      if (s.sel) selectProp(s.sel);
      else if (s.h === 'karta' && S.sel) { S.sel = null; exitFacade(); renderMap(); }
    }, 250);
    el.innerHTML = '<div class="mut" style="font-size:12px">Visning ' + (tourI + 1) + ' av ' + TOUR.length + '</div><h2 style="font-size:19px;margin:2px 0 6px">' + esc(s.t) + '</h2><p style="margin:0 0 14px;font-size:14px">' + esc(s.x) + '</p>' +
      '<div style="display:flex;gap:8px;align-items:center"><button class="btn" id="tX" style="height:38px">Avsluta</button><span style="flex:1"></span>' + (tourI > 0 ? '<button class="btn" id="tP" style="height:38px">Föregående</button>' : '') + '<button class="btn pri" id="tN" style="height:38px">' + (tourI < TOUR.length - 1 ? 'Nästa' : 'Klar') + '</button></div>';
    el.style.display = 'block';
    $('tN').focus();
  }
  function tourEnd() { tourI = -1; $('tour').style.display = 'none'; }
  addEventListener('keydown', (e) => { if (tourI < 0) return; if (e.key === 'Escape') tourEnd(); else if (e.key === 'ArrowRight') { if (tourI < TOUR.length - 1) { tourI++; tourShow(); } } else if (e.key === 'ArrowLeft' && tourI > 0) { tourI--; tourShow(); } });

  /* ---------- Karta ---------- */
  const map = new maplibregl.Map({
    container: 'map', attributionControl: false, center: [12.8608, 56.2433], zoom: 15.2, minZoom: 10.6, maxZoom: 19, pitch: 0, bearing: 0, maxPitch: 0, dragRotate: false, pitchWithRotate: false, touchPitch: false,
    style: { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#1A2618' } }] }
  });
  const boxOf = (p) => { const [x, y] = p.ll, dx = 0.00034, dy = 0.00017; return [[[x - dx, y - dy], [x + dx, y - dy], [x + dx, y + dy], [x - dx, y + dy], [x - dx, y - dy]]]; };
  const markers = {};

  async function liveTiles() {
    try {
      const c = new AbortController(); setTimeout(() => c.abort(), 2500);
      await fetch('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/15/10214/17558', { mode: 'no-cors', signal: c.signal });
      return true;
    } catch (e) { return false; }
  }

  map.touchZoomRotate.disableRotation();
  map.scrollZoom.setWheelZoomRate(1 / 200); map.scrollZoom.setZoomRate(1 / 50);
  map.on('zoom', () => { const c = map.getCenter(), mpp = 156543.03392 * Math.cos(c.lat * Math.PI / 180) / Math.pow(2, map.getZoom()); const m = mpp * 80; const n = m > 900 ? Math.round(m / 500) * 500 : m > 90 ? Math.round(m / 50) * 50 : Math.round(m / 10) * 10; $('scl').textContent = n >= 1000 ? (n / 1000).toString().replace('.', ',') + ' km' : n + ' m'; });
  map.on('load', async () => {
    const live = await liveTiles();
    if (live) {
      map.addSource('esri', { type: 'raster', tileSize: 256, maxzoom: 17, tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'] });
      map.addLayer({ id: 'esri', type: 'raster', source: 'esri' });
    } else {
      IMG.forEach((im) => {
        map.addSource(im.id, { type: 'image', url: im.url, coordinates: im.coords });
        map.addLayer({ id: im.id, type: 'raster', source: im.id, paint: { 'raster-fade-duration': 0 } });
      });
      map.setMaxBounds([[12.64, 56.205], [13.13, 56.458]]);
    }
    $('attr').textContent = 'Flygbild: Esri, Microsoft, Vantor, Earthstar Geographics · Huskonturer: © OpenStreetMaps bidragsgivare';
    map.addSource('tomter', { type: 'geojson', data: { type: 'FeatureCollection', features: PROPS.map((p) => ({ type: 'Feature', properties: { id: p.id }, geometry: { type: 'Polygon', coordinates: [p.fp] } })) } });
    map.addLayer({ id: 'tomt-fill', type: 'fill', source: 'tomter', paint: { 'fill-color': '#D4F07A', 'fill-opacity': ['case', ['==', ['get', 'id'], ''], 0.45, 0.25] } });
    map.addLayer({ id: 'tomt-line', type: 'line', source: 'tomter', paint: { 'line-color': '#D4F07A', 'line-width': 2.5 } });
    map.on('click', 'tomt-fill', (e) => selectProp(e.features[0].properties.id));
    if (window.THREE) map.addLayer(HUS);
    PROPS.forEach((p) => {
      const el = document.createElement('button');
      el.className = 'mk';
      el.setAttribute('aria-label', p.name);
      el.addEventListener('click', (ev) => { ev.stopPropagation(); selectProp(p.id); });
      markers[p.id] = { el, m: new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(p.ll).addTo(map) };
    });
    renderMarkers();
    const fb = new maplibregl.LngLatBounds(); PROPS.filter((p) => p.town === 'Ängelholm').forEach((p) => fb.extend(p.ll));
    map.fitBounds(fb, { padding: { top: 150, left: innerWidth > 1000 ? 130 : 30, right: innerWidth > 1000 ? 600 : 30, bottom: innerWidth > 1180 ? 300 : 60 }, duration: 0, maxZoom: 17 });
    map.fire('zoom');
  });

  function renderMarkers() {
    PROPS.forEach((p) => {
      const mk = markers[p.id]; if (!mk) return;
      const s = stats(p.apts);
      mk.el.classList.add('mk'); mk.el.classList.toggle('on', S.sel === p.id);
      mk.el.style.display = S.view === 'map' && S.facade !== p.id && (S.area === 'Alla' || p.town === S.area) ? '' : 'none';
      mk.el.innerHTML = '<span class="l g"><i style="background:' + (s.open ? 'var(--warn)' : 'var(--lime)') + '"></i>' + esc(p.name) + ' · ' + s.n + ' lgh</span><span class="d"></span>';
    });
    if (map.getLayer('tomt-fill')) map.setPaintProperty('tomt-fill', 'fill-opacity', ['case', ['==', ['get', 'id'], S.facade || '#'], 0, ['==', ['get', 'id'], S.sel || ''], 0.45, 0.25]);
  }


  /* ---------- Fasadvy: huset i 3D på kartan ---------- */
  function wallTex(color, kind, lit, seed) {
    // kind: 'upper' = 4 fack × 3 våningar, 'ground' = 4 fack bottenvåning, 'shop' = skyltfönster
    const up = kind === 'upper', BW = 256, FH = up ? 240 : 288, c = document.createElement('canvas');
    c.width = BW * 4; c.height = FH * (up ? 3 : 1);
    const g = c.getContext('2d');
    let rnd = seed >>> 0; const R = () => { rnd = Math.imul(rnd ^ (rnd >>> 15), 2246822507) >>> 0; rnd ^= rnd >>> 13; return (rnd % 1000) / 1000; };
    g.fillStyle = lit ? '#000' : color; g.fillRect(0, 0, c.width, c.height);
    if (!lit) {
      g.fillStyle = 'rgba(0,0,0,.05)'; for (let y = 6; y < c.height; y += 9) g.fillRect(0, y, c.width, 1);
      for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(' + (R() > 0.5 ? '255,255,255' : '0,0,0') + ',' + (0.02 + R() * 0.04) + ')'; g.fillRect(R() * c.width, R() * c.height, 3 + R() * 6, 2); }
    }
    for (let f = 0; f < (up ? 3 : 1); f++) for (let b = 0; b < 4; b++) {
      const x0 = b * BW, y0 = f * FH, on = R() < 0.42, warm = R() < 0.7 ? '#ffd08a' : '#f6f1df';
      let wx, wy, ww, wh;
      if (kind === 'shop') { wx = x0 + 18; wy = y0 + 40; ww = BW - 36; wh = FH - 70; }
      else if (kind === 'ground') { wx = x0 + 64; wy = y0 + 70; ww = 128; wh = 122; }
      else { wx = x0 + 62; wy = y0 + 46; ww = 132; wh = 140; }
      if (lit) { if (on || kind === 'shop') { g.fillStyle = kind === 'shop' ? '#ffe3b0' : warm; g.fillRect(wx + 6, wy + 6, ww - 12, wh - 12); } continue; }
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(wx - 6, wy - 10, ww + 12, 8);
      g.fillStyle = kind === 'shop' ? '#2b3134' : 'rgba(250,248,240,.92)'; g.fillRect(wx, wy, ww, wh);
      const gr = g.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#9fbfd2'); gr.addColorStop(0.45, '#3f5866'); gr.addColorStop(1, '#1d2a31');
      g.fillStyle = gr; g.fillRect(wx + 6, wy + 6, ww - 12, wh - 12);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(wx + 10, wy + wh - 20); g.lineTo(wx + ww * 0.45, wy + 8); g.lineTo(wx + ww * 0.6, wy + 8); g.lineTo(wx + 22, wy + wh - 8); g.fill();
      g.fillStyle = kind === 'shop' ? '#2b3134' : 'rgba(250,248,240,.92)';
      if (kind === 'shop') { g.fillRect(wx + ww / 2 - 3, wy, 6, wh); g.fillStyle = '#1e2a20'; g.fillRect(x0 + 10, y0 + 8, BW - 20, 24); g.fillStyle = 'rgba(212,240,122,.85)'; g.fillRect(x0 + 40, y0 + 16, 70 + R() * 80, 8); }
      else { g.fillRect(wx + ww / 2 - 3, wy, 6, wh); g.fillRect(wx, wy + wh * 0.36, ww, 5); g.fillStyle = 'rgba(210,210,205,.95)'; g.fillRect(wx - 8, wy + wh, ww + 16, 9); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(wx - 8, wy + wh + 9, ww + 16, 5); }
    }
    if (!up && !lit) { g.fillStyle = 'rgba(60,58,54,.92)'; g.fillRect(0, FH - 40, c.width, 40); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, FH - 42, c.width, 3); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    return t;
  }
  function roofTex() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#4b504d'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.05) + ')'; g.fillRect(Math.random() * 256, Math.random() * 256, 4, 4); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.12, 0.12); return t;
  }
  const HUS = {
    id: 'hus3d', type: 'custom', renderingMode: '3d', mats: [],
    onAdd(m, gl) {
      this.cam = new THREE.Camera(); this.scene = new THREE.Scene(); this.group = new THREE.Group(); this.scene.add(this.group);
      this.amb = new THREE.AmbientLight(0xffffff, 0.42); this.scene.add(this.amb);
      this.hemi = new THREE.HemisphereLight(0xdfeaff, 0x4a5a3a, 0.38); this.hemi.position.set(0, 0, 1); this.scene.add(this.hemi);
      this.sun = new THREE.DirectionalLight(0xfff0d8, 0.78); this.sun.position.set(-60, 90, 140); this.scene.add(this.sun);
      this.renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true });
      this.renderer.autoClear = false;
    },
    render(gl, a) {
      if (!this.origin || !this.group.visible) return;
      const mm = a && a.defaultProjectionData ? a.defaultProjectionData.mainMatrix : a;
      const L = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.s, this.s, this.s));
      this.cam.projectionMatrix = new THREE.Matrix4().fromArray(mm).multiply(L);
      if (this.rise < 1) { this.rise = Math.min(1, this.rise + 0.03); map.triggerRepaint(); }
      this.group.scale.z = Math.max(0.001, (1 - Math.pow(1 - this.rise, 3)) * (this.fade ?? 1));
      this.renderer.resetState(); this.renderer.render(this.scene, this.cam);
    }
  };
  function hull(P) {
    const p = P.slice().sort((a, b) => a.x - b.x || a.y - b.y), cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lo = [], hi = [];
    p.forEach((q) => { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
    p.slice().reverse().forEach((q) => { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); });
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  }
  function buildHouse(p) {
    if (!window.THREE || !HUS.group) return;
    const g = HUS.group;
    while (g.children.length) { const c = g.children.pop(); c.geometry.dispose(); [].concat(c.material).forEach((m) => { if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); }); }
    const o = maplibregl.MercatorCoordinate.fromLngLat(p.ll, 0), s = o.meterInMercatorCoordinateUnits();
    HUS.origin = o; HUS.s = s;
    let pts = p.fp.slice(0, -1).map((ll) => { const c = maplibregl.MercatorCoordinate.fromLngLat(ll, 0); return new THREE.Vector2((c.x - o.x) / s, (c.y - o.y) / s); });
    const sa = pts.reduce((n, q, i) => { const r = pts[(i + 1) % pts.length]; return n + q.x * r.y - r.x * q.y; }, 0);
    if (sa < 0) pts = pts.reverse();
    const H0 = 3.6, FL = 3, h = H0 + (p.floors - 1) * FL, PAR = 0.9;
    const col = p.facade || '#d8ccb4', seed = hs(p.id), shop = p.apts.some((x) => x.kind === 'lokal');
    const mk = (kind, n) => { const m = new THREE.MeshLambertMaterial({ map: wallTex(col, kind, false, seed + n), emissiveMap: wallTex(col, kind, true, seed + n), emissive: 0xffffff, emissiveIntensity: S.night ? 0.95 : 0, side: THREE.DoubleSide }); HUS.mats.push(m); return m; };
    HUS.mats = [];
    const mGround = mk(shop ? 'shop' : 'ground', 1), mUpper = mk('upper', 2);
    const mPlain = new THREE.MeshLambertMaterial({ color: new THREE.Color(col).multiplyScalar(0.92), side: THREE.DoubleSide });
    const mTrim = new THREE.MeshLambertMaterial({ color: 0xe9e6dc, side: THREE.DoubleSide });
    const pos = [], uv = [], groups = [[], [], []];
    const quad = (a, b, z0, z1, u0, u1, v0, v1, gi) => {
      const st = pos.length / 3;
      pos.push(a.x, a.y, z0, b.x, b.y, z0, b.x, b.y, z1, a.x, a.y, z0, b.x, b.y, z1, a.x, a.y, z1);
      uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
      groups[gi].push(st);
    };
    const edges = pts.map((a, i) => { const b = pts[(i + 1) % pts.length], d = b.clone().sub(a), L = d.length(); return { a, b, L, d: d.clone().divideScalar(L || 1), n: new THREE.Vector2(d.y, -d.x).divideScalar(L || 1) }; });
    edges.forEach((e) => {
      const off = (e.L % 3.2) / 2, u0 = -off / 12.8, u1 = (e.L - off) / 12.8;
      if (e.L < 2.6) { quad(e.a, e.b, 0, h, 0, 1, 0, 1, 2); return; }
      quad(e.a, e.b, 0, H0, u0, u1, 0, 1, 0);
      if (p.floors > 1) quad(e.a, e.b, H0, h, u0, u1, 0, (p.floors - 1) / 3, 1);
    });
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    let idx = 0; [0, 1, 2].forEach((gi) => { const n = groups[gi].length * 6; if (n) wg.addGroup(idx, n, gi); idx += n; });
    // sortera om positionerna efter grupp
    const P2 = [], U2 = [];
    [0, 1, 2].forEach((gi) => groups[gi].forEach((st) => { for (let k = 0; k < 6; k++) { P2.push(pos[(st + k) * 3], pos[(st + k) * 3 + 1], pos[(st + k) * 3 + 2]); U2.push(uv[(st + k) * 2], uv[(st + k) * 2 + 1]); } }));
    wg.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2));
    wg.computeVertexNormals();
    g.add(new THREE.Mesh(wg, [mGround, mUpper, mPlain]));
    // tak med takfot och teknikutrymmen
    const rt = new THREE.ShapeGeometry(new THREE.Shape(pts)); rt.translate(0, 0, h);
    g.add(new THREE.Mesh(rt, new THREE.MeshLambertMaterial({ map: roofTex(), side: THREE.DoubleSide })));
    const box = (w, d, hh, x, y, z, rot, mat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, d, hh), mat); b.position.set(x, y, z); b.rotation.z = rot; g.add(b); return b; };
    edges.forEach((e) => { const m = e.a.clone().add(e.b).multiplyScalar(0.5).sub(e.n.clone().multiplyScalar(0.15)); box(e.L + 0.3, 0.42, PAR, m.x, m.y, h + PAR / 2, Math.atan2(e.d.y, e.d.x), mTrim); });
    const cen = pts.reduce((v, q) => v.add(q), new THREE.Vector2()).divideScalar(pts.length);
    const longE = edges.reduce((x, y) => (y.L > x.L ? y : x));
    const rot = Math.atan2(longE.d.y, longE.d.x);
    const mTech = new THREE.MeshLambertMaterial({ color: 0x8b908c });
    box(4.2, 3.2, 2.4, cen.x, cen.y, h + 1.2, rot, mTech);
    box(1.6, 1.2, 1.1, cen.x + longE.d.x * 6, cen.y + longE.d.y * 6, h + 0.55, rot, mTech);
    box(1.2, 1.2, 0.9, cen.x - longE.d.x * 6, cen.y - longE.d.y * 6, h + 0.45, rot, mTech);
    // entré
    const mid = longE.a.clone().add(longE.b).multiplyScalar(0.5);
    const mDark = new THREE.MeshLambertMaterial({ color: 0x2c3530 });
    box(2.0, 0.3, 2.5, mid.x + longE.n.x * 0.12, mid.y + longE.n.y * 0.12, 1.25, rot, mDark);
    box(3.2, 1.5, 0.18, mid.x + longE.n.x * 0.75, mid.y + longE.n.y * 0.75, 3.0, rot, mTrim);
    // balkonger på långsidorna
    if (p.floors > 1) {
      const mSlab = new THREE.MeshLambertMaterial({ color: 0xd9d6cc }), mGlass = new THREE.MeshLambertMaterial({ color: 0xbfd8e6, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
      edges.filter((e) => e === longE || (e.L > 12 && e.n.dot(longE.n) < -0.9)).forEach((e) => {
        const off = (e.L % 3.2) / 2, er = Math.atan2(e.d.y, e.d.x);
        for (let j = 1; -off + 3.2 * (j + 0.5) < e.L - 1.8; j += 2) {
          const t = -off + 3.2 * (j + 0.5);
          if (e === longE && Math.abs(t - e.L / 2) < 2.2) continue;
          const q = e.a.clone().add(e.d.clone().multiplyScalar(t));
          for (let k = 1; k < p.floors; k++) {
            const z = H0 + (k - 1) * FL;
            box(2.7, 1.35, 0.18, q.x + e.n.x * 0.68, q.y + e.n.y * 0.68, z + 0.09, er, mSlab);
            box(2.7, 0.05, 1.0, q.x + e.n.x * 1.33, q.y + e.n.y * 1.33, z + 0.7, er, mGlass);
          }
        }
      });
    }
    // skugga på marken
    const sh = hull(pts.concat(pts.map((q) => new THREE.Vector2(q.x + h * 0.55, q.y - h * 0.4))));
    const sg = new THREE.ShapeGeometry(new THREE.Shape(sh)); sg.translate(0, 0, 0.05);
    const shm = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false })); shm.renderOrder = -1; g.add(shm); HUS.shadow = shm;
    g.visible = true; HUS.rise = 0; HUS.fade = 1; g.scale.z = 0.001;
    setNight(!!S.night, true);
    map.triggerRepaint();
  }
  function setNight(on, quiet) {
    S.night = on;
    if (HUS.amb) { HUS.amb.intensity = on ? 0.16 : 0.42; HUS.hemi.intensity = on ? 0.14 : 0.38; HUS.sun.intensity = on ? 0.12 : 0.78; HUS.sun.color.set(on ? 0x8fa6d8 : 0xfff0d8); }
    HUS.mats.forEach((m) => { m.emissiveIntensity = on ? 0.95 : 0; });
    if (HUS.shadow) HUS.shadow.visible = !on;
    (map.getStyle().layers || []).filter((l) => l.type === 'raster').forEach((l) => { map.setPaintProperty(l.id, 'raster-brightness-max', on ? 0.38 : 1); map.setPaintProperty(l.id, 'raster-saturation', on ? -0.35 : 0); });
    const b = $('fNight'); if (b) { b.textContent = on ? 'Dagsljus' : 'Kväll'; b.setAttribute('aria-pressed', on); }
    if (!quiet) map.triggerRepaint();
  }
  function facingBearing(p) {
    const k = 111320 * Math.cos(p.ll[1] * Math.PI / 180);
    let best = 0, az = 0;
    for (let i = 0; i < p.fp.length - 1; i++) {
      const dx = (p.fp[i + 1][0] - p.fp[i][0]) * k, dy = (p.fp[i + 1][1] - p.fp[i][1]) * 110540, l = Math.hypot(dx, dy);
      if (l > best) { best = l; az = Math.atan2(dx, dy) * 180 / Math.PI; }
    }
    let b = az + 90; if (Math.cos(b * Math.PI / 180) < 0) b = az - 90;
    return ((b + 540) % 360) - 180;
  }
  function enterFacade(p) {
    S.facade = p.id;
    map.setMaxPitch(75); map.dragRotate.enable(); map.touchZoomRotate.enableRotation(); map.scrollZoom.disable();
    buildHouse(p);
    S.fz = p.floors > 5 ? 17.9 : 18.4; S.fb = facingBearing(p);
    $('fctl').style.display = 'flex';
    S.flying = true;
    map.flyTo({ center: p.ll, zoom: S.fz, pitch: 64, bearing: S.fb, padding: { left: innerWidth > 1000 ? 120 : 0, right: innerWidth > 1000 ? 560 : 0, bottom: innerWidth > 1180 ? 280 : 40, top: 60 }, duration: 1800 });
    renderMarkers();
  }
  function exitFacade(flat) {
    if (!S.facade) return;
    S.facade = null;
    if (S.night) setNight(false);
    $('fctl').style.display = 'none';
    if (HUS.group) HUS.group.visible = false;
    map.dragRotate.disable(); map.touchZoomRotate.disableRotation(); map.scrollZoom.enable();
    if (flat) { map.once('moveend', () => { if (!S.facade) { map.setPitch(0); map.setBearing(0); map.setMaxPitch(0); } }); }
    else { S.flying = true; map.easeTo({ pitch: 0, bearing: 0, duration: 900 }); map.once('moveend', () => { if (!S.facade) map.setMaxPitch(0); }); }
    renderMarkers(); renderMap();
  }
  map.on('moveend', () => { if (S.flying) S.flying = false; });
  map.on('rotateend', () => { if (S.facade && !S.flying) S.fb = map.getBearing(); });
  // Mjuk övergång: i fasadvyn styr vi scrollen själva så att zoom, lutning och vridning ändras i samma rörelse
  map.getCanvasContainer().addEventListener('wheel', (e) => {
    if (!S.facade) return;
    e.preventDefault();
    if (S.flying) return;
    const lo = 16.0, nz = Math.max(13.6, Math.min(19, map.getZoom() - e.deltaY * (e.deltaMode ? 0.12 : 0.006)));
    const f = Math.max(0, Math.min(1, (nz - lo) / (S.fz - 0.4 - lo)));
    if (HUS.group) HUS.fade = f;
    map.easeTo({ zoom: nz, pitch: 64 * f, bearing: S.fb * f, duration: 220, easing: (t) => 1 - (1 - t) * (1 - t) });
    if (f <= 0.01) exitFacade(true);
  }, { passive: false });

  function selectProp(id) {
    S.sel = id;
    enterFacade(propById(id));
    renderMap();
  }

  /* ---------- Kartvy ---------- */
  function renderMap() {
    const all = stats(APTS);
    const DAY = 86400000;
    const openT = APTS.flatMap((a) => a.tickets.filter((t) => t.open));
    const avgAge = openT.length ? Math.round(openT.reduce((n, t) => n + (TODAY - new Date(t.date)) / DAY, 0) / openT.length) : 0;
    const vac = APTS.filter((a) => a.base === 'Vakant').length;
    const ic = (p) => '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
    const gauge = (v, max) => {
      const f = Math.min(1, v / max), ang = Math.PI * (1 - f), x = 60 + 46 * Math.cos(ang), y = 58 - 46 * Math.sin(ang);
      let ticks = '';
      for (let i = 0; i <= 30; i++) { const t = Math.PI * (1 - i / 30); ticks += '<line x1="' + (60 + 50 * Math.cos(t)).toFixed(1) + '" y1="' + (58 - 50 * Math.sin(t)).toFixed(1) + '" x2="' + (60 + (i % 5 ? 46 : 43) * Math.cos(t)).toFixed(1) + '" y2="' + (58 - (i % 5 ? 46 : 43) * Math.sin(t)).toFixed(1) + '" stroke="rgba(242,245,236,' + (i / 30 <= f ? '.9' : '.25') + ')" stroke-width="1.4"/>'; }
      return '<svg viewBox="0 0 120 66" style="width:100%;max-width:150px;margin:6px auto 0;display:block" aria-hidden="true">' + ticks + '<path d="M 20 58 A 40 40 0 0 1 100 58" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="8"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.5" fill="#D4F07A"/><text x="60" y="54" text-anchor="middle" fill="#F2F5EC" font-size="20" font-family="Inter">' + v + '</text><text x="60" y="64" text-anchor="middle" fill="rgba(235,242,228,.7)" font-size="6" letter-spacing=".5">DAGAR I SNITT</text></svg>';
    };
    $('kpis').innerHTML =
      '<div class="kpi t"><div class="kh">Lägenheter och lokaler' + ic('<path d="M4 21V9l8-5 8 5v12"/><path d="M10 21v-6h4v6"/>') + '</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><b>' + all.n + '</b>' + chip(PROPS.length + ' fastigheter', 'background:rgba(212,240,122,.18);color:#E6F5B3') + '</div><div class="mut" style="font-size:12px;margin-top:auto">' + vac + ' vakanta just nu</div></div>' +
      '<div class="kpi t hv" role="button" tabindex="0" data-gofa="1" style="cursor:pointer"><div class="kh">Öppna felanmälningar' + ic('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>') + '</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><b>' + all.open + '</b>' + chip('Att hantera', 'background:var(--warn);color:var(--warnInk)') + '</div><div style="margin-top:auto;display:flex;align-items:center;gap:6px;font-size:10px"><span class="chip" style="padding:1px 6px;font-size:10px;background:#F2F5EC;color:#1B2612">Mål 15</span><span style="flex:1;border-top:1px dashed rgba(242,245,236,.4)"></span></div></div>' +
      '<div class="kpi t"><div class="kh">Uthyrningsgrad' + ic('<path d="M6 20V11M12 20V5M18 20v-6"/>') + '</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><b>' + pct(all.occ) + '</b></div>' + chip('Hyra ' + Math.round(all.rent / 1000) + ' tkr/mån', 'background:rgba(212,240,122,.18);color:#E6F5B3;align-self:flex-start;margin-top:4px') + '<span class="dots"></span></div>' +
      '<div class="kpi t"><div class="kh">Ålder öppna ärenden' + ic('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>') + '</div>' + gauge(avgAge, 30) + '</div>';
    // Vald fastighet (eller den med flest öppna ärenden)
    const focus = S.sel ? propById(S.sel) : PROPS.slice().sort((x, y) => stats(y.apts).open - stats(x.apts).open)[0];
    const fs = stats(focus.apts);
    $('pcard').innerHTML = '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div><div class="mut" style="font-size:11px">' + (S.sel ? 'Vald fastighet' : 'Flest öppna ärenden') + ' · ' + esc(focus.area) + '</div><div style="font-size:18px;font-weight:600">' + esc(focus.name) + '</div><div class="mut" style="font-size:12px">' + esc(focus.addr) + ' · ' + focus.floors + ' vån · ' + fs.n + ' lgh</div></div>' +
      '<div style="display:flex;align-items:center;gap:8px"><span class="av" style="width:32px;height:32px;font-size:11px">KJ</span><span style="font-size:11px" class="mut">Förvaltare<br><b style="color:var(--ink);font-weight:600">Kent J.</b></span>' + (S.sel ? '<button class="ib" id="pcX" aria-label="Avmarkera" style="width:32px;height:32px">' + X + '</button>' : '') + '</div></div>' +
      (S.facade ? '<div class="chip" style="margin-top:10px;background:rgba(212,240,122,.18);color:#E6F5B3">Fasadvy · dra för att vrida, zooma ut för kartvy</div>' : '') + '<div style="display:flex;justify-content:space-between;font-size:12px;margin-top:12px" class="mut"><span>Uthyrt ' + fs.rented + ' av ' + fs.n + '</span><span>' + pct(fs.occ) + '</span></div><div style="height:8px;border-radius:6px;background:rgba(255,255,255,.1);margin-top:6px;overflow:hidden"><div style="height:100%;width:' + fs.occ.toFixed(1) + '%;background:var(--lime)"></div></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn pri" style="flex:1;height:40px" data-open="' + focus.id + '">Öppna planritning</button><button class="btn" style="height:40px" data-p="' + focus.id + '">Visa på kartan</button></div>';
    // Senaste händelser
    const ev = APTS.flatMap((a) => a.tickets.map((t) => ({ t, a }))).sort((x, y) => y.t.date.localeCompare(x.t.date)).slice(0, 3);
    $('events').innerHTML = ev.map(({ t, a }) => '<button class="prow hv" data-a="' + a.id + '" data-tab="arenden" style="padding:4px;min-height:44px"><span class="av" style="width:36px;height:36px;font-size:11px;' + (t.open ? 'background:var(--warn);color:var(--warnInk)' : '') + '">' + esc(t.cat.slice(0, 2).toUpperCase()) + '</span><span style="flex:1"><span style="display:block;font-size:13px;font-weight:600">' + (t.open ? 'Ny felanmälan' : 'Ärende åtgärdat') + ' · ' + esc(a.prop.name) + '</span><span class="mut" style="display:block;font-size:12px">' + (a.kind === 'lokal' ? 'Lokal ' : 'Lgh ') + a.nr + ', ' + esc(t.text.toLowerCase()) + '</span></span><span class="mut" style="font-size:11px;white-space:nowrap">' + t.date.slice(5) + '</span></button>').join('');
    // Hyresintäkter per område (halvcirkel)
    const byArea = {}; APTS.forEach((a) => { if (a.tenant) byArea[a.prop.town] = (byArea[a.prop.town] || 0) + a.rent; });
    let parts = Object.entries(byArea).sort((x, y) => y[1] - x[1]);
    if (parts.length > 4) parts = [...parts.slice(0, 2), ['Övriga', parts.slice(2).reduce((n, p) => n + p[1], 0)]];
    const tot = parts.reduce((n, p) => n + p[1], 0), L = Math.PI * 70, cols = ['#D4F07A', '#6FBF73', '#E8EDE4'];
    let off = 0;
    const arcs = parts.map(([, v], i) => { const len = v / tot * L; const s2 = '<path d="M16 86A70 70 0 0 1 156 86" fill="none" stroke="' + cols[i] + '" stroke-width="30" stroke-dasharray="0 ' + off.toFixed(1) + ' ' + Math.max(0, len - 2).toFixed(1) + ' 999"/>'; off += len; return s2; }).join('');
    $('donut').innerHTML = '<svg viewBox="0 0 172 92" style="width:190px;flex:none" role="img" aria-label="Hyresintäkter per ort">' + arcs + '</svg><div style="flex:1;display:flex;flex-direction:column;gap:7px;font-size:13px">' + parts.map(([n, v], i) => '<div style="display:flex;justify-content:space-between;gap:8px"><span style="display:flex;align-items:center;gap:6px"><i style="width:8px;height:8px;border-radius:50%;background:' + cols[i] + '"></i>' + esc(n) + '</span><b>' + Math.round(v / tot * 100) + ' %</b></div>').join('') + '<div class="mut" style="font-size:12px">Totalt ' + kr(tot) + '/mån</div></div>';
    // Felanmälningar per månad
    const MS = ['Jan','Feb','Mar','Apr','Maj','Jun','Jul','Aug','Sep','Okt','Nov','Dec'];
    const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(TODAY.getFullYear(), TODAY.getMonth() - 11 + i, 1); return { k: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), m: MS[d.getMonth()], n: 0 }; });
    APTS.forEach((a) => a.tickets.forEach((t) => { const m = months.find((x) => x.k === t.date.slice(0, 7)); if (m) m.n++; }));
    const mx = Math.max(...months.map((m) => m.n), 1);
    $('bars').innerHTML = '<div style="display:flex;align-items:flex-end;gap:6px;height:120px;border-bottom:1px solid rgba(255,255,255,.12)">' + months.map((m, i) => '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%"><span class="mut" style="font-size:10px">' + m.n + '</span><span style="width:8px;border-radius:6px;height:' + Math.max(4, m.n / mx * 96) + 'px;background:' + (i === 11 ? 'var(--lime)' : 'rgba(242,245,236,.85)') + '"></span></div>').join('') + '</div><div style="display:flex;gap:6px;margin-top:6px">' + months.map((m) => '<span class="mut" style="flex:1;text-align:center;font-size:11px">' + m.m + '</span>').join('') + '</div>';
    $('areas').innerHTML = ['Alla', 'Ängelholm', 'Hjärnarp', 'Båstad'].map((a) => '<button class="' + (a === S.area ? 'on' : '') + '" data-area="' + a + '">' + a + '</button>').join('');
    renderMarkers();
  }

  /* ---------- Fastighetsvy ---------- */
  function planHTML(p, floor) {
    return '<div class="plan">' + p.apts.filter((a) => a.floor === floor).map((a) => {
      const s = a.slot, c = STAT[a.status], on = S.aptId === a.id;
      return '<button class="apt" data-a="' + a.id + '"' + (a.kind === 'lokal' ? ' data-lokal="1"' : '') + ' aria-label="' + a.unit + ' ' + a.nr + ', ' + a.status + '" style="left:' + s.x + '%;top:' + s.y + '%;width:' + s.w + '%;height:' + s.h + '%;background:' + c.fill + (on ? ';box-shadow:inset 0 0 0 4px var(--lime);z-index:2' : '') + '">' +
        '<span class="bad" style="' + (s.left ? 'right:0' : 'left:0') + '">Bad</span>' +
        '<span style="position:relative"><span style="display:block;font-size:22px;font-weight:600">' + a.nr + '</span><span class="sz mut" style="display:block;font-size:12px">' + esc(a.typ) + ' · ' + s.m2 + ' m²</span></span>' +
        '<span style="position:relative;align-self:' + (s.left ? 'flex-start' : 'flex-end') + '">' + chip(a.status, c.chip) + '</span></button>';
    }).join('') + gemPlanBtn(p) + '</div>';
  }

  function renderProp() {
    const p = propById(S.propId), s = stats(p.apts);
    const yr = String(TODAY.getFullYear());
    const cost = p.apts.reduce((n, a) => n + a.invoices.filter((i) => i.kind === 'lev' && i.date.startsWith(yr)).reduce((m, i) => m + i.amount, 0), 0);
    const income = p.apts.reduce((n, a) => n + a.invoices.filter((i) => i.kind === 'avi' && i.status === 'Betald' && i.date.slice(0, 4) >= yr).reduce((m, i) => m + i.amount, 0), 0);
    const open = p.apts.concat(Object.values(p.gem)).flatMap((a) => a.tickets.filter((t) => t.open).map((t) => ({ ...t, a })));
    const tabs = Array.from({ length: p.floors }, (_, i) => '<button data-f="' + (i + 1) + '" class="' + (S.floor === i + 1 ? 'on' : '') + '">Plan ' + (i + 1) + '</button>').join('') + '<button data-f="0" class="' + (S.floor === 0 ? 'on' : '') + '">Utvändigt</button>';
    const legend = Object.keys(STAT).map((k) => '<span style="display:flex;align-items:center;gap:6px"><i style="width:10px;height:10px;border-radius:50%;' + STAT[k].chip.split(';')[0] + '"></i>' + k + '</span>').join('');
    const maint = [
      ['Takbyte', Math.max(p.year + 30, 2012) + (p.year % 6), 'Utfört'], ['Fönsterbyte', Math.max(p.year + 25, 2010) + (p.year % 8), 'Utfört'],
      ['OVK-besiktning', TODAY.getFullYear() - 1, 'Utfört'], ['Stambyte', TODAY.getFullYear() + 1 + (p.year % 5), 'Planerat'], ['Fasadrenovering', TODAY.getFullYear() + 2 + (p.year % 6), 'Planerat']];
    $('vProp').innerHTML =
      '<div class="head g"><div><button class="btn" data-go="karta" style="height:36px;margin-bottom:8px">← Karta</button><h1 style="font-size:30px">' + esc(p.name) + '</h1><div class="mut">' + esc(p.addr) + ', ' + esc(p.town) + ' · ' + esc(p.area) + '</div></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px">' + ['Byggår <b>' + p.year + '</b>', '<b>' + p.floors + '</b> våningsplan', '<b>' + s.n + '</b> lägenheter', 'Uthyrt <b>' + pct(s.occ) + '</b>'].map((x) => '<span class="t chip" style="padding:8px 12px;font-weight:500">' + x + '</span>').join('') + chip('Energiklass ' + p.energy, 'background:var(--lime);color:var(--limeInk);padding:8px 12px') + '</div></div>' +
      '<div class="body"><section class="g" style="flex:3 1 520px;padding:20px;display:flex;flex-direction:column;gap:14px"><div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px"><div class="tabs" role="tablist" aria-label="Våningsplan">' + tabs + '</div><div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12px">' + legend + '</div></div>' +
      (S.floor === 0 ? exteriorHTML(p) + gemCards(p) : planHTML(p, S.floor)) + '<div class="mut" style="display:flex;justify-content:space-between;gap:10px;font-size:12px"><span>' + esc(p.name) + ' · ' + (S.floor === 0 ? 'Utvändigt' : 'Plan ' + S.floor) + '</span><span>' + (S.floor === 0 ? 'Klicka på tak, fasad eller gård för ärenden, underhåll och skötsel' : 'Klicka på en lägenhet för hyresgäst och 3D, eller på trapphuset för städning') + '</span></div></section>' +
      '<div style="flex:2 1 340px;display:flex;flex-direction:column;gap:14px">' +
      '<div class="g" style="padding:20px">' + heatCard(p) + '</div>' +
      '<div class="g" style="padding:20px">' + docsHTML('prop:' + p.id, 'Ritningar och handlingar') + '</div>' +
      '<div class="g" style="padding:20px"><h2 style="font-size:20px;margin-bottom:12px">Ekonomi ' + yr + '</h2><div class="kpis">' +
      [['Hyra per månad', kr(s.rent)], ['Inbetald hyra i år', kr(income)], ['Leverantörsfakturor i år', kr(cost)], ['Förfallna avier', s.late]].map(([l, v]) => '<div class="kpi t"><div class="mut" style="font-size:12px">' + l + '</div><b style="font-size:20px">' + v + '</b></div>').join('') + '</div></div>' +
      '<div class="g" style="padding:20px"><h2 style="font-size:20px;margin-bottom:10px">Öppna felanmälningar (' + open.length + ')</h2>' + (open.length ? open.map((t) => '<button class="prow hv" data-tk="' + t.a.id + '|' + t.id + '"><span style="flex:1"><span style="display:block;font-weight:600;font-size:14px">' + esc(t.text) + '</span><span class="mut" style="display:block;font-size:12px">' + (t.a.kind === 'gem' ? t.a.unit : (t.a.kind === 'lokal' ? 'Lokal ' : 'Lgh ') + t.a.nr) + ' · ' + t.id + ' · ' + t.date + '</span></span>' + chip(t.status, TKS[t.status]) + '</button>').join('') : '<p class="mut" style="margin:0">Inga öppna ärenden.</p>') + '</div>' +
      '<div class="g" style="padding:20px">' + kravCard(p) + '</div>' +
      '<div class="g" style="padding:20px"><h2 style="font-size:20px;margin-bottom:10px">Underhållsplan</h2>' + uhFor(p).map((x) => '<button class="li t hv" data-uh="' + x.i + '" style="margin-bottom:6px;width:100%;text-align:left"><span>' + esc(x.d.n) + '<span class="mut" style="display:block;font-size:12px">' + tkr(uCost(x)) + '</span></span><span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end"><b>' + x.year + '</b>' + (x.late ? chip('Eftersatt', C_BAD) : '') + chip(x.st, UST[x.st]) + '</span></button>').join('') + '<button class="btn" data-go="underhall" style="height:38px;margin-top:6px">Hela underhållsplanen</button></div>' +
      '</div></div>';
  }

  /* ---------- Ekonomivy: alla fakturor i beståndet ---------- */
  function renderEko() {
    const rows = APTS.flatMap((a) => a.invoices.filter((i) => i.status === 'Förfallen' || i.status === 'Att attestera').map((i) => ({ i, a })));
    const yr = String(TODAY.getFullYear());
    const lev = APTS.reduce((n, a) => n + a.invoices.filter((i) => i.kind === 'lev' && i.date.startsWith(yr)).reduce((m, i) => m + i.amount, 0), 0);
    $('vProp').innerHTML = '<div class="head g"><div><button class="btn" data-go="karta" style="height:36px;margin-bottom:8px">← Karta</button><h1 style="font-size:30px">Fakturor att hantera</h1><div class="mut">Förfallna hyresavier och leverantörsfakturor som väntar på attest, med koppling till lägenhet</div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' + chip(rows.filter((r) => r.i.kind === 'avi').length + ' förfallna avier', 'background:var(--warn);color:var(--warnInk);padding:8px 12px') + chip(rows.filter((r) => r.i.kind === 'lev').length + ' att attestera', 'background:var(--lila);color:var(--lilaInk);padding:8px 12px') + '<span class="t chip" style="padding:8px 12px;font-weight:500">Leverantörsfakturor i år <b>' + kr(lev) + '</b></span></div></div>' +
      '<div class="g" style="padding:8px 8px">' + rows.map(({ i, a }) => '<button class="prow hv" data-a="' + a.id + '" data-tab="fakturor"><span class="ib" style="width:36px;height:36px">' + ICON_HOUSE + '</span><span style="flex:1"><span style="display:block;font-weight:600;font-size:14px">' + esc(i.title) + ' · ' + i.no + '</span><span class="mut" style="display:block;font-size:12px">' + esc(a.prop.name) + ', ' + a.short + (a.tenant ? ' · ' + esc(a.tenant.name) : '') + (i.link ? ' · ' + esc(i.link) : '') + '</span></span><span class="num" style="font-weight:600">' + kr(i.amount) + '</span>' + chip(i.status, INV[i.status]) + '</button>').join('') + '</div>';
  }

  /* ---------- Lägenhetslåda ---------- */
  function miniPlan(a) {
    const L = LAYOUTS[a.lay], k = 300 / L.w;
    return '<svg viewBox="-4 -4 ' + (L.w * k + 8) + ' ' + (L.d * k + 8) + '" style="width:100%;height:auto" role="img" aria-label="Planlösning lägenhet ' + a.nr + '">' +
      L.rooms.map((r) => '<rect x="' + r.x * k + '" y="' + r.y * k + '" width="' + r.w * k + '" height="' + r.d * k + '" fill="rgba(212,240,122,.08)" stroke="' + (r.part ? 'none' : 'rgba(242,245,236,.85)') + '" stroke-width="2"/><text x="' + (r.x + r.w / 2) * k + '" y="' + (r.y + r.d / 2) * k + '" fill="#F2F5EC" font-size="11" text-anchor="middle" dominant-baseline="middle">' + (r.part ? '' : r.n + ' ' + (r.a || r.w * r.d).toFixed(1).replace('.', ',')) + '</text>').join('') +
      '<rect x="0" y="0" width="' + L.w * k + '" height="' + L.d * k + '" fill="none" stroke="#F2F5EC" stroke-width="4"/></svg>';
  }

  function renderDrawer() {
    const d = $('drawer');
    const a = aptById(S.aptId);
    document.body.classList.toggle('dr', !!a);
    if (!a) { d.classList.remove('open'); return; }
    d.classList.add('open');
    const T = a.tenant, c = STAT[a.status];
    const tabs = [['oversikt', 'Översikt'], ['hyresgast', 'Hyresgäst'], ['fakturor', 'Fakturor'], ['arenden', 'Ärenden'], ['dokument', 'Dokument']].map(([k, l]) => '<button data-tab="' + k + '" class="' + (S.tab === k ? 'on' : '') + '">' + l + '</button>').join('');
    let body = '';
    if (S.tab === 'oversikt') {
      body = '<button class="btn pri" id="b3d" style="height:52px;font-size:15px"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 3 8l9 5 9-5-9-5z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/></svg>Visa planritning i 3D</button>' +
        '<div class="t" style="padding:14px">' + miniPlan(a) + '</div>' +
        '<div class="kpis">' + [['Månadshyra', kr(a.rent)], ['Storlek', esc(a.typ) + ' · ' + a.m2 + ' m²'], ['Hyresgäst', T ? esc(T.name) : 'Vakant'], ['Öppna ärenden', a.tickets.filter((t) => t.open).length], ['Inomhustemp nu', deg(Math.round((heatNow(a.prop).inne + ((a.nr.charCodeAt(3) % 7) - 3) * 0.2) * 10) / 10)], ['Värme i år (andel)', Math.round(heatNow(a.prop).yearKwh * a.m2 / 1000 * 10) / 10 + ' MWh']].map(([l, v]) => '<div class="kpi t"><div class="mut" style="font-size:12px">' + l + '</div><b style="font-size:17px">' + v + '</b></div>').join('') + '</div>' +
        '<div><h3 style="font-size:15px;margin-bottom:8px">Senaste underhåll</h3>' + a.maint.map((m) => '<div class="li t" style="margin-bottom:6px;font-size:14px"><span>' + esc(m.text) + '</span><b class="num">' + m.date.slice(0, 7) + '</b></div>').join('') + '</div>';
    } else if (S.tab === 'hyresgast') {
      body = T ? '<div class="t" style="padding:16px;display:flex;gap:14px;align-items:center"><span class="av" style="width:52px;height:52px;font-size:17px">' + T.initials + '</span><div><div style="font-size:19px;font-weight:600">' + esc(T.name) + '</div><div class="mut" style="font-size:13px">Hyresgäst sedan ' + T.since + ' · ' + T.persons + ' ' + (T.persons > 1 ? 'personer' : 'person') + ' i hushållet</div></div></div>' +
        [['Telefon', T.phone, 'tel:' + T.phone.replace(/\s|-/g, '')], ['E-post', T.email, 'mailto:' + T.email], ['Kontrakt', T.contract, null], ['Avflyttning', T.leaving || 'Ingen uppsägning', null]].concat(T.company ? [['Villkor', T.terms, null]] : []).map(([l, v, href]) =>
          '<div class="li t"><span><span class="mut" style="display:block;font-size:12px">' + l + '</span><span style="font-size:15px;font-weight:600">' + esc(v) + '</span></span>' + (href ? '<span style="display:flex;gap:6px"><a class="btn" style="height:38px;padding:0 14px;text-decoration:none;color:inherit" href="' + esc(href) + '">' + (l === 'Telefon' ? 'Ring' : 'Mejla') + '</a><button class="btn" style="height:38px;padding:0 14px" data-copy="' + esc(v) + '">Kopiera</button></span>' : '') + '</div>').join('') +
        '<p class="mut" style="font-size:12px;margin:0">Kontaktuppgifterna är påhittade. Numren hör till serien som Post- och telestyrelsen reserverat för fiktiva nummer.</p>'
        : '<div class="t" style="padding:16px">Lägenheten är vakant och ledig för uthyrning från ' + iso(new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 1)) + '.</div>';
    } else if (S.tab === 'fakturor') {
      const yr = String(TODAY.getFullYear());
      const inn = a.invoices.filter((i) => i.kind === 'avi' && i.status === 'Betald' && i.date.startsWith(yr)).reduce((n, i) => n + i.amount, 0);
      const ut = a.invoices.filter((i) => i.kind === 'lev' && i.date.startsWith(yr)).reduce((n, i) => n + i.amount, 0);
      const group = (kind, title) => {
        const list = a.invoices.filter((i) => i.kind === kind);
        return '<div><h3 style="font-size:15px;margin-bottom:8px">' + title + ' (' + list.length + ')</h3><div class="t" style="overflow:hidden">' + (list.length ? list.map((i) =>
          '<div class="inv"><span><span style="display:block;font-weight:600;font-size:14px">' + esc(i.title) + '</span><span class="mut" style="display:block;font-size:12px">' + i.no + ' · ' + (kind === 'avi' ? 'förfaller ' : 'fakturadatum ') + i.date + (i.ocr ? ' · OCR ' + i.ocr : '') + '</span>' + (i.link ? '<span style="display:block;font-size:12px;color:var(--lime)">Kopplad till ' + esc(i.link) + '</span>' : '') + '</span><span style="text-align:right"><span class="num" style="display:block;font-weight:600">' + kr(i.amount) + '</span>' + chip(i.status, INV[i.status]) + '</span></div>').join('') : '<div class="inv mut">Inga fakturor</div>') + '</div></div>';
      };
      body = '<div class="kpis">' + [['Inbetald hyra ' + yr, kr(inn)], ['Kostnader ' + yr, kr(ut)], ['Netto ' + yr, kr(inn - ut)], ['Förfallna avier', a.invoices.filter((i) => i.status === 'Förfallen').length]].map(([l, v]) => '<div class="kpi t"><div class="mut" style="font-size:12px">' + l + '</div><b style="font-size:17px">' + v + '</b></div>').join('') + '</div>' +
        group('avi', 'Hyresavier') + group('lev', 'Leverantörsfakturor kopplade till lägenheten');
    } else if (S.tab === 'dokument') {
      body = docsHTML('apt:' + a.id, '');
    } else {
      body = '<button class="btn pri" id="bNew">Ny felanmälan</button>' + (a.tickets.length ? a.tickets.map((t) => '<button class="li t hv" data-tk="' + a.id + '|' + t.id + '" style="width:100%;text-align:left"><span><span style="display:block;font-weight:600;font-size:14px">' + esc(t.text) + '</span><span class="mut" style="display:block;font-size:12px">' + t.id + ' · ' + esc(t.cat) + ' · ' + t.date + (t.who ? ' · ' + esc(t.who) : '') + '</span></span><span style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">' + chip(t.status, TKS[t.status]) + slaText(t) + '</span></button>').join('') : '<div class="t" style="padding:14px" class="mut">Inga ärenden registrerade.</div>');
    }
    d.innerHTML = '<div class="g"><div style="padding:20px 20px 12px;display:flex;flex-direction:column;gap:12px"><div style="display:flex;justify-content:space-between;gap:12px"><div><div class="mut" style="font-size:12px">' + esc(a.prop.name) + ' · Plan ' + a.floor + '</div><h2 style="font-size:30px">' + a.unit + ' ' + a.nr + '</h2><div class="mut">' + (a.kind === 'lokal' ? esc(a.typ) + ', lokal i bottenvåningen' : a.rok + ' rum och kök') + ' · ' + a.m2 + ' m²</div></div><div style="display:flex;gap:8px;align-items:flex-start">' + chip(a.status, c.chip) + '<button class="ib" id="dX" aria-label="Stäng lägenhet">' + X + '</button></div></div><div class="tabs" role="tablist">' + tabs + '</div></div><div class="dbody">' + body + '</div></div>';
  }

  /* ---------- 3D ---------- */
  let R3 = null;
  function open3D(a) {
    $('m3d').classList.add('open');
    $('t3d').textContent = a.prop.name + ' · ' + a.unit + ' ' + a.nr + ' · ' + a.typ + ', ' + a.m2 + ' m²';
    if (!window.THREE) { $('t3d').textContent += ' (3D kunde inte laddas)'; return; }
    if (!R3) {
      const canvas = $('c3d');
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x18231a);
      const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
      const ctl = new THREE.OrbitControls(cam, canvas);
      ctl.enableDamping = true; ctl.maxPolarAngle = 1.45; ctl.minDistance = 4; ctl.maxDistance = 30;
      scene.add(new THREE.HemisphereLight(0xffffff, 0x2a3a28, 0.85));
      const sun = new THREE.DirectionalLight(0xfff4e0, 0.75); sun.position.set(6, 12, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 }); scene.add(sun);
      const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshLambertMaterial({ color: 0x223322 }));
      ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; ground.receiveShadow = true; scene.add(ground);
      const group = new THREE.Group(); scene.add(group);
      R3 = { renderer, scene, cam, ctl, group, labels: [], run: false };
      const fit = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
      R3.fit = fit; new ResizeObserver(fit).observe(canvas);
    }
    buildApt(a);
    R3.fit();
    view3('per');
    if (!R3.run) { R3.run = true; loop(); }
  }
  function view3(kind) {
    if (!R3) return;
    const L = R3.L, s = Math.max(L.w, L.d);
    if (kind === 'top') R3.cam.position.set(0, s * 1.9, 0.01); else R3.cam.position.set(s * 0.55, s * 1.25, s * 1.15);
    R3.ctl.target.set(0, 0, 0); R3.ctl.update();
  }
  function box(w, h, d, color, x, y, z, g) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  }
  const FLOOR = { butik: 0xBDB8AE, pentry: 0xE2DACB, wc: 0xB7C3C7, liv: 0xC9A47C, liv1: 0xC9A47C, sov: 0xB99470, sov2: 0xB99470, kok: 0xE2DACB, bad: 0xB7C3C7, hall: 0xBBA88E, for: 0x9F988A };
  function buildApt(a) {
    const g = R3.group;
    while (g.children.length) { const c = g.children.pop(); c.geometry.dispose(); c.material.dispose(); }
    const L = LAYOUTS[a.lay]; R3.L = L;
    const ox = -L.w / 2, oz = -L.d / 2, H = 2.5, DH = 2.1, WALL = 0xF1F1EA, OUT = 0xDCDCD2;
    const X = (x) => ox + x, Z = (y) => oz + y;
    // golv per rum
    L.rooms.forEach((r) => box(r.w, 0.06, r.d, FLOOR[r.t], X(r.x + r.w / 2), 0.03, Z(r.y + r.d / 2), g));
    // vägg längs ett segment, med valfri dörröppning (mitt + bredd)
    const seg = (x1, y1, x2, y2, t, color, door, dw) => {
      const horiz = Math.abs(y1 - y2) < 1e-6, len = horiz ? x2 - x1 : y2 - y1;
      const parts = door == null ? [[0, len]] : [[0, (door - (horiz ? x1 : y1)) - dw / 2], [(door - (horiz ? x1 : y1)) + dw / 2, len]];
      parts.forEach(([p0, p1]) => {
        if (p1 - p0 < 0.02) return;
        const c = (p0 + p1) / 2, l = p1 - p0;
        if (horiz) box(l, H, t, color, X(x1 + c), H / 2, Z(y1), g); else box(t, H, l, color, X(x1), H / 2, Z(y1 + c), g);
      });
      if (door != null) { // överstycke ovanför dörren
        const c = door - (horiz ? x1 : y1);
        if (horiz) box(dw, H - DH, t, color, X(x1 + c), DH + (H - DH) / 2, Z(y1), g); else box(t, H - DH, dw, color, X(x1), DH + (H - DH) / 2, Z(y1 + c), g);
      }
    };
    L.walls.forEach(([x1, y1, x2, y2, door]) => seg(x1, y1, x2, y2, 0.1, WALL, door, 0.9));
    // ytterväggar: fasader med fönster (y = 0 och y = d), gavel (x = 0) och lägenhetsskiljande vägg med entrédörr (x = w)
    const T = 0.25;
    const facade = (y, wins) => {
      const z = y === 0 ? Z(0) - T / 2 : Z(L.d) + T / 2;
      let pos = -T;
      const cuts = wins.slice().sort((p, q) => p[0] - q[0]);
      cuts.forEach(([w0, w1]) => {
        if (w0 > pos) box(w0 - pos, H, T, OUT, X((pos + w0) / 2), H / 2, z, g);
        const l = w1 - w0, cx = X((w0 + w1) / 2);
        box(l, 0.85, T, OUT, cx, 0.425, z, g); box(l, 0.35, T, OUT, cx, H - 0.175, z, g);
        const gm = new THREE.Mesh(new THREE.BoxGeometry(l, H - 1.2, 0.04), new THREE.MeshLambertMaterial({ color: 0x9fc3d6, transparent: true, opacity: 0.35 }));
        gm.position.set(cx, 0.85 + (H - 1.2) / 2, z); g.add(gm);
        for (let s = w0 + 0.9; s < w1 - 0.3; s += 1.2) box(0.07, H - 1.2, T, OUT, X(s), 0.85 + (H - 1.2) / 2, z, g);
        box(l, 0.04, T + 0.12, 0xBFBFB6, cx, 0.87, z, g);
        pos = w1;
      });
      if (pos < L.w + T) box(L.w + T - pos, H, T, OUT, X((pos + L.w + T) / 2), H / 2, z, g);
    };
    facade(0, L.win.t || []); facade(L.d, L.win.b || []);
    box(T, H, L.d, OUT, X(0) - T / 2, H / 2, Z(L.d / 2), g);
    seg(L.w + T / 2 - 0.0001, 0, L.w + T / 2 - 0.0001, L.d, T, OUT, L.entry, 1.0);
    box(0.06, 2.05, 1.0, 0x6f5640, X(L.w + T / 2) + 0.18, 1.03, Z(L.entry) - 0.25, g).rotation.y = 0.5;
    // möbler och etiketter
    const leg = [], seen = {};
    R3.labels = [];
    L.rooms.forEach((r) => {
      furnish(r, X(r.x + r.w / 2), Z(r.y + r.d / 2), g);
      if (r.part) return;
      const area = (r.a || r.w * r.d).toFixed(1).replace('.', ',');
      if (!seen[r.n]) { seen[r.n] = 1; leg.push('<span style="display:flex;align-items:center;gap:6px"><i style="width:10px;height:10px;border-radius:3px;background:#' + FLOOR[r.t].toString(16) + '"></i>' + r.n + ' ' + area + ' m²</span>'); }
      R3.labels.push({ el: null, v: new THREE.Vector3(X(r.x + r.w / 2), 0.25, Z(r.y + r.d / 2)), txt: r.n });
    });
    $('lbls').innerHTML = R3.labels.map((l, i) => '<span class="lbl" id="lb' + i + '">' + esc(l.txt) + '</span>').join('');
    R3.labels.forEach((l, i) => { l.el = $('lb' + i); });
    $('leg3d').innerHTML = leg.join('') + '<span class="mut">Totalt ' + a.m2 + ' m² · takhöjd 2,5 m · entré från trapphuset</span>';
  }
  function furnish(r, mx, mz, g) {
    if (r.part) return;
    const x0 = mx - r.w / 2, z0 = mz - r.d / 2, x1 = mx + r.w / 2, z1 = mz + r.d / 2, t = r.t;
    const wood = 0x7a5a3c, fab = 0x5E7A5A, white = 0xF4F4F0;
    if (t === 'liv') {
      const sl = Math.min(2.3, r.d - 1.4);
      box(0.9, 0.42, sl, fab, x0 + 0.55, 0.21, mz - 0.4, g); box(0.22, 0.42, sl, 0x54704F, x0 + 0.21, 0.55, mz - 0.4, g);
      box(0.6, 0.38, 1.1, wood, x0 + 1.75, 0.19, mz - 0.4, g);
      box(2.2, 0.01, 2.6, 0xd8cfc0, x0 + 1.6, 0.065, mz - 0.4, g);
      box(0.4, 0.5, 1.6, 0x3d3d3a, x1 - 0.3, 0.25, mz - 0.4, g);
      box(1.6, 0.74, 0.9, wood, mx + 0.4, 0.37, z1 - 0.7, g);
    } else if (t === 'liv1') {
      box(2.0, 0.45, 1.4, 0xE9E4DA, x0 + 1.15, 0.23, z0 + 0.95, g); box(0.08, 0.9, 1.4, 0x8a6a4a, x0 + 0.18, 0.45, z0 + 0.95, g);
      box(0.9, 0.42, 2.0, fab, x1 - 0.55, 0.21, mz, g);
      box(0.6, 0.38, 1.0, wood, x1 - 1.6, 0.19, mz, g);
    } else if (t === 'sov' || t === 'sov2') {
      const bw = r.w >= 3.2 ? 1.6 : 1.2, headAtBottom = r.win === 't';
      const bz = headAtBottom ? z1 - 1.1 : z0 + 1.1, hz = headAtBottom ? z1 - 0.12 : z0 + 0.12;
      box(bw, 0.45, 2.0, 0xE9E4DA, x0 + 0.25 + bw / 2 + 0.3, 0.23, bz, g); box(bw, 0.9, 0.08, 0x8a6a4a, x0 + 0.25 + bw / 2 + 0.3, 0.45, hz, g);
      box(0.6, 2.0, 1.0, 0xCFC8BA, x1 - 0.35, 1.0, headAtBottom ? z1 - 0.6 : z0 + 0.6, g);
    } else if (t === 'kok') {
      const len = r.d - 0.2;
      box(0.62, 0.9, len, 0xD7D2C5, x0 + 0.33, 0.45, mz, g); box(0.64, 0.04, len, 0x4a4a46, x0 + 0.33, 0.92, mz, g);
      box(0.62, 1.9, 0.62, 0xE8E8E8, x0 + 0.33, 0.95, z0 + 0.35, g);
      box(1.0, 0.74, 0.8, wood, mx + 0.45, 0.37, z1 - 0.85, g);
    } else if (t === 'bad') {
      box(0.9, 0.06, 0.9, 0x9DB6C2, x0 + 0.5, 0.09, z1 - 0.5, g);
      box(0.4, 0.42, 0.6, white, x1 - 0.3, 0.21, z0 + 0.5, g);
      box(0.55, 0.85, 0.42, white, x0 + 0.4, 0.42, z0 + 0.3, g);
      box(0.6, 0.85, 0.6, 0xE8E8E8, x1 - 0.35, 0.43, z1 - 0.4, g);
    } else if (t === 'butik') {
      box(2.4, 1.0, 0.7, 0x6f5640, x1 - 2.0, 0.5, z1 - 1.4, g); box(2.5, 0.04, 0.8, 0x3a3a36, x1 - 2.0, 1.02, z1 - 1.4, g);
      for (let i = 0; i < 3; i++) box(0.45, 1.8, 2.2, 0xD9D4C8, x0 + 0.4, 0.9, z0 + 1.0 + i * 0.01 + i * 0.0, g);
      box(0.45, 1.8, 1.6, 0xD9D4C8, x0 + 0.4, 0.9, z0 + 3.6, g);
      [[mx - 0.6, mz - 0.6], [mx + 0.9, mz - 0.6], [mx + 0.15, mz + 0.6]].forEach(([x, z]) => { box(0.8, 0.74, 0.8, 0x7a5a3c, x, 0.37, z, g); });
    } else if (t === 'pentry') {
      box(0.62, 0.9, r.d - 0.2, 0xD7D2C5, x0 + 0.33, 0.45, mz, g); box(1.0, 0.74, 0.8, wood, mx + 0.5, 0.37, mz, g);
    } else if (t === 'wc') {
      box(0.4, 0.42, 0.6, white, x1 - 0.3, 0.21, z1 - 0.5, g); box(0.5, 0.85, 0.4, white, x0 + 0.35, 0.42, z1 - 0.3, g);
    } else if (t === 'hall') {
      box(1.2, 2.0, 0.5, 0xCFC8BA, x0 + 0.7, 1.0, z0 + 0.3, g);
    } else if (t === 'for') {
      box(r.w - 0.3, 1.9, 0.45, 0x8F8676, mx, 0.95, z0 + 0.28, g); box(0.45, 1.9, r.d - 0.8, 0x8F8676, x1 - 0.28, 0.95, mz + 0.2, g);
    }
  }
  function loop() {
    if (!R3 || !$('m3d').classList.contains('open')) { if (R3) R3.run = false; return; }
    R3.ctl.update();
    R3.renderer.render(R3.scene, R3.cam);
    const c = $('c3d'), w = c.clientWidth, h = c.clientHeight;
    R3.labels.forEach((l) => { const p = l.v.clone().project(R3.cam); l.el.style.left = ((p.x + 1) / 2 * w) + 'px'; l.el.style.top = ((1 - p.y) / 2 * h) + 'px'; l.el.style.display = p.z < 1 ? '' : 'none'; });
    requestAnimationFrame(loop);
  }

  /* ---------- Routing ---------- */
  function setView() {
    const isMap = S.view === 'map';
    $('vMap').style.display = isMap ? '' : 'none';
    $('fctl').style.display = isMap && S.facade ? 'flex' : 'none';
    $('vProp').style.display = isMap ? 'none' : 'flex';
    $('dim').style.opacity = isMap ? '0' : '1';
    $('nMap').className = isMap ? 'on' : ''; $('nProp').className = S.view === 'prop' ? 'on' : ''; $('nInv').className = S.view === 'eko' ? 'on' : ''; $('nEn').className = S.view === 'energi' ? 'on' : ''; $('nFa').className = S.view === 'fa' ? 'on' : ''; $('nAvt').className = S.view === 'avtal' ? 'on' : ''; $('nKrav').className = S.view === 'krav' ? 'on' : ''; $('nUh').className = S.view === 'uh' ? 'on' : '';
    if (S.view === 'prop') renderProp(); else if (S.view === 'eko') renderEko(); else if (S.view === 'energi') renderEnergy(); else if (S.view === 'fa') renderTickets(); else if (S.view === 'avtal') renderAvtal(); else if (S.view === 'krav') renderKrav(); else if (S.view === 'uh') renderUH(); else renderMap();
    renderMarkers(); renderDrawer();
  }
  function route() {
    const h = location.hash.slice(1);
    if (h.startsWith('lgh-') && aptById(h.slice(4))) {
      const a = aptById(h.slice(4));
      if (!['eko', 'fa', 'avtal'].includes(S.view)) { S.view = 'prop'; S.propId = a.prop.id; S.floor = a.floor; }
      S.aptId = a.id; S.sel = a.prop.id;
    } else if (h.startsWith('fastighet-') && propById(h.slice(10))) {
      if (S.propId !== h.slice(10)) S.floor = 1;
      S.view = 'prop'; S.propId = h.slice(10); S.sel = S.propId; S.aptId = null;
    } else if (h === 'fakturor') { S.view = 'eko'; S.aptId = null; }
    else if (h === 'energi') { S.view = 'energi'; S.aptId = null; }
    else if (h === 'felanmalningar') { S.view = 'fa'; S.aptId = null; }
    else if (h === 'avtal') { S.view = 'avtal'; S.aptId = null; }
    else if (h === 'krav') { S.view = 'krav'; S.aptId = null; }
    else if (h === 'underhall') { S.view = 'uh'; S.aptId = null; }
    else { S.view = 'map'; S.aptId = null; }
    setView();
  }
  const go = (h) => { if (location.hash === '#' + h) route(); else location.hash = h; };
  addEventListener('hashchange', route);

  /* ---------- Händelser ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, a, [data-gofa], [data-gem], [data-tk]');
    if (!t) return;
    if (t.dataset.shclose) sheetClose();
    if (t.id === 'shX') { sheetClose(); return; }
    if (t.dataset.tkst) { tkSetStatus(SHEET.key, t.dataset.tkst); toast('Status: ' + t.dataset.tkst.toLowerCase()); sheetRender(); setView(); return; }
    if (t.dataset.tk) { sheetOpen('tk', t.dataset.tk); return; }
    if (t.id === 'tkCAdd') { const v = $('tkC').value.trim(); if (!v) { $('tkC').focus(); return; } tkGet(SHEET.key).t.log.push({ d: iso(TODAY), who: 'Kent Jörgensson', txt: v }); sheetRender(); return; }
    if (t.dataset.tkmsg) { const { t: tk, a: ob } = tkGet(SHEET.key); tk.log.push({ d: iso(TODAY), who: 'Kent Jörgensson', txt: 'Sms till hyresgästen: ärendet är ' + tk.status.toLowerCase() }); toast('Sms skickat till ' + ob.tenant.name + ' (demo)'); sheetRender(); return; }
    if (t.id === 'tkClose') { const { a: ob, t: tk } = tkGet(SHEET.key); const c = Math.round(+$('tkCost').value || 0); if (!tk.who) tk.who = tk.sup || SUPS[0]; tkSetStatus(SHEET.key, 'Åtgärdad'); tk.cost = c; if (c) { ob.invoices.unshift({ kind: 'lev', no: 'LF-' + (40000 + hs(tk.id + 'x') % 60000), title: tk.who, date: iso(TODAY), amount: c, status: 'Att attestera', link: tk.id + ' · ' + tk.text }); tk.log[tk.log.length - 1].txt = 'Åtgärdat och avslutat, kostnad ' + kr(c); } toast('Ärendet avslutat' + (c ? ', faktura att attestera skapad' : '')); sheetRender(); setView(); return; }
    if (t.id === 'tkNew') { dlgOpen(null); return; }
    if (t.dataset.tmode) { TF.mode = t.dataset.tmode; renderTickets(); return; }
    if (t.dataset.gem) { GTAB.k = 'oversikt'; sheetOpen('gem', t.dataset.gem); return; }
    if (t.dataset.gtab) { GTAB.k = t.dataset.gtab; sheetRender(); return; }
    if (t.dataset.gact) { const o = objById(SHEET.key); toast(t.dataset.gact === 'kontroll' ? 'Städkontroll registrerad för ' + o.prop.name + ' (demo)' : 'Beställning skickad till ' + (o.k === 'th' ? o.prop.gem.th.clean.who : o.prop.gem.gard.care.who) + ' (demo)'); return; }
    if (t.dataset.gnew) { dlgOpen(t.dataset.gnew); return; }
    if (t.dataset.uh) { sheetOpen('uh', +t.dataset.uh); return; }
    const uhx = SHEET && SHEET.kind === 'uh' ? UH[SHEET.key] : null;
    const uhDone = (msg) => { if (msg) { uhx.log.push({ d: iso(TODAY), txt: msg }); toast(msg); } sheetRender(); setView(); };
    if (t.dataset.uhy && uhx) { const y = uhx.year + +t.dataset.uhy; if (y < Y0 || y > YN) return; uhDone('Flyttad från ' + uhx.year + ' till ' + y); uhx.year = y; uhDone(); return; }
    if (t.id === 'uhCostB' && uhx) { const c = Math.round(+$('uhCost').value || 0); if (c === uhx.cost) return; uhx.cost = c; uhDone('Kostnad ändrad till ' + kr(c)); return; }
    if (t.dataset.uhst && uhx) { if (uhx.st === t.dataset.uhst) return; uhx.st = t.dataset.uhst; uhDone('Status ändrad till ' + uhx.st.toLowerCase()); return; }
    if (t.id === 'uhRfq' && uhx) { uhx.st = 'Upphandlas'; uhDone('Upphandling startad, förfrågan skickad till tre entreprenörer (demo)'); return; }
    if (t.dataset.umode) { UF.mode = t.dataset.umode; renderUH(); return; }
    if (t.dataset.ugrp) { UF.grp = UF.grp === t.dataset.ugrp ? 'Alla' : t.dataset.ugrp; renderUH(); return; }
    if (t.dataset.uprop) { UF.prop = t.dataset.uprop; UF.mode = 'År'; renderUH(); return; }
    if (t.id === 'uhLev') { uhLevel(); return; }
    if (t.id === 'uhCsv') { uhCsv(); return; }
    if (t.id === 'uhReset') { UH.forEach((x, i) => { Object.assign(x, UH0[i]); x.log = []; }); toast('Planen återställd'); renderUH(); return; }
    if (t.id === 'uIdx') { UF.idx = !UF.idx; renderUH(); return; }
    if (t.dataset.tst) { TF.st = t.dataset.tst; renderTickets(); return; }
    if (t.dataset.kst) { KF.st = t.dataset.kst; renderKrav(); return; }
    if (t.dataset.atab) { AF.tab = t.dataset.atab; renderAvtal(); return; }
    if (t.dataset.krav) { const [pid, k] = t.dataset.krav.split('|'); const x = KRAV[pid].find((y) => y.d.k === k); toast(x.st === 'Godkänd' ? x.d.n + ' är godkänd till ' + x.next : 'Påminnelse skapad: ' + x.d.n + ', ' + propById(pid).name + ' (demo)'); return; }
    if (t.id === 'tourB') { tourI = 0; tourShow(); return; }
    if (t.id === 'tN') { if (tourI < TOUR.length - 1) { tourI++; tourShow(); } else tourEnd(); return; }
    if (t.id === 'tP') { tourI--; tourShow(); return; }
    if (t.id === 'tX') { tourEnd(); return; }
    if (['avtal', 'krav', 'underhall'].includes(t.dataset.go)) { go(t.dataset.go); return; }
    if (t.dataset.gofa) { go('felanmalningar'); return; }
    if (t.dataset.night) { const h = heatOf(propById(t.dataset.night)); h.night = !h.night; toast('Nattsänkning ' + (h.night ? 'på' : 'av') + ' · skickat till undercentralen (simulerat)'); renderProp(); return; }
    if (t.dataset.del) { const i = DOCS.findIndex((d) => d.id === t.dataset.del); if (i >= 0) { const d = DOCS.splice(i, 1)[0]; if (d._url) URL.revokeObjectURL(d._url); if (DB) { try { DB.transaction('docs', 'readwrite').objectStore('docs').delete(d.id); } catch (er) { /* */ } } toast('Borttagen: ' + d.name); setView(); } return; }
    if (t.dataset.copy) { navigator.clipboard.writeText(t.dataset.copy).then(() => toast('Kopierat: ' + t.dataset.copy), () => toast(t.dataset.copy)); return; }
    if (t.dataset.p) { selectProp(t.dataset.p); return; }
    if (t.dataset.open) { go('fastighet-' + t.dataset.open); return; }
    if (t.dataset.go === 'fakturor') { go('fakturor'); return; }
    if (t.dataset.area) {
      S.area = t.dataset.area; S.sel = null; if (S.facade) { S.facade = null; if (HUS.group) HUS.group.visible = false; map.scrollZoom.enable(); map.dragRotate.disable(); map.touchZoomRotate.disableRotation(); map.setMaxPitch(75); map.easeTo({ pitch: 0, bearing: 0, duration: 600 }); }
      const list = PROPS.filter((p) => S.area === 'Alla' || p.town === S.area);
      const b = new maplibregl.LngLatBounds(); list.forEach((p) => b.extend(p.ll));
      if (list.length > 1) map.fitBounds(b, { padding: { top: 110, bottom: innerWidth > 1180 ? 300 : 60, left: 130, right: innerWidth > 1000 ? 600 : 40 }, maxZoom: 17 }); else map.flyTo({ center: list[0].ll, zoom: 17.2 });
      renderMap(); return;
    }
    if (t.dataset.f) { S.floor = +t.dataset.f; S.aptId = null; renderProp(); renderDrawer(); return; }
    if (t.dataset.a) { S.tab = t.dataset.tab || 'oversikt'; go('lgh-' + t.dataset.a); return; }
    if (t.dataset.tab) { S.tab = t.dataset.tab; renderDrawer(); return; }
    if (t.dataset.go === 'karta') { go('karta'); return; }
    switch (t.id) {
      case 'pcX': S.sel = null; exitFacade(); renderMap(); break;
      case 'nMap': go('karta'); break;
      case 'fRotL': case 'fRotR': if (S.facade) { S.fb = ((map.getBearing() + (t.id === 'fRotL' ? 45 : -45) + 540) % 360) - 180; S.flying = true; map.easeTo({ bearing: S.fb, duration: 700 }); } break;
      case 'fNight': setNight(!S.night); break;
      case 'fPlan': if (S.facade) go('fastighet-' + S.facade); break;
      case 'fSv': if (S.facade) window.open(streetView(propById(S.facade)).url, '_blank', 'noopener'); break;
      case 'nProp': go('fastighet-' + (S.sel || S.propId || PROPS[0].id)); break;
      case 'nInv': go('fakturor'); break;
      case 'nEn': go('energi'); break;
      case 'nFa': go('felanmalningar'); break;
      case 'nAvt': go('avtal'); break;
      case 'nKrav': go('krav'); break;
      case 'nUh': go('underhall'); break;
      case 'dX': go(S.view === 'eko' ? 'fakturor' : S.view === 'fa' ? 'felanmalningar' : S.view === 'avtal' ? 'avtal' : 'fastighet-' + S.propId); break;
      case 'b3d': open3D(aptById(S.aptId)); break;
      case 'b3x': $('m3d').classList.remove('open'); break;
      case 'b3top': view3('top'); break;
      case 'b3per': view3('per'); break;
      case 'bNew': dlgOpen(S.aptId); break;
      case 'fCancel': $('dlg').classList.remove('open'); break;
    }
  });
  $('fForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const a = objById(DLG_OBJ || $('fObj').value), txt = $('fTxt').value.trim();
    if (!a || !txt) return;
    const id = 'FA-' + (9000 + Math.floor(Math.random() * 999));
    const nt = { id, text: txt, cat: $('fCat').value, sup: '', date: iso(TODAY), status: 'Mottagen', open: true, prio: $('fPrio').value };
    a.tickets.unshift(nt); decorate(nt, a); nt.log[0].who = 'Kent Jörgensson'; nt.log[0].txt = 'Registrerad av förvaltare';
    refreshStatus(a); sheetRender();
    $('dlg').classList.remove('open');
    toast('Felanmälan ' + id + ' registrerad');
    setView();
  });
  document.addEventListener('dragstart', (e) => { const c = e.target.closest && e.target.closest('.tkc'); if (c) { e.dataTransfer.setData('text/plain', c.dataset.tk); e.dataTransfer.effectAllowed = 'move'; c.style.opacity = '.5'; } });
  document.addEventListener('dragend', (e) => { const c = e.target.closest && e.target.closest('.tkc'); if (c) c.style.opacity = ''; });
  document.addEventListener('dragover', (e) => { const col = e.target.closest && e.target.closest('[data-col]'); if (col) { e.preventDefault(); col.style.outline = '2px dashed var(--lime)'; } });
  document.addEventListener('dragleave', (e) => { const col = e.target.closest && e.target.closest('[data-col]'); if (col && !col.contains(e.relatedTarget)) col.style.outline = ''; });
  document.addEventListener('drop', (e) => { const col = e.target.closest && e.target.closest('[data-col]'); if (!col) return; e.preventDefault(); const k = e.dataTransfer.getData('text/plain'); if (!k) return; tkSetStatus(k, col.dataset.col); toast(tkGet(k).t.id + ' flyttat till ' + col.dataset.col.toLowerCase()); setView(); });
  let DLG_OBJ = null;
  function dlgOpen(objId) {
    DLG_OBJ = objId;
    $('fObjL').style.display = objId ? 'none' : '';
    if (objId) { const o = objById(objId); $('fFor').textContent = o.unit + (o.nr ? ' ' + o.nr : '') + ', ' + o.prop.name; }
    else { $('fFor').textContent = 'Välj fastighet och objekt'; $('fObj').innerHTML = PROPS.map((p) => '<optgroup label="' + esc(p.name + ', ' + p.town) + '">' + Object.values(p.gem).concat(p.apts).map((o) => '<option value="' + o.id + '">' + esc(o.kind === 'gem' ? o.unit : o.unit + ' ' + o.nr + (o.tenant ? ', ' + o.tenant.name : ', vakant')) + '</option>').join('') + '</optgroup>').join(''); if (TF.prop !== 'Alla') $('fObj').value = propById(TF.prop).gem.th.id; }
    $('fTxt').value = ''; $('fPrio').value = 'Normal'; $('dlg').classList.add('open'); (objId ? $('fTxt') : $('fObj')).focus();
  }
  addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-gem][role=button], .tkc')) { e.target.click(); return; }
    if (e.key !== 'Escape') return;
    if ($('dlg').classList.contains('open')) $('dlg').classList.remove('open');
    else if (SHEET) sheetClose();
    else if ($('m3d').classList.contains('open')) $('m3d').classList.remove('open');
    else if (S.aptId) $('dX').click();
  });
  let tt;
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(tt); tt = setTimeout(() => { t.style.display = 'none'; }, 2600); }

  // Sök
  $('q').addEventListener('input', () => {
    const q = $('q').value.trim().toLowerCase(), box = $('hits');
    if (q.length < 2) { box.style.display = 'none'; return; }
    const hits = [
      ...PROPS.filter((p) => (p.name + ' ' + p.addr + ' ' + p.area).toLowerCase().includes(q)).map((p) => ['fastighet-' + p.id, p.name, p.addr]),
      ...APTS.filter((a) => a.nr.includes(q) || (a.tenant && a.tenant.name.toLowerCase().includes(q))).map((a) => ['lgh-' + a.id, (a.kind === 'lokal' ? 'Lokal ' : 'Lgh ') + a.nr + (a.tenant ? ' · ' + a.tenant.name : ' · vakant'), a.prop.name])
    ].slice(0, 8);
    box.innerHTML = hits.length ? hits.map(([h, t, s]) => '<button class="hv" data-hit="' + h + '"><b style="font-weight:600">' + esc(t) + '</b> <span class="mut">' + esc(s) + '</span></button>').join('') : '<div class="mut" style="padding:9px 12px">Inga träffar</div>';
    box.style.display = 'block';
  });
  $('hits').addEventListener('click', (e) => { const b = e.target.closest('[data-hit]'); if (!b) return; $('hits').style.display = 'none'; $('q').value = ''; S.tab = 'oversikt'; go(b.dataset.hit); });

  route();
}
