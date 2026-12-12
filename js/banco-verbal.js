// Banco de ítems verbales originales (n = nivel de dificultad 1–10).
// r = índice de la opción correcta dentro de o. Las opciones se barajan al presentarlas.
// Para ampliar el banco basta con agregar objetos con la misma forma.
const BANCO_VERBAL = [
  // Nivel 1
  {n:1,t:"Analogía",p:"Perro es a ladrar como gato es a…",o:["maullar","correr","dormir","comer"],r:0},
  {n:1,t:"Intruso",p:"¿Qué palabra NO pertenece al grupo?",o:["zanahoria","manzana","pera","banano"],r:0},
  {n:1,t:"Analogía",p:"Día es a sol como noche es a…",o:["luna","cama","frío","sombra"],r:0},
  {n:1,t:"Intruso",p:"¿Qué palabra NO pertenece al grupo?",o:["enero","lunes","martes","jueves"],r:0},
  {n:1,t:"Contrario",p:"Lo contrario de «alto» es…",o:["bajo","grande","largo","gordo"],r:0},
  // Nivel 2
  {n:2,t:"Analogía",p:"Pez es a agua como pájaro es a…",o:["aire","nido","pluma","árbol"],r:0},
  {n:2,t:"Intruso",p:"¿Qué palabra NO pertenece al grupo?",o:["redondo","rojo","azul","verde"],r:0},
  {n:2,t:"Sinónimo",p:"¿Qué palabra significa lo mismo que «contento»?",o:["feliz","cansado","serio","rápido"],r:0},
  {n:2,t:"Analogía",p:"Cabeza es a sombrero como pie es a…",o:["zapato","rodilla","pierna","uña"],r:0},
  {n:2,t:"Intruso",p:"¿Qué palabra NO pertenece al grupo?",o:["martillo","guitarra","piano","violín"],r:0},
  // Nivel 3
  {n:3,t:"Analogía",p:"Libro es a leer como canción es a…",o:["escuchar","escribir","pintar","contar"],r:0},
  {n:3,t:"Intruso",p:"¿Qué palabra NO pertenece al grupo?",o:["cubo","triángulo","cuadrado","círculo"],r:0},
  {n:3,t:"Contrario",p:"Lo contrario de «generoso» es…",o:["tacaño","amable","rico","alegre"],r:0},
  {n:3,t:"Analogía",p:"Médico es a hospital como maestro es a…",o:["colegio","libro","alumno","tablero"],r:0},
  {n:3,t:"Sinónimo",p:"¿Qué palabra significa lo mismo que «rápido»?",o:["veloz","pesado","tranquilo","alto"],r:0},
  // Nivel 4
  {n:4,t:"Analogía",p:"Semilla es a árbol como huevo es a…",o:["ave","nido","cáscara","yema"],r:0},
  {n:4,t:"Intruso",p:"¿Qué palabra NO pertenece al grupo?",o:["litro","kilómetro","metro","centímetro"],r:0},
  {n:4,t:"Analogía",p:"Hambre es a comer como sed es a…",o:["beber","descansar","sudar","cocinar"],r:0},
  {n:4,t:"Sinónimo",p:"¿Qué palabra significa lo mismo que «escaso»?",o:["insuficiente","abundante","enorme","ruidoso"],r:0},
  {n:4,t:"Intruso",p:"¿Qué palabra NO pertenece al grupo?",o:["Colombia","Bogotá","Lima","Quito"],r:0},
  // Nivel 5
  {n:5,t:"Analogía",p:"Pintor es a pincel como escritor es a…",o:["pluma","libro","lector","biblioteca"],r:0},
  {n:5,t:"Intruso",p:"¿Qué palabra NO pertenece al grupo?",o:["caliente","ácido","salado","dulce"],r:0},
  {n:5,t:"Contrario",p:"Lo contrario de «efímero» es…",o:["duradero","breve","frágil","veloz"],r:0},
  {n:5,t:"Analogía",p:"Termómetro es a temperatura como balanza es a…",o:["peso","altura","tiempo","volumen"],r:0},
  {n:5,t:"Sinónimo",p:"¿Qué palabra significa lo mismo que «obstinado»?",o:["terco","ágil","tímido","sabio"],r:0},
  // Nivel 6
  {n:6,t:"Analogía",p:"Capítulo es a libro como escena es a…",o:["obra de teatro","actor","telón","aplauso"],r:0},
  {n:6,t:"Intruso",p:"¿Cuál NO es un mamífero?",o:["tiburón","ballena","murciélago","delfín"],r:0},
  {n:6,t:"Analogía",p:"Sequía es a agua como hambruna es a…",o:["alimento","lluvia","pobreza","calor"],r:0},
  {n:6,t:"Contrario",p:"Lo contrario de «austero» es…",o:["ostentoso","sencillo","serio","pobre"],r:0},
  {n:6,t:"Sinónimo",p:"¿Qué palabra significa lo mismo que «perspicaz»?",o:["agudo","distraído","generoso","torpe"],r:0},
  // Nivel 7
  {n:7,t:"Analogía",p:"Arquitecto es a plano como compositor es a…",o:["partitura","orquesta","instrumento","concierto"],r:0},
  {n:7,t:"Intruso",p:"¿Qué palabra NO pertenece al grupo?",o:["memorizar","inferir","deducir","concluir"],r:0},
  {n:7,t:"Sinónimo",p:"¿Qué palabra significa lo mismo que «inocuo»?",o:["inofensivo","peligroso","inocente","oculto"],r:0},
  {n:7,t:"Contrario",p:"Lo contrario de «diáfano» es…",o:["turbio","claro","frágil","amplio"],r:0},
  {n:7,t:"Analogía",p:"Oruga es a mariposa como renacuajo es a…",o:["rana","pez","charco","huevo"],r:0},
  // Nivel 8
  {n:8,t:"Analogía",p:"Causa es a efecto como premisa es a…",o:["conclusión","pregunta","razón","origen"],r:0},
  {n:8,t:"Intruso",p:"¿Qué palabra NO pertenece al grupo?",o:["Luna","Mercurio","Venus","Marte"],r:0},
  {n:8,t:"Sinónimo",p:"¿Qué palabra significa lo mismo que «exiguo»?",o:["escaso","extenso","exacto","ajeno"],r:0},
  {n:8,t:"Contrario",p:"Lo contrario de «locuaz» es…",o:["callado","hablador","alocado","veloz"],r:0},
  {n:8,t:"Analogía",p:"Ley es a legislador como sentencia es a…",o:["juez","abogado","acusado","cárcel"],r:0},
  // Nivel 9
  {n:9,t:"Analogía",p:"Hipoacusia es a oído como miopía es a…",o:["vista","gafas","luz","color"],r:0},
  {n:9,t:"Intruso",p:"¿Qué palabra NO pertenece al grupo?",o:["sustantivo","metáfora","hipérbole","personificación"],r:0},
  {n:9,t:"Sinónimo",p:"¿Qué palabra significa lo mismo que «ubicuo»?",o:["omnipresente","único","escondido","antiguo"],r:0},
  {n:9,t:"Contrario",p:"Lo contrario de «pródigo» (que gasta sin medida) es…",o:["avaro","generoso","derrochador","prodigioso"],r:0},
  {n:9,t:"Analogía",p:"Sinfonía es a movimientos como poema es a…",o:["estrofas","rimas","poeta","lectores"],r:0},
  // Nivel 10
  {n:10,t:"Analogía",p:"Axioma es a demostración como cimiento es a…",o:["edificio","ladrillo","ingeniero","suelo"],r:0},
  {n:10,t:"Intruso",p:"¿Qué palabra NO pertenece al grupo?",o:["verídico","elocuente","persuasivo","convincente"],r:0},
  {n:10,t:"Sinónimo",p:"¿Qué palabra significa lo mismo que «inefable»?",o:["indescriptible","inútil","ineficaz","infalible"],r:0},
  {n:10,t:"Contrario",p:"Lo contrario de «acérrimo» (muy convencido) es…",o:["tibio","fervoroso","amargo","áspero"],r:0},
  {n:10,t:"Analogía",p:"Hipérbole es a exageración como eufemismo es a…",o:["expresión suavizada","comparación","repetición","contradicción"],r:0}
];
