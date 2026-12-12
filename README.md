# Perfil Cognitivo

Herramienta web, gratuita y sin servidor, para explorar **fortalezas y aspectos a fortalecer** en seis habilidades cognitivas, con dificultad ajustada a la **edad** del participante.

> Herramienta **orientativa y pedagógica**. No es una prueba de CI estandarizada ni sirve para diagnosticar.

## Pruebas
| Habilidad | Tarea |
|---|---|
| Razonamiento abstracto | Matrices 3 × 3 generadas al azar |
| Razonamiento numérico | Series numéricas generadas al azar |
| Razonamiento verbal | Analogías, intruso, sinónimos y contrarios (banco original) |
| Visoespacial | Rotación mental de figuras de cuadritos |
| Memoria de trabajo | Dígitos en orden directo e inverso |
| Velocidad de procesamiento | Pares iguales / diferentes en 60 s |

## Archivos
- `index.html` – aplicación de la prueba e informe individual
- `docente.html` – panel docente: perfil del grupo, normas locales por edad, exportación CSV
- `manual.html` – manual de uso
- `js/banco-verbal.js` – ítems verbales (amplíe aquí)
- `js/generadores.js` – generadores de matrices, series, rotaciones y pares
- `js/dominios.js` – dominios, curva de referencia por edad y recomendaciones
- `js/informe.js`, `js/app.js`, `js/docente.js` – lógica

## Publicar en GitHub Pages
1. Suba esta carpeta a un repositorio (por ejemplo `iqtest`).
2. En *Settings → Pages*, elija la rama `main` y la carpeta `/ (root)`.
3. La herramienta quedará en `https://hectorescamillamath.github.io/iqtest/`.

## Privacidad
Todo se procesa en el navegador. Los resultados se descargan como archivos JSON y se guardan en el almacenamiento local del equipo; no se envían a ningún servidor.
