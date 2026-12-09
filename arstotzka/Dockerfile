# Arstotzka, the experimental platform, as a self-contained image: the compiled
# Next.js application, the experimental material already loaded in a database
# template, and the baseline video. See "Running with Docker" in the README of
# the repository.
#
# Debian (glibc), not Alpine: the canvas package that draws the charts of the PDF
# report only ships prebuilt binaries for glibc. Node.js 26 is the version the
# platform is developed and tested with; the exact version is fixed so that the
# image a reviewer builds is the one that was tested.
FROM node:26.14.0-bookworm-slim

# openssl: Prisma needs it to choose and load its query engine.
# fontconfig + DejaVu: canvas draws the chart labels with a system sans-serif font.
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates fontconfig fonts-dejavu-core \
 && rm -rf /var/lib/apt/lists/*

ENV NEXT_TELEMETRY_DISABLED=1 \
    CHECKPOINT_DISABLE=1 \
    DATABASE_URL=file:/data/arstotzka.db

WORKDIR /app

# Dependencies first, so that this layer is reused while only the sources change.
# The development dependencies are needed too: TypeScript, Tailwind and ESLint by
# the build, and the Prisma CLI and ts-node to load the material.
#
# --chmod: the files keep the permissions they have in the clone, and the platform
# runs as an unprivileged user; this makes them readable whatever the clone's umask.
COPY --chmod=755 package.json package-lock.json ./
RUN npm ci \
 && npm cache clean --force

# Fails the build, rather than leaving a PDF without charts, if canvas cannot draw.
RUN node -e "const c = require('canvas').createCanvas(200, 50); const x = c.getContext('2d'); x.font = '16px sans-serif'; x.fillText('Arstotzka', 5, 30); const drawn = x.getImageData(0, 0, 200, 50).data.some(v => v !== 0); console.log('canvas draws text: ' + drawn); if (!drawn || c.toBuffer('image/png').length < 100) process.exit(1)"

COPY --chmod=755 . .

# The build cache of Next.js is of no use once the platform is compiled.
RUN npx prisma generate \
 && npm run build \
 && rm -rf .next/cache

# The database template: the schema plus the experimental material, created here
# exactly as the README does by hand (db push + db seed). The container copies it
# to its data volume the first time it starts, so starting never needs the network
# or the seed tooling, and a database with participants is never seeded again.
RUN mkdir -p /opt/arstotzka \
 && DATABASE_URL=file:/opt/arstotzka/template.db npx prisma db push --skip-generate \
 && DATABASE_URL=file:/opt/arstotzka/template.db npx prisma db seed \
 && DATABASE_URL=file:/opt/arstotzka/template.db node -e "const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient(); Promise.all([p.dossier.count(), p.dossierCase.count(), p.user.count()]).then(([d, c, u]) => { console.log('template: ' + d + ' dossiers, ' + c + ' cases, ' + u + ' participants'); process.exit(d > 0 && c > 0 && u === 0 ? 0 : 1) }).catch(e => { console.error(e); process.exit(1) })" \
 && rm -f /opt/arstotzka/template.db-journal

# The platform runs as the unprivileged user "node". It writes in three places:
# the database folder, the exports folder and the cache of Next.js.
RUN mkdir -p /data /app/media /app/.next/cache \
 && chown -R node:node /data /app/media /app/.next/cache

ENV NODE_ENV=production \
    PORT=3000
USER node
EXPOSE 3000
VOLUME ["/data", "/app/media"]

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/').then(r => process.exit(r.status < 500 ? 0 : 1), () => process.exit(1))"

# A Node script, not a shell script: a clone made on Windows has CRLF line endings,
# which a shell script does not survive inside the container.
ENTRYPOINT ["node", "docker-entrypoint.mjs"]
