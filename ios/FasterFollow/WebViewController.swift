import UIKit
import WebKit

/// Faster Follow store inside a WKWebView.
///
/// Apple Pay rule: WebKit turns Apple Pay off for a web view as soon as the app injects any script
/// (WKUserScript, evaluateJavaScript, script message handlers). This controller never injects anything,
/// so the store's Apple Pay button keeps working. The site recognises the app from the
/// "FasterFollowApp" token in the user agent instead.
final class WebViewController: UIViewController {

    static let background = UIColor(red: 11 / 255, green: 11 / 255, blue: 12 / 255, alpha: 1)
    static let gold = UIColor(red: 1, green: 171 / 255, blue: 1 / 255, alpha: 1)
    static let home = URL(string: "https://fasterfollow.com/?utm_source=ios_app&utm_medium=app")!

    /// Opened in their own app / Safari instead of inside the store.
    static let externalHosts = [
        "wa.me", "whatsapp.com", "api.whatsapp.com", "instagram.com", "tiktok.com", "snapchat.com", "t.me",
        "telegram.me", "twitter.com", "x.com", "youtube.com", "youtu.be", "facebook.com", "fb.com", "fb.me",
        "m.me", "play.google.com", "apps.apple.com", "itunes.apple.com", "linkedin.com", "threads.net",
        "maps.google.com", "maps.apple.com", "goo.gl"
    ]

    var initialURL: URL?

    private var webView: WKWebView!
    private let progressBar = UIProgressView(progressViewStyle: .bar)
    private let splash = UIView()
    private let offline = UIView()
    private var observations: [NSKeyValueObservation] = []
    private var failedURL: URL?
    private var splashHidden = false
    private weak var popupController: PopupViewController?

    static func isStore(_ url: URL) -> Bool {
        guard url.scheme?.lowercased() == "https", let host = url.host?.lowercased() else { return false }
        return host == "fasterfollow.com" || host.hasSuffix(".fasterfollow.com")
    }

    static func storeURL(from url: URL) -> URL? {
        isStore(url) ? url : nil
    }

    static func isExternal(_ url: URL) -> Bool {
        guard let host = url.host?.lowercased() else { return false }
        return externalHosts.contains { host == $0 || host.hasSuffix("." + $0) }
    }

    static var userAgentSuffix: String {
        let major = UIDevice.current.systemVersion.split(separator: ".").first.map(String.init) ?? "18"
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "2.0"
        // Same tail as Safari so the store and payment pages treat the app as Mobile Safari
        return "Version/\(major).0 Mobile/15E148 Safari/604.1 FasterFollowApp/\(version) (iOS)"
    }

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    // MARK: - Lifecycle

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = Self.background
        buildWebView()
        buildProgressBar()
        buildOfflineView()
        buildSplash()
        webView.load(URLRequest(url: initialURL ?? Self.home))
        // Never keep the customer on the splash if the network is slow
        DispatchQueue.main.asyncAfter(deadline: .now() + 8) { [weak self] in self?.hideSplash() }
    }

    func open(_ url: URL) {
        popupController?.dismiss(animated: false)
        offline.isHidden = true
        webView.load(URLRequest(url: url))
    }

    static func makeConfiguration() -> WKWebViewConfiguration {
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()                 // persistent cookies: the customer stays signed in
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.applicationNameForUserAgent = userAgentSuffix
        cfg.preferences.javaScriptCanOpenWindowsAutomatically = true
        cfg.defaultWebpagePreferences.allowsContentJavaScript = true
        cfg.defaultWebpagePreferences.preferredContentMode = .mobile
        cfg.dataDetectorTypes = []
        return cfg
    }

    private func buildWebView() {
        let wv = WKWebView(frame: .zero, configuration: Self.makeConfiguration())
        wv.navigationDelegate = self
        wv.uiDelegate = self
        wv.allowsBackForwardNavigationGestures = true
        wv.allowsLinkPreview = false
        wv.isOpaque = false
        wv.backgroundColor = Self.background
        wv.scrollView.backgroundColor = Self.background
        wv.scrollView.contentInsetAdjustmentBehavior = .never
        wv.scrollView.keyboardDismissMode = .interactive

        let refresh = UIRefreshControl()
        refresh.tintColor = Self.gold
        refresh.addTarget(self, action: #selector(pullToRefresh(_:)), for: .valueChanged)
        wv.scrollView.refreshControl = refresh

        wv.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(wv)
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            wv.topAnchor.constraint(equalTo: g.topAnchor),
            wv.bottomAnchor.constraint(equalTo: g.bottomAnchor),
            wv.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            wv.trailingAnchor.constraint(equalTo: view.trailingAnchor)
        ])
        webView = wv

        observations.append(wv.observe(\.estimatedProgress, options: [.new]) { [weak self] wv, _ in
            guard let self = self else { return }
            let p = Float(wv.estimatedProgress)
            self.progressBar.setProgress(p, animated: p > self.progressBar.progress)
            self.progressBar.isHidden = p >= 1
            if p >= 0.7 { self.hideSplash() }
        })
    }

    private func buildProgressBar() {
        progressBar.progressTintColor = Self.gold
        progressBar.trackTintColor = .clear
        progressBar.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(progressBar)
        NSLayoutConstraint.activate([
            progressBar.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            progressBar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            progressBar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            progressBar.heightAnchor.constraint(equalToConstant: 3)
        ])
    }

    private func buildSplash() {
        splash.backgroundColor = Self.background
        splash.translatesAutoresizingMaskIntoConstraints = false
        let logo = UIImageView(image: UIImage(named: "LaunchLogo"))
        logo.contentMode = .scaleAspectFit
        logo.translatesAutoresizingMaskIntoConstraints = false
        splash.addSubview(logo)
        view.addSubview(splash)
        NSLayoutConstraint.activate([
            splash.topAnchor.constraint(equalTo: view.topAnchor),
            splash.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            splash.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            splash.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            logo.centerXAnchor.constraint(equalTo: splash.centerXAnchor),
            logo.centerYAnchor.constraint(equalTo: splash.centerYAnchor),
            logo.widthAnchor.constraint(equalToConstant: 200)
        ])
    }

    private func buildOfflineView() {
        offline.backgroundColor = Self.background
        offline.isHidden = true
        offline.translatesAutoresizingMaskIntoConstraints = false

        let title = UILabel()
        title.text = "ما فيه اتصال بالإنترنت"
        title.textColor = .white
        title.font = .systemFont(ofSize: 20, weight: .bold)
        title.textAlignment = .center

        let sub = UILabel()
        sub.text = "تأكد من اتصالك وجرب مرة ثانية"
        sub.textColor = UIColor(white: 0.79, alpha: 1)
        sub.font = .systemFont(ofSize: 15)
        sub.textAlignment = .center
        sub.numberOfLines = 0

        var bc = UIButton.Configuration.filled()
        bc.baseBackgroundColor = Self.gold
        bc.baseForegroundColor = Self.background
        bc.cornerStyle = .large
        bc.contentInsets = NSDirectionalEdgeInsets(top: 12, leading: 28, bottom: 12, trailing: 28)
        var t = AttributedString("إعادة المحاولة")
        t.font = .systemFont(ofSize: 16, weight: .bold)
        bc.attributedTitle = t
        let retry = UIButton(configuration: bc)
        retry.addTarget(self, action: #selector(retryTapped), for: .touchUpInside)

        let stack = UIStackView(arrangedSubviews: [title, sub, retry])
        stack.axis = .vertical
        stack.alignment = .center
        stack.spacing = 12
        stack.translatesAutoresizingMaskIntoConstraints = false
        offline.addSubview(stack)
        view.addSubview(offline)
        NSLayoutConstraint.activate([
            offline.topAnchor.constraint(equalTo: view.topAnchor),
            offline.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            offline.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            offline.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            stack.centerYAnchor.constraint(equalTo: offline.centerYAnchor),
            stack.leadingAnchor.constraint(equalTo: offline.leadingAnchor, constant: 32),
            stack.trailingAnchor.constraint(equalTo: offline.trailingAnchor, constant: -32)
        ])
    }

    private func hideSplash() {
        guard !splashHidden else { return }
        splashHidden = true
        UIView.animate(withDuration: 0.22, animations: { self.splash.alpha = 0 }) { _ in
            self.splash.removeFromSuperview()
        }
    }

    @objc private func pullToRefresh(_ sender: UIRefreshControl) {
        if webView.url == nil { webView.load(URLRequest(url: Self.home)) } else { webView.reload() }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { sender.endRefreshing() }
    }

    @objc private func retryTapped() {
        offline.isHidden = true
        webView.load(URLRequest(url: failedURL ?? webView.url ?? Self.home))
        failedURL = nil
    }

    /// Explains which sign-in works in the app instead of showing Google's / Facebook's error page.
    fileprivate func signInNotice(_ provider: String) {
        let show = { [weak self] in
            guard let self = self else { return }
            let a = UIAlertController(
                title: "الدخول عبر \(provider)",
                message: "الدخول بحساب \(provider) ما يشتغل داخل التطبيقات بسبب قيود \(provider).\n\nسجّل دخولك بالبريد الإلكتروني (نفس إيميل حسابك) أو عبر Apple، وبيطلع لك حسابك وطلباتك نفسها.",
                preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "تمام", style: .default))
            let top = self.topController()
            if top.view.window != nil, !(top is UIAlertController) { top.present(a, animated: true) }
        }
        if let p = popupController { p.dismiss(animated: true) { show() } } else { show() }
    }

    fileprivate func openOutside(_ url: URL) {
        UIApplication.shared.open(url, options: [:], completionHandler: nil)
    }

    fileprivate func topController() -> UIViewController {
        var top: UIViewController = self
        while let p = top.presentedViewController, !p.isBeingDismissed { top = p }
        return top
    }

    private static func isOfflineError(_ error: Error) -> Bool {
        let e = error as NSError
        guard e.domain == NSURLErrorDomain else { return false }
        return [NSURLErrorNotConnectedToInternet, NSURLErrorNetworkConnectionLost, NSURLErrorTimedOut,
                NSURLErrorCannotFindHost, NSURLErrorCannotConnectToHost, NSURLErrorDNSLookupFailed,
                NSURLErrorDataNotAllowed, NSURLErrorInternationalRoamingOff].contains(e.code)
    }

    fileprivate func failed(_ error: Error, url: URL?) {
        guard Self.isOfflineError(error) else { return }
        failedURL = url ?? webView.url
        offline.isHidden = false
        hideSplash()
    }
}

// MARK: - Navigation (shared by the main view and payment pop-ups)

enum LinkRouter {
    /// Google and Facebook refuse sign-in inside in-app web views (their policy). Returns the provider name.
    static func blockedSignIn(_ url: URL) -> String? {
        guard let host = url.host?.lowercased() else { return nil }
        let path = url.path
        func on(_ d: String) -> Bool { host == d || host.hasSuffix("." + d) }
        if on("accounts.google.com") || host == "oauth2.googleapis.com",
           path.contains("oauth") || path.contains("signin") || path.contains("ServiceLogin") {
            return "Google"
        }
        if on("facebook.com") || on("fb.com"),
           path.contains("/dialog/oauth") || path.hasPrefix("/login") || path.contains("/oauth") {
            return "Facebook"
        }
        return nil
    }

    /// Returns true when the link was handled outside the web view.
    static func handleOutside(_ url: URL, from vc: WebViewController) -> Bool {
        let scheme = url.scheme?.lowercased() ?? ""
        if scheme == "http" || scheme == "https" {
            if let provider = blockedSignIn(url) { vc.signInNotice(provider); return true }
            if WebViewController.isExternal(url) { vc.openOutside(url); return true }
            return false        // store, payment gateways and 3-D Secure pages stay inside the app
        }
        if ["about", "data", "blob", "javascript", "file"].contains(scheme) { return false }
        // tel:, mailto:, sms:, whatsapp:, snapchat:, itms-apps: ...
        vc.openOutside(url)
        return true
    }
}

extension WebViewController: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
        decisionHandler(LinkRouter.handleOutside(url, from: self) ? .cancel : .allow)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        // Files the web view can't show (e.g. a PDF invoice download): hand them to Safari
        if !navigationResponse.canShowMIMEType, let url = navigationResponse.response.url,
           url.scheme?.hasPrefix("http") == true {
            openOutside(url)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        progressBar.isHidden = false
    }

    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        offline.isHidden = true
        hideSplash()
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        progressBar.isHidden = true
        webView.scrollView.refreshControl?.endRefreshing()
        hideSplash()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let url = (error as NSError).userInfo[NSURLErrorFailingURLErrorKey] as? URL
        failed(error, url: url)
        webView.scrollView.refreshControl?.endRefreshing()
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        failed(error, url: webView.url)
        webView.scrollView.refreshControl?.endRefreshing()
    }

    /// The web content process was killed (memory pressure): reload instead of showing a blank screen.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if webView.url != nil { webView.reload() } else { webView.load(URLRequest(url: Self.home)) }
    }
}

// MARK: - Pop-ups, alerts

extension WebViewController: WKUIDelegate {
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        guard navigationAction.targetFrame == nil else { return nil }
        let url = navigationAction.request.url
        if let url = url, LinkRouter.handleOutside(url, from: self) { return nil }
        // Store pages opened with target=_blank: keep them in the main view
        if let url = url, Self.isStore(url) {
            webView.load(navigationAction.request)
            return nil
        }
        // Payment / sign-in windows that talk back to the opener (window.opener / postMessage)
        let popup = PopupViewController(configuration: configuration, owner: self)
        popup.modalPresentationStyle = .pageSheet
        topController().present(popup, animated: true)
        popupController = popup
        return popup.webView
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "حسناً", style: .default) { _ in completionHandler() })
        presentSafely(a) { completionHandler() }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "إلغاء", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "موافق", style: .default) { _ in completionHandler(true) })
        presentSafely(a) { completionHandler(false) }
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        a.addTextField { $0.text = defaultText }
        a.addAction(UIAlertAction(title: "إلغاء", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "موافق", style: .default) { _ in completionHandler(a.textFields?.first?.text) })
        presentSafely(a) { completionHandler(nil) }
    }

    /// WebKit crashes if a JS panel's completion handler is never called, so call it when we can't present.
    private func presentSafely(_ alert: UIAlertController, otherwise fallback: () -> Void) {
        let top = topController()
        guard top.view.window != nil, !(top is UIAlertController) else { fallback(); return }
        top.present(alert, animated: true)
    }
}

// MARK: - Pop-up window (payment gateways, third-party sign-in)

final class PopupViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    let webView: WKWebView
    private weak var owner: WebViewController?

    init(configuration: WKWebViewConfiguration, owner: WebViewController) {
        webView = WKWebView(frame: .zero, configuration: configuration)
        self.owner = owner
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = WebViewController.background
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.translatesAutoresizingMaskIntoConstraints = false

        let close = UIButton(type: .system)
        close.setTitle("إغلاق", for: .normal)
        close.setTitleColor(WebViewController.gold, for: .normal)
        close.titleLabel?.font = .systemFont(ofSize: 16, weight: .semibold)
        close.addTarget(self, action: #selector(closeTapped), for: .touchUpInside)
        close.translatesAutoresizingMaskIntoConstraints = false

        view.addSubview(webView)
        view.addSubview(close)
        NSLayoutConstraint.activate([
            close.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 6),
            close.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -16),
            close.heightAnchor.constraint(equalToConstant: 36),
            webView.topAnchor.constraint(equalTo: close.bottomAnchor, constant: 6),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor)
        ])
    }

    @objc private func closeTapped() { dismiss(animated: true) }

    func webViewDidClose(_ webView: WKWebView) { dismiss(animated: true) }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url, let owner = owner else { decisionHandler(.allow); return }
        // Payment finished and the window went back to the store: continue in the main view
        if navigationAction.targetFrame?.isMainFrame == true, WebViewController.isStore(url) {
            decisionHandler(.cancel)
            dismiss(animated: true) { owner.open(url) }
            return
        }
        decisionHandler(LinkRouter.handleOutside(url, from: owner) ? .cancel : .allow)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if navigationAction.targetFrame == nil { webView.load(navigationAction.request) }
        return nil
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { dismiss(animated: true) }
}
