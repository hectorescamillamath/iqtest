// Definición de los seis dominios, curva de referencia por edad y recomendaciones pedagógicas.

const DOMINIOS = [
  {
    id: "abstracto", nombre: "Razonamiento abstracto", corto: "Abstracto", color: "#2a5d8f", modo: "adaptativo",
    generar: n => Matrices.generar(n),
    instrucciones: "Verás un cuadro de 3 × 3 con figuras. Falta la figura de la esquina inferior derecha. Observa qué cambia de una casilla a otra (la forma, la cantidad, el relleno o el tamaño) y elige la figura que completa el cuadro. No hay límite de tiempo: piensa con calma.",
    describe: "Descubrir reglas y patrones en información nueva, sin apoyarse en conocimientos escolares."
  },
  {
    id: "numerico", nombre: "Razonamiento numérico", corto: "Numérico", color: "#c27c0e", modo: "adaptativo",
    generar: n => Series.generar(n),
    instrucciones: "Verás una secuencia de números que sigue una regla. Descubre la regla y elige el número que sigue. Puedes usar lápiz y papel si lo necesitas.",
    describe: "Encontrar relaciones entre cantidades: regularidades, crecimiento y operaciones encadenadas."
  },
  {
    id: "verbal", nombre: "Razonamiento verbal", corto: "Verbal", color: "#7a4f9a", modo: "adaptativo",
    generar: n => Verbal.generar(n),
    instrucciones: "Responderás preguntas de palabras: analogías («A es a B como C es a…»), palabras que no pertenecen a un grupo, sinónimos y contrarios. Elige la mejor respuesta.",
    describe: "Comprender y relacionar conceptos expresados con palabras; amplitud de vocabulario."
  },
  {
    id: "espacial", nombre: "Razonamiento visoespacial", corto: "Visoespacial", color: "#2e7d6f", modo: "adaptativo",
    generar: n => Rotacion.generar(n),
    instrucciones: "Verás una figura modelo hecha de cuadritos. Entre las opciones, solo una es la misma figura girada. Las demás están reflejadas (como en un espejo) o tienen un cuadrito en otro lugar. Gira la figura en tu mente y elige la correcta.",
    describe: "Imaginar y manipular figuras mentalmente: rotar, comparar y orientarse en el espacio."
  },
  {
    id: "memoria", nombre: "Memoria de trabajo", corto: "Memoria", color: "#b5462f", modo: "memoria",
    instrucciones: "Aparecerán números uno por uno. Cuando terminen, escríbelos. Primero en el MISMO orden y después, en una segunda parte, al REVÉS (del último al primero). Las listas se van alargando.",
    describe: "Mantener y transformar información en la mente mientras se trabaja con ella."
  },
  {
    id: "velocidad", nombre: "Velocidad de procesamiento", corto: "Velocidad", color: "#5f6b7a", modo: "velocidad",
    instrucciones: "Verás dos grupos de símbolos. Decide lo más rápido que puedas, sin equivocarte, si son IGUALES o DIFERENTES. Puedes usar los botones o las flechas del teclado: ← (izquierda) = iguales, → (derecha) = diferentes. Tienes 60 segundos.",
    describe: "Rapidez y precisión para procesar información visual sencilla."
  }
];

// Ítems verbales: se escoge un ítem no usado del nivel pedido (o del más cercano).
const Verbal = (() => {
  let usados = new Set();
  function reiniciar() { usados = new Set(); }
  function generar(nivel) {
    let cand = [];
    for (let dist = 0; dist < 10 && !cand.length; dist++) {
      cand = BANCO_VERBAL.filter(it => !usados.has(it) && Math.abs(it.n - nivel) === dist);
    }
    if (!cand.length) { reiniciar(); cand = BANCO_VERBAL.filter(it => it.n === nivel); }
    const it = U.pick(cand); usados.add(it);
    return {
      enunciado: it.p, visual: `<p class="etiqueta">${it.t}</p>`,
      opciones: U.shuffle(it.o.map((o, i) => ({ html: o, correcta: i === it.r }))),
      tipoOpciones: "texto", nivelReal: it.n
    };
  }
  return { generar, reiniciar };
})();

// Curva de referencia PROVISIONAL: nivel (1–10) que se espera alcance un estudiante típico de cada edad.
// No es un baremo estandarizado. El panel docente permite reemplazarla por normas locales.
const CURVA_EDAD = [[7, 2], [8, 3], [9, 3.5], [10, 4], [11, 4.5], [12, 5], [13, 5.5], [14, 6], [15, 6.5], [16, 7], [17, 7]];
function nivelEsperado(edad) {
  if (edad <= CURVA_EDAD[0][0]) return CURVA_EDAD[0][1];
  for (let i = 1; i < CURVA_EDAD.length; i++) {
    const [e0, v0] = CURVA_EDAD[i - 1], [e1, v1] = CURVA_EDAD[i];
    if (edad <= e1) return v0 + (v1 - v0) * (edad - e0) / (e1 - e0);
  }
  return CURVA_EDAD[CURVA_EDAD.length - 1][1];
}
function nivelInicial(edad) { return U.clamp(Math.round(nivelEsperado(edad)) - 1, 1, 8); }

// Recomendaciones pedagógicas por dominio
const RECOMENDACIONES = {
  abstracto: {
    fortalecer: [
      "Juegos de patrones y secuencias de figuras (completar, continuar, inventar la regla).",
      "Pedir que verbalice la regla que descubre: «¿qué cambia y qué se mantiene?».",
      "Rompecabezas lógicos graduados (sudokus sencillos, tangram, juegos de clasificación con varios atributos).",
      "En matemáticas, trabajar regularidades antes de dar la fórmula."
    ],
    aprovechar: "Proponerle problemas abiertos y de generalización; puede apoyar a compañeros explicando patrones."
  },
  numerico: {
    fortalecer: [
      "Cálculo mental diario de 5 minutos con estrategias explícitas (descomponer, compensar).",
      "Explorar secuencias con tablas de diferencias: primero ver cómo cambia, luego predecir.",
      "Usar material concreto o gráfico (recta numérica, diagramas de barras) antes de lo simbólico.",
      "Problemas de la vida diaria con cantidades reales (precios, medidas, horarios)."
    ],
    aprovechar: "Retos de generalización algebraica, problemas de olimpiadas y modelación con datos reales."
  },
  verbal: {
    fortalecer: [
      "Lectura diaria acompañada con un registro de palabras nuevas y su uso en frases propias.",
      "Juegos de analogías, categorías y «la palabra que sobra» al inicio de clase.",
      "En matemáticas, pedir que explique procedimientos con sus palabras y que reformule enunciados.",
      "Glosario del curso construido por los mismos estudiantes."
    ],
    aprovechar: "Asignarle la redacción de explicaciones, argumentaciones y la lectura de enunciados largos en grupo."
  },
  espacial: {
    fortalecer: [
      "Manipular sólidos, cubos encajables y plegados de papel; luego representarlos en el plano.",
      "Juegos de construcción y de rotación (tetrominós, tangram, orientación con mapas).",
      "Software de geometría dinámica (GeoGebra) para girar y reflejar figuras.",
      "En trigonometría y geometría, dibujar siempre la situación antes de calcular."
    ],
    aprovechar: "Proponerle representar gráficamente los problemas; liderar actividades de construcción y diseño."
  },
  memoria: {
    fortalecer: [
      "Dar instrucciones por pasos y por escrito, no solo orales.",
      "Enseñar a usar apoyos externos: listas de verificación, esquemas, anotar datos del problema.",
      "Dividir tareas largas en partes cortas con revisión intermedia.",
      "Repasos espaciados y recuperación activa (preguntarse a sí mismo) en lugar de releer."
    ],
    aprovechar: "Puede abordar problemas de varios pasos y cálculos mentales encadenados; buen candidato para tareas de síntesis."
  },
  velocidad: {
    fortalecer: [
      "Dar tiempo adicional en evaluaciones cuando la velocidad no es lo que se evalúa.",
      "Priorizar la precisión: menos ejercicios, mejor resueltos.",
      "Practicar rutinas automatizables (tablas, operaciones básicas) en sesiones cortas y frecuentes.",
      "Reducir la copia desde el tablero; entregar guías impresas."
    ],
    aprovechar: "Tareas que exigen agilidad: verificación de resultados, juegos de cálculo rápido, organización de datos."
  }
};
