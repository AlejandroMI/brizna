#!/usr/bin/env bash
set -euo pipefail
: "${VERA_FIXTURES:?Set VERA_FIXTURES to the test output directory}"
cd "$VERA_FIXTURES"
curl --fail --silent --show-error --location --retry 2 -o json.jar \
  https://repo.maven.apache.org/maven2/org/json/json/20250517/json-20250517.jar
echo '3ea61b2a06e31edf1c91134fe9106b0ebb16628be169f3db75bc7a2b06b45796  json.jar' | shasum -a 256 -c -
cd - >/dev/null
javac -cp "$VERA_FIXTURES/json.jar" -d "$VERA_FIXTURES" tools/RouterChatTest.java android/src/RouterChat.java
java -cp "$VERA_FIXTURES:$VERA_FIXTURES/json.jar" es.brizna.campo.RouterChatTest "$VERA_FIXTURES/packet.json"
