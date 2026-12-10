// Exempeldata för demon. Allt är påhittat: fastigheter, hyresgäster, telefonnummer
// (070-174 06 xx är Post- och telestyrelsens serie för fiktiva nummer) och fakturor.
(function () {
  // Flygbilder i lager från grov (hela Ängelholm) till skarp (centrum). Hörn: NV, NO, SO, SV.
  const IMG = [
    { id: 'z12', url: 'assets/flyg-z12.webp', coords: [[12.629225, 56.462299], [13.141805, 56.462299], [13.141805, 56.201928], [12.629225, 56.201928]] },
    { id: 'z14', url: 'assets/flyg-z14.webp', coords: [[12.794056, 56.267694], [12.921601, 56.267694], [12.921601, 56.211697], [12.794056, 56.211697]] },
    { id: 'nw', url: 'assets/flyg-nw.webp', coords: [[12.805028, 56.273826], [12.869101, 56.273826], [12.869101, 56.240357], [12.805028, 56.240357]] },
    { id: 'ne', url: 'assets/flyg-ne.webp', coords: [[12.847028, 56.267726], [12.9108, 56.267726], [12.9108, 56.240357], [12.847028, 56.240357]] },
    { id: 'sw', url: 'assets/flyg-sw.webp', coords: [[12.810178, 56.243327], [12.8688, 56.243327], [12.8688, 56.216347], [12.810178, 56.216347]] },
    { id: 'se', url: 'assets/flyg-se.webp', coords: [[12.847028, 56.243327], [12.9108, 56.243327], [12.9108, 56.216347], [12.847028, 56.216347]] },
    { id: 'ov', url: 'assets/angelholm-oversikt.jpg', coords: [[12.848591, 56.249403], [12.870392, 56.249403], [12.870392, 56.237289], [12.848591, 56.237289]] },
    { id: 'n17', url: 'assets/flyg-n17.webp', coords: [[12.862273, 56.252499], [12.87695, 56.252499], [12.87695, 56.244869], [12.862273, 56.244869]] },
    { id: 'e17', url: 'assets/flyg-e17.webp', coords: [[12.866507, 56.247786], [12.882525, 56.247786], [12.882525, 56.239339], [12.866507, 56.239339]] },
    { id: 's17', url: 'assets/flyg-s17.webp', coords: [[12.855007, 56.24029], [12.87095, 56.24029], [12.87095, 56.233338], [12.855007, 56.233338]] },
    { id: 'hj17', url: 'assets/flyg-hj17.webp', coords: [[12.917507, 56.328712], [12.93345, 56.328712], [12.93345, 56.320949], [12.917507, 56.320949]] },
    { id: 'ba17', url: 'assets/flyg-ba17.webp', coords: [[12.841007, 56.430605], [12.857025, 56.430605], [12.857025, 56.422358], [12.841007, 56.422358]] },
    { id: 'ce', url: 'assets/angelholm-centrum.jpg', coords: [[12.854792, 56.247901], [12.870306, 56.247901], [12.870306, 56.240329], [12.854792, 56.240329]] }
  ];

  // Fiktiva fastigheter placerade på riktiga flerbostadshus (husens konturer från OpenStreetMap, © OpenStreetMaps bidragsgivare).
  // Namn, data, hyresgäster och planlösningar är påhittade.
  const PROPS = [
    { id: 'svanen', facade: '#9b5b42', name: 'Kv. Svanen 3', addr: 'Östergatan', town: 'Ängelholm', area: 'Centrum', year: 1938, floors: 4, energy: 'E', ll: [12.8638672, 56.2440679], fp: [[12.8637232, 56.2439233], [12.8637663, 56.24396], [12.8638287, 56.2440131], [12.8639126, 56.2440845], [12.8639619, 56.2441265], [12.8637823, 56.2441506], [12.863662, 56.2441667], [12.8637135, 56.2442851], [12.8641963, 56.2442203], [12.8642499, 56.2441637], [12.8638946, 56.2438611], [12.8637146, 56.2438601], [12.8637232, 56.2439233]] },
    { id: 'hagern', facade: '#d8c9ad', name: 'Kv. Hägern 2', addr: 'Tegelbruksgatan', town: 'Ängelholm', area: 'Centrum', year: 2016, floors: 7, energy: 'B', ll: [12.8665258, 56.2427065], fp: [[12.8665258, 56.2429453], [12.8667375, 56.2429143], [12.8665258, 56.2424676], [12.8663141, 56.2424986], [12.8665258, 56.2429453]] },
    { id: 'ugglan', facade: '#e6dac2', name: 'Kv. Ugglan 7', addr: 'Tåstrupsgatan', town: 'Ängelholm', area: 'Centrum', year: 1952, floors: 4, energy: 'D', ll: [12.8624983, 56.2450462], fp: [[12.862292, 56.2451606], [12.8622163, 56.245053], [12.8623398, 56.245027], [12.8624888, 56.2449956], [12.8627223, 56.2449469], [12.8627691, 56.2450584], [12.8626596, 56.2450818], [12.862292, 56.2451606]] },
    { id: 'tarnan', facade: '#eadc9c', name: 'Kv. Tärnan 1', addr: 'Nybrogatan', town: 'Ängelholm', area: 'Norra', year: 1961, floors: 4, energy: 'D', ll: [12.8639502, 56.2463396], fp: [[12.8641038, 56.2463189], [12.8640491, 56.2462644], [12.8638637, 56.2463164], [12.8638306, 56.2463258], [12.8638578, 56.2463521], [12.8638997, 56.2463927], [12.8639091, 56.2464018], [12.864088, 56.246345], [12.8641038, 56.2463189]] },
    { id: 'klovern', facade: '#cdc8be', name: 'Kv. Klövern 2', addr: 'Storgatan', town: 'Ängelholm', area: 'Norra', year: 1974, floors: 4, energy: 'C', ll: [12.8675735, 56.2491830], fp: [[12.8671414, 56.2493737], [12.868115, 56.2491338], [12.8680401, 56.2490399], [12.8678953, 56.2490756], [12.8676757, 56.2491297], [12.8674376, 56.2491884], [12.8672166, 56.2492428], [12.8670664, 56.2492798], [12.8671414, 56.2493737]] },
    { id: 'ronnen', facade: '#c7a46c', name: 'Kv. Rönnen 4', addr: 'Bruksgatan', town: 'Ängelholm', area: 'Kungsgården', year: 1968, floors: 4, energy: 'D', ll: [12.8732888, 56.2474711], fp: [[12.8735827, 56.2477062], [12.8731804, 56.2471913], [12.8729948, 56.247236], [12.8733971, 56.2477509], [12.8735827, 56.2477062]] },
    { id: 'boken', facade: '#e7e3da', name: 'Kv. Boken 11', addr: 'Valhallagatan', town: 'Ängelholm', area: 'Östra', year: 1971, floors: 3, energy: 'D', ll: [12.8704380, 56.2409775], fp: [[12.8707221, 56.2411418], [12.8703547, 56.2407543], [12.8701539, 56.2408131], [12.8705214, 56.2412006], [12.8707221, 56.2411418]] },
    { id: 'eken', facade: '#d6c49e', name: 'Kv. Eken 5', addr: 'Lamellgatan', town: 'Ängelholm', area: 'Söder', year: 1958, floors: 2, energy: 'E', ll: [12.8636752, 56.2377718], fp: [[12.8637256, 56.2380914], [12.8639122, 56.2380514], [12.8638734, 56.2379954], [12.8638242, 56.2379246], [12.8637509, 56.237819], [12.8636753, 56.2377101], [12.8636078, 56.2376128], [12.8635472, 56.2375255], [12.8635112, 56.2374737], [12.8633246, 56.2375138], [12.8637256, 56.2380914]] },
    { id: 'masen', facade: '#d9ccb2', name: 'Kv. Måsen 8', addr: 'Västra vägen', town: 'Ängelholm', area: 'Väster', year: 1964, floors: 3, energy: 'D', ll: [12.8614230, 56.2390075], fp: [[12.8612676, 56.2389755], [12.8613464, 56.2390891], [12.8615784, 56.2390394], [12.8614996, 56.2389258], [12.8612676, 56.2389755]] },
    { id: 'snackan', facade: '#e9e2d0', name: 'Kv. Snäckan 4', town: 'Båstad', addr: 'Köpmansgatan', area: 'Båstad', year: 1989, floors: 3, energy: 'C', ll: [12.8479130, 56.4262531], fp: [[12.8481196, 56.4263037], [12.8479454, 56.4262877], [12.847957, 56.426249], [12.8481372, 56.4262371], [12.8485617, 56.4262093], [12.8484661, 56.4257646], [12.8478175, 56.4258073], [12.8476793, 56.4262658], [12.8478448, 56.4262811], [12.8478182, 56.4263694], [12.8472875, 56.4263205], [12.8472152, 56.4265603], [12.8480199, 56.4266344], [12.8481196, 56.4263037]] },
    { id: 'linden', facade: '#cfb79a', name: 'Kv. Linden 1', town: 'Hjärnarp', addr: 'Hjärnarps centrum', area: 'Hjärnarp', year: 1976, floors: 2, energy: 'D', ll: [12.9251310, 56.3237930], fp: [[12.9250328, 56.3238281], [12.9252238, 56.3238323], [12.9252291, 56.3237579], [12.9250382, 56.3237537], [12.9250328, 56.3238281]] }
  ];

  // Planlösningar i meter (x åt höger, y nedåt). Fönster mot fasaderna y = 0 och y = d, entrén från trapphuset i väggen x = w.
  // walls: innerväggar [x1, y1, x2, y2, dörrens mittpunkt längs väggen eller null]. win: fönsterpartier per fasad.
  const LAYOUTS = {
    3: { w: 9.4, d: 7.9, entry: 4.3,
      rooms: [
        { n: 'Vardagsrum', t: 'liv', x: 0, y: 0, w: 5.4, d: 5.0, win: 't' }, { n: 'Sovrum', t: 'sov', x: 5.4, y: 0, w: 4.0, d: 3.6, win: 't' },
        { n: 'Hall', t: 'hall', x: 5.4, y: 3.6, w: 4.0, d: 1.4, a: 9.1 }, { n: 'Hall', t: 'hall', x: 5.4, y: 5.0, w: 1.2, d: 2.9, part: true },
        { n: 'Kök', t: 'kok', x: 0, y: 5.0, w: 3.4, d: 2.9, win: 'b' }, { n: 'Badrum', t: 'bad', x: 3.4, y: 5.0, w: 2.0, d: 2.9 },
        { n: 'Sovrum 2', t: 'sov2', x: 6.6, y: 5.0, w: 2.8, d: 2.9, win: 'b' }],
      walls: [[5.4, 0, 5.4, 3.6, null], [5.4, 3.6, 5.4, 5.0, 4.3], [5.4, 3.6, 9.4, 3.6, 8.5], [3.4, 5.0, 5.4, 5.0, null], [3.4, 5.0, 3.4, 7.9, null],
        [5.4, 5.0, 5.4, 7.9, 6.0], [6.6, 5.0, 6.6, 7.9, 5.7], [6.6, 5.0, 9.4, 5.0, null]],
      win: { t: [[0.6, 4.8], [6.0, 8.8]], b: [[0.5, 2.9], [7.1, 8.9]] } },
    2: { w: 8.0, d: 7.0, entry: 3.9,
      rooms: [
        { n: 'Vardagsrum', t: 'liv', x: 0, y: 0, w: 4.8, d: 4.2, win: 't' }, { n: 'Sovrum', t: 'sov', x: 4.8, y: 0, w: 3.2, d: 3.0, win: 't' },
        { n: 'Hall', t: 'hall', x: 4.8, y: 3.0, w: 3.2, d: 1.8, a: 7.96 }, { n: 'Hall', t: 'hall', x: 4.8, y: 4.8, w: 1.0, d: 2.2, part: true },
        { n: 'Kök', t: 'kok', x: 0, y: 4.2, w: 3.0, d: 2.8, win: 'b' }, { n: 'Badrum', t: 'bad', x: 3.0, y: 4.2, w: 1.8, d: 2.8 },
        { n: 'Klädkammare', t: 'for', x: 5.8, y: 4.8, w: 2.2, d: 2.2 }],
      walls: [[4.8, 0, 4.8, 3.0, null], [4.8, 3.0, 4.8, 4.2, 3.6], [4.8, 3.0, 8.0, 3.0, 7.3], [3.0, 4.2, 4.8, 4.2, null], [3.0, 4.2, 3.0, 7.0, null],
        [4.8, 4.2, 4.8, 7.0, 5.9], [5.8, 4.8, 5.8, 7.0, 5.9], [5.8, 4.8, 8.0, 4.8, null]],
      win: { t: [[0.6, 4.2], [5.4, 7.4]], b: [[0.5, 2.5]] } },
    lokal: { w: 9.4, d: 7.9, entry: 3.0,
      rooms: [
        { n: 'Lokalyta', t: 'butik', x: 0, y: 0, w: 9.4, d: 5.6, win: 't' }, { n: 'Personalrum', t: 'pentry', x: 0, y: 5.6, w: 3.4, d: 2.3, win: 'b' },
        { n: 'WC', t: 'wc', x: 3.4, y: 5.6, w: 1.8, d: 2.3 }, { n: 'Lager', t: 'for', x: 5.2, y: 5.6, w: 4.2, d: 2.3 }],
      walls: [[0, 5.6, 3.4, 5.6, 2.6], [3.4, 5.6, 5.2, 5.6, 4.3], [5.2, 5.6, 9.4, 5.6, 7.3], [3.4, 5.6, 3.4, 7.9, null], [5.2, 5.6, 5.2, 7.9, null]],
      win: { t: [[0.4, 9.0]], b: [[0.5, 2.9]] } },
    1: { w: 6.0, d: 5.7, entry: 4.6,
      rooms: [
        { n: 'Rum', t: 'liv1', x: 0, y: 0, w: 6.0, d: 3.4, win: 't' }, { n: 'Kök', t: 'kok', x: 0, y: 3.4, w: 2.6, d: 2.3, win: 'b' },
        { n: 'Badrum', t: 'bad', x: 2.6, y: 3.4, w: 1.8, d: 2.3 }, { n: 'Hall', t: 'hall', x: 4.4, y: 3.4, w: 1.6, d: 2.3 }],
      walls: [[2.6, 3.4, 4.4, 3.4, null], [4.4, 3.4, 6.0, 3.4, 5.2], [2.6, 3.4, 2.6, 5.7, null], [4.4, 3.4, 4.4, 5.7, 4.6]],
      win: { t: [[0.6, 5.4]], b: [[0.4, 2.2]] } }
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

  // Lokaler i bottenvåningen: fastighet -> lägenhetsplatser på plan 1
  const LOKALER = { snackan: ['01', '04'], svanen: ['01', '04'], hagern: ['01'], ugglan: ['01'], tarnan: ['04'], klovern: ['01', '04'] };
  const BIZ = [
    { typ: 'Café', firma: 'Exempel Café AB' }, { typ: 'Frisörsalong', firma: 'Exempel Frisör AB' }, { typ: 'Kontor', firma: 'Exempel Redovisning AB' },
    { typ: 'Butik', firma: 'Exempel Blommor AB' }, { typ: 'Butik', firma: 'Exempel Optik AB' }, { typ: 'Klinik', firma: 'Exempel Fysioterapi AB' }, { typ: 'Kontor', firma: 'Exempel Arkitekter AB' }];
  let bizN = 0;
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
          const isLok = f === 1 && (LOKALER[p.id] || []).includes(s.k);
          const biz = isLok ? BIZ[bizN++ % BIZ.length] : null;
          const base = isLok ? (biz.firma === 'Exempel Arkitekter AB' ? 'Vakant' : 'Uthyrd') : (r < 8 ? 'Vakant' : (r < 14 ? 'Uppsagd' : 'Uthyrd'));
          const rent = isLok ? Math.round(s.m2 * (1650 + r * 6) / 12 / 10) * 10 : Math.round(s.m2 * (1180 + r * 3) / 12 / 10) * 10;
          const sinceY = 2008 + (h(id + 's') % 17);
          let tenant = null;
          if (base !== 'Vakant') {
            const fn = FIRST[h(id + 'f') % FIRST.length], ln = LAST[h(id + 'l') % LAST.length];
            const num = String(phoneN++ % 95 + 5).padStart(2, '0');
            tenant = isLok ? {
              name: biz.firma, initials: biz.firma.split(' ')[1].slice(0, 2).toUpperCase(), company: true, contactName: fn + ' ' + ln,
              phone: '070-174 06 ' + num, email: 'info@' + strip(biz.firma.split(' ')[1]) + '.exempel.se',
              since: sinceY + '-' + pad(1 + h(id + 'm') % 12) + '-01', contract: 'LK-' + nr + '-' + sinceY, persons: 0,
              terms: '3 år med förlängning 3 år, indexuppräkning KPI, moms tillkommer', leaving: null
            } : {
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
          const a = { id, nr, floor: f, slot: s, rok: s.rok, m2: s.m2, rent, base, status, tenant, tickets, maint, invoices, prop: p,
            kind: isLok ? 'lokal' : 'lgh', lay: isLok ? 'lokal' : s.rok, typ: isLok ? biz.typ : s.rok + ' rok', unit: isLok ? 'Lokal' : 'Lägenhet', short: (isLok ? 'lokal ' : 'lgh ') + nr };
          p.apts.push(a); all.push(a);
        });
      }
    });
    return all;
  }

  window.DATA = { IMG, PROPS, LAYOUTS, SLOTS, build, iso, TODAY };
})();
