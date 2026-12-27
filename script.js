// AirDefense projesindeki DB_Fuze örnek verileri ve EnUygunFuze yordamının karşılığı.
const START = [
  { name: "HİSAR-A+", range: 15, stock: 10, cost: 314 },
  { name: "HİSAR-O+", range: 40, stock: 8, cost: 241 },
  { name: "SİPER Blok-1", range: 100, stock: 4, cost: 4 },
  { name: "SİPER Blok-2", range: 150, stock: 2, cost: 400 },
];
const BASE = { x: 40, y: 560 };
const PX_PER_KM = 3.4;
const MAX_KM = 170;
const MIN_ANGLE = 4, MAX_ANGLE = 70;

const $ = (id) => document.getElementById(id);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

let missiles = START.map((m) => ({ ...m }));
let km = 62;
let angle = 40;

function pickMissile(list, distance) {
  return list
    .filter((m) => m.range >= distance && m.stock > 0)
    .sort((a, b) => a.cost - b.cost)[0] || null;
}

function status(m, chosen) {
  if (m === chosen) return "Seçildi";
  if (m.range < km) return "Menzil kısa";
  if (m.stock === 0) return "Stok bitti";
  return "Daha pahalı";
}

$("arcs").innerHTML = missiles.map((m, i) => {
  const r = m.range * PX_PER_KM;
  return `<g><path id="arc${i}" class="arc" d="M${BASE.x} ${BASE.y - r}A${r} ${r} 0 0 1 ${BASE.x + r} ${BASE.y}"/>` +
    `<text class="arc-label" dy="-6"><textPath href="#arc${i}" startOffset="${i === 0 ? 4 : 14}">${m.name}</textPath></text></g>`;
}).join("");

function render() {
  const chosen = pickMissile(missiles, km);
  const rad = angle * Math.PI / 180;
  const x = BASE.x + Math.cos(rad) * km * PX_PER_KM;
  const y = BASE.y - Math.sin(rad) * km * PX_PER_KM;

  $("target").setAttribute("transform", `translate(${x} ${y})`);
  $("sight").setAttribute("x2", x);
  $("sight").setAttribute("y2", y);
  const label = $("target-label");
  const flip = x > 520;
  label.textContent = `${km} km`;
  label.setAttribute("x", flip ? x - 28 : x + 28);
  label.setAttribute("y", y + 7);
  label.setAttribute("text-anchor", flip ? "end" : "start");

  $("distance").value = km;
  $("distance-out").textContent = `${km} km`;
  $("sql-distance").textContent = km;

  missiles.forEach((m, i) => {
    const arc = $("arcs").children[i];
    arc.classList.toggle("chosen", m === chosen);
    arc.classList.toggle("empty", m.stock === 0);
    const row = $("rows").rows[i];
    row.className = m === chosen ? "pick" : m.range < km || m.stock === 0 ? "out" : "";
    row.cells[2].textContent = m.stock;
    row.cells[4].textContent = status(m, chosen);
  });

  $("fire").disabled = !chosen;
  return chosen;
}

function moveTo(distance, newAngle) {
  km = clamp(Math.round(distance), 1, MAX_KM);
  if (newAngle !== undefined) angle = clamp(newAngle, MIN_ANGLE, MAX_ANGLE);
  $("log").textContent = "";
  if (!render()) {
    $("log").textContent = "Bu mesafeye ulaşan ve stokta olan füze yok. Hedefi yaklaştır ya da stoku sıfırla.";
  }
}

function moveToPointer(event) {
  const p = new DOMPoint(event.clientX, event.clientY).matrixTransform($("chart").getScreenCTM().inverse());
  const dx = Math.max(p.x - BASE.x, 0), dy = Math.max(BASE.y - p.y, 0);
  moveTo(Math.hypot(dx, dy) / PX_PER_KM, Math.atan2(dy, dx) * 180 / Math.PI);
}

const target = $("target");
target.addEventListener("pointerdown", (e) => {
  target.setPointerCapture(e.pointerId);
  e.preventDefault();
});
target.addEventListener("pointermove", (e) => {
  if (target.hasPointerCapture(e.pointerId)) moveToPointer(e);
});
$("chart").addEventListener("click", (e) => {
  if (!target.contains(e.target)) moveToPointer(e);
});
$("distance").addEventListener("input", (e) => moveTo(Number(e.target.value)));

$("fire").addEventListener("click", () => {
  const chosen = pickMissile(missiles, km);
  if (!chosen) return;
  chosen.stock -= 1;
  const hit = km;
  moveTo(5 + Math.random() * 140, MIN_ANGLE + Math.random() * (MAX_ANGLE - MIN_ANGLE));
  const next = pickMissile(missiles, km) ? "" : " Ona ulaşan füze kalmadı, stoku sıfırlayabilirsin.";
  $("log").textContent = `${hit} km'deki hedef ${chosen.name} ile imha edildi, stokta ${chosen.stock} kaldı. Yeni hedef ${km} km'de.${next}`;
});
$("reset").addEventListener("click", () => {
  missiles = START.map((m) => ({ ...m }));
  moveTo(km);
});

render();
