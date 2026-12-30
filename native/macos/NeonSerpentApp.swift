import Cocoa
import WebKit

/// Native macOS shell for Neon Serpent.
/// The game itself is the shared HTML5 Canvas codebase bundled in Resources/app.
final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate {
    private var window: NSWindow!
    private var webView: WKWebView!

    func applicationDidFinishLaunching(_ notification: Notification) {
        buildMenus()

        let configuration = WKWebViewConfiguration()
        configuration.defaultWebpagePreferences.allowsContentJavaScript = true
        configuration.websiteDataStore = .default()
        if #available(macOS 12.3, *) {
            configuration.preferences.isElementFullscreenEnabled = true
        }

        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = self
        webView.setValue(false, forKey: "drawsBackground")
        webView.allowsMagnification = true
        webView.magnification = 1
        webView.allowsBackForwardNavigationGestures = false

        window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 1360, height: 900),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        window.title = "Neon Serpent"
        window.minSize = NSSize(width: 480, height: 560)
        window.backgroundColor = NSColor(red: 5 / 255, green: 7 / 255, blue: 15 / 255, alpha: 1)
        window.contentView = webView
        window.center()
        window.makeKeyAndOrderFront(nil)

        if let resources = Bundle.main.resourceURL {
            let gameDirectory = resources.appendingPathComponent("app", isDirectory: true)
            let index = gameDirectory.appendingPathComponent("index.html")
            webView.loadFileURL(index, allowingReadAccessTo: gameDirectory)
        }

        NSApp.setActivationPolicy(.regular)
        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }

    func applicationSupportsSecureRestorableState(_ app: NSApplication) -> Bool {
        false
    }

    // MARK: - Menus

    private func menuItem(
        _ title: String,
        action: Selector?,
        key: String = "",
        modifiers: NSEvent.ModifierFlags = [.command],
        object: String? = nil,
        onSelf: Bool = false
    ) -> NSMenuItem {
        let item = NSMenuItem(title: title, action: action, keyEquivalent: key)
        item.target = onSelf ? self : nil
        item.keyEquivalentModifierMask = modifiers
        item.representedObject = object
        return item
    }

    private func gameMenuItem(_ title: String, _ action: String, key: String = "",
                              modifiers: NSEvent.ModifierFlags = [.command]) -> NSMenuItem {
        menuItem(title, action: #selector(runGameAction(_:)), key: key, modifiers: modifiers, object: action, onSelf: true)
    }

    private func addMenu(_ title: String, items: [NSMenuItem]) {
        let rootItem = NSMenuItem()
        let menu = NSMenu(title: title)
        rootItem.submenu = menu
        items.forEach(menu.addItem)
        NSApp.mainMenu?.addItem(rootItem)
    }

    private func buildMenus() {
        NSApp.mainMenu = NSMenu()

        addMenu("Neon Serpent", items: [
            gameMenuItem("About Neon Serpent", "about"),
            gameMenuItem("Credits — Asad Rashid", "credits"),
            .separator(),
            menuItem("Hide Neon Serpent", action: #selector(NSApplication.hide(_:)), key: "h"),
            menuItem("Hide Others", action: #selector(NSApplication.hideOtherApplications(_:)), key: "h", modifiers: [.command, .option]),
            menuItem("Show All", action: #selector(NSApplication.unhideAllApplications(_:))),
            .separator(),
            menuItem("Quit Neon Serpent", action: #selector(NSApplication.terminate(_:)), key: "q")
        ])

        addMenu("Game", items: [
            gameMenuItem("New Game", "new-game", key: "n"),
            gameMenuItem("Pause / Resume", "pause", key: "p"),
            gameMenuItem("Restart Chapter", "restart", key: "r"),
            .separator(),
            gameMenuItem("Chapters", "chapters", key: "k"),
            gameMenuItem("Main Menu", "menu", key: "m"),
            .separator(),
            menuItem("Close Window", action: #selector(NSWindow.performClose(_:)), key: "w")
        ])

        addMenu("View", items: [
            menuItem("Enter Full Screen", action: #selector(toggleFullScreen(_:)), key: "f", modifiers: [.command, .control], onSelf: true),
            gameMenuItem("Toggle Toolbar", "toggle-toolbar", key: "t", modifiers: [.command, .shift]),
            .separator(),
            menuItem("Actual Size", action: #selector(actualSize(_:)), key: "0", onSelf: true),
            menuItem("Zoom In", action: #selector(zoomIn(_:)), key: "=", onSelf: true),
            menuItem("Zoom Out", action: #selector(zoomOut(_:)), key: "-", onSelf: true)
        ])

        let windowMenu = NSMenuItem()
        let windowSubmenu = NSMenu(title: "Window")
        windowMenu.submenu = windowSubmenu
        windowSubmenu.addItem(menuItem("Minimize", action: #selector(NSWindow.performMiniaturize(_:)), key: "m"))
        windowSubmenu.addItem(menuItem("Zoom", action: #selector(NSWindow.performZoom(_:))))
        windowSubmenu.addItem(.separator())
        windowSubmenu.addItem(menuItem("Bring All to Front", action: #selector(NSApplication.arrangeInFront(_:))))
        NSApp.mainMenu?.addItem(windowMenu)
        NSApp.windowsMenu = windowSubmenu

        addMenu("Help", items: [
            gameMenuItem("How to Play", "help", key: "/"),
            gameMenuItem("Chapter Guide", "chapters"),
            gameMenuItem("Power-Ups", "help-powerups"),
            .separator(),
            gameMenuItem("Credits", "credits"),
            gameMenuItem("About Asad Rashid", "about")
        ])
    }

    // MARK: - Actions

    @objc private func runGameAction(_ sender: NSMenuItem) {
        guard let action = sender.representedObject as? String else { return }
        let escaped = action.replacingOccurrences(of: "\\", with: "\\\\")
            .replacingOccurrences(of: "'", with: "\\'")
        let source = """
        (() => {
          const ui = window.neonSerpent;
          if (!ui) return false;
          ui.handleMenuAction('\(escaped)');
          return true;
        })()
        """
        webView.evaluateJavaScript(source, completionHandler: nil)
    }

    @objc private func toggleFullScreen(_ sender: Any?) {
        window.toggleFullScreen(sender)
    }

    @objc private func actualSize(_ sender: Any?) {
        webView.magnification = 1
    }

    @objc private func zoomIn(_ sender: Any?) {
        webView.magnification = min(2, webView.magnification + 0.1)
    }

    @objc private func zoomOut(_ sender: Any?) {
        webView.magnification = max(0.5, webView.magnification - 0.1)
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        if let url = navigationAction.request.url,
           navigationAction.navigationType == .linkActivated,
           url.scheme == "https" || url.scheme == "http" {
            NSWorkspace.shared.open(url)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }
}

let application = NSApplication.shared
let delegate = AppDelegate()
application.delegate = delegate
application.setActivationPolicy(.regular)
application.run()
