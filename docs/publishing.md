# Publishing the Android beta

A pull request runs browser and Java contract tests and builds an unsigned Android release without private resources. The iOS simulator job is independent. A fork needs no secrets. The Android workflow uses a fresh runner for the signing job.

## Ship a new version

1. Run `npm version patch --no-git-tag-version` or choose the intended version explicitly. Match the version in android/build.gradle and src/app.js. Increase versionCode above the last signed APK, even for a rollback.
2. Review docs/release.md, the workflow, build scripts, dependency changes and privacy disclosures before merging. Never execute unreviewed changes in the release environment.
3. Merge into main. After both Android checks pass, the workflow publishes one signed APK and its SHA-256 digest if the version does not already have a release. A newer main commit blocks publishing from a stale run.
4. Check [Actions](https://github.com/AlejandroMI/brizna/actions/workflows/ci.yml) and [Releases](https://github.com/AlejandroMI/brizna/releases). Install over the preceding version and check the album, locale, camera, model downloads, an offline question and a consented online question.
5. For a transient failure use **Run workflow** on main. If an upload failed halfway, inspect the draft release before retrying. Do not silently replace a published APK.

## Environment

The **android-beta** environment accepts only the main branch. Keep repository write access restricted. Review any change that can affect release scripts or dependencies. Its three Actions secrets are

| Name | Purpose |
| --- | --- |
| ANDROID_SIGNING_STORE | Base64 PKCS12 keystore for the existing beta signer, alias brizna |
| ANDROID_SIGNING_PASSWORD | Password for the keystore and entry |
| OPENROUTER_API_KEY | Dedicated inference key with at most USD 5 per month |

The signer fingerprint in tools/sign.sh protects update continuity. Keep an independent offline backup. This signing identity is for the beta. Assess store signing and update compatibility before any Play launch.

The key check runs before packaging and rejects an invalid key, a management key, an exhausted budget, an unlimited key or a reset period other than monthly. The APK includes recoverable inference access. GitHub secrets protect the build inputs, not the released client. A release must never contain a production credential.

## If the quota is abused

Revoke the key at OpenRouter first. Replacing the GitHub secret alone cannot invalidate existing installations. The local guide stays usable. For a new key, update the environment and ship a new version. Move provider access behind authenticated infrastructure before raising the budget.

## Verify the download

Download both files from the same release and run

```sh
shasum -a 256 -c SHA256SUMS.txt
apksigner verify --print-certs Brizna.apk
```

Compare the displayed certificate SHA-256 to the one in tools/sign.sh. Anyone can build their own version, but only the original signer can update a beta install.
