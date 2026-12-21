#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
mkdir -p ios/Web
cp assets/{app.js,index.html,*.css,*.svg,*.woff2,*.webp,LICENSES.txt,NOTICE.txt,REFERENCES.txt} ios/Web/
cp -R assets/art assets/field assets/models ios/Web/
cd ios
xcodegen generate
