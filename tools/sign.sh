#!/usr/bin/env bash
# Keep the keystore out of Gradle, its cache and the project directory.
set -euo pipefail
umask 077
: "${RUNNER_TEMP:?}" "${ANDROID_SIGNING_PASSWORD:?}" "${ANDROID_SIGNING_STORE:?}"
store=$(mktemp "$RUNNER_TEMP/signing.XXXXXXXX")
trap 'unlink "$store"' EXIT
printf '%s' "$ANDROID_SIGNING_STORE" | base64 --decode > "$store"
unset ANDROID_SIGNING_STORE
if [[ $1 == certificate ]]; then
  keytool -exportcert -alias brizna -keystore "$store" -storepass:env ANDROID_SIGNING_PASSWORD > "$RUNNER_TEMP/public.der"
elif [[ $1 == sign ]]; then
  signer="$ANDROID_HOME/build-tools/35.0.0/apksigner"
  "$signer" sign --ks "$store" --ks-key-alias brizna --ks-pass env:ANDROID_SIGNING_PASSWORD \
    --out Brizna.apk android/build/outputs/apk/release/Brizna-release-unsigned.apk
  "$signer" verify --print-certs Brizna.apk | grep -F 'certificate SHA-256 digest: 12c9ecbe6f4d7e27cc5ec2fa78d1bb4e57e8e8d8fc4bbabe712771b49c26bec3'
  shasum -a 256 Brizna.apk > SHA256SUMS.txt
else
  exit 2
fi
