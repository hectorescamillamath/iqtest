// Construcción del informe individual (también lo usa el panel docente).

function clasificar(R) {
  const ids = Object.keys(R.dominios);
  const media = ids.reduce((s, id) => s + R.dominios[id].nivel, 0) / ids.length;
  const filas = ids.map(id => {
    const d = DOMINIOS.find(x => x.id === id);
    const r = R.dominios[id];
    const esperado = +nivelEsperado(R.participante.edad).toFixed(1);
    const dif = r.nivel - esperado;
    const vsEdad = dif >= 1.5 ? ["alta", "Por encima de lo esperado"] : dif <= -1.5 ? ["baja", "Por debajo de lo esperado"] : ["media", "Acorde a la edad"];
    const rel = r.nivel - media;
    const relativo = rel >= 1 ? ["alta", "Fortaleza relativa"] : rel <= -1 ? ["baja", "Aspecto a fortalecer"] : ["media", "En su promedio"];
    return { id, d, r, esperado, dif, vsEdad, rel, relativo };
  });
  return { filas, media };
}

function radarSVG(series, ejes, tam = 340) {
  // series: [{valores:[...], color, discontinua, opacidad}], ejes: [{nombre,color}]
  const n = ejes.length, c = tam / 2, R = tam / 2 - 62;
  const pt = (i, v) => { const t = -Math.PI / 2 + i * 2 * Math.PI / n; return [c + R * v / 10 * Math.cos(t), c + R * v / 10 * Math.sin(t)]; };
  let s = `<svg viewBox="0 0 ${tam} ${tam}" width="100%" style="max-width:${tam}px" role="img" aria-label="Gráfico radial del perfil">`;
  [2, 4, 6, 8, 10].forEach(v => { s += `<polygon points="${ejes.map((_, i) => pt(i, v).join(",")).join(" ")}" fill="none" stroke="#dcdad3"/>`; });
  ejes.forEach((e, i) => {
    const [x, y] = pt(i, 10); s += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" stroke="#dcdad3"/>`;
    const [lx, ly] = pt(i, 12.6);
    s += `<text x="${lx}" y="${ly}" font-size="12" text-anchor="middle" dominant-baseline="middle" fill="${e.color}" font-weight="600">${e.nombre}</text>`;
  });
  series.forEach(se => {
    s += `<polygon points="${se.valores.map((v, i) => pt(i, v).join(",")).join(" ")}" fill="${se.color}" fill-opacity="${se.opacidad ?? .18}" stroke="${se.color}" stroke-width="2" ${se.discontinua ? 'stroke-dasharray="5 4"' : ""}/>`;
    if (!se.discontinua) se.valores.forEach((v, i) => { const [x, y] = pt(i, v); s += `<circle cx="${x}" cy="${y}" r="3.5" fill="${se.color}"/>`; });
  });
  return s + "</svg>";
}

function alertasValidez(R) {
  const al = [];
  const tiempos = [];
  Object.values(R.dominios).forEach(d => (d.items || []).forEach(it => tiempos.push(it.ms)));
  if (tiempos.length >= 8) {
    const rapidas = tiempos.filter(t => t < 2000).length / tiempos.length;
    if (rapidas > 0.4) al.push(`El ${Math.round(rapidas * 100)} % de las respuestas de razonamiento se dieron en menos de 2 segundos. Es posible que haya respondido al azar; conviene repetir la prueba con acompañamiento.`);
  }
  const v = R.dominios.velocidad;
  if (v && v.aciertos + v.errores > 0 && v.errores / (v.aciertos + v.errores) > 0.25) al.push("En velocidad cometió muchos errores (más del 25 %): prioriza rapidez sobre precisión. Interprete ese resultado con cautela.");
  return al;
}

function construirInforme(R, normasEdad) {
  const { filas, media } = clasificar(R);
  const p = R.participante;
  const anios = Math.floor(p.edad), meses = Math.round((p.edad - anios) * 12);
  const fuertes = filas.filter(f => f.relativo[0] === "alta");
  const debiles = filas.filter(f => f.relativo[0] === "baja" || (f.vsEdad[0] === "baja" && f.relativo[0] !== "alta"));
  const ordenadas = filas.slice().sort((a, b) => b.r.nivel - a.r.nivel);

  let resumen;
  if (!fuertes.length && !filas.some(f => f.relativo[0] === "baja")) {
    resumen = `El perfil es <b>homogéneo</b>: no hay diferencias marcadas entre habilidades. Su punto más alto es <b>${ordenadas[0].d.nombre.toLowerCase()}</b> y el más bajo <b>${ordenadas[ordenadas.length - 1].d.nombre.toLowerCase()}</b>.`;
  } else {
    resumen = "";
    if (fuertes.length) resumen += `Sus fortalezas relativas están en <b>${fuertes.map(f => f.d.nombre.toLowerCase()).join("</b> y <b>")}</b>. `;
    const bajas = filas.filter(f => f.relativo[0] === "baja");
    if (bajas.length) resumen += `Los aspectos para fortalecer, frente a su propio perfil, son <b>${bajas.map(f => f.d.nombre.toLowerCase()).join("</b> y <b>")}</b>.`;
  }
  const bajoEdad = filas.filter(f => f.vsEdad[0] === "baja");
  if (bajoEdad.length) resumen += ` Frente a la referencia de su edad, ${bajoEdad.length === 1 ? "queda por debajo en" : "quedan por debajo"} <b>${bajoEdad.map(f => f.d.nombre.toLowerCase()).join("</b>, <b>")}</b>.`;

  const alertas = alertasValidez(R);
  const ejes = filas.map(f => ({ nombre: f.d.corto, color: f.d.color }));
  const radar = filas.length >= 3 ? radarSVG([
    { valores: filas.map(f => f.esperado), color: "#8a8f98", discontinua: true, opacidad: 0 },
    { valores: filas.map(f => f.r.nivel), color: "#2a5d8f" }
  ], ejes) : "";

  const detalle = f => {
    if (f.d.modo === "memoria") return `Directo: ${f.r.spanDirecto} · Inverso: ${f.r.spanInverso}`;
    if (f.d.modo === "velocidad") return `${f.r.aciertos} aciertos · ${f.r.errores} errores`;
    return `${f.r.items.filter(i => i.correcta).length}/${f.r.items.length} correctas`;
  };

  const recos = (debiles.length ? debiles : [ordenadas[ordenadas.length - 1]])
    .filter((f, i, a) => a.findIndex(x => x.id === f.id) === i)
    .map(f => `<h3 style="color:${f.d.color}">${f.d.nombre}</h3><ul>${RECOMENDACIONES[f.id].fortalecer.map(x => `<li>${x}</li>`).join("")}</ul>`).join("");
  const aprov = fuertes.map(f => `<li><b>${f.d.nombre}:</b> ${RECOMENDACIONES[f.id].aprovechar}</li>`).join("");

  return `
  <div class="informe-cab">
    <div>
      <p class="etiqueta">Informe individual · orientativo</p>
      <h1>Perfil de habilidades</h1>
    </div>
    <div class="ficha">
      Código: <b>${esc(p.codigo)}</b><br>
      Edad: <b>${anios} años ${meses} meses</b>${p.grado ? ` · Nivel: <b>${esc(p.grado)}</b>` : ""}${p.area ? ` · Área: <b>${esc(p.area)}</b>` : ""}${p.grupo ? ` · Grupo: <b>${esc(p.grupo)}</b>` : ""}<br>
      Fecha: <b>${new Date(R.fecha).toLocaleDateString("es-CO")}</b>${R.minutos ? ` · Duración: <b>${Math.round(R.minutos)} min</b>` : ""}
    </div>
  </div>
  ${alertas.map(a => `<div class="aviso" style="margin:.6rem 0">⚠ ${a}</div>`).join("")}
  <div class="tarjeta"><p style="margin:0">${resumen}</p></div>
  <div class="informe-grid">
    <div class="tarjeta" style="text-align:center">
      ${radar}
      <p class="nota" style="margin:.3rem 0 0"><span style="color:#2a5d8f">━</span> Nivel alcanzado &nbsp; <span style="color:#8a8f98">┅</span> Referencia para la edad</p>
    </div>
    <div class="tarjeta">
      <table>
        <thead><tr><th>Habilidad</th><th>Nivel (1–10)</th><th>Frente a su edad</th><th>En su perfil</th></tr></thead>
        <tbody>${filas.map(f => `
          <tr>
            <td><b style="color:${f.d.color}">${f.d.nombre}</b><br><span class="nota">${detalle(f)}</span></td>
            <td class="num"><b>${f.r.nivel.toFixed(1)}</b><div class="barrita" title="Referencia: ${f.esperado}"><i style="width:${f.r.nivel * 10}%;background:${f.d.color}"></i><b style="left:${f.esperado * 10}%"></b></div></td>
            <td><span class="chip ${f.vsEdad[0]}">${f.vsEdad[1]}</span></td>
            <td><span class="chip ${f.relativo[0]}">${f.relativo[1]}</span></td>
          </tr>`).join("")}</tbody>
      </table>
      <p class="nota">Promedio personal: ${media.toFixed(1)}. La línea negra de cada barra marca la referencia provisional para su edad.</p>
    </div>
  </div>
  <div class="tarjeta reco">
    <h2 style="margin-top:0">Sugerencias para el trabajo en el aula</h2>
    ${recos}
    ${aprov ? `<h3>Cómo aprovechar sus fortalezas</h3><ul>${aprov}</ul>` : ""}
  </div>
  ${bloqueCI(R, normasEdad)}
  <div class="aviso">
    Este perfil es una <b>fotografía de un momento</b>: influyen el cansancio, la motivación y la familiaridad con este tipo de tareas. Los niveles se comparan con una referencia provisional, no con baremos estandarizados. No equivale a un CI ni sustituye una evaluación psicológica profesional. Cuando haya dudas sobre necesidades educativas especiales, remita a orientación escolar.
  </div>`;
}


// ---------- Estimado de CI (orientativo) ----------
// Ponderación tomada de la composición usual del CI total de las escalas Wechsler (WISC-V):
// 7 subpruebas → comprensión verbal 2, razonamiento fluido 2 (aquí: abstracto + numérico),
// visoespacial 1, memoria de trabajo 1, velocidad de procesamiento 1.
const PESOS_CI = { verbal: 2, abstracto: 1, numerico: 1, espacial: 1, memoria: 1, velocidad: 1 };
const DE_PROVISIONAL = 1.5;   // desviación típica supuesta del nivel dentro de una misma edad
const R_MEDIA = 0.45;         // correlación media supuesta entre pruebas (para escalar el compuesto)

function estimarCI(R, normasEdad) {
  const ids = Object.keys(PESOS_CI).filter(id => R.dominios[id]);
  if (ids.length < 4) return null;
  let local = true;
  const z = ids.map(id => {
    const nf = normasEdad && normasEdad[id];
    let v;
    if (nf && nf.ok) v = (R.dominios[id].nivel - nf.m) / nf.s;
    else { local = false; v = (R.dominios[id].nivel - nivelEsperado(R.participante.edad)) / DE_PROVISIONAL; }
    return U.clamp(v, -3, 3);
  });
  const w = ids.map(id => PESOS_CI[id]);
  const num = z.reduce((s, zi, i) => s + w[i] * zi, 0);
  let den = 0;
  for (let i = 0; i < w.length; i++) for (let j = 0; j < w.length; j++) den += w[i] * w[j] * (i === j ? 1 : R_MEDIA);
  const zc = num / Math.sqrt(den);
  const ci = Math.round(U.clamp(100 + 15 * zc, 55, 145));
  const margen = (local ? 9 : 12) + (ids.length < 6 ? 3 : 0);
  return { ci, min: Math.max(40, ci - margen), max: Math.min(160, ci + margen), base: local ? "normas locales" : "referencia provisional", completo: ids.length === 6, n: ids.length };
}
function categoriaCI(ci) {
  if (ci >= 130) return "Muy superior al promedio";
  if (ci >= 120) return "Superior al promedio";
  if (ci >= 110) return "Promedio alto";
  if (ci >= 90) return "Promedio";
  if (ci >= 80) return "Promedio bajo";
  return "Por debajo del promedio (requiere confirmación profesional)";
}
function bloqueCI(R, normasEdad) {
  const e = estimarCI(R, normasEdad);
  if (!e) return `<div class="tarjeta"><h2 style="margin-top:0">Estimado de cociente intelectual</h2><p class="nota">Se necesitan al menos cuatro pruebas para calcular un estimado.</p></div>`;
  const dudoso = alertasValidez(R).length > 0;
  return `<div class="tarjeta">
    <h2 style="margin-top:0">Estimado de cociente intelectual (orientativo)</h2>
    <div class="ci">
      <div><div class="valor">≈ ${e.ci}</div><div class="rango">Rango probable: ${e.min} – ${e.max}</div></div>
      <div><span class="chip media" style="font-size:.9rem">${categoriaCI(e.ci)}</span><br>
      <span class="nota">Escala de media 100 y desviación 15 · calculado con ${e.base}${e.completo ? "" : ` · solo ${e.n} de 6 pruebas`}</span></div>
    </div>
    ${dudoso ? `<p class="nota" style="color:var(--mal)">Hay alertas de validez en esta aplicación: el estimado es poco confiable.</p>` : ""}
    <p class="nota" style="margin-bottom:0">Se combina el nivel de cada prueba frente a su edad con la ponderación usual del CI total de las escalas Wechsler (verbal ×2; abstracto, numérico, visoespacial, memoria y velocidad ×1). Es una aproximación: esta herramienta no está estandarizada, por lo que el número puede alejarse varios puntos del que daría una prueba clínica. No lo use para clasificar ni lo comunique al estudiante como su «CI».</p>
  </div>`;
}

function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
