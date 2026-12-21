<div align="center">

<img src="docs/media/cover.png" width="100%" alt="Brizna · Meet your wild neighbors. An Android field guide with a collection of 3D animals.">

[**Download for Android**](https://github.com/AlejandroMI/brizna/releases/latest/download/Brizna.apk) · [Watch the demo](https://github.com/AlejandroMI/brizna/releases/download/v0.7.0/Brizna-Vuelo.mp4) · [Español](docs/es.md) · [Contribute](CONTRIBUTING.md)

[![Brizna checks](https://github.com/AlejandroMI/brizna/actions/workflows/ci.yml/badge.svg)](https://github.com/AlejandroMI/brizna/actions/workflows/ci.yml)
![Android 8+](https://img.shields.io/badge/Android-8%2B-252525)
![Languages](https://img.shields.io/badge/EN-ES-f7d563?labelColor=252525)

</div>

# Brizna

I built this for the kid in me who wanted to collect every animal I saw.

Take a picture of a frog. You unlock its silhouette, get a 3D figure to turn around and keep your own photo. Find another frog and ask Vera *“How can I tell these two apart?”* If you can only tell it's a frog, you can still keep the sighting and come back to it later.

## Try it on your phone

1. Open the [latest beta](https://github.com/AlejandroMI/brizna/releases/latest) on Android 8 or later and install **Brizna.apk**. If you have an earlier beta, choose **Update**. Uninstalling deletes local data.
2. Tap the black scanner button and point it at something nearby, or pick a photo. Confirm the suggestion or choose the right card yourself.
3. Save your first sighting. You can give it a nickname later. Try **Settings → Language** to switch between English and Spanish.

The current beta has **118 groups** and detailed notes for **46 Iberian species**. Your collection keeps separate sightings, even when two cats unlock the same group.

<img src="docs/media/cats.png" alt="Two procedural cat coats, a brown tabby and a black and white cat with green eyes" width="100%">

Brizna estimates visible coat colors and markings. You can adjust them by hand. The two cats above share a model. The shape of a hidden patch is a guess.

## What stays on your phone?

The scanner works locally. The app downloads extra 3D models as needed and offers an optional recognition pack. Wikipedia lookups send the article title. Your collection lives on this device. There is no account or cloud backup.

**Vera** has an offline guide and an optional online mode for adults. Online questions can share messages, attachments, recent context and photos Vera looks up in your collection with OpenRouter and its provider. The beta has a small shared budget. Choose the local guide to keep those conversations on the device. [Privacy and beta limits](SECURITY.md)

Identification is a suggestion. Never use Brizna to decide whether to approach, handle or eat anything.

## Make something with us

Which five animals could you find on a walk near home? Help us pick the [first cards for Spain](https://github.com/AlejandroMI/brizna/issues/2) or sketch the [trophy for completing a collection](https://github.com/AlejandroMI/brizna/issues/13). Start with a [small issue](https://github.com/AlejandroMI/brizna/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) or share a [field report](https://github.com/AlejandroMI/brizna/issues/new/choose).

```sh
git clone https://github.com/AlejandroMI/brizna.git
cd brizna
npm ci
npm run dev
```

Open [localhost:4141](http://127.0.0.1:4141). The browser preview is useful for the guide, layout and procedural 3D. Android provides on-device inference, native downloads and online chat. See [development and Android builds](CONTRIBUTING.md).

| Take a closer look | Start here |
| --- | --- |
| The first 3D cats, what went wrong and what helped | [Field notes](docs/decisions.md) |
| The renderer and animated animals | [Studio](src/studio.js) · [Cat](src/cat) · [Wildlife](src/wildlife) |
| How a photo becomes a suggestion | [Field matching](src/field.js) · [Native scanner](android/src/Main.java) |
| World, country collections and trophies | [Roadmap](docs/roadmap.md) |
| iPhone groundwork | [iOS plan](ios/README.md) |
| Shipping a signed beta | [Releases](docs/publishing.md) |

## Credits

[Demo footage and sample photos](docs/media/credits.md) · [Field photographs](assets/REFERENCES.txt) · [Models and training credits](assets/NOTICE.txt) · [Third-party licenses](assets/LICENSES.txt)

The video uses sample observations and a simulated camera feed. Brizna combines procedural models with assets from Mint and Poly Haven. Each third-party work retains its own terms.
