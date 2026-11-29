import UIKit

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private var store: WebViewController?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }
        let vc = WebViewController()
        // Opened from a fasterfollow.com link (universal link or URL)
        if let url = connectionOptions.userActivities.first?.webpageURL ?? connectionOptions.urlContexts.first?.url {
            vc.initialURL = WebViewController.storeURL(from: url)
        }
        // Store screenshots / QA: open a given store page at launch (store pages only)
        let args = ProcessInfo.processInfo.arguments
        if let i = args.firstIndex(of: "-ffStartURL"), i + 1 < args.count,
           let url = URL(string: args[i + 1]), let target = WebViewController.storeURL(from: url) {
            vc.initialURL = target
        }
        let w = UIWindow(windowScene: windowScene)
        w.backgroundColor = WebViewController.background
        w.rootViewController = vc
        w.makeKeyAndVisible()
        window = w
        store = vc
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        if let url = userActivity.webpageURL, let target = WebViewController.storeURL(from: url) {
            store?.open(target)
        }
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        if let url = URLContexts.first?.url, let target = WebViewController.storeURL(from: url) {
            store?.open(target)
        }
    }
}
