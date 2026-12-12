// Flujo principal de la aplicación.
const $ = s => document.querySelector(s);
const VERSION = "1.0";
const E = { participante: null, config: null, cola: [], idx: 0, dominios: {} };

function mostrar(id) {
  document.querySelectorAll(".pantalla").forEach(p => p.classList.remove("activa"));
  $("#" + id).classList.add("activa");
  window.scrollTo(0, 0);
}
function progreso(fraccionDominio = 0) {
  const pct = ((E.idx + fraccionDominio) / E.cola.length) * 100;
  $("#barra-progreso").style.width = pct + "%";
  $("#barra-progreso-item").style.width = pct + "%";
}
function hablar(texto) {
  try {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texto); u.lang = "es-CO"; u.rate = 0.95;
    const voz = speechSynthesis.getVoices().find(v => v.lang.startsWith("es"));
    if (voz) u.voice = voz;
    speechSynthesis.speak(u);
  } catch (e) { /* sin voz */ }
}
const esperar = ms => new Promise(r => setTimeout(r, ms));
function edadDesde(fecha) {
  const n = new Date(fecha + "T00:00:00"), h = new Date();
  return (h - n) / (365.2425 * 24 * 3600 * 1000);
}

/* ---------- Inicio ---------- */
$("#lista-dominios").innerHTML = DOMINIOS.map(d =>
  `<label class="check"><input type="checkbox" value="${d.id}" checked> <span><b style="color:${d.color}">${d.nombre}</b><br><span class="nota">${d.describe}</span></span></label>`).join("");

$("#f-nacimiento").addEventListener("change", () => {
  const v = $("#f-nacimiento").value; if (!v) return;
  const e = edadDesde(v);
  $("#edad-calculada").textContent = e > 0 ? `Edad: ${Math.floor(e)} años y ${Math.floor((e % 1) * 12)} meses. La prueba empezará en un nivel acorde a esta edad y se ajustará según sus respuestas.` : "Revise la fecha.";
});

$("#f-grado").addEventListener("change", () => {
  const uni = ["Pregrado", "Posgrado"].includes($("#f-grado").value);
  $("#campo-area").hidden = !uni; $("#f-area").required = uni;
  if (!uni) $("#f-area").value = "";
});

let relojTimer = null;
function iniciarReloj() {
  const el = $("#reloj-sesion"); el.hidden = false;
  const t0 = Date.now();
  const pinta = () => { const s = Math.floor((Date.now() - t0) / 1000); el.textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  pinta(); relojTimer = setInterval(pinta, 1000);
}
function detenerReloj() { clearInterval(relojTimer); $("#reloj-sesion").hidden = true; }

$("#form-datos").addEventListener("submit", ev => {
  ev.preventDefault();
  const edad = edadDesde($("#f-nacimiento").value);
  if (!(edad >= 6 && edad < 100)) { alertaSuave("La herramienta está pensada para participantes desde los 6 años. Revise la fecha de nacimiento."); return; }
  const doms = [...document.querySelectorAll("#lista-dominios input:checked")].map(i => i.value);
  if (!doms.length) { alertaSuave("Seleccione al menos una prueba."); return; }
  E.participante = { codigo: $("#f-codigo").value.trim(), edad: +edad.toFixed(3), grado: $("#f-grado").value, area: $("#f-area").value, grupo: $("#f-grupo").value.trim() };
  E.config = { items: $("#f-duracion").value === "corta" ? 8 : 12, voz: $("#f-voz").checked, duracion: $("#f-duracion").value };
  E.cola = DOMINIOS.filter(d => doms.includes(d.id));
  E.idx = 0; E.dominios = {}; Verbal.reiniciar();
  E.inicio = new Date().toISOString();
  if ($("#f-reloj").checked) iniciarReloj();
  instrucciones();
});
function alertaSuave(msg) { $("#edad-calculada").innerHTML = `<span style="color:var(--mal)">${msg}</span>`; }

/* ---------- Instrucciones + práctica ---------- */
function instrucciones() {
  const d = E.cola[E.idx];
  progreso();
  $("#instr-contador").textContent = `Prueba ${E.idx + 1} de ${E.cola.length}`;
  $("#instr-titulo").textContent = d.nombre;
  $("#instr-titulo").style.color = d.color;
  $("#instr-texto").innerHTML = `<p style="margin:0">${d.instrucciones}</p>`;
  mostrar("pantalla-instrucciones");
  if (E.config.voz) hablar(d.instrucciones);
}
$("#btn-escuchar").onclick = () => hablar(E.cola[E.idx].instrucciones);
$("#btn-practica").onclick = () => {
  try { speechSynthesis.cancel(); } catch (e) { }
  const d = E.cola[E.idx];
  if (d.modo === "adaptativo") practicaAdaptativa(d);
  else if (d.modo === "memoria") pruebaMemoria(d);
  else pruebaVelocidad(d);
};

/* ---------- Ítems de opción múltiple ---------- */
function pintarItem(d, item, etiqueta, alResponder) {
  $("#item-dominio").textContent = d.nombre;
  $("#item-dominio").style.color = d.color;
  $("#item-contador").textContent = etiqueta;
  $("#item-retro").textContent = ""; $("#item-retro").className = "retro";
  const letras = "ABCDEF";
  $("#item-cuerpo").innerHTML = `
    <p class="enunciado">${item.enunciado}</p>
    ${item.visual || ""}
    <div class="opciones ${item.tipoOpciones === "texto" ? "texto" : ""}">
      ${item.opciones.map((o, i) => `<button class="opcion" data-i="${i}"><span class="letra">${letras[i]}</span>${o.html}</button>`).join("")}
    </div>`;
  mostrar("pantalla-item");
  const t0 = performance.now();
  let respondido = false;
  const responder = i => {
    if (respondido) return; respondido = true;
    document.removeEventListener("keydown", teclas);
    alResponder(i, Math.round(performance.now() - t0));
  };
  const teclas = ev => { const i = letras.indexOf(ev.key.toUpperCase()); const n = "123456".indexOf(ev.key); const k = i >= 0 ? i : n; if (k >= 0 && k < item.opciones.length) responder(k); };
  document.addEventListener("keydown", teclas);
  document.querySelectorAll(".opcion").forEach(b => b.onclick = () => responder(+b.dataset.i));
}

function practicaAdaptativa(d) {
  const item = d.generar(1);
  pintarItem(d, item, "Ejemplo de práctica", i => {
    const btns = document.querySelectorAll(".opcion");
    const ok = item.opciones[i].correcta;
    item.opciones.forEach((o, j) => { if (o.correcta) btns[j].classList.add("correcta"); });
    if (!ok) btns[i].classList.add("incorrecta");
    const r = $("#item-retro");
    r.className = "retro " + (ok ? "ok" : "mal");
    r.innerHTML = (ok ? "¡Correcto! " : "La respuesta correcta está marcada en verde. ") +
      `<br><button class="btn primario" style="margin-top:.8rem" id="btn-empezar">Comenzar la prueba</button>`;
    $("#btn-empezar").onclick = () => pruebaAdaptativa(d);
  });
}

function pruebaAdaptativa(d) {
  let nivel = nivelInicial(E.participante.edad);
  const items = [];
  const siguiente = () => {
    if (items.length >= E.config.items) return terminarAdaptativa(d, items);
    progreso(items.length / E.config.items);
    const item = d.generar(nivel);
    const nivelItem = item.nivelReal ?? nivel;
    pintarItem(d, item, `${items.length + 1} de ${E.config.items}`, async (i, ms) => {
      const correcta = item.opciones[i].correcta;
      items.push({ nivel: nivelItem, correcta, ms });
      document.querySelectorAll(".opcion")[i].style.borderColor = "var(--acento)";
      nivel = U.clamp(nivel + (correcta ? 1 : -1), 1, 10);
      await esperar(250);
      siguiente();
    });
  };
  siguiente();
}

function estimarNivel(items) {
  // Escalera 1-arriba/1-abajo: converge al nivel en que acierta ~50 %.
  const desde = Math.floor(items.length / 3);
  const tramo = items.slice(desde);
  const media = tramo.reduce((s, it) => s + it.nivel, 0) / tramo.length;
  const pc = tramo.filter(it => it.correcta).length / tramo.length;
  return +U.clamp(media + (pc - 0.5), 1, 10).toFixed(1);
}
function terminarAdaptativa(d, items) {
  E.dominios[d.id] = { nivel: estimarNivel(items), items };
  siguienteDominio();
}

/* ---------- Memoria de trabajo (dígitos) ---------- */
async function pruebaMemoria(d) {
  const ensayos = [];
  const fase = async (inverso) => {
    // Ensayo de práctica
    await pantallaMensaje(d, inverso ? "Segunda parte: al REVÉS" : "Primera parte: en el MISMO orden",
      inverso ? "Ejemplo: si ves 3 – 8, escribes 83." : "Ejemplo: si ves 3 – 8, escribes 38.", "Hacer un ejemplo");
    let okPractica = false;
    for (let intento = 0; intento < 3 && !okPractica; intento++) {
      const r = await ensayoDigitos(d, 2, inverso, "Ejemplo");
      okPractica = r.correcta;
      await pantallaMensaje(d, r.correcta ? "¡Correcto!" : "No fue así", r.correcta ? "Ahora empieza la prueba." : `La respuesta era ${r.esperada}. ${intento < 2 ? "Intentemos otro ejemplo." : "Sigamos con la prueba."}`, "Continuar");
    }
    let largo = inverso ? 2 : 3, max = inverso ? 1 : 2;
    while (largo <= (inverso ? 8 : 9)) {
      let aciertos = 0;
      for (let k = 0; k < 2; k++) {
        progreso((inverso ? 0.5 : 0) + Math.min(0.45, (largo - 2) * 0.07));
        const r = await ensayoDigitos(d, largo, inverso, `${inverso ? "Al revés" : "Mismo orden"} · ${largo} números`);
        ensayos.push({ inverso, largo, correcta: r.correcta, ms: r.ms });
        if (r.correcta) aciertos++;
      }
      if (!aciertos) break;
      max = largo; largo++;
    }
    return max;
  };
  const spanDirecto = await fase(false);
  const spanInverso = await fase(true);
  const nivel = +U.clamp(spanDirecto + spanInverso - 5, 1, 10).toFixed(1);
  E.dominios[d.id] = { nivel, spanDirecto, spanInverso, ensayos };
  siguienteDominio();
}

function pantallaMensaje(d, titulo, texto, boton) {
  return new Promise(res => {
    $("#item-dominio").textContent = d.nombre; $("#item-dominio").style.color = d.color;
    $("#item-contador").textContent = ""; $("#item-retro").textContent = "";
    $("#item-cuerpo").innerHTML = `<div class="tarjeta" style="text-align:center"><h2>${titulo}</h2><p>${texto}</p><button class="btn primario" id="btn-msj">${boton}</button></div>`;
    mostrar("pantalla-item");
    $("#btn-msj").focus();
    $("#btn-msj").onclick = () => res();
  });
}

async function ensayoDigitos(d, largo, inverso, etiqueta) {
  const seq = [];
  while (seq.length < largo) { const x = U.rand(1, 9); if (x !== seq[seq.length - 1]) seq.push(x); }
  $("#item-contador").textContent = etiqueta;
  $("#item-cuerpo").innerHTML = `<p class="enunciado" style="text-align:center">Observa con atención…</p><div class="digito" id="dig"></div>`;
  await esperar(900);
  for (const x of seq) { $("#dig").textContent = x; await esperar(1000); $("#dig").textContent = ""; await esperar(250); }
  const esperada = (inverso ? seq.slice().reverse() : seq).join("");
  return new Promise(res => {
    $("#item-cuerpo").innerHTML = `
      <p class="enunciado" style="text-align:center">Escribe los números ${inverso ? "<b>al revés</b>" : "<b>en el mismo orden</b>"}:</p>
      <form class="entrada-memoria" id="f-mem"><input id="in-mem" inputmode="numeric" autocomplete="off" maxlength="12"><button class="btn primario">Listo</button></form>`;
    const t0 = performance.now();
    $("#in-mem").focus();
    $("#f-mem").onsubmit = ev => {
      ev.preventDefault();
      const v = $("#in-mem").value.replace(/\D/g, "");
      res({ correcta: v === esperada, esperada, ms: Math.round(performance.now() - t0) });
    };
  });
}

/* ---------- Velocidad de procesamiento ---------- */
async function pruebaVelocidad(d) {
  // Práctica: 4 pares con retroalimentación
  for (let i = 0; i < 4; i++) {
    const r = await parVelocidad(d, `Ejemplo ${i + 1} de 4`, true);
    if (r === null) break;
  }
  await pantallaMensaje(d, "¡Muy bien!", "Ahora tendrás 60 segundos. Responde lo más rápido que puedas, sin equivocarte. Flechas: ← = iguales, → = diferentes.", "Comenzar");
  let aciertos = 0, errores = 0;
  const fin = performance.now() + 60000;
  const tick = setInterval(() => {
    const s = Math.max(0, Math.ceil((fin - performance.now()) / 1000));
    const el = $("#reloj"); if (el) el.textContent = `${s} s`;
    progreso(1 - s / 60);
  }, 250);
  while (performance.now() < fin) {
    const r = await parVelocidad(d, "", false, fin);
    if (r === null) break;
    r ? aciertos++ : errores++;
  }
  clearInterval(tick);
  const neto = Math.max(0, aciertos - errores);
  E.dominios[d.id] = { nivel: +U.clamp(neto / 5, 1, 10).toFixed(1), aciertos, errores, neto, segundos: 60 };
  siguienteDominio();
}

function parVelocidad(d, etiqueta, practica, fin) {
  return new Promise(res => {
    const p = Pares.generar();
    $("#item-dominio").textContent = d.nombre; $("#item-dominio").style.color = d.color;
    $("#item-contador").textContent = etiqueta;
    $("#item-retro").textContent = ""; $("#item-retro").className = "retro";
    $("#item-cuerpo").innerHTML = `
      ${practica ? "" : `<div class="reloj" id="reloj">${Math.ceil((fin - performance.now()) / 1000)} s</div>`}
      <div class="par"><span>${esc(p.a)}</span><span>${esc(p.b)}</span></div>
      <div class="botones-vel"><button class="btn" id="b-ig">← Iguales</button><button class="btn" id="b-di">Diferentes →</button></div>`;
    mostrar("pantalla-item");
    let hecho = false, timer = null;
    const responder = async iguales => {
      if (hecho) return; hecho = true;
      document.removeEventListener("keydown", tecla); clearTimeout(timer);
      const ok = iguales === p.iguales;
      if (practica) {
        $("#item-retro").className = "retro " + (ok ? "ok" : "mal");
        $("#item-retro").textContent = ok ? "¡Correcto!" : `No: eran ${p.iguales ? "iguales" : "diferentes"}.`;
        await esperar(1100);
      }
      res(ok);
    };
    const tecla = ev => { if (ev.key === "ArrowLeft") { ev.preventDefault(); responder(true); } if (ev.key === "ArrowRight") { ev.preventDefault(); responder(false); } };
    document.addEventListener("keydown", tecla);
    $("#b-ig").onclick = () => responder(true);
    $("#b-di").onclick = () => responder(false);
    if (!practica) timer = setTimeout(() => { if (!hecho) { hecho = true; document.removeEventListener("keydown", tecla); res(null); } }, Math.max(0, fin - performance.now()));
  });
}

/* ---------- Cierre ---------- */
function siguienteDominio() {
  E.idx++;
  if (E.idx < E.cola.length) instrucciones();
  else finalizar();
}

function finalizar() {
  progreso(); detenerReloj();
  const R = {
    herramienta: "Perfil Cognitivo", version: VERSION,
    fecha: new Date().toISOString(), inicio: E.inicio,
    participante: E.participante, config: { items: E.config.items, duracion: E.config.duracion },
    minutos: +((Date.now() - new Date(E.inicio)) / 60000).toFixed(1),
    dominios: E.dominios
  };
  guardarLocal(R);
  $("#informe").innerHTML = construirInforme(R) + `
    <div class="acciones no-imprimir">
      <button class="btn primario" id="b-descargar">Descargar resultados (JSON)</button>
      <button class="btn" id="b-imprimir">Imprimir / guardar PDF</button>
      <button class="btn" id="b-nueva">Nueva aplicación</button>
    </div>
    <p class="nota no-imprimir">El archivo JSON se puede cargar en el <a href="docente.html">panel docente</a> para ver el perfil del grupo.</p>`;
  mostrar("pantalla-informe");
  $("#b-descargar").onclick = () => descargarJSON(R);
  $("#b-imprimir").onclick = () => window.print();
  $("#b-nueva").onclick = () => { $("#form-datos").reset(); $("#campo-area").hidden = true; $("#edad-calculada").textContent = ""; mostrar("pantalla-inicio"); };
}

function guardarLocal(R) {
  try {
    const k = "perfilCognitivo.resultados";
    const lista = JSON.parse(localStorage.getItem(k) || "[]");
    lista.push(R); localStorage.setItem(k, JSON.stringify(lista));
  } catch (e) { /* almacenamiento no disponible */ }
}
function descargarJSON(R) {
  const nombre = `perfil_${(R.participante.codigo || "sin-codigo").replace(/[^\w-]+/g, "_")}_${R.fecha.slice(0, 10)}.json`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(R, null, 2)], { type: "application/json" }));
  a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
