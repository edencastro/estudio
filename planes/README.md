# Motor de planes de estudio

Fuente de verdad de los planes de estudio. Cada sesión arranca copiando esta carpeta, no reconstruyendo desde el artefacto.

## Carpetas
- `motor/`: común a todas las materias.
  - `build.py`: construye un plan. `python3 motor/build.py cursos/mf dist/mf`
  - `validar.py`: las reglas del estándar como pruebas. Si hay errores, no se construye.
  - `probar.py`: prueba en Chrome (pestañas, preguntas, ejercicios, laboratorios, simulacro, 1280 y 390 px). `python3 motor/probar.py dist/mf --fotos /tmp/fotos`
  - `motor.js`, `motor.css`: Plan, Guías, Fórmulas, Repaso (cola sin fechas, cuaderno de errores, tarjetas, ejercicios y simulacro), Herramientas, Mapa y sincronización.
  - `finlib.js`: cálculos financieros, formato con coma decimal y generador de ejercicios (lo usan el navegador y el validador).
  - `tomml.py`, `mathml.css`: fórmulas a MathML.
- `cursos/<id>/`: una materia.
  - `curso.json`: título, unidades, guías, conexiones del mapa, bibliografía y paleta. Opcionales: `paleta_oscura` (variables del modo oscuro), `fuentes` (hoja de Google Fonts) y `herramientas` (claves de TOOLS en motor.js; sin ella salen las de Mercados).
  - `guias/<id>/`: `model.py` (todos los números), `guia.html` (con marcadores `{{clave|formato}}`), `banco.json`, `ejercicios.json` y `labs.js`.
- `dist/<id>/`: el plan construido, el mismo que se publica.

## Planes publicados
- Mercados Financieros: https://claude.ai/artifact/FQmoBgtBux1j5f91Akctav (slug 74b1a796-650f-470a-adf4-48899f32c7a3). Capacidades: db (avance por persona), user y sample (retroalimentación de Claude).
- Matemáticas Avanzadas para Finanzas (`maf`): https://claude.ai/artifact/2gLosVmXy6Na3CJwCjiwr5 (slug 0d975a55-f440-4f03-8f82-240f6940129e). Mismas capacidades. Paleta Cerámica del sistema Temas.
