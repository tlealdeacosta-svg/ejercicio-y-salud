// Animación sencilla de los números KPI
const animateNumber = (el, to, opts = {}) => {
  const { duration = 1000, decimals = 0 } = opts;
  const start = performance.now();
  const from = Number(el.textContent.replace(/[^0-9.\-]/g, '')) || 0;
  const formatter = new Intl.NumberFormat('es-ES', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const step = (t) => {
    const p = Math.min(1, (t - start) / duration);
    const val = from + (to - from) * (1 - Math.cos(Math.PI * p)) / 2; // easeInOut
    el.textContent = formatter.format(val);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

// Datos declarados en el enunciado
const summary = {
  n: 9998,
  exercise: { mean: 5.03, min: 0.0, max: 15.0, std: 2.85 },
  health: { mean: 68.98, min: 14, max: 100, std: 16.48 },
  corr: 0.804,
  bins: [
    { range: '0–2.99 h', threshold: [0, 2.99], prob: 0.0206 },
    { range: '3–5.99 h', threshold: [3, 5.99], prob: 0.2334 },
    { range: '6–8.99 h', threshold: [6, 8.99], prob: 0.6967 },
    { range: '9 h+', threshold: [9, 15], prob: 0.9674 },
  ],
};

// Inicializar KPIs con animación
window.addEventListener('DOMContentLoaded', () => {
  animateNumber(document.querySelector('#kpi-registros'), summary.n, { duration: 1200 });
  animateNumber(document.querySelector('#kpi-ex-mean'), summary.exercise.mean, { duration: 900, decimals: 2 });
  animateNumber(document.querySelector('#kpi-ex-min'), summary.exercise.min, { duration: 900, decimals: 1 });
  animateNumber(document.querySelector('#kpi-ex-max'), summary.exercise.max, { duration: 900, decimals: 1 });
  animateNumber(document.querySelector('#kpi-ex-std'), summary.exercise.std, { duration: 900, decimals: 2 });
  animateNumber(document.querySelector('#kpi-sa-mean'), summary.health.mean, { duration: 900, decimals: 2 });
  animateNumber(document.querySelector('#kpi-sa-min'), summary.health.min, { duration: 900, decimals: 0 });
  animateNumber(document.querySelector('#kpi-sa-max'), summary.health.max, { duration: 900, decimals: 0 });
  animateNumber(document.querySelector('#kpi-sa-std'), summary.health.std, { duration: 900, decimals: 2 });
  animateNumber(document.querySelector('#kpi-corr'), summary.corr, { duration: 1200, decimals: 3 });
});

// Chart: Probabilidad por nivel de ejercicio
let probChart;
const buildProbChart = () => {
  const ctx = document.getElementById('chart-prob');
  if (!ctx) return;
  const labels = summary.bins.map(b => b.range);
  const data = summary.bins.map(b => Math.round(b.prob * 1000) / 10);
  probChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Probabilidad de salud alta (%)',
        data,
        backgroundColor: 'rgba(34, 197, 94, 0.5)',
        borderColor: 'rgba(34, 197, 94, 1)',
        borderWidth: 1,
      }],
    },
    options: {
      animation: { duration: 1000 },
      scales: {
        y: { beginAtZero: true, ticks: { color: '#c6d1dc' }, grid: { color: '#243049' } },
        x: { ticks: { color: '#c6d1dc' }, grid: { color: '#1b2330' } },
      },
      plugins: {
        legend: { labels: { color: '#c6d1dc' } },
        tooltip: {
          callbacks: { label: (ctx) => `${ctx.parsed.y}%` },
        },
      },
    },
  });
};

// Chart: Scatter interactivo (muestra media y regresión estimada)
let scatterChart;
const buildScatterChart = () => {
  const ctx = document.getElementById('chart-scatter');
  if (!ctx) return;
  // Generar puntos sintéticos alrededor de la media y la regresión
  const slope = summary.corr * (summary.health.std / summary.exercise.std);
  const intercept = summary.health.mean - slope * summary.exercise.mean;
  const xs = Array.from({ length: 60 }, (_, i) => 0.25 + i * (15 / 60));
  const points = xs.map(x => ({ x, y: intercept + slope * x + randn() * (summary.health.std * Math.sqrt(1 - summary.corr ** 2)) }));
  const regLine = [0, 15].map(x => ({ x, y: intercept + slope * x }));
  scatterChart = new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: 'Observaciones (sintéticas)',
          data: points,
          pointRadius: 3,
          backgroundColor: 'rgba(110,168,254,0.7)',
        },
        {
          type: 'line',
          label: 'Regresión estimada',
          data: regLine,
          pointRadius: 0,
          borderWidth: 2,
          borderColor: 'rgba(250, 204, 21, 1)',
        },
      ],
    },
    options: {
      animation: { duration: 1000 },
      scales: {
        x: { title: { display: true, text: 'Horas de ejercicio (h)', color: '#c6d1dc' }, ticks: { color: '#c6d1dc' }, grid: { color: '#1b2330' }, min: 0, max: 15 },
        y: { title: { display: true, text: 'Puntaje de salud', color: '#c6d1dc' }, ticks: { color: '#c6d1dc' }, grid: { color: '#243049' }, min: 0, max: 100 },
      },
      plugins: { legend: { labels: { color: '#c6d1dc' } } },
    },
  });
};

function randn(){
  // Box-Muller
  let u = 0, v = 0;
  while(u === 0) u = Math.random();
  while(v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

// Galería de imágenes PNG
const initGallery = () => {
  const images = Array.from(document.querySelectorAll('.gallery__img'));
  const dots = document.getElementById('dots');
  const prev = document.getElementById('prev-btn');
  const next = document.getElementById('next-btn');
  if (!images.length) return;
  // Solo una imagen: desactivar navegación
  if (images.length === 1){
    images[0].classList.add('is-active');
    if (dots) dots.innerHTML = '';
    if (prev) prev.disabled = true;
    if (next) next.disabled = true;
    return;
  }
  let idx = 0;
  const setActive = (i) => {
    images.forEach((img, k) => img.classList.toggle('is-active', k === i));
    Array.from(dots.children).forEach((d, k) => d.classList.toggle('is-active', k === i));
  };
  images.forEach((_, i) => {
    const d = document.createElement('button');
    d.addEventListener('click', () => { idx = i; setActive(idx); });
    dots.appendChild(d);
  });
  setActive(0);
  prev.addEventListener('click', () => { idx = (idx - 1 + images.length) % images.length; setActive(idx); });
  next.addEventListener('click', () => { idx = (idx + 1) % images.length; setActive(idx); });
};

// Lectura de Excel (automática desde el mismo directorio o manual por input)
const statusBox = () => document.getElementById('excel-status');
const setStatus = (msg) => { if (statusBox()) statusBox().textContent = msg; };

async function fetchExcelFromSameDir(){
  try{
    const res = await fetch('ejercicioysalud2_limpio.xlsx');
    if(!res.ok) throw new Error('No se pudo descargar el Excel');
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  }catch(err){
    throw err;
  }
}

function parseExcel(u8){
  const workbook = XLSX.read(u8, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const json = XLSX.utils.sheet_to_json(sheet, { defval: null });
  return json;
}

function updateFromData(rows){
  if(!rows || !rows.length) return;
  // Intento de detección de columnas típicas
  const cols = Object.keys(rows[0] || {});
  const hourKey = cols.find(c => /hora|exercise|ejercicio/i.test(c)) || cols[0];
  const healthKey = cols.find(c => /salud|health|score|puntaje/i.test(c)) || cols[1] || cols[0];
  const hours = rows.map(r => Number(r[hourKey])).filter(x => Number.isFinite(x));
  const health = rows.map(r => Number(r[healthKey])).filter(x => Number.isFinite(x));
  if(hours.length && health.length){
    const statsX = calcStats(hours);
    const statsY = calcStats(health);
    const corr = pearson(hours, health);
    // Actualiza UI
    animateNumber(document.querySelector('#kpi-registros'), rows.length, { duration: 800 });
    animateNumber(document.querySelector('#kpi-ex-mean'), statsX.mean, { duration: 800, decimals: 2 });
    animateNumber(document.querySelector('#kpi-ex-min'), statsX.min, { duration: 800, decimals: 2 });
    animateNumber(document.querySelector('#kpi-ex-max'), statsX.max, { duration: 800, decimals: 2 });
    animateNumber(document.querySelector('#kpi-ex-std'), statsX.std, { duration: 800, decimals: 2 });
    animateNumber(document.querySelector('#kpi-sa-mean'), statsY.mean, { duration: 800, decimals: 2 });
    animateNumber(document.querySelector('#kpi-sa-min'), statsY.min, { duration: 800, decimals: 2 });
    animateNumber(document.querySelector('#kpi-sa-max'), statsY.max, { duration: 800, decimals: 2 });
    animateNumber(document.querySelector('#kpi-sa-std'), statsY.std, { duration: 800, decimals: 2 });
    animateNumber(document.querySelector('#kpi-corr'), corr, { duration: 900, decimals: 3 });
    // Reconstruye gráficos con datos reales (sintéticos si faltan)
    if (scatterChart) scatterChart.destroy();
    if (probChart) probChart.destroy();
    rebuildChartsFrom(hours, health);
  }
  // Previsualización
  renderPreview(rows.slice(0, 12));
}

function calcStats(arr){
  const n = arr.length;
  const mean = arr.reduce((a,b)=>a+b,0)/n;
  const min = Math.min(...arr);
  const max = Math.max(...arr);
  const variance = arr.reduce((s,x)=>s+(x-mean)**2,0)/(n-1);
  const std = Math.sqrt(variance);
  return { n, mean, min, max, std };
}

function pearson(xs, ys){
  const n = Math.min(xs.length, ys.length);
  const mx = xs.reduce((a,b)=>a+b,0)/n;
  const my = ys.reduce((a,b)=>a+b,0)/n;
  let num=0, dx=0, dy=0;
  for(let i=0;i<n;i++){
    const ax = xs[i]-mx; const ay = ys[i]-my;
    num += ax*ay; dx += ax*ax; dy += ay*ay;
  }
  return num / Math.sqrt(dx*dy);
}

function rebuildChartsFrom(hours, health){
  // Bins definidos por el enunciado
  const bins = [
    { label: '0–2.99 h', min: 0, max: 2.99 },
    { label: '3–5.99 h', min: 3, max: 5.99 },
    { label: '6–8.99 h', min: 6, max: 8.99 },
    { label: '9 h+', min: 9, max: 15 },
  ];
  // Estimar prob salud alta>=75 por bin
  const pairs = hours.map((h,i)=> [h, health[i]]).filter(([,y]) => Number.isFinite(y));
  const probs = bins.map(b => {
    const inBin = pairs.filter(([h]) => h >= b.min && h <= b.max);
    if(!inBin.length) return 0;
    const countHigh = inBin.filter(([,y]) => y >= 75).length;
    return Math.round(1000 * (countHigh / inBin.length)) / 10;
  });
  // Chart barras
  const ctxProb = document.getElementById('chart-prob');
  probChart = new Chart(ctxProb, {
    type:'bar',
    data:{ labels: bins.map(b=>b.label), datasets:[{ label:'Probabilidad de salud alta (%)', data: probs, backgroundColor:'rgba(34,197,94,.5)', borderColor:'rgba(34,197,94,1)', borderWidth:1 }]},
    options:{ scales:{ y:{ beginAtZero:true, ticks:{color:'#c6d1dc'}, grid:{color:'#243049'} }, x:{ ticks:{color:'#c6d1dc'}, grid:{color:'#1b2330'} } }, plugins:{ legend:{ labels:{color:'#c6d1dc'} } } }
  });

  // Scatter + regresión real
  const statsX = calcStats(hours);
  const statsY = calcStats(health);
  const r = pearson(hours, health);
  const slope = r * (statsY.std / statsX.std);
  const intercept = statsY.mean - slope * statsX.mean;
  const regLine = [0, 15].map(x => ({ x, y: intercept + slope * x }));
  const ctxSc = document.getElementById('chart-scatter');
  scatterChart = new Chart(ctxSc, {
    type:'scatter',
    data:{ datasets:[ { label:'Observaciones (muestra)', data: hours.map((x,i)=>({x, y: health[i]})), pointRadius:2.5, backgroundColor:'rgba(110,168,254,.7)' }, { type:'line', label:'Regresión', data: regLine, borderColor:'rgba(250,204,21,1)', borderWidth:2, pointRadius:0 } ] },
    options:{ scales:{ x:{ title:{display:true,text:'Horas (h)',color:'#c6d1dc'}, ticks:{color:'#c6d1dc'}, grid:{color:'#1b2330'}, min:0, max:15 }, y:{ title:{display:true,text:'Salud',color:'#c6d1dc'}, ticks:{color:'#c6d1dc'}, grid:{color:'#243049'}, min:0, max:100 } }, plugins:{ legend:{ labels:{color:'#c6d1dc'} } } }
  });
}

function renderPreview(rows){
  const table = document.getElementById('preview-table');
  if(!table) return;
  table.innerHTML = '';
  if(!rows.length) return;
  const cols = Object.keys(rows[0]);
  const thead = document.createElement('thead');
  const trh = document.createElement('tr');
  cols.forEach(c=>{ const th = document.createElement('th'); th.textContent = c; trh.appendChild(th); });
  thead.appendChild(trh);
  const tbody = document.createElement('tbody');
  rows.forEach(r=>{ const tr = document.createElement('tr'); cols.forEach(c=>{ const td = document.createElement('td'); td.textContent = r[c]; tr.appendChild(td); }); tbody.appendChild(tr); });
  table.appendChild(thead); table.appendChild(tbody);
}

// Botones Excel
function initExcel(){
  const autoBtn = document.getElementById('btn-cargar-excel');
  const fileInput = document.getElementById('file-input');
  if (autoBtn){
    autoBtn.addEventListener('click', async () => {
      setStatus('Cargando archivo desde el directorio...');
      try{
        const u8 = await fetchExcelFromSameDir();
        setStatus('Procesando...');
        const rows = parseExcel(u8);
        setStatus(`Cargadas ${rows.length} filas.`);
        updateFromData(rows);
      }catch(err){
        console.error(err);
        setStatus('No se pudo cargar automáticamente. Usa la selección manual.');
      }
    });
  }
  if (fileInput){
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if(!file) return;
      setStatus(`Leyendo ${file.name}...`);
      const buf = await file.arrayBuffer();
      const rows = parseExcel(new Uint8Array(buf));
      setStatus(`Cargadas ${rows.length} filas.`);
      updateFromData(rows);
    });
  }
}

// Mini‑juego
function initGame(){
  const slider = document.getElementById('hours-range');
  const label = document.getElementById('hours-value');
  const probBar = document.getElementById('gauge-prob');
  const probLabel = document.getElementById('gauge-prob-label');
  const scoreBar = document.getElementById('gauge-score');
  const scoreLabel = document.getElementById('gauge-score-label');
  const runner = document.getElementById('runner');
  const lane = document.querySelector('.track__lane');

  const slope = summary.corr * (summary.health.std / summary.exercise.std);
  const intercept = summary.health.mean - slope * summary.exercise.mean;

  const update = () => {
    const h = Number(slider.value);
    label.textContent = h.toFixed(1);
    // Probabilidad por bin
    const p = probabilityFromBins(h);
    const pct = Math.round(p * 100);
    probBar.style.width = `${pct}%`;
    probLabel.textContent = `${pct}%`;
    // Puntaje esperado según regresión
    const y = Math.max(0, Math.min(100, intercept + slope * h));
    const yPct = Math.round((y/100)*100);
    scoreBar.style.width = `${yPct}%`;
    scoreLabel.textContent = `${y.toFixed(0)}`;
    // Mover corredor sobre la pista (0->15 h)
    if (runner && lane){
      const total = lane.clientWidth - runner.clientWidth - 8; // margen pequeño
      const x = Math.max(0, Math.min(1, h / 15)) * total;
      // trasladar en X y ajustar velocidad de animación según horas (más horas -> más rápido)
      runner.style.transform = `translateX(${x}px)`;
      const minDur = 1.2; // seg
      const maxDur = 2.2; // seg
      const k = 1 - Math.max(0, Math.min(1, h / 15));
      const dur = minDur + (maxDur - minDur) * k; // 15h ~ 1.2s, 0h ~ 2.2s
      runner.style.setProperty('--run-duration', `${dur}s`);
    }
  };
  slider.addEventListener('input', update);
  update();

  // Control por puntero/tacto sobre la pista
  if (lane){
    const getHoursFromEvent = (clientX) => {
      const rect = lane.getBoundingClientRect();
      const x = Math.min(Math.max(clientX - rect.left, 0), rect.width);
      const ratio = x / rect.width;
      return Math.round(ratio * 15 * 2) / 2; // pasos de 0.5 h
    };
    const onPointer = (e) => {
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      slider.value = String(getHoursFromEvent(clientX));
      update();
    };
    let dragging = false;
    lane.addEventListener('mousedown', (e)=>{ dragging = true; onPointer(e); });
    window.addEventListener('mousemove', (e)=>{ if(dragging) onPointer(e); });
    window.addEventListener('mouseup', ()=> dragging = false);
    lane.addEventListener('touchstart', (e)=>{ dragging = true; onPointer(e); }, { passive: true });
    window.addEventListener('touchmove', (e)=>{ if(dragging) onPointer(e); }, { passive: true });
    window.addEventListener('touchend', ()=> dragging = false);
  }
}

function probabilityFromBins(h){
  for(const b of summary.bins){
    if(h >= b.threshold[0] && h <= b.threshold[1]) return b.prob;
  }
  return 0;
}

// Bootstrap
window.addEventListener('DOMContentLoaded', () => {
  buildProbChart();
  buildScatterChart();
  initGallery();
  initExcel();
  initGame();
});


