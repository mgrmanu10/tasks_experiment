# Procedimiento del día de la sesión

Todas las sesiones se hacen en el mismo portátil del laboratorio. La plataforma corre en
él, con una sola base de datos y una sola carpeta `media/FullExperiment`, y el
participante trabaja en ese portátil. El ordenador del experimentador solo lleva
`messages.py` y Teams (ADR 0001).

Los comandos `npm` se lanzan desde `arstotzka`. `messages.py` se lanza desde la raíz del
repositorio.

## Una vez, antes del piloto

1. `arstotzka/.env` tiene `EXPERIMENTER_PASSWORD` (README, «Configuration (`.env`)»).
2. `media/FullExperiment` está vacía. Si quedan carpetas de pruebas, se sacan:
   `npm run aggregate` las mezclaría con las de los participantes.
3. Con la plataforma parada, se reinicia la base: `npm run db:reset`. Borra todos los
   participantes (y con ellos la alternancia A/B) y vuelve a sembrar el material. Si la
   plataforma está en marcha, el paso que regenera el cliente de Prisma falla con
   `EPERM`, aunque la base se reinicia y se siembra igual.
4. Se compila la plataforma: `npm run build`.

## Después del piloto

El piloto no entra en el análisis.

1. Se mueve su carpeta de `media/FullExperiment` a `media/Archivo/<AAAAMMDD>_piloto/`.
2. Si el piloto lleva a cambiar el código o el material, se hacen los cambios ahora.
3. Con la plataforma parada, `npm run db:reset`, haya cambios o no. Así el primer
   participante real sale como `participant-001`, la alternancia A/B empieza de cero y
   el material sembrado es el último.
4. `npm run build`.

## Antes de cada sesión

1. **La plataforma va compilada.** Tras cada `git pull` o cambio de código,
   `npm run build` (unos 26 s). Después, `npm run start`. Si no se recompila, se sigue
   sirviendo la versión anterior. Reiniciar o sembrar la base no necesita recompilar.
   Compilada, cada página carga en 0,1–0,2 s y no se recarga si alguien toca un fichero
   durante la sesión. Con `npm run dev`, la primera visita a cada página tarda hasta
   3–4 s (#107).
2. **Siempre por `http://localhost:3000`**, también el panel. Compilada, la plataforma
   usa cookies seguras, y si se entra por la IP de la red la sesión no se guarda y la
   página vuelve a la portada.
3. En el panel del experimentador (`/experimenter`), la cabecera dice la versión de la
   siguiente alta (`Next signup: version B`). Esa es la versión que se le da a
   `messages.py`.
4. Se sincroniza el reloj de los dos ordenadores (Windows: Configuración → Hora e
   idioma → Sincronizar ahora), para que las horas del log de `messages.py` cuadren con
   las de la exportación.
5. Se usa el idioma que el participante elegirá en la portada: español, inglés, alemán,
   italiano o francés. Los idiomas permitidos están en `ALLOWED_LANGUAGES`, en
   `arstotzka/src/lib/i18n.ts`. En `messages.py` el inglés es `gb`, no `en`.
6. En el ordenador del experimentador se arranca `python3 messages.py <idioma> <versión>`.

## Durante la sesión

`messages.py` guía los mensajes del jefe uno a uno: cuándo enviar cada uno, qué debe
hacer el participante después y su texto, ya copiado al portapapeles. Cómo se usa, qué
espera hay entre mensajes, dónde queda el log y cómo se retoma si se cierra la terminal
está en el README, «Running a session».

## Al terminar cada sesión

Al terminar el experimento, la plataforma escribe la carpeta del participante en
`media/FullExperiment/<participante>_<AAAAMMDD_HHMMSS>/`, y el navegador descarga su ZIP
(`<participante>_<AAAAMMDD_HHMMSS>_full_experiment.zip`) en la carpeta Descargas del
portátil. La ZIP lleva la carpeta entera: los CSV, el `.xlsx`, el diccionario, el README
y el PDF (`docs/EXPORTS.md` §1).

1. En el panel, el participante sale completo: NASA-TLX 12/12, valoraciones 36/36 y
   veredictos 36/36. Si falta algo, el panel dice qué expediente o qué caso.
2. El investigador guarda los datos del participante en su unidad.

No se borra nada: ni la carpeta de `media/FullExperiment` ni la ZIP de Descargas.

Si hace falta otra copia, los botones CSV, PDF y ZIP del panel vuelven a generar la
exportación desde la base, y la carpeta se sobrescribe. Si el participante no terminó,
sale en una carpeta aparte marcada como parcial.
