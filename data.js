// Exempeldata för demon. Allt är påhittat: fastigheter, hyresgäster, telefonnummer
// (070-174 06 xx är Post- och telestyrelsens serie för fiktiva nummer) och fakturor.
(function () {
  // Flygbilder i lager från grov (hela Ängelholm) till skarp (centrum). Hörn: NV, NO, SO, SV.
  const IMG = [
    { id: 'z14', url: 'assets/flyg-z14.webp', coords: [[12.794056, 56.267694], [12.921601, 56.267694], [12.921601, 56.211697], [12.794056, 56.211697]] },
    { id: 'nw', url: 'assets/flyg-nw.webp', coords: [[12.805028, 56.273826], [12.869101, 56.273826], [12.869101, 56.240357], [12.805028, 56.240357]] },
    { id: 'ne', url: 'assets/flyg-ne.webp', coords: [[12.847028, 56.267726], [12.9108, 56.267726], [12.9108, 56.240357], [12.847028, 56.240357]] },
    { id: 'sw', url: 'assets/flyg-sw.webp', coords: [[12.810178, 56.243327], [12.8688, 56.243327], [12.8688, 56.216347], [12.810178, 56.216347]] },
    { id: 'se', url: 'assets/flyg-se.webp', coords: [[12.847028, 56.243327], [12.9108, 56.243327], [12.9108, 56.216347], [12.847028, 56.216347]] },
    { id: 'ov', url: 'assets/angelholm-oversikt.jpg', coords: [[12.848591, 56.249403], [12.870392, 56.249403], [12.870392, 56.237289], [12.848591, 56.237289]] },
    { id: 'ce', url: 'assets/angelholm-centrum.jpg', coords: [[12.854792, 56.247901], [12.870306, 56.247901], [12.870306, 56.240329], [12.854792, 56.240329]] }
  ];

  const PROPS = [
    { id: 'svanen', name: 'Kv. Svanen 3', addr: 'Storgatan 14', area: 'Centrum', year: 1964, floors: 3, energy: 'D', ll: [12.861126, 56.243649] },
    { id: 'masen', name: 'Kv. Måsen 8', addr: 'Västersjögatan 7', area: 'Väster', year: 1958, floors: 4, energy: 'E', ll: [12.854586, 56.239409] },
    { id: 'klovern', name: 'Kv. Klövern 2', addr: 'Rebbelbergavägen 2', area: 'Kungsgården', year: 1979, floors: 3, energy: 'C', ll: [12.867121, 56.246072] },
    { id: 'boken', name: 'Kv. Boken 11', addr: 'Skolgatan 21', area: 'Östra', year: 1971, floors: 4, energy: 'D', ll: [12.866576, 56.242438] },
    { id: 'eken', name: 'Kv. Eken 5', addr: 'Östra vägen 5', area: 'Söder', year: 1992, floors: 2, energy: 'C', ll: [12.862216, 56.239409] },
    { id: 'tarnan', name: 'Kv. Tärnan 1', addr: 'Havsbadsvägen 9', area: 'Norra', year: 2004, floors: 5, energy: 'B', ll: [12.857856, 56.246375] }
  ];

  // Planlösningar i meter (x åt höger, y nedåt). Används av både 2D-planen och 3D-vyn.
  const LAYOUTS = {
    3: { w: 9.4, d: 7.9, rooms: [
      { n: 'Vardagsrum', t: 'liv', x: 0, y: 0, w: 5.4, d: 4.2 }, { n: 'Kök', t: 'kok', x: 5.4, y: 0, w: 4.0, d: 4.2 },
      { n: 'Sovrum', t: 'sov', x: 0, y: 4.2, w: 3.4, d: 3.7 }, { n: 'Badrum', t: 'bad', x: 3.4, y: 4.2, w: 2.0, d: 2.2 },
      { n: 'Förråd', t: 'for', x: 3.4, y: 6.4, w: 2.0, d: 1.5 }, { n: 'Hall', t: 'hall', x: 5.4, y: 4.2, w: 1.2, d: 3.7 },
      { n: 'Sovrum 2', t: 'sov2', x: 6.6, y: 4.2, w: 2.8, d: 3.7 }] },
    2: { w: 8.0, d: 7.0, rooms: [
      { n: 'Vardagsrum', t: 'liv', x: 0, y: 0, w: 4.6, d: 4.0 }, { n: 'Kök', t: 'kok', x: 4.6, y: 0, w: 3.4, d: 4.0 },
      { n: 'Sovrum', t: 'sov', x: 0, y: 4.0, w: 3.6, d: 3.0 }, { n: 'Badrum', t: 'bad', x: 3.6, y: 4.0, w: 2.0, d: 3.0 },
      { n: 'Hall', t: 'hall', x: 5.6, y: 4.0, w: 2.4, d: 3.0 }] },
    1: { w: 6.0, d: 5.7, rooms: [
      { n: 'Rum', t: 'liv1', x: 0, y: 0, w: 3.8, d: 5.7 }, { n: 'Kök', t: 'kok', x: 3.8, y: 0, w: 2.2, d: 3.2 },
      { n: 'Badrum', t: 'bad', x: 3.8, y: 3.2, w: 2.2, d: 2.5 }] }
  };

  const SLOTS = [
    { k: '01', x: 0, y: 0, w: 37, h: 56, rok: 3, m2: 74, left: true },
    { k: '02', x: 0, y: 56, w: 37, h: 44, rok: 2, m2: 56, left: true },
    { k: '03', x: 37, y: 0, w: 26, h: 34, rok: 1, m2: 34, left: false },
    { k: '04', x: 63, y: 0, w: 37, h: 56, rok: 3, m2: 76, left: false },
    { k: '05', x: 63, y: 56, w: 37, h: 44, rok: 2, m2: 52, left: false }
  ];

  const FIRST = ['Anna','Erik','Sara','Johan','Maria','Karl','Elin','Oskar','Lina','Ahmed','Ida','Viktor','Hanna','Nils','Emma','Ali','Frida','Gustav','Sofia','Leo','Maja','Omar','Ebba','Hugo'];
  const LAST = ['Lindqvist','Persson','Nilsson','Berg','Holm','Svensson','Åberg','Lund','Ek','Karimi','Strand','Sjöberg','Dahl','Fors','Wallin','Hassan','Olsson','Brink','Jansson','Mattsson'];
  const ISSUES = [
    { t: 'Droppande blandare i kök', c: 'VVS', s: 'Exempel Rör AB' }, { t: 'Kallt element i sovrum', c: 'VVS', s: 'Exempel Rör AB' },
    { t: 'Trögt lås i ytterdörr', c: 'Lås och dörrar', s: 'Exempel Lås & Larm AB' }, { t: 'Ventilationen låter', c: 'Ventilation', s: 'Exempel Ventilation AB' },
    { t: 'Fuktfläck i badrum', c: 'VVS', s: 'Exempel Rör AB' }, { t: 'Diskmaskinen läcker', c: 'Vitvaror', s: 'Exempel Vitvaror AB' },
    { t: 'Trasig spiskåpa', c: 'Vitvaror', s: 'Exempel Vitvaror AB' }, { t: 'Jordfelsbrytaren löser ut', c: 'El', s: 'Exempel El AB' }];
  const MAINT = [
    { t: 'Målning och tapetsering', a: [18000, 32000] }, { t: 'Byte av köksblandare', a: [3200, 5200] },
    { t: 'Nytt golv i vardagsrum', a: [14000, 26000] }, { t: 'Byte av vitvaror', a: [16000, 28000] },
    { t: 'Badrumsrenovering', a: [95000, 160000] }, { t: 'Byte av lägenhetsdörr', a: [12000, 19000] }];

  function h(s) { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const strip = (s) => s.toLowerCase().replace(/å|ä/g, 'a').replace(/ö/g, 'o');

  const TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
  const MON = ['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'];

  function build() {
    const all = [];
    let phoneN = 5;
    PROPS.forEach((p) => {
      p.apts = [];
      for (let f = 1; f <= p.floors; f++) {
        SLOTS.forEach((s) => {
          const id = p.id + '-' + f + s.k;
          const r = h(id) % 100;
          const nr = '1' + f + s.k;
          const base = r < 8 ? 'Vakant' : (r < 14 ? 'Uppsagd' : 'Uthyrd');
          const rent = Math.round(s.m2 * (1180 + r * 3) / 12 / 10) * 10;
          const sinceY = 2008 + (h(id + 's') % 17);
          let tenant = null;
          if (base !== 'Vakant') {
            const fn = FIRST[h(id + 'f') % FIRST.length], ln = LAST[h(id + 'l') % LAST.length];
            const num = String(phoneN++ % 95 + 5).padStart(2, '0');
            tenant = {
              name: fn + ' ' + ln, initials: fn[0] + ln[0],
              phone: '070-174 06 ' + num, email: strip(fn) + '.' + strip(ln) + '@exempel.se',
              since: sinceY + '-' + pad(1 + h(id + 'm') % 12) + '-01',
              contract: 'HK-' + nr + '-' + sinceY, persons: 1 + (h(id + 'p') % (s.rok + 1)),
              leaving: base === 'Uppsagd' ? iso(new Date(TODAY.getFullYear(), TODAY.getMonth() + 3, 0)) : null
            };
          }
          // Ärenden
          const tickets = [];
          const t1 = h(id + 't') % 100;
          if (t1 < 24 && base !== 'Vakant') {
            const is = ISSUES[h(id + 'i') % ISSUES.length];
            const d = new Date(TODAY); d.setDate(d.getDate() - (2 + h(id + 'd') % 20));
            tickets.push({ id: 'FA-' + (1000 + h(id + 'n0') % 9000), text: is.t, cat: is.c, sup: is.s, date: iso(d), status: t1 < 10 ? 'Pågår' : 'Mottagen', open: true });
          }
          const old = h(id + 'o') % 3;
          for (let i = 0; i < old; i++) {
            const is = ISSUES[h(id + 'x' + i) % ISSUES.length];
            const d = new Date(TODAY); d.setDate(d.getDate() - (40 + h(id + 'q' + i) % 300));
            tickets.push({ id: 'FA-' + (1000 + h(id + 'n' + (i + 1)) % 9000), text: is.t, cat: is.c, sup: is.s, date: iso(d), status: 'Åtgärdad', open: false });
          }
          // Underhåll
          const maint = [];
          for (let i = 0; i < 3; i++) {
            const m = MAINT[h(id + 'w' + i) % MAINT.length];
            const d = new Date(TODAY.getFullYear() - 1 - i * 2 - (h(id + 'y' + i) % 2), h(id + 'mo' + i) % 12, 10 + h(id + 'da' + i) % 15);
            maint.push({ text: m.t, date: iso(d), cost: Math.round((m.a[0] + (h(id + 'c' + i) % 100) / 100 * (m.a[1] - m.a[0])) / 100) * 100 });
          }
          // Fakturor: hyresavier sex månader bakåt plus nästa, och leverantörsfakturor kopplade till ärenden och underhåll
          const invoices = [];
          if (tenant) {
            for (let k = -5; k <= 1; k++) {
              const mStart = new Date(TODAY.getFullYear(), TODAY.getMonth() + k, 1);
              const due = new Date(mStart.getFullYear(), mStart.getMonth(), 0);
              const late = k === 0 && h(id + 'late') % 100 < 12;
              let status = due > TODAY ? 'Kommande' : (late ? 'Förfallen' : 'Betald');
              invoices.push({ kind: 'avi', no: 'HA-' + mStart.getFullYear() + pad(mStart.getMonth() + 1) + '-' + nr, title: 'Hyresavi ' + MON[mStart.getMonth()] + ' ' + mStart.getFullYear(), ocr: String(h(id + 'ocr' + k)).padStart(10, '0'), date: iso(due), amount: rent, status, link: null });
            }
          }
          tickets.filter((t) => !t.open).forEach((t, i) => {
            const d = new Date(t.date); d.setDate(d.getDate() + 9);
            invoices.push({ kind: 'lev', no: 'LF-' + (40000 + h(t.id) % 60000), title: t.sup, date: iso(d), amount: Math.round((900 + h(t.id + 'a') % 7600) / 10) * 10, status: 'Betald', link: t.id + ' · ' + t.text });
          });
          tickets.filter((t) => t.status === 'Pågår').forEach((t) => {
            invoices.push({ kind: 'lev', no: 'LF-' + (40000 + h(t.id + 'p') % 60000), title: t.sup, date: iso(TODAY), amount: Math.round((1200 + h(t.id + 'b') % 5000) / 10) * 10, status: 'Att attestera', link: t.id + ' · ' + t.text });
          });
          maint.forEach((m) => invoices.push({ kind: 'lev', no: 'LF-' + (40000 + h(id + m.text) % 60000), title: 'Exempel Bygg & Måleri AB', date: m.date, amount: m.cost, status: 'Betald', link: 'Underhåll · ' + m.text }));
          invoices.sort((a, b) => b.date.localeCompare(a.date));

          const hasOpen = tickets.some((t) => t.open);
          const status = hasOpen && base !== 'Vakant' ? 'Felanmälan' : base;
          const a = { id, nr, floor: f, slot: s, rok: s.rok, m2: s.m2, rent, base, status, tenant, tickets, maint, invoices, prop: p };
          p.apts.push(a); all.push(a);
        });
      }
    });
    return all;
  }

  window.DATA = { IMG, PROPS, LAYOUTS, SLOTS, build, iso, TODAY };
})();
