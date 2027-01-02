import Foundation
import UIKit
import Capacitor
import LocalAuthentication

/// v2.33.0: the optional app lock (lib/appLock.js). The phone's own prompt — Face ID / Touch ID, or the passcode.
/// We never see or store any of these; the phone only says yes or no.
@objc(LcAppLockPlugin)
public class LcAppLockPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "LcAppLockPlugin"
    public let jsName = "LcAppLock"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isAvailable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "authenticate", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setRecentsPreview", returnType: CAPPluginReturnPromise)
    ]

    /// SEC-LOCK2 on iPhone (pilot item 7; the Android patch is v2.154.0): with "Lock the app" on, the app switcher shows a
    /// blurred cover, not the screen. iOS takes that picture when the app goes inactive, so the cover goes on at
    /// willResignActive and comes off at didBecomeActive. The person's own screenshots keep working (no secure field).
    /// The choice is kept in UserDefaults so the cover is also there before the web app has started.
    private static let hideKey = "lc_recents_hidden"
    private var cover: UIView?

    override public func load() {
        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(willResign), name: UIApplication.willResignActiveNotification, object: nil)
        nc.addObserver(self, selector: #selector(didBecomeActive), name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    @objc func setRecentsPreview(_ call: CAPPluginCall) {
        let hidden = call.getBool("hidden") ?? false
        UserDefaults.standard.set(hidden, forKey: LcAppLockPlugin.hideKey)
        if !hidden { DispatchQueue.main.async { self.removeCover() } }
        call.resolve(["applied": true, "hidden": hidden])
    }

    @objc private func willResign() {
        guard UserDefaults.standard.bool(forKey: LcAppLockPlugin.hideKey), cover == nil,
              let window = bridge?.viewController?.view.window else { return }
        let blur = UIVisualEffectView(effect: UIBlurEffect(style: .systemMaterial))
        blur.frame = window.bounds
        blur.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        blur.accessibilityIdentifier = "lc-recents-cover"
        window.addSubview(blur)
        cover = blur
    }

    @objc private func didBecomeActive() { removeCover() }

    private func removeCover() { cover?.removeFromSuperview(); cover = nil }

    @objc func isAvailable(_ call: CAPPluginCall) {
        let ctx = LAContext()
        var err: NSError?
        let ok = ctx.canEvaluatePolicy(.deviceOwnerAuthentication, error: &err)   // biometrics OR the passcode
        _ = ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil)
        let kind: String
        switch ctx.biometryType {
        case .faceID: kind = "face"
        case .touchID: kind = "fingerprint"
        default: kind = "none"
        }
        call.resolve(["available": ok, "biometry": kind, "reason": ok ? "" : "no-screen-lock"])
    }

    @objc func authenticate(_ call: CAPPluginCall) {
        let reason = call.getString("reason") ?? "Unlock Lifecare Companion"
        let ctx = LAContext()
        ctx.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason) { ok, error in
            call.resolve(["ok": ok, "error": error?.localizedDescription ?? ""])
        }
    }
}
