#!/bin/sh
# Regenerates the pictures in docs/img from the example files. Run from the repo root after a build.
set -e
bg='#333c57'
node --experimental-strip-types examples/generated.ts
node dist/cli.js render examples/pickups.json --out docs/img/pickups.png --scale 8 --background "$bg"
node dist/cli.js render examples/pickups.json --out docs/img/pickups-silhouette.png --scale 8 --background "$bg" --silhouette
node dist/cli.js render examples/mistakes.json --out docs/img/mistakes.png --scale 10 --background "$bg"
node dist/cli.js render examples/generated.json --out docs/img/generated.png --scale 5 --background "$bg"
node dist/cli.js render examples/slime-hop.json --out docs/img/slime-hop.png --scale 8 --background "$bg"
node dist/cli.js render examples/characters.json --out docs/img/characters.png --scale 8 --background "$bg"
node dist/cli.js render examples/appeal.json --out docs/img/appeal.png --scale 8 --background "$bg"
