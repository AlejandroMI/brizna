import SwiftUI
import WebKit

@main
struct BriznaApp: App {
    var body: some Scene {
        WindowGroup {
            GuideView().background(Color(white: 0.96))
        }
    }
}

struct GuideView: UIViewRepresentable {
    func makeCoordinator() -> GuideAssets { GuideAssets() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.setURLSchemeHandler(context.coordinator, forURLScheme: "brizna")
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.load(URLRequest(url: URL(string: "brizna://guide/index.html")!))
        return view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

// Expose only the bundled Web directory. Keep the document origin stable between launches.
final class GuideAssets: NSObject, WKURLSchemeHandler, WKNavigationDelegate {
    private let mime = [
        "html": "text/html", "js": "application/javascript", "css": "text/css",
        "webp": "image/webp", "jpg": "image/jpeg", "svg": "image/svg+xml",
        "glb": "model/gltf-binary", "woff2": "font/woff2"
    ]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "guide",
              let type = mime[url.pathExtension],
              let root = Bundle.main.resourceURL?.appendingPathComponent("Web") else {
            task.didFailWithError(URLError(.unsupportedURL))
            return
        }
        let file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"),
              let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        task.didReceive(URLResponse(url: url, mimeType: type,
                                    expectedContentLength: data.count, textEncodingName: nil))
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        let local = url?.scheme == "brizna" && url?.host == "guide"
        decisionHandler(local ? .allow : .cancel)
    }
}
