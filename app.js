// Lovsøker – Paragrafer til lovnavn (GitHub-versjon)
// Alt kjører i nettleseren. Ingen nettverkskall.
// © 2025 – MIT-lisens anbefales i repoet

(() => {
  const LS_KEY_DATA = 'lovsoker_data_v1';
  const LS_KEY_MAP  = 'lovsoker_map_v1';

  // Standard mapperegler (fra mest spesifikke → mer generelle)
  const DEFAULT_MAP = [
    { pattern: '(?i)vegtrafikkloven|vtrl', law: 'Vegtrafikkloven' },
    { pattern: '(?i)straffeprosessl(oven)?|strpl|sprl', law: 'Straffeprosessloven' },
    { pattern: '(?i)straffeloven|strl', law: 'Straffeloven (2005)' },
    { pattern: '(?i)utlendingsl(oven)?|utl', law: 'Utlendingsloven' },
    { pattern: '(?i)straffegjennomføringsl(oven)?', law: 'Straffegjennomføringsloven' },
    { pattern: '(?i)bokf(\.|oringsloven)', law: 'Bokføringsloven' },
    { pattern: '(?i)aksjel(oven)?|asl', law: 'Aksjeloven' },
    { pattern: '(?i)allmennaksjel(oven)?|asal', law: 'Allmennaksjeloven' },
    { pattern: '(?i)arbeidsmilj(ø|o)l(oven)?|aml', law: 'Arbeidsmiljøloven' },
    { pattern: '(?i)pengespilll(oven)?', law: 'Pengespilloven' },
  ];

  function loadMap() {
    try { return JSON.parse(localStorage.getItem(LS_KEY_MAP)) || DEFAULT_MAP.slice(); }
    catch { return DEFAULT_MAP.slice(); }
  }

  let DATA = [];
  function saveData() { localStorage.setItem(LS_KEY_DATA, JSON.stringify(DATA)); }
  function loadData() {
    try { DATA = JSON.parse(localStorage.getItem(LS_KEY_DATA)) || []; }
    catch { DATA = []; }
  }

  // --- Parsing & mapping ---
  function extractParas(text) {
    if (!text) return [];
    const found = new Set();
    // Utvid intervaller: §§ 273–274 → § 273, § 274 (kun rene tall)
    const rangeRegex = /§{1,2}\s*(\d{1,3})(?:\s*[a-z]?)\s*[-–]\s*(\d{1,3})/gi;
    let m;
    while ((m = rangeRegex.exec(text))) {
      const a = parseInt(m[1],10), b = parseInt(m[2],10);
      const [start,end] = a<=b ? [a,b] : [b,a];
      for (let n=start; n<=end; n++) found.add('§ ' + n);
    }
    // Enkeltparagrafer (valgfri bokstav etter tall ignoreres i listen)
    const singleRegex = /§{1,2}\s*(\d{1,3})(?:\s*[a-z])?/gi;
    text.replace(singleRegex, (_,num) => { found.add('§ ' + parseInt(num,10)); return _; });
    return Array.from(found).sort((a,b)=>parseInt(a.split(' ')[1])-parseInt(b.split(' ')[1]));
  }

  function detectLawName(rawRefs, row, mapRules) {
    const s = (rawRefs||'') + ' ' + (row.title||'');
    for (const r of mapRules) {
      const re = new RegExp(r.pattern, 'i');
      if (re.test(s)) return r.law;
    }
    // Heuristikk: vanlige strl-intervaller
    const paras = extractParas(rawRefs);
    const nums = paras.map(p=>parseInt(p.split(' ')[1],10)).filter(n=>!isNaN(n));
    if (nums.some(n=>n>=190 && n<=329)) return 'Straffeloven (2005)';
    if (nums.some(n=>n<=34)) return 'Vegtrafikkloven';
    return 'Ukjent lov';
  }

  function normalizeRow(row, mapRules) {
    const paras = extractParas(row.rawRefs||'');
    const law = detectLawName(row.rawRefs||'', row, mapRules);
    return {
      title: row.title||'',
      court: row.court||'',
      date: (row.date||'').slice(0,10),
      link: row.link||'',
      rawRefs: row.rawRefs||'',
      lawName: law,
      paras
    };
  }

  // --- CSV ---
  function parseCSV(text) {
    // Enkel CSV (komma-separert). For mer komplekst: bruk en CSV-parser i framtiden.
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (!lines.length) return [];
    const header = lines.shift().split(',').map(s=>s.trim());
    const idx = Object.fromEntries(header.map((h,i)=>[h.toLowerCase(), i]));
    const out = [];
    for (const line of lines) {
      const cols = line.split(',');
      out.push({
        title: cols[idx.title]||'',
        court: cols[idx.court]||'',
        date: (cols[idx.date]||'').slice(0,10),
        link: cols[idx.link]||'',
        rawRefs: cols[idx.rawrefs]||cols[idx.refs]||''
      });
    }
    return out;
  }

  // --- Render ---
  const tbody   = document.querySelector('#rows');
  const countEl = document.querySelector('#count');
  const totalEl = document.querySelector('#total');

  function render() {
    const map = loadMap();
    const rows = DATA.map(r=>normalizeRow(r, map));
    totalEl.textContent = rows.length;

    const q = document.querySelector('#freetext').value.trim().toLowerCase();
    const lawF = document.querySelector('#lawFilter').value.trim().toLowerCase();
    const paraF = document.querySelector('#paraFilter').value.trim();
    const courtF = document.querySelector('#courtFilter').value.trim().toLowerCase();
    const fromD = document.querySelector('#fromDate').value;
    const toD   = document.querySelector('#toDate').value;
    const sortBy= document.querySelector('#sortBy').value;

    const filtered = rows.filter(r => {
      if (q) {
        const blob = (r.title + ' ' + r.court + ' ' + r.lawName + ' ' + r.paras.join(',') + ' ' + r.rawRefs).toLowerCase();
        if (!blob.includes(q)) return false;
      }
      if (lawF && !r.lawName.toLowerCase().includes(lawF)) return false;
      if (paraF) {
        const p = paraF.replace(/\s+/g,'').toLowerCase();
        const hit = r.paras.some(x => x.replace(/\s+/g,'').toLowerCase().includes(p));
        if (!hit) return false;
      }
      if (courtF && !r.court.toLowerCase().includes(courtF)) return false;
      if (fromD && r.date && r.date < fromD) return false;
      if (toD && r.date && r.date > toD) return false;
      return true;
    });

    filtered.sort((a,b)=>{
      if (sortBy==='dateAsc') return (a.date||'').localeCompare(b.date||'');
      if (sortBy==='court') return a.court.localeCompare(b.court);
      if (sortBy==='law') return a.lawName.localeCompare(b.lawName) || (a.paras[0]||'').localeCompare(b.paras[0]||'');
      return (b.date||'').localeCompare(a.date||''); // dateDesc
    });

    tbody.innerHTML = '';
    const tpl = document.querySelector('#rowTpl');
    for (const r of filtered) {
      const tr = tpl.content.firstElementChild.cloneNode(true);
      tr.querySelector('.law').innerHTML = r.lawName ? `<span class="badge">${r.lawName}</span>` : '';
      tr.querySelector('.paras').textContent = r.paras.join(', ');
      tr.querySelector('.title').textContent = r.title;
      tr.querySelector('.court').textContent = r.court;
      tr.querySelector('.date').textContent = r.date;
      if (r.link) {
        const a = document.createElement('a'); a.href = r.link; a.textContent = 'Åpne'; a.target = '_blank';
        tr.querySelector('.link').appendChild(a);
      }
      tr.title = (r.rawRefs||'').trim() ? `Råreferanser: ${r.rawRefs}` : 'Ingen råreferanser oppgitt';
      tr.addEventListener('click', ()=>{
        const txt = `${r.lawName}: ${r.paras.join(', ')}`;
        navigator.clipboard?.writeText(txt);
      });
      tbody.appendChild(tr);
    }

    countEl.textContent = filtered.length;
  }

  // --- UI koblinger ---
  function wireFilters() {
    ['freetext','lawFilter','paraFilter','courtFilter','fromDate','toDate','sortBy'].forEach(id=>{
      const el = document.querySelector('#'+id);
      el?.addEventListener('input', render);
      el?.addEventListener('change', render);
    });
    document.querySelector('#resetBtn')?.addEventListener('click', ()=>{
      ['freetext','lawFilter','paraFilter','courtFilter','fromDate','toDate'].forEach(id=>{
        const el = document.querySelector('#'+id); if (el) el.value='';
      });
      const sb = document.querySelector('#sortBy'); if (sb) sb.value='dateDesc';
      render();
    });
  }

  function wireDataIO() {
    document.querySelector('#exampleBtn')?.addEventListener('click', ()=>{
      DATA = [
        { title: 'Hovedforhandling – vold', court: 'Oslo tingrett', date: '2025-10-27', link: '', rawRefs: 'strl. § 271, § 280' },
        { title: 'Tilståelsessak – ruskjøring', court: 'Borgarting lagmannsrett', date: '2025-11-04', link: '', rawRefs: 'vtrl § 22 jf § 31' },
        { title: 'Anke – grov kroppsskade', court: 'Hålogaland lagmannsrett', date: '2025-12-01', link: '', rawRefs: 'Straffeloven §§ 273–274' },
        { title: 'Utlendingsinternat – fengslingsmøte', court: 'Oslo tingrett', date: '2026-01-08', link: '', rawRefs: 'utl. § 106' },
        { title: 'Tvangsmulkt – bokføring', court: 'Trøndelag tingrett', date: '2026-02-12', link: '', rawRefs: 'bokføringsloven § 15' },
        { title: 'Kjennelse – ransaking', court: 'Gulating lagmannsrett', date: '2025-12-12', link: '', rawRefs: 'strpl § 192' },
        { title: 'Anke – promille', court: 'Eidsivating lagmannsrett', date: '2025-12-19', link: '', rawRefs: '§ 31 jf. § 22' },
      ];
      saveData(); render();
    });

    document.querySelector('#fileInput')?.addEventListener('change', (e)=>{
      const f = e.target.files?.[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          let parsed;
          if (f.name.toLowerCase().endsWith('.csv')) parsed = parseCSV(reader.result);
          else parsed = JSON.parse(reader.result);
          if (!Array.isArray(parsed)) throw new Error('Forventer en JSON-liste eller CSV-tabell.');
          DATA = parsed; saveData(); render();
        } catch (err) {
          alert('Kunne ikke lese filen: ' + err.message);
        }
      };
      reader.readAsText(f);
    });

    document.querySelector('#loadPasted')?.addEventListener('click', ()=>{
      const t = document.querySelector('#pasteArea').value.trim(); if (!t) return;
      try {
        let parsed;
        if (t.startsWith('[')) parsed = JSON.parse(t);
        else parsed = parseCSV(t);
        if (!Array.isArray(parsed)) throw new Error('Forventer en JSON-liste eller CSV-tabell.');
        DATA = parsed; saveData(); render();
      } catch (e) {
        alert('Feil ved parsing: ' + e.message);
      }
    });

    document.querySelector('#downloadBtn')?.addEventListener('click', ()=>{
      const map = loadMap();
      const rows = DATA.map(r=>normalizeRow(r, map));
      // bruk samme filter som synlig
      const q = document.querySelector('#freetext').value.trim().toLowerCase();
      const lawF = document.querySelector('#lawFilter').value.trim().toLowerCase();
      const paraF = document.querySelector('#paraFilter').value.trim();
      const courtF = document.querySelector('#courtFilter').value.trim().toLowerCase();
      const fromD = document.querySelector('#fromDate').value;
      const toD   = document.querySelector('#toDate').value;
      const filtered = rows.filter(r => {
        if (q) {
          const blob = (r.title + ' ' + r.court + ' ' + r.lawName + ' ' + r.paras.join(',') + ' ' + r.rawRefs).toLowerCase();
          if (!blob.includes(q)) return false;
        }
        if (lawF && !r.lawName.toLowerCase().includes(lawF)) return false;
        if (paraF) {
          const p = paraF.replace(/\s+/g,'').toLowerCase();
          const hit = r.paras.some(x => x.replace(/\s+/g,'').toLowerCase().includes(p));
          if (!hit) return false;
        }
        if (courtF && !r.court.toLowerCase().includes(courtF)) return false;
        if (fromD && r.date && r.date < fromD) return false;
        if (toD && r.date && r.date > toD) return false;
        return true;
      });
      const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'lovsoker-resultater.json'; a.click();
      setTimeout(()=>URL.revokeObjectURL(url), 5000);
    });
  }

  // Init
  loadData();
  wireFilters();
  wireDataIO();
  render();
})();
