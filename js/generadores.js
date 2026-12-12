// Generadores procedimentales de ítems. Cada llamada crea un ítem nuevo,
// así que dos estudiantes (o dos aplicaciones) no ven las mismas preguntas.

const U = {
  rand: (a, b) => Math.floor(Math.random() * (b - a + 1)) + a,
  pick: arr => arr[Math.floor(Math.random() * arr.length)],
  shuffle: arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  clamp: (x, a, b) => Math.max(a, Math.min(b, x)),
  uid: (() => { let n = 0; return () => "u" + (++n); })()
};

/* ======================= MATRICES (razonamiento abstracto) ======================= */
const Matrices = (() => {
  const FORMAS = ["circulo", "cuadrado", "triangulo", "rombo", "hexagono", "estrella"];
  const RELLENOS = ["vacio", "rayado", "solido"];
  const TAMANOS = [0.55, 0.75, 0.95];
  const CANTIDADES = [1, 2, 3];
  const ATRIBUTOS = ["forma", "cantidad", "relleno", "tamano"];
  const REGLAS_POR_NIVEL = {
    1: ["fila"], 2: ["latinA"],
    3: ["fila", "fila"], 4: ["fila", "latinA"], 5: ["latinA", "latinB"],
    6: ["fila", "latinA", "latinB"], 7: ["latinA", "latinA", "latinB"], 8: ["latinA", "latinB", "latinB"],
    9: ["fila", "latinA", "latinB", "latinA"], 10: ["latinA", "latinB", "latinA", "latinB"]
  };

  function indice(regla, perm, r, c) {
    if (regla === "fila") return perm[c];
    if (regla === "latinA") return perm[(r + c) % 3];
    return perm[(c - r + 3) % 3];
  }

  function generar(nivel) {
    const reglas = REGLAS_POR_NIVEL[U.clamp(nivel, 1, 10)];
    const formas = U.shuffle(FORMAS).slice(0, 3);
    const valores = { forma: formas, cantidad: CANTIDADES, relleno: RELLENOS, tamano: TAMANOS };
    const atrs = U.shuffle(ATRIBUTOS);
    const plan = {};
    atrs.forEach((a, i) => {
      plan[a] = i < reglas.length
        ? { regla: reglas[i], perm: U.shuffle([0, 1, 2]) }
        : { regla: "constante", v: U.rand(0, 2) };
    });
    // Con cantidad constante y tamaño variable se ve mejor una sola figura grande
    if (plan.cantidad.regla === "constante" && plan.tamano.regla !== "constante") plan.cantidad.v = 0;

    const celda = (r, c) => {
      const o = {};
      ATRIBUTOS.forEach(a => { o[a] = plan[a].regla === "constante" ? plan[a].v : indice(plan[a].regla, plan[a].perm, r, c); });
      return o;
    };
    const grid = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) grid.push(celda(r, c));
    const correcta = grid[8];
    const clave = o => ATRIBUTOS.map(a => o[a]).join("-");

    // Distractores: celdas vecinas (errores típicos) y variantes de un atributo
    const cand = [grid[7], grid[6], grid[5], grid[2]];
    const variables = atrs.filter(a => plan[a].regla !== "constante");
    const orden = variables.concat(atrs.filter(a => plan[a].regla === "constante"));
    orden.forEach(a => [0, 1, 2].forEach(v => { if (v !== correcta[a]) cand.push({ ...correcta, [a]: v }); }));
    const vistas = new Set([clave(correcta)]);
    const distractores = [];
    for (const d of cand) {
      const k = clave(d);
      if (!vistas.has(k)) { vistas.add(k); distractores.push(d); }
      if (distractores.length === 5) break;
    }
    const opciones = U.shuffle([{ celda: correcta, correcta: true }].concat(distractores.map(d => ({ celda: d, correcta: false }))));
    return {
      enunciado: "¿Qué figura completa el cuadro? Observa cómo cambian las figuras en cada fila y en cada columna.",
      visual: dibujarMatriz(grid, valores),
      opciones: opciones.map(o => ({ html: dibujarCelda(o.celda, valores, 80), correcta: o.correcta })),
      tipoOpciones: "figura",
      detalle: reglas.join("+")
    };
  }

  function forma(tipo, cx, cy, r, relleno, patronId) {
    const fill = relleno === "solido" ? "#1d2430" : relleno === "rayado" ? `url(#${patronId})` : "none";
    const st = `fill="${fill}" stroke="#1d2430" stroke-width="2"`;
    const poli = pts => `<polygon points="${pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" ")}" ${st}/>`;
    const reg = (n, rot) => Array.from({ length: n }, (_, i) => { const t = rot + i * 2 * Math.PI / n; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
    switch (tipo) {
      case "circulo": return `<circle cx="${cx}" cy="${cy}" r="${r * 0.9}" ${st}/>`;
      case "cuadrado": return `<rect x="${cx - r * 0.78}" y="${cy - r * 0.78}" width="${r * 1.56}" height="${r * 1.56}" ${st}/>`;
      case "triangulo": return poli(reg(3, -Math.PI / 2).map(([x, y]) => [x, y + r * 0.15]));
      case "rombo": return poli(reg(4, -Math.PI / 2));
      case "hexagono": return poli(reg(6, 0));
      case "estrella": {
        const pts = [];
        for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * 0.45 : r; pts.push([cx + rr * Math.cos(t), cy + rr * Math.sin(t)]); }
        return poli(pts);
      }
    }
  }

  function dibujarCelda(c, valores, tam) {
    const id = U.uid();
    const n = valores.cantidad[c.cantidad];
    const f = valores.tamano[c.tamano];
    const tipo = valores.forma[c.forma];
    const rel = valores.relleno[c.relleno];
    const posiciones = n === 1 ? [[50, 50, 34]] : n === 2 ? [[28, 50, 20], [72, 50, 20]] : [[50, 28, 18], [28, 70, 18], [72, 70, 18]];
    const figuras = posiciones.map(([x, y, r]) => forma(tipo, x, y, r * f, rel, id)).join("");
    return `<svg width="${tam}" height="${tam}" viewBox="0 0 100 100" aria-hidden="true">
      <defs><pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#1d2430" stroke-width="2"/></pattern></defs>${figuras}</svg>`;
  }

  function dibujarMatriz(grid, valores) {
    return `<div class="matriz">${grid.map((c, i) => i === 8 ? `<div class="celda vacia">?</div>` : `<div class="celda">${dibujarCelda(c, valores, 88)}</div>`).join("")}</div>`;
  }
  return { generar };
})();

/* ======================= SERIES (razonamiento numérico) ======================= */
const Series = (() => {
  const plantillas = {
    1: () => { const a = U.rand(1, 10), d = U.rand(1, 3); return { t: [0, 1, 2, 3, 4].map(i => a + i * d), r: a + 5 * d, d }; },
    2: () => { const d = U.pick([-9, -7, -5, -4, -3, 4, 5, 6, 7, 8, 9]); const a = d < 0 ? U.rand(50, 80) : U.rand(1, 20); return { t: [0, 1, 2, 3, 4].map(i => a + i * d), r: a + 5 * d, d }; },
    3: () => { const q = U.pick([2, 3]), a = U.rand(1, q === 2 ? 5 : 3); const t = [0, 1, 2, 3, 4].map(i => a * q ** i); return { t, r: a * q ** 5, d: t[4] - t[3] }; },
    4: () => { const p = U.rand(3, 9), q = U.pick([-1, 1]) * U.rand(1, 4), a = U.rand(2, 15); const t = [a]; for (let i = 1; i < 6; i++) t.push(t[i - 1] + (i % 2 ? p : q)); return { t, r: t[5] + p, d: p }; },
    5: () => { let k = U.rand(1, 3), a = U.rand(1, 10); const t = [a]; for (let i = 1; i < 6; i++) t.push(t[i - 1] + k + i - 1); return { t, r: t[5] + k + 5, d: k + 4 }; },
    6: () => {
      if (Math.random() < .5) { const s = U.rand(1, 4), c = U.rand(-3, 5); const t = [0, 1, 2, 3, 4].map(i => (s + i) ** 2 + c); return { t, r: (s + 5) ** 2 + c, d: t[4] - t[3] }; }
      const a = U.rand(1, 4), c = U.pick([1, -1, 2]); const t = [a]; for (let i = 1; i < 5; i++) t.push(t[i - 1] * 2 + c); return { t, r: t[4] * 2 + c, d: t[4] - t[3] };
    },
    7: () => { const a = U.rand(1, 9), b = U.rand(20, 40), d1 = U.rand(2, 5), d2 = U.pick([-3, -2, 2, 3, 4]); const t = []; for (let i = 0; i < 7; i++) t.push(i % 2 ? b + ((i - 1) / 2) * d2 : a + (i / 2) * d1); return { t, r: b + 3 * d2, d: d2 }; },
    8: () => { const x = U.rand(1, 5), y = U.rand(1, 6); const t = [x, y]; for (let i = 2; i < 7; i++) t.push(t[i - 1] + t[i - 2]); return { t, r: t[5] + t[6], d: t[5] }; },
    9: () => {
      if (Math.random() < .5) { const a = U.rand(1, 10), d = U.rand(1, 3); const t = [a]; for (let i = 0; i < 5; i++) t.push(t[i] + d * 2 ** i); return { t, r: t[5] + d * 32, d: d * 16 }; }
      const k = U.pick([2, 3]), c = U.rand(1, 3), a = U.rand(2, 4); const t = [a]; for (let i = 1; i < 5; i++) t.push(t[i - 1] * k - c); return { t, r: t[4] * k - c, d: t[4] - t[3] };
    },
    10: () => {
      const tipo = U.rand(0, 2);
      if (tipo === 0) { const s = U.rand(2, 4), d = U.rand(-6, 1), a = U.rand(5, 30); const t = [a]; let dd = d; for (let i = 1; i < 6; i++) { t.push(t[i - 1] + dd); dd += s; } return { t, r: t[5] + dd, d: dd - s }; }
      if (tipo === 1) { const a = U.rand(1, 5), c = U.rand(2, 5); const t = [a]; for (let i = 1; i < 7; i++) t.push(i % 2 ? t[i - 1] * 2 : t[i - 1] + c); return { t, r: t[6] * 2, d: c }; }
      const s = U.rand(1, 3), c = U.rand(-2, 3); const t = [0, 1, 2, 3, 4].map(i => (s + i) ** 3 + c); return { t, r: (s + 5) ** 3 + c, d: t[4] - t[3] };
    }
  };

  function generar(nivel) {
    let s;
    do { s = plantillas[U.clamp(nivel, 1, 10)](); } while (Math.abs(s.r) > 2000);
    const c = s.r, ult = s.t[s.t.length - 1];
    const cand = [c + 1, c - 1, c + 2, c - 2, ult + s.d, ult + (s.t[1] - s.t[0]), c + s.d, c - s.d, ult * 2, c + 10, c - 10];
    const set = new Set([c]); const dis = [];
    for (const x of U.shuffle(cand)) { if (Number.isInteger(x) && !set.has(x) && x !== ult) { set.add(x); dis.push(x); } if (dis.length === 4) break; }
    while (dis.length < 4) { const x = c + U.rand(-15, 15); if (!set.has(x)) { set.add(x); dis.push(x); } }
    const opciones = U.shuffle([{ html: String(c), correcta: true }].concat(dis.map(x => ({ html: String(x), correcta: false }))));
    return {
      enunciado: "¿Qué número sigue en la secuencia?",
      visual: `<div class="serie">${s.t.map(n => `<span>${n}</span>`).join("")}<span class="hueco">?</span></div>`,
      opciones, tipoOpciones: "texto"
    };
  }
  return { generar };
})();

/* ======================= ROTACIÓN (visoespacial) ======================= */
const Rotacion = (() => {
  const CELDAS = { 1: 4, 2: 5, 3: 5, 4: 6, 5: 6, 6: 7, 7: 7, 8: 8, 9: 8, 10: 9 };
  const norm = pts => { const mx = Math.min(...pts.map(p => p[0])), my = Math.min(...pts.map(p => p[1])); return pts.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); };
  const key = pts => norm(pts).map(p => p.join(",")).join(";");
  const rot = pts => pts.map(([x, y]) => [y, -x]);
  const rotK = (pts, k) => { let p = pts; for (let i = 0; i < k; i++) p = rot(p); return norm(p); };
  const espejo = pts => norm(pts.map(([x, y]) => [-x, y]));
  const giros = pts => [0, 1, 2, 3].map(k => key(rotK(pts, k)));
  const todasClaves = pts => giros(pts).concat(giros(espejo(pts)));

  function crecer(n) {
    const s = [[0, 0]]; const has = (x, y) => s.some(p => p[0] === x && p[1] === y);
    while (s.length < n) {
      const [x, y] = U.pick(s); const [dx, dy] = U.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      if (!has(x + dx, y + dy)) s.push([x + dx, y + dy]);
    }
    return norm(s);
  }
  function quiral(n) {
    for (let i = 0; i < 200; i++) { const p = crecer(n); const g = giros(p); if (!g.includes(key(espejo(p)))) return p; }
    return [[0, 0], [1, 0], [2, 0], [2, 1]]; // L de respaldo
  }
  function conectado(pts) {
    const k = new Set(pts.map(p => p.join(","))); const vis = new Set([pts[0].join(",")]); const pila = [pts[0]];
    while (pila.length) { const [x, y] = pila.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const kk = (x + dx) + "," + (y + dy); if (k.has(kk) && !vis.has(kk)) { vis.add(kk); pila.push([x + dx, y + dy]); } } }
    return vis.size === pts.length;
  }
  function parecida(p) {
    const prohibidas = new Set(todasClaves(p));
    for (let i = 0; i < 300; i++) {
      const q = p.slice(); q.splice(U.rand(0, q.length - 1), 1);
      const [x, y] = U.pick(q); const [dx, dy] = U.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      if (q.some(c => c[0] === x + dx && c[1] === y + dy)) continue;
      q.push([x + dx, y + dy]);
      if (conectado(q) && !prohibidas.has(key(q))) return norm(q);
    }
    return null;
  }
  function dibujar(pts, tam, color) {
    const w = Math.max(...pts.map(p => p[0])) + 1, h = Math.max(...pts.map(p => p[1])) + 1;
    const c = Math.floor((tam - 8) / Math.max(w, h, 3));
    const ox = (tam - w * c) / 2, oy = (tam - h * c) / 2;
    return `<svg width="${tam}" height="${tam}" viewBox="0 0 ${tam} ${tam}" aria-hidden="true">${pts.map(([x, y]) => `<rect x="${ox + x * c}" y="${oy + y * c}" width="${c}" height="${c}" fill="${color}" stroke="#fff" stroke-width="2" rx="2"/>`).join("")}</svg>`;
  }
  function generar(nivel) {
    nivel = U.clamp(nivel, 1, 10);
    const p = quiral(CELDAS[nivel]);
    const nOps = nivel >= 5 ? 5 : 4;
    const kOk = U.rand(1, 3);
    const correcta = rotK(p, kOk);
    const esp = espejo(p);
    let cand = U.shuffle([0, 1, 2, 3]).map(k => rotK(esp, k));
    if (nivel >= 6) { const q = parecida(p); if (q) cand = [rotK(q, U.rand(0, 3))].concat(cand); }
    // Formas con simetría tienen orientaciones repetidas: se completan con figuras parecidas
    for (let i = 0; i < 6; i++) { const q = parecida(p); if (q) cand.push(rotK(q, U.rand(0, 3))); }
    const vistas = new Set([key(correcta)]);
    const dis = [];
    for (const d of cand) { const k = key(d); if (!vistas.has(k)) { vistas.add(k); dis.push(d); } if (dis.length === nOps - 1) break; }
    const opciones = U.shuffle([{ pts: correcta, correcta: true }].concat(dis.map(d => ({ pts: d, correcta: false }))));
    return {
      enunciado: "¿Cuál de las opciones es la MISMA figura del modelo, solo que girada? (Las demás están reflejadas como en un espejo o cambiadas).",
      visual: `<div class="modelo"><div class="caja">${dibujar(p, 150, "#2e7d6f")}</div></div>`,
      opciones: opciones.map(o => ({ html: dibujar(o.pts, 100, "#5f6b7a"), correcta: o.correcta })),
      tipoOpciones: "figura"
    };
  }
  return { generar };
})();

/* ======================= PARES (velocidad de procesamiento) ======================= */
const Pares = (() => {
  const SIMB = ["#", "%", "&", "@", "$", "+", "=", "?", "*", "/", "<", ">"];
  function generar() {
    const a = Array.from({ length: 4 }, () => U.pick(SIMB));
    const iguales = Math.random() < 0.5;
    let b = a.slice();
    if (!iguales) {
      if (Math.random() < 0.6) { const i = U.rand(0, 3); let s; do { s = U.pick(SIMB); } while (s === a[i]); b[i] = s; }
      else { const i = U.rand(0, 2); if (a[i] === a[i + 1]) { b[i] = SIMB.find(s => s !== a[i]); } else { [b[i], b[i + 1]] = [b[i + 1], b[i]]; } }
    }
    return { a: a.join(""), b: b.join(""), iguales: a.join("") === b.join("") };
  }
  return { generar };
})();
