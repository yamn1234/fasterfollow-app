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
