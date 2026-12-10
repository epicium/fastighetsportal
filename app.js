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

  /* ---------- Karta ---------- */
  const map = new maplibregl.Map({
    container: 'map', attributionControl: false, center: [12.8608, 56.2433], zoom: 15.2, minZoom: 13.6, maxZoom: 19, pitch: 0, bearing: 0, maxPitch: 0, dragRotate: false, pitchWithRotate: false, touchPitch: false,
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
      map.setMaxBounds([[12.80, 56.213], [12.916, 56.272]]);
    }
    $('attr').textContent = 'Flygbild: Esri, Microsoft, Vantor · Huskonturer: © OpenStreetMaps bidragsgivare';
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
    const fb = new maplibregl.LngLatBounds(); PROPS.forEach((p) => fb.extend(p.ll));
    map.fitBounds(fb, { padding: { top: 150, left: innerWidth > 1000 ? 130 : 30, right: innerWidth > 1000 ? 600 : 30, bottom: innerWidth > 1180 ? 300 : 60 }, duration: 0, maxZoom: 17 });
    map.fire('zoom');
  });

  function renderMarkers() {
    PROPS.forEach((p) => {
      const mk = markers[p.id]; if (!mk) return;
      const s = stats(p.apts);
      mk.el.classList.add('mk'); mk.el.classList.toggle('on', S.sel === p.id);
      mk.el.style.display = S.view === 'map' && S.facade !== p.id && (S.area === 'Alla' || p.area === S.area) ? '' : 'none';
      mk.el.innerHTML = '<span class="l g"><i style="background:' + (s.open ? 'var(--warn)' : 'var(--lime)') + '"></i>' + esc(p.name) + ' · ' + s.n + ' lgh</span><span class="d"></span>';
    });
    if (map.getLayer('tomt-fill')) map.setPaintProperty('tomt-fill', 'fill-opacity', ['case', ['==', ['get', 'id'], S.facade || '#'], 0, ['==', ['get', 'id'], S.sel || ''], 0.45, 0.25]);
  }


  /* ---------- Fasadvy: huset i 3D på kartan ---------- */
  function facadeTexture(color) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 240;
    const g = c.getContext('2d');
    g.fillStyle = color; g.fillRect(0, 0, 256, 240);
    g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, 228, 256, 12);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(52, 46, 152, 136);
    g.fillStyle = '#26343c'; g.fillRect(60, 54, 136, 120);
    g.fillStyle = 'rgba(160,200,220,.35)'; g.fillRect(60, 54, 136, 50);
    g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(125, 54, 6, 120); g.fillRect(60, 110, 136, 5);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(48, 182, 160, 8);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 3.2, 1 / 3); t.anisotropy = 4;
    return t;
  }
  const HUS = {
    id: 'hus3d', type: 'custom', renderingMode: '3d',
    onAdd(m, gl) {
      this.cam = new THREE.Camera(); this.scene = new THREE.Scene(); this.group = new THREE.Group(); this.scene.add(this.group);
      this.scene.add(new THREE.AmbientLight(0xffffff, 0.62));
      const d = new THREE.DirectionalLight(0xfff2dd, 0.75); d.position.set(-60, 90, 140); this.scene.add(d);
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
  function buildHouse(p) {
    if (!window.THREE || !HUS.group) return;
    const g = HUS.group;
    while (g.children.length) { const c = g.children.pop(); c.geometry.dispose(); [].concat(c.material).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); }
    const o = maplibregl.MercatorCoordinate.fromLngLat(p.ll, 0), s = o.meterInMercatorCoordinateUnits();
    HUS.origin = o; HUS.s = s;
    const pts = p.fp.slice(0, -1).map((ll) => { const c = maplibregl.MercatorCoordinate.fromLngLat(ll, 0); return new THREE.Vector2((c.x - o.x) / s, (c.y - o.y) / s); });
    const h = p.floors * 3 + 0.8;
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h, bevelEnabled: false });
    const roof = new THREE.MeshLambertMaterial({ color: 0x5d625e, side: THREE.DoubleSide });
    const wall = new THREE.MeshLambertMaterial({ map: facadeTexture(p.facade || '#d8ccb4'), side: THREE.DoubleSide });
    g.add(new THREE.Mesh(geo, [roof, wall]));
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: 0x2a2f2b }));
    g.add(edges);
    // sockel och takkant
    const base = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.7, bevelEnabled: false });
    g.add(new THREE.Mesh(base, new THREE.MeshLambertMaterial({ color: 0x6b6458, side: THREE.DoubleSide })));
    g.visible = true; HUS.rise = 0; HUS.fade = 1; g.scale.z = 0.001;
    map.triggerRepaint();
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
    map.setMaxPitch(75); map.dragRotate.enable(); map.touchZoomRotate.enableRotation();
    buildHouse(p);
    S.fz = p.floors > 5 ? 17.6 : 18.0; S.fb = facingBearing(p);
    S.flying = true;
    map.flyTo({ center: p.ll, zoom: S.fz, pitch: 64, bearing: S.fb, padding: { left: innerWidth > 1000 ? 120 : 0, right: innerWidth > 1000 ? 560 : 0, bottom: innerWidth > 1180 ? 280 : 40, top: 60 }, duration: 1800 });
    renderMarkers();
  }
  function exitFacade(flat) {
    if (!S.facade) return;
    S.facade = null;
    if (HUS.group) HUS.group.visible = false;
    map.dragRotate.disable(); map.touchZoomRotate.disableRotation();
    if (flat) { map.setPitch(0); map.setBearing(0); map.setMaxPitch(0); }
    else { S.flying = true; map.easeTo({ pitch: 0, bearing: 0, duration: 900 }); map.once('moveend', () => { if (!S.facade) map.setMaxPitch(0); }); }
    renderMarkers(); renderMap();
  }
  map.on('moveend', () => { if (S.flying) S.flying = false; });
  map.on('rotateend', () => { if (S.facade && !S.flying) S.fb = map.getBearing(); });
  // Mjuk övergång: när man zoomar ut planar kartan ut gradvis och huset sjunker ner
  map.on('zoom', () => {
    if (!S.facade || S.flying) return;
    const lo = 16.0, f = Math.max(0, Math.min(1, (map.getZoom() - lo) / (S.fz - 0.4 - lo)));
    map.setPitch(64 * f); map.setBearing(S.fb * f);
    if (HUS.group) { HUS.fade = f; map.triggerRepaint(); }
    if (f <= 0.01) exitFacade(true);
  });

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
      '<div class="kpi t"><div class="kh">Lägenheter' + ic('<path d="M4 21V9l8-5 8 5v12"/><path d="M10 21v-6h4v6"/>') + '</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><b>' + all.n + '</b>' + chip(PROPS.length + ' fastigheter', 'background:rgba(212,240,122,.18);color:#E6F5B3') + '</div><div class="mut" style="font-size:12px;margin-top:auto">' + vac + ' vakanta just nu</div></div>' +
      '<div class="kpi t"><div class="kh">Öppna felanmälningar' + ic('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>') + '</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><b>' + all.open + '</b>' + chip('Att hantera', 'background:var(--warn);color:var(--warnInk)') + '</div><div style="margin-top:auto;display:flex;align-items:center;gap:6px;font-size:10px"><span class="chip" style="padding:1px 6px;font-size:10px;background:#F2F5EC;color:#1B2612">Mål 15</span><span style="flex:1;border-top:1px dashed rgba(242,245,236,.4)"></span></div></div>' +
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
    $('events').innerHTML = ev.map(({ t, a }) => '<button class="prow hv" data-a="' + a.id + '" data-tab="arenden" style="padding:4px;min-height:44px"><span class="av" style="width:36px;height:36px;font-size:11px;' + (t.open ? 'background:var(--warn);color:var(--warnInk)' : '') + '">' + esc(t.cat.slice(0, 2).toUpperCase()) + '</span><span style="flex:1"><span style="display:block;font-size:13px;font-weight:600">' + (t.open ? 'Ny felanmälan' : 'Ärende åtgärdat') + ' · ' + esc(a.prop.name) + '</span><span class="mut" style="display:block;font-size:12px">Lgh ' + a.nr + ', ' + esc(t.text.toLowerCase()) + '</span></span><span class="mut" style="font-size:11px;white-space:nowrap">' + t.date.slice(5) + '</span></button>').join('');
    // Hyresintäkter per område (halvcirkel)
    const byArea = {}; APTS.forEach((a) => { if (a.tenant) byArea[a.prop.area] = (byArea[a.prop.area] || 0) + a.rent; });
    let parts = Object.entries(byArea).sort((x, y) => y[1] - x[1]);
    if (parts.length > 3) parts = [...parts.slice(0, 2), ['Övriga', parts.slice(2).reduce((n, p) => n + p[1], 0)]];
    const tot = parts.reduce((n, p) => n + p[1], 0), L = Math.PI * 70, cols = ['#D4F07A', '#6FBF73', '#E8EDE4'];
    let off = 0;
    const arcs = parts.map(([, v], i) => { const len = v / tot * L; const s2 = '<path d="M16 86A70 70 0 0 1 156 86" fill="none" stroke="' + cols[i] + '" stroke-width="30" stroke-dasharray="0 ' + off.toFixed(1) + ' ' + Math.max(0, len - 2).toFixed(1) + ' 999"/>'; off += len; return s2; }).join('');
    $('donut').innerHTML = '<svg viewBox="0 0 172 92" style="width:190px;flex:none" role="img" aria-label="Hyresintäkter per område">' + arcs + '</svg><div style="flex:1;display:flex;flex-direction:column;gap:7px;font-size:13px">' + parts.map(([n, v], i) => '<div style="display:flex;justify-content:space-between;gap:8px"><span style="display:flex;align-items:center;gap:6px"><i style="width:8px;height:8px;border-radius:50%;background:' + cols[i] + '"></i>' + esc(n) + '</span><b>' + Math.round(v / tot * 100) + ' %</b></div>').join('') + '<div class="mut" style="font-size:12px">Totalt ' + kr(tot) + '/mån</div></div>';
    // Felanmälningar per månad
    const MS = ['Jan','Feb','Mar','Apr','Maj','Jun','Jul','Aug','Sep','Okt','Nov','Dec'];
    const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(TODAY.getFullYear(), TODAY.getMonth() - 11 + i, 1); return { k: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), m: MS[d.getMonth()], n: 0 }; });
    APTS.forEach((a) => a.tickets.forEach((t) => { const m = months.find((x) => x.k === t.date.slice(0, 7)); if (m) m.n++; }));
    const mx = Math.max(...months.map((m) => m.n), 1);
    $('bars').innerHTML = '<div style="display:flex;align-items:flex-end;gap:6px;height:120px;border-bottom:1px solid rgba(255,255,255,.12)">' + months.map((m, i) => '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%"><span class="mut" style="font-size:10px">' + m.n + '</span><span style="width:8px;border-radius:6px;height:' + Math.max(4, m.n / mx * 96) + 'px;background:' + (i === 11 ? 'var(--lime)' : 'rgba(242,245,236,.85)') + '"></span></div>').join('') + '</div><div style="display:flex;gap:6px;margin-top:6px">' + months.map((m) => '<span class="mut" style="flex:1;text-align:center;font-size:11px">' + m.m + '</span>').join('') + '</div>';
    $('areas').innerHTML = ['Alla', 'Centrum', 'Norra', 'Kungsgården', 'Östra', 'Söder', 'Väster'].map((a) => '<button class="' + (a === S.area ? 'on' : '') + '" data-area="' + a + '">' + a + '</button>').join('');
    renderMarkers();
  }

  /* ---------- Fastighetsvy ---------- */
  function planHTML(p, floor) {
    return '<div class="plan">' + p.apts.filter((a) => a.floor === floor).map((a) => {
      const s = a.slot, c = STAT[a.status], on = S.aptId === a.id;
      return '<button class="apt" data-a="' + a.id + '" aria-label="Lägenhet ' + a.nr + ', ' + a.status + '" style="left:' + s.x + '%;top:' + s.y + '%;width:' + s.w + '%;height:' + s.h + '%;background:' + c.fill + (on ? ';box-shadow:inset 0 0 0 4px var(--lime);z-index:2' : '') + '">' +
        '<span class="bad" style="' + (s.left ? 'right:0' : 'left:0') + '">Bad</span>' +
        '<span style="position:relative"><span style="display:block;font-size:22px;font-weight:600">' + a.nr + '</span><span class="sz mut" style="display:block;font-size:12px">' + s.rok + ' rok · ' + s.m2 + ' m²</span></span>' +
        '<span style="position:relative;align-self:' + (s.left ? 'flex-start' : 'flex-end') + '">' + chip(a.status, c.chip) + '</span></button>';
    }).join('') + '<div class="stairs"><span class="chip" style="background:rgba(30,44,28,.9)">Trapphus · Hiss</span></div></div>';
  }

  function renderProp() {
    const p = propById(S.propId), s = stats(p.apts);
    const yr = String(TODAY.getFullYear());
    const cost = p.apts.reduce((n, a) => n + a.invoices.filter((i) => i.kind === 'lev' && i.date.startsWith(yr)).reduce((m, i) => m + i.amount, 0), 0);
    const income = p.apts.reduce((n, a) => n + a.invoices.filter((i) => i.kind === 'avi' && i.status === 'Betald' && i.date.slice(0, 4) >= yr).reduce((m, i) => m + i.amount, 0), 0);
    const open = p.apts.flatMap((a) => a.tickets.filter((t) => t.open).map((t) => ({ ...t, a })));
    const tabs = Array.from({ length: p.floors }, (_, i) => '<button data-f="' + (i + 1) + '" class="' + (S.floor === i + 1 ? 'on' : '') + '">Plan ' + (i + 1) + '</button>').join('');
    const legend = Object.keys(STAT).map((k) => '<span style="display:flex;align-items:center;gap:6px"><i style="width:10px;height:10px;border-radius:50%;' + STAT[k].chip.split(';')[0] + '"></i>' + k + '</span>').join('');
    const maint = [
      ['Takbyte', Math.max(p.year + 30, 2012) + (p.year % 6), 'Utfört'], ['Fönsterbyte', Math.max(p.year + 25, 2010) + (p.year % 8), 'Utfört'],
      ['OVK-besiktning', TODAY.getFullYear() - 1, 'Utfört'], ['Stambyte', TODAY.getFullYear() + 1 + (p.year % 5), 'Planerat'], ['Fasadrenovering', TODAY.getFullYear() + 2 + (p.year % 6), 'Planerat']];
    $('vProp').innerHTML =
      '<div class="head g"><div><button class="btn" data-go="karta" style="height:36px;margin-bottom:8px">← Karta</button><h1 style="font-size:30px">' + esc(p.name) + '</h1><div class="mut">' + esc(p.addr) + ', Ängelholm · ' + esc(p.area) + '</div></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px">' + ['Byggår <b>' + p.year + '</b>', '<b>' + p.floors + '</b> våningsplan', '<b>' + s.n + '</b> lägenheter', 'Uthyrt <b>' + pct(s.occ) + '</b>'].map((x) => '<span class="t chip" style="padding:8px 12px;font-weight:500">' + x + '</span>').join('') + chip('Energiklass ' + p.energy, 'background:var(--lime);color:var(--limeInk);padding:8px 12px') + '</div></div>' +
      '<div class="body"><section class="g" style="flex:3 1 520px;padding:20px;display:flex;flex-direction:column;gap:14px"><div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px"><div class="tabs" role="tablist" aria-label="Våningsplan">' + tabs + '</div><div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12px">' + legend + '</div></div>' +
      planHTML(p, S.floor) + '<div class="mut" style="display:flex;justify-content:space-between;gap:10px;font-size:12px"><span>' + esc(p.name) + ' · Plan ' + S.floor + '</span><span>Klicka på en lägenhet för hyresgäst, fakturor och 3D</span></div></section>' +
      '<div style="flex:2 1 340px;display:flex;flex-direction:column;gap:14px">' +
      '<div class="g" style="padding:20px"><h2 style="font-size:20px;margin-bottom:12px">Ekonomi ' + yr + '</h2><div class="kpis">' +
      [['Hyra per månad', kr(s.rent)], ['Inbetald hyra i år', kr(income)], ['Leverantörsfakturor i år', kr(cost)], ['Förfallna avier', s.late]].map(([l, v]) => '<div class="kpi t"><div class="mut" style="font-size:12px">' + l + '</div><b style="font-size:20px">' + v + '</b></div>').join('') + '</div></div>' +
      '<div class="g" style="padding:20px"><h2 style="font-size:20px;margin-bottom:10px">Öppna felanmälningar (' + open.length + ')</h2>' + (open.length ? open.map((t) => '<button class="prow hv" data-a="' + t.a.id + '" data-tab="arenden"><span style="flex:1"><span style="display:block;font-weight:600;font-size:14px">' + esc(t.text) + '</span><span class="mut" style="display:block;font-size:12px">Lgh ' + t.a.nr + ' · ' + t.id + ' · ' + t.date + '</span></span>' + chip(t.status, 'background:var(--warn);color:var(--warnInk)') + '</button>').join('') : '<p class="mut" style="margin:0">Inga öppna ärenden.</p>') + '</div>' +
      '<div class="g" style="padding:20px"><h2 style="font-size:20px;margin-bottom:10px">Underhållsplan</h2>' + maint.map(([w, y, st]) => '<div class="li t" style="margin-bottom:6px"><span>' + w + '</span><span style="display:flex;gap:8px;align-items:center"><b>' + y + '</b>' + chip(st, st === 'Utfört' ? 'background:var(--lime);color:var(--limeInk)' : 'background:var(--blue);color:var(--blueInk)') + '</span></div>').join('') + '</div>' +
      '</div></div>';
  }

  /* ---------- Ekonomivy: alla fakturor i beståndet ---------- */
  function renderEko() {
    const rows = APTS.flatMap((a) => a.invoices.filter((i) => i.status === 'Förfallen' || i.status === 'Att attestera').map((i) => ({ i, a })));
    const yr = String(TODAY.getFullYear());
    const lev = APTS.reduce((n, a) => n + a.invoices.filter((i) => i.kind === 'lev' && i.date.startsWith(yr)).reduce((m, i) => m + i.amount, 0), 0);
    $('vProp').innerHTML = '<div class="head g"><div><button class="btn" data-go="karta" style="height:36px;margin-bottom:8px">← Karta</button><h1 style="font-size:30px">Fakturor att hantera</h1><div class="mut">Förfallna hyresavier och leverantörsfakturor som väntar på attest, med koppling till lägenhet</div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' + chip(rows.filter((r) => r.i.kind === 'avi').length + ' förfallna avier', 'background:var(--warn);color:var(--warnInk);padding:8px 12px') + chip(rows.filter((r) => r.i.kind === 'lev').length + ' att attestera', 'background:var(--lila);color:var(--lilaInk);padding:8px 12px') + '<span class="t chip" style="padding:8px 12px;font-weight:500">Leverantörsfakturor i år <b>' + kr(lev) + '</b></span></div></div>' +
      '<div class="g" style="padding:8px 8px">' + rows.map(({ i, a }) => '<button class="prow hv" data-a="' + a.id + '" data-tab="fakturor"><span class="ib" style="width:36px;height:36px">' + ICON_HOUSE + '</span><span style="flex:1"><span style="display:block;font-weight:600;font-size:14px">' + esc(i.title) + ' · ' + i.no + '</span><span class="mut" style="display:block;font-size:12px">' + esc(a.prop.name) + ', lgh ' + a.nr + (a.tenant ? ' · ' + esc(a.tenant.name) : '') + (i.link ? ' · ' + esc(i.link) : '') + '</span></span><span class="num" style="font-weight:600">' + kr(i.amount) + '</span>' + chip(i.status, INV[i.status]) + '</button>').join('') + '</div>';
  }

  /* ---------- Lägenhetslåda ---------- */
  function miniPlan(a) {
    const L = LAYOUTS[a.rok], k = 300 / L.w;
    return '<svg viewBox="-4 -4 ' + (L.w * k + 8) + ' ' + (L.d * k + 8) + '" style="width:100%;height:auto" role="img" aria-label="Planlösning lägenhet ' + a.nr + '">' +
      L.rooms.map((r) => '<rect x="' + r.x * k + '" y="' + r.y * k + '" width="' + r.w * k + '" height="' + r.d * k + '" fill="rgba(212,240,122,.08)" stroke="rgba(242,245,236,.85)" stroke-width="2"/><text x="' + (r.x + r.w / 2) * k + '" y="' + (r.y + r.d / 2) * k + '" fill="#F2F5EC" font-size="11" text-anchor="middle" dominant-baseline="middle">' + r.n + ' ' + (r.w * r.d).toFixed(1).replace('.', ',') + '</text>').join('') +
      '<rect x="0" y="0" width="' + L.w * k + '" height="' + L.d * k + '" fill="none" stroke="#F2F5EC" stroke-width="4"/></svg>';
  }

  function renderDrawer() {
    const d = $('drawer');
    const a = aptById(S.aptId);
    document.body.classList.toggle('dr', !!a);
    if (!a) { d.classList.remove('open'); return; }
    d.classList.add('open');
    const T = a.tenant, c = STAT[a.status];
    const tabs = [['oversikt', 'Översikt'], ['hyresgast', 'Hyresgäst'], ['fakturor', 'Fakturor'], ['arenden', 'Ärenden']].map(([k, l]) => '<button data-tab="' + k + '" class="' + (S.tab === k ? 'on' : '') + '">' + l + '</button>').join('');
    let body = '';
    if (S.tab === 'oversikt') {
      body = '<button class="btn pri" id="b3d" style="height:52px;font-size:15px"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 3 8l9 5 9-5-9-5z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/></svg>Visa planritning i 3D</button>' +
        '<div class="t" style="padding:14px">' + miniPlan(a) + '</div>' +
        '<div class="kpis">' + [['Månadshyra', kr(a.rent)], ['Storlek', a.rok + ' rok · ' + a.m2 + ' m²'], ['Hyresgäst', T ? esc(T.name) : 'Vakant'], ['Öppna ärenden', a.tickets.filter((t) => t.open).length]].map(([l, v]) => '<div class="kpi t"><div class="mut" style="font-size:12px">' + l + '</div><b style="font-size:17px">' + v + '</b></div>').join('') + '</div>' +
        '<div><h3 style="font-size:15px;margin-bottom:8px">Senaste underhåll</h3>' + a.maint.map((m) => '<div class="li t" style="margin-bottom:6px;font-size:14px"><span>' + esc(m.text) + '</span><b class="num">' + m.date.slice(0, 7) + '</b></div>').join('') + '</div>';
    } else if (S.tab === 'hyresgast') {
      body = T ? '<div class="t" style="padding:16px;display:flex;gap:14px;align-items:center"><span class="av" style="width:52px;height:52px;font-size:17px">' + T.initials + '</span><div><div style="font-size:19px;font-weight:600">' + esc(T.name) + '</div><div class="mut" style="font-size:13px">Hyresgäst sedan ' + T.since + ' · ' + T.persons + ' ' + (T.persons > 1 ? 'personer' : 'person') + ' i hushållet</div></div></div>' +
        [['Telefon', T.phone, 'tel:' + T.phone.replace(/\s|-/g, '')], ['E-post', T.email, 'mailto:' + T.email], ['Kontrakt', T.contract, null], ['Avflyttning', T.leaving || 'Ingen uppsägning', null]].map(([l, v, href]) =>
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
    } else {
      body = '<button class="btn pri" id="bNew">Ny felanmälan</button>' + (a.tickets.length ? a.tickets.map((t) => '<div class="li t"><span><span style="display:block;font-weight:600;font-size:14px">' + esc(t.text) + '</span><span class="mut" style="display:block;font-size:12px">' + t.id + ' · ' + esc(t.cat) + ' · ' + t.date + (t.open ? '' : ' · ' + esc(t.sup)) + '</span></span>' + chip(t.status, t.open ? 'background:var(--warn);color:var(--warnInk)' : 'background:rgba(212,240,122,.18);color:#E6F5B3') + '</div>').join('') : '<div class="t" style="padding:14px" class="mut">Inga ärenden registrerade.</div>');
    }
    d.innerHTML = '<div class="g"><div style="padding:20px 20px 12px;display:flex;flex-direction:column;gap:12px"><div style="display:flex;justify-content:space-between;gap:12px"><div><div class="mut" style="font-size:12px">' + esc(a.prop.name) + ' · Plan ' + a.floor + '</div><h2 style="font-size:30px">Lägenhet ' + a.nr + '</h2><div class="mut">' + a.rok + ' rum och kök · ' + a.m2 + ' m²</div></div><div style="display:flex;gap:8px;align-items:flex-start">' + chip(a.status, c.chip) + '<button class="ib" id="dX" aria-label="Stäng lägenhet">' + X + '</button></div></div><div class="tabs" role="tablist">' + tabs + '</div></div><div class="dbody">' + body + '</div></div>';
  }

  /* ---------- 3D ---------- */
  let R3 = null;
  function open3D(a) {
    $('m3d').classList.add('open');
    $('t3d').textContent = a.prop.name + ' · Lägenhet ' + a.nr + ' · ' + a.rok + ' rok, ' + a.m2 + ' m²';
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
  const FLOOR = { liv: 0xC9A47C, liv1: 0xC9A47C, sov: 0xB99470, sov2: 0xB99470, kok: 0xE2DACB, bad: 0xB7C3C7, hall: 0xBBA88E, for: 0x9F988A };
  function buildApt(a) {
    const g = R3.group;
    while (g.children.length) { const c = g.children.pop(); c.geometry.dispose(); c.material.dispose(); }
    const L = LAYOUTS[a.rok]; R3.L = L;
    const ox = -L.w / 2, oz = -L.d / 2, H = 2.5, T = 0.07, cx = L.w / 2, cz = L.d / 2;
    const leg = [];
    R3.labels = L.rooms.map((r) => {
      const x0 = ox + r.x, z0 = oz + r.y, mx = x0 + r.w / 2, mz = z0 + r.d / 2;
      box(r.w, 0.06, r.d, FLOOR[r.t], mx, 0.03, mz, g);
      // väggar innanför rummets kant, med dörröppning mot lägenhetens mitt
      const edges = [
        { x: mx, z: z0 + T / 2, len: r.w, horiz: true, out: r.y === 0, dist: Math.abs(r.y - cz) },
        { x: mx, z: z0 + r.d - T / 2, len: r.w, horiz: true, out: Math.abs(r.y + r.d - L.d) < 0.01, dist: Math.abs(r.y + r.d - cz) },
        { x: x0 + T / 2, z: mz, len: r.d, horiz: false, out: r.x === 0, dist: Math.abs(r.x - cx) },
        { x: x0 + r.w - T / 2, z: mz, len: r.d, horiz: false, out: Math.abs(r.x + r.w - L.w) < 0.01, dist: Math.abs(r.x + r.w - cx) }];
      const inner = edges.filter((e) => !e.out).sort((p, q) => p.dist - q.dist);
      const door = r.t === 'hall' ? null : inner[0];
      edges.forEach((e) => {
        if (e.out) return;
        const segs = e === door && e.len > 1.4 ? [[-e.len / 2, -0.45], [0.45, e.len / 2]] : [[-e.len / 2, e.len / 2]];
        segs.forEach(([s0, s1]) => {
          const l = s1 - s0, c = (s0 + s1) / 2;
          if (e.horiz) box(l, H, T, 0xF1F1EA, e.x + c, H / 2, e.z, g); else box(T, H, l, 0xF1F1EA, e.x, H / 2, e.z + c, g);
        });
      });
      furnish(r, mx, mz, g);
      leg.push('<span style="display:flex;align-items:center;gap:6px"><i style="width:10px;height:10px;border-radius:3px;background:#' + FLOOR[r.t].toString(16) + '"></i>' + r.n + ' ' + (r.w * r.d).toFixed(1).replace('.', ',') + ' m²</span>');
      return { el: null, v: new THREE.Vector3(mx, 0.2, mz), txt: r.n };
    });
    // ytterväggar med fönsterband
    const W = 0.22;
    [[L.w + W * 2, 0, oz - W / 2, true], [L.w + W * 2, 0, -oz + W / 2, true], [L.d, ox - W / 2, 0, false], [L.d, -ox + W / 2, 0, false]].forEach(([len, x, z, horiz]) => {
      const lower = 0.9, upper = 0.5, glass = H - lower - upper;
      [[lower, lower / 2], [upper, H - upper / 2]].forEach(([hh, y]) => horiz ? box(len, hh, W, 0xDCDCD2, x, y, z, g) : box(W, hh, len, 0xDCDCD2, x, y, z, g));
      const gm = new THREE.Mesh(horiz ? new THREE.BoxGeometry(len, glass, 0.04) : new THREE.BoxGeometry(0.04, glass, len), new THREE.MeshLambertMaterial({ color: 0x9fc3d6, transparent: true, opacity: 0.35 }));
      gm.position.set(x, lower + glass / 2, z); g.add(gm);
      const step = 1.6;
      for (let s = -len / 2 + step / 2; s < len / 2; s += step) horiz ? box(0.08, glass, W, 0xDCDCD2, x + s, lower + glass / 2, z, g) : box(W, glass, 0.08, 0xDCDCD2, x, lower + glass / 2, z + s, g);
    });
    $('lbls').innerHTML = R3.labels.map((l, i) => '<span class="lbl" id="lb' + i + '">' + esc(l.txt) + '</span>').join('');
    R3.labels.forEach((l, i) => { l.el = $('lb' + i); });
    $('leg3d').innerHTML = leg.join('') + '<span class="mut">Totalt ' + a.m2 + ' m² · takhöjd 2,5 m</span>';
  }
  function furnish(r, mx, mz, g) {
    const x0 = mx - r.w / 2, z0 = mz - r.d / 2, m = 0.12;
    const t = r.t;
    if (t === 'liv' || t === 'liv1') {
      const sw = Math.min(2.3, r.w - 1);
      box(sw, 0.45, 0.9, 0x5E7A5A, mx, 0.22, z0 + 0.6, g); box(sw, 0.4, 0.2, 0x54704F, mx, 0.6, z0 + 0.25, g);
      box(1.1, 0.4, 0.6, 0x7a5a3c, mx, 0.2, z0 + 1.8, g);
      box(Math.min(2.6, r.w - 0.6), 0.01, 1.8, 0xd8cfc0, mx, 0.065, z0 + 1.7, g);
      box(1.6, 0.5, 0.4, 0x3d3d3a, mx, 0.25, z0 + r.d - 0.32, g);
      if (t === 'liv1') { box(1.4, 0.45, 2.0, 0xE9E4DA, x0 + 0.85, 0.22, z0 + r.d - 1.3, g); }
    } else if (t === 'sov' || t === 'sov2') {
      const bw = t === 'sov' ? 1.6 : 0.9;
      box(bw, 0.45, 2.0, 0xE9E4DA, x0 + m + bw / 2 + 0.3, 0.23, mz, g); box(bw, 0.9, 0.08, 0x8a6a4a, x0 + m + bw / 2 + 0.3, 0.45, mz - 1.0, g);
      box(0.6, 2.0, 0.6, 0xCFC8BA, x0 + r.w - 0.45, 1.0, z0 + 0.45, g);
    } else if (t === 'kok') {
      box(r.w - 0.3, 0.9, 0.6, 0xD7D2C5, mx, 0.45, z0 + 0.42, g); box(r.w - 0.3, 0.04, 0.62, 0x4a4a46, mx, 0.92, z0 + 0.42, g);
      box(0.6, 1.8, 0.6, 0xE8E8E8, x0 + r.w - 0.45, 0.9, z0 + 1.1, g);
      box(1.2, 0.75, 0.8, 0x7a5a3c, mx - 0.2, 0.37, z0 + r.d - 1.2, g);
    } else if (t === 'bad') {
      box(0.85, 0.08, 0.85, 0x9DB6C2, x0 + 0.55, 0.1, z0 + 0.55, g);
      box(0.4, 0.45, 0.6, 0xFAFAFA, x0 + r.w - 0.35, 0.22, z0 + r.d - 0.5, g);
      box(0.55, 0.85, 0.45, 0xF4F4F0, x0 + r.w - 0.4, 0.42, z0 + 0.4, g);
    } else if (t === 'hall') {
      box(Math.min(1.2, r.w - 0.2), 2.0, 0.55, 0xCFC8BA, mx, 1.0, z0 + 0.4, g);
    } else if (t === 'for') {
      box(r.w - 0.3, 1.8, 0.4, 0x8F8676, mx, 0.9, z0 + 0.3, g);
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
    $('vProp').style.display = isMap ? 'none' : 'flex';
    $('dim').style.opacity = isMap ? '0' : '1';
    $('nMap').className = isMap ? 'on' : ''; $('nProp').className = S.view === 'prop' ? 'on' : ''; $('nInv').className = S.view === 'eko' ? 'on' : '';
    if (S.view === 'prop') renderProp(); else if (S.view === 'eko') renderEko(); else renderMap();
    renderMarkers(); renderDrawer();
  }
  function route() {
    const h = location.hash.slice(1);
    if (h.startsWith('lgh-') && aptById(h.slice(4))) {
      const a = aptById(h.slice(4));
      if (S.view !== 'eko') { S.view = 'prop'; S.propId = a.prop.id; S.floor = a.floor; }
      S.aptId = a.id; S.sel = a.prop.id;
    } else if (h.startsWith('fastighet-') && propById(h.slice(10))) {
      if (S.propId !== h.slice(10)) S.floor = 1;
      S.view = 'prop'; S.propId = h.slice(10); S.sel = S.propId; S.aptId = null;
    } else if (h === 'fakturor') { S.view = 'eko'; S.aptId = null; }
    else { S.view = 'map'; S.aptId = null; }
    setView();
  }
  const go = (h) => { if (location.hash === '#' + h) route(); else location.hash = h; };
  addEventListener('hashchange', route);

  /* ---------- Händelser ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, a');
    if (!t) return;
    if (t.dataset.copy) { navigator.clipboard.writeText(t.dataset.copy).then(() => toast('Kopierat: ' + t.dataset.copy), () => toast(t.dataset.copy)); return; }
    if (t.dataset.p) { selectProp(t.dataset.p); return; }
    if (t.dataset.open) { go('fastighet-' + t.dataset.open); return; }
    if (t.dataset.go === 'fakturor') { go('fakturor'); return; }
    if (t.dataset.area) {
      S.area = t.dataset.area; S.sel = null; if (S.facade) { S.facade = null; if (HUS.group) HUS.group.visible = false; map.dragRotate.disable(); map.touchZoomRotate.disableRotation(); map.setMaxPitch(75); map.easeTo({ pitch: 0, bearing: 0, duration: 600 }); }
      const list = PROPS.filter((p) => S.area === 'Alla' || p.area === S.area);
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
      case 'nProp': go('fastighet-' + (S.sel || S.propId || PROPS[0].id)); break;
      case 'nInv': go('fakturor'); break;
      case 'dX': go(S.view === 'eko' ? 'fakturor' : 'fastighet-' + S.propId); break;
      case 'b3d': open3D(aptById(S.aptId)); break;
      case 'b3x': $('m3d').classList.remove('open'); break;
      case 'b3top': view3('top'); break;
      case 'b3per': view3('per'); break;
      case 'bNew': $('fFor').textContent = 'Lägenhet ' + aptById(S.aptId).nr + ', ' + aptById(S.aptId).prop.name; $('fTxt').value = ''; $('dlg').classList.add('open'); $('fTxt').focus(); break;
      case 'fCancel': $('dlg').classList.remove('open'); break;
    }
  });
  $('fForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const a = aptById(S.aptId), txt = $('fTxt').value.trim();
    if (!a || !txt) return;
    const id = 'FA-' + (9000 + Math.floor(Math.random() * 999));
    a.tickets.unshift({ id, text: txt, cat: $('fCat').value, sup: '', date: iso(TODAY), status: 'Mottagen', open: true });
    refreshStatus(a);
    $('dlg').classList.remove('open');
    toast('Felanmälan ' + id + ' registrerad');
    setView();
  });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if ($('dlg').classList.contains('open')) $('dlg').classList.remove('open');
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
      ...APTS.filter((a) => a.nr.includes(q) || (a.tenant && a.tenant.name.toLowerCase().includes(q))).map((a) => ['lgh-' + a.id, 'Lgh ' + a.nr + (a.tenant ? ' · ' + a.tenant.name : ' · vakant'), a.prop.name])
    ].slice(0, 8);
    box.innerHTML = hits.length ? hits.map(([h, t, s]) => '<button class="hv" data-hit="' + h + '"><b style="font-weight:600">' + esc(t) + '</b> <span class="mut">' + esc(s) + '</span></button>').join('') : '<div class="mut" style="padding:9px 12px">Inga träffar</div>';
    box.style.display = 'block';
  });
  $('hits').addEventListener('click', (e) => { const b = e.target.closest('[data-hit]'); if (!b) return; $('hits').style.display = 'none'; $('q').value = ''; S.tab = 'oversikt'; go(b.dataset.hit); });

  route();
}
