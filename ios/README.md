# iPhone preview

The SwiftUI host loads the shared Brizna interface in WKWebView. It bundles the guide, field photos, procedural 3D and nine local models. This is a starting point for contributors. Android is the installable beta.

On macOS with Xcode, XcodeGen and Node 22.15+ installed, from the repository root:

```sh
npm ci
bash ios/prepare.sh
open ios/Brizna.xcodeproj
```

Select an iPhone simulator and run the Brizna scheme. Re-run the prepare script after editing the shared app. Edit project.yml to change build settings. Generated files stay out of Git.

## First device checks

- Confirm the guide loads, search for a frog, reveal silhouettes in Settings, rotate the frog and open the cat.
- Pick a non-sensitive gallery photo. Confirm manual identification and check whether the photo survives relaunch. Check language persistence and IndexedDB on a physical device.
- Check keyboard insets, camera permissions and handling of missing optional models. WebKit media capture on the local origin needs device validation.

## Native work left

The first target is a photo picker and a cancellation-safe classifier. See the [Android capture path](../android/src/Main.java) and the [shared result handler](../src/app.js). Use a narrow, origin-checked message handler. Preserve request IDs and return a manual choice if inference is unavailable. Test leaving the scanner during inference.

Online Vera, model downloads, native inference and external reading links are not wired up in this preview. It has no provider credentials, signing configuration or TestFlight build.
