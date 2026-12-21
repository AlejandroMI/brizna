# Contributing to Brizna

English and Spanish are welcome. A good field report can be as useful as a patch. Pick an [open issue](https://github.com/AlejandroMI/brizna/issues), describe the change you want to test, then open a focused pull request from your fork. No invitation or provider key is needed.

## Run locally

Use Node 22.15 or later, npm and Python 3. The tests use Google Chrome through Playwright. CI includes Chrome and runs Node 24.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:4141 and enable **Settings → Reveal silhouettes**. Try the cat, chameleon, bee or frog. Re-run the command after changing JavaScript. Android is required to exercise on-device inference, native downloads and online chat. Browser photos live in a separate local collection.

## Android

Install JDK 17, Android SDK Platform 36 and Build Tools 35.0.0. Set ANDROID_HOME or create a local android/local.properties file containing sdk.dir. From the repository root run

```sh
npm ci
npm run android
adb install -r android/build/outputs/apk/debug/Brizna-debug.apk
```

Brizna Dev has its own package identifier and collection. A clean checkout uses the local guide. The signed beta is distributed through [Releases](https://github.com/AlejandroMI/brizna/releases).

## Before a pull request

- Run `npm test` with Chrome installed. Run a specific case with e.g. `node tools/coat-test.cjs` after `npm run build`. The suite stubs native inference and provider replies. CI also passes a test conversation to the Java transport validator.
- For UI changes show a small phone in English and Spanish. Include the back gesture, keyboard and reduced motion where relevant.
- For 3D changes include the same angle and light before and after, plus a short turn or idle loop. Mention actual hardware and frame rate when measured. Avoid personal photos, precise locations and identifying metadata.
- For species work include a reliable reference, a lookalike and a reason to withhold identification. Every image or model needs a source, creator and redistribution terms.
- Keep generated files, signing material, chat transcripts and test APKs out of commits. Report security issues [privately](SECURITY.md).

## Project map

| Path | Responsibility |
| --- | --- |
| src/ | Shared interface, identification logic, conversation context and 3D |
| assets/ | Shipped guide, model index, classifiers and credits |
| android/ | Gradle project, camera and file access, LiteRT, downloads and Vera transport |
| ios/ | Experimental SwiftUI host sharing the web bundle |
| tools/ | Regression cases, signing and package verification |

Contributing to this project does not imply a general license to redistribute its original code. A project-wide license has not yet been selected. Third-party assets have their own credits and licenses.
