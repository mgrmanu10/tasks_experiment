# Participante simulado

`simulate.mjs` hace una sesión entera en un navegador real contra una copia de la
plataforma: alta, cuestionario inicial, tutorial, calentamiento, línea base, los 12
expedientes en el orden de los mensajes del jefe de `messages.py` y la pantalla de
resultados. Por el camino hace lo que puede pasar en una sesión, cada cosa en un sitio
fijo del plan: las 4 interrupciones, dos tiempos agotados (el primer expediente D_NI y el
de Prof del bloque D_I, este tras la interrupción), revisiones de marca (una tras volver a
un caso interrumpido y otra tras «Volver» desde la valoración), una recarga a mitad de un
caso y otra con el NASA-TLX abierto, un cambio cancelado y una valoración fuera de rango.
Guarda el panel del experimentador en cuatro momentos, descarga la exportación desde el
panel y apunta en `scenario.json` todo lo que hizo.

`review.mjs` comprueba la exportación contra el material (`dossiers.json`), contra
`scenario.json` y contra `docs/EXPORTS.md`, y también los recuentos del panel en cada
momento. Cada línea `FAIL` es una comprobación que no se cumple. Se escribió para #106.

## Nunca contra la base del experimento

El participante simulado se da de alta, toma una versión (A/B) y desplaza la alternancia,
y su carpeta va a `media/FullExperiment`. Por eso se usa una copia de `arstotzka` con su
propia base, su `.next` y su `media`. El simulador no arranca si el panel ya tiene algún
participante, pero una base del experimento recién reiniciada también está vacía: lo que
la protege es usar la copia.

## Preparar la copia (PowerShell)

```powershell
$src = "<repo>\arstotzka"
$dst = "$env:TEMP\arstotzka-sim"
robocopy $src $dst /E /XD node_modules .next media /XF *.db *.db-journal tsconfig.tsbuildinfo
New-Item -ItemType Junction -Path "$dst\node_modules" -Target "$src\node_modules"
```

En `$dst\.env` van solo estas dos líneas. La ruta de la base tiene que ser **absoluta**: el
cliente de Prisma está en el `node_modules` compartido y resuelve una ruta relativa contra
la carpeta `prisma` del repositorio, así que crearía la base junto a `dev.db`.

```
DATABASE_URL="file:C:/Users/<usuario>/AppData/Local/Temp/arstotzka-sim/prisma/sim.db"
EXPERIMENTER_PASSWORD="sim"
```

Luego, en `$dst`, se crea y siembra la base y se arranca el servidor en otro puerto.
`--skip-generate` evita regenerar el cliente compartido mientras otros servidores lo usan.

```powershell
npx prisma db push --skip-generate
npx prisma db seed
npx next dev -p 3106
```

Para repetir la prueba, se para el servidor, se borra `sim.db` y se vuelve a crear y
sembrar.

## Simular y revisar

Desde `arstotzka` en el repositorio. Necesita Edge o Chrome instalado (no se descarga
ningún navegador) y Python para `messages.py`. Tarda unos 20 minutos de tiempo real: la
línea base dura 2 minutos y dos expedientes agotan sus 180 s.

```powershell
$env:EXPERIMENTER_PASSWORD = "sim"
npm run simulate -- --base http://localhost:3106 --out media/Simulation
npm run simulate:review -- --export "$env:TEMP\arstotzka-sim\media\FullExperiment\participant-sim_<AAAAMMDD_HHMMSS>" --sim media/Simulation --previous media/FullExperiment
```

Opciones de `simulate.mjs`: `--user` (por defecto `participant-sim`), `--seed` (106),
`--channel` (`msedge` o `chrome`) y `--headed` para ver el navegador. La versión la toma
del panel («Next signup»), así que el plan es el que `messages.py` daría a ese
participante.

## Lo que queda a mano

- El PDF: se lee entero, sobre todo los casos con más de un tramo y las líneas de tiempo.
- `npm run aggregate` y `npm run analysis`, en la copia, sobre su `media/FullExperiment`.
