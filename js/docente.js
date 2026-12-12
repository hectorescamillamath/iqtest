// Panel docente: consolida resultados, perfil del grupo y normas locales por edad.
const $ = s => document.querySelector(s);
let DATOS = [];
const IDS = DOMINIOS.map(d => d.id);

function franja(edad) { const a = Math.floor(edad); return a >= 17 ? "17+" : String(a); }
function phi(z) { // CDF normal estándar (aprox. Abramowitz–Stegun)
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp(-z * z / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}
const media = a => a.reduce((s, x) => s + x, 0) / a.length;
const desv = a => { const m = media(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };

function agregar(lista, origen) {
  let nuevos = 0;
  lista.forEach(R => {
    if (!R || !R.participante || !R.dominios) return;
    const clave = R.participante.codigo + "|" + R.fecha;
    if (DATOS.some(x => x.participante.codigo + "|" + x.fecha === clave)) return;
    DATOS.push(R); nuevos++;
  });
  $("#estado-carga").textContent = `${nuevos} resultado(s) nuevo(s) desde ${origen}. Total en el panel: ${DATOS.length}.`;
  pintar();
}

$("#archivos").onchange = ev => leerArchivos(ev.target.files);
const zona = $("#zona");
zona.ondragover = ev => { ev.preventDefault(); zona.classList.add("sobre"); };
zona.ondragleave = () => zona.classList.remove("sobre");
zona.ondrop = ev => { ev.preventDefault(); zona.classList.remove("sobre"); leerArchivos(ev.dataTransfer.files); };
async function leerArchivos(files) {
  const lista = [];
  for (const f of files) {
    try { const j = JSON.parse(await f.text()); Array.isArray(j) ? lista.push(...j) : lista.push(j); }
    catch (e) { console.warn("No se pudo leer", f.name); }
  }
  agregar(lista, `${files.length} archivo(s)`);
}
$("#b-local").onclick = () => {
  try { agregar(JSON.parse(localStorage.getItem("perfilCognitivo.resultados") || "[]"), "este navegador"); }
  catch (e) { $("#estado-carga").textContent = "Este navegador no permite leer resultados guardados."; }
};
$("#b-limpiar").onclick = () => { DATOS = []; $("#estado-carga").textContent = "Panel vacío."; pintar(); };
$("#min-n").oninput = () => pintar();
$("#filtro-grupo").onchange = () => pintar(true);

function normas() {
  const minN = +$("#min-n").value || 10;
  const res = {};
  DATOS.forEach(R => {
    const f = franja(R.participante.edad);
    res[f] = res[f] || {};
    IDS.forEach(id => { if (R.dominios[id]) (res[f][id] = res[f][id] || []).push(R.dominios[id].nivel); });
  });
  const out = {};
  Object.entries(res).forEach(([f, doms]) => {
    out[f] = {};
    Object.entries(doms).forEach(([id, v]) => { out[f][id] = { n: v.length, m: media(v), s: desv(v), ok: v.length >= minN && desv(v) > 0 }; });
  });
  return out;
}
function percentil(R, id, N) {
  const nf = N[franja(R.participante.edad)]?.[id];
  if (!nf || !nf.ok || !R.dominios[id]) return null;
  return Math.round(phi((R.dominios[id].nivel - nf.m) / nf.s) * 100);
}

function pintar(soloTabla) {
  $("#resultados").classList.toggle("oculto", !DATOS.length);
  if (!DATOS.length) return;
  const N = normas();
  const grupos = [...new Set(DATOS.map(r => r.participante.grupo || "(sin grupo)"))].sort();
  if (!soloTabla) {
    const sel = $("#filtro-grupo").value;
    $("#filtro-grupo").innerHTML = `<option value="">Todos</option>` + grupos.map(g => `<option ${g === sel ? "selected" : ""}>${esc(g)}</option>`).join("");
  }
  const filtro = $("#filtro-grupo").value;
  const vis = DATOS.filter(r => !filtro || (r.participante.grupo || "(sin grupo)") === filtro);
  const usados = DOMINIOS.filter(d => vis.some(r => r.dominios[d.id]));

  // KPIs
  const edades = vis.map(r => r.participante.edad);
  $("#kpis").innerHTML = `
    <div class="kpi"><span class="nota">Estudiantes</span><b>${vis.length}</b></div>
    <div class="kpi"><span class="nota">Edad promedio</span><b>${media(edades).toFixed(1)}</b></div>
    <div class="kpi"><span class="nota">Rango de edad</span><b>${Math.floor(Math.min(...edades))}–${Math.floor(Math.max(...edades))}</b></div>
    <div class="kpi"><span class="nota">Grupos</span><b>${grupos.length}</b></div>`;

  // Resumen por dominio
  const filasD = usados.map(d => {
    const v = vis.filter(r => r.dominios[d.id]);
    const niveles = v.map(r => r.dominios[d.id].nivel);
    const esper = media(v.map(r => nivelEsperado(r.participante.edad)));
    const bajo = v.filter(r => r.dominios[d.id].nivel - nivelEsperado(r.participante.edad) <= -1.5).length;
    return { d, n: v.length, m: media(niveles), s: desv(niveles), esper, dif: media(niveles) - esper, bajo };
  });
  $("#tabla-dominios").innerHTML = `<table><thead><tr><th>Habilidad</th><th>n</th><th>Promedio</th><th>Ref. edad</th><th>Bajo la ref.</th></tr></thead><tbody>${filasD.map(f => `
    <tr><td><b style="color:${f.d.color}">${f.d.nombre}</b></td><td class="num">${f.n}</td><td class="num">${f.m.toFixed(1)} <span class="nota">± ${f.s.toFixed(1)}</span></td><td class="num">${f.esper.toFixed(1)}</td><td class="num">${f.bajo} (${Math.round(f.bajo / f.n * 100)} %)</td></tr>`).join("")}</tbody></table>`;

  if (filasD.length >= 3) $("#radar-grupo").innerHTML = radarSVG([
    { valores: filasD.map(f => f.esper), color: "#8a8f98", discontinua: true, opacidad: 0 },
    { valores: filasD.map(f => f.m), color: "#2a5d8f" }
  ], filasD.map(f => ({ nombre: f.d.corto, color: f.d.color })));
  else $("#radar-grupo").innerHTML = `<p class="nota">Se necesitan al menos tres habilidades para el gráfico radial.</p>`;

  const peor = filasD.slice().sort((a, b) => a.dif - b.dif)[0];
  const mejor = filasD.slice().sort((a, b) => b.dif - a.dif)[0];
  $("#sugerencia-grupo").innerHTML = peor ? `
    <h3>Prioridad para el grupo: <span style="color:${peor.d.color}">${peor.d.nombre}</span></h3>
    <ul>${RECOMENDACIONES[peor.d.id].fortalecer.map(x => `<li>${x}</li>`).join("")}</ul>
    ${mejor && mejor !== peor ? `<p class="nota">Fortaleza del grupo: <b>${mejor.d.nombre}</b>. ${RECOMENDACIONES[mejor.d.id].aprovechar}</p>` : ""}` : "";

  // Normas
  const fr = Object.keys(N).sort((a, b) => parseInt(a) - parseInt(b));
  $("#tabla-normas").innerHTML = `<table><thead><tr><th>Edad</th>${DOMINIOS.map(d => `<th style="color:${d.color}">${d.corto}</th>`).join("")}</tr></thead><tbody>${fr.map(f => `
    <tr><td><b>${f} años</b></td>${DOMINIOS.map(d => { const x = N[f][d.id]; return `<td class="num">${x ? `${x.m.toFixed(1)} ± ${x.s.toFixed(1)}<br><span class="nota">n=${x.n}${x.ok ? " ✓" : ""}</span>` : "—"}</td>`; }).join("")}</tr>`).join("")}</tbody></table>
    <p class="nota">✓ = franja con datos suficientes para calcular percentiles locales.</p>`;

  // Estudiantes
  $("#tabla-est").innerHTML = `<table><thead><tr><th>Código</th><th>Edad</th><th>Grado</th><th>Área</th><th>Grupo</th>${usados.map(d => `<th style="color:${d.color}">${d.corto}</th>`).join("")}<th>CI est.</th><th>Fortaleza</th><th>A fortalecer</th></tr></thead><tbody>${vis.map((R) => {
    const { filas } = clasificar(R);
    const f = filas.filter(x => x.relativo[0] === "alta").map(x => x.d.corto).join(", ") || "—";
    const b = filas.filter(x => x.relativo[0] === "baja" || (x.vsEdad[0] === "baja" && x.relativo[0] !== "alta")).map(x => x.d.corto).join(", ") || "—";
    return `<tr class="fila-est" data-i="${DATOS.indexOf(R)}"><td><b>${esc(R.participante.codigo)}</b></td><td class="num">${R.participante.edad.toFixed(1)}</td><td>${esc(R.participante.grado)}</td><td>${esc(R.participante.area)}</td><td>${esc(R.participante.grupo)}</td>${usados.map(d => {
      const r = R.dominios[d.id]; if (!r) return `<td class="nv">—</td>`;
      const dif = r.nivel - nivelEsperado(R.participante.edad);
      const col = dif <= -1.5 ? "var(--mal)" : dif >= 1.5 ? "var(--ok)" : "var(--tinta)";
      const p = percentil(R, d.id, N);
      return `<td class="nv" style="color:${col}">${r.nivel.toFixed(1)}${p !== null ? `<br><span class="nota">(P${p})</span>` : ""}</td>`;
    }).join("")}<td class="nv">${(() => { const e = estimarCI(R, N[franja(R.participante.edad)]); return e ? `${e.ci}<br><span class="nota">${e.min}–${e.max}</span>` : "—"; })()}</td><td>${f}</td><td>${b}</td></tr>`;
  }).join("")}</tbody></table>`;
  document.querySelectorAll(".fila-est").forEach(tr => tr.onclick = () => verIndividual(DATOS[+tr.dataset.i]));
}

function verIndividual(R) {
  $("#informe-ind").innerHTML = construirInforme(R, normas()[franja(R.participante.edad)]);
  $("#vista-grupo").classList.add("oculto");
  $("#vista-individual").classList.remove("oculto");
  window.scrollTo(0, 0);
}
$("#b-volver").onclick = () => { $("#vista-individual").classList.add("oculto"); $("#vista-grupo").classList.remove("oculto"); };

function descargar(nombre, contenido, tipo) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$("#b-csv").onclick = () => {
  const N = normas();
  const cab = ["codigo", "edad", "franja", "nivel", "area", "grupo", "fecha", "minutos"].concat(...IDS.map(id => [`${id}_nivel`, `${id}_ref_edad`, `${id}_percentil_local`]), ["ci_estimado", "ci_min", "ci_max", "ci_base"]);
  const filas = DATOS.map(R => {
    const p = R.participante;
    const base = [p.codigo, p.edad.toFixed(2), franja(p.edad), p.grado, p.area, p.grupo, R.fecha.slice(0, 10), R.minutos ?? ""];
    IDS.forEach(id => {
      const r = R.dominios[id];
      base.push(r ? r.nivel : "", r ? nivelEsperado(p.edad).toFixed(1) : "", r ? (percentil(R, id, N) ?? "") : "");
    });
    const e = estimarCI(R, N[franja(p.edad)]);
    base.push(e ? e.ci : "", e ? e.min : "", e ? e.max : "", e ? e.base : "");
    return base;
  });
  const csv = [cab].concat(filas).map(f => f.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
  descargar(`perfil_cognitivo_grupo_${new Date().toISOString().slice(0, 10)}.csv`, "﻿" + csv, "text/csv");
};
$("#b-json").onclick = () => descargar(`perfil_cognitivo_todos_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(DATOS, null, 2), "application/json");
