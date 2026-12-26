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

    // SEC-LOCK2 on iPhone (night run 4): with "Lock the app" on, the app switcher shows a plain cover, not the app.
    // iOS takes the switcher picture as the app goes inactive, so the cover goes on at willResignActive and comes off
    // at didBecomeActive. Not a screenshot block: the person's own screenshots keep working (as on Android).
    private var hideRecents = false
    private var cover: UIView?
    private static let coverTag = 0x4C43_4C4B   // "LCLK"

    override public func load() {
        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(onResignActive), name: UIApplication.willResignActiveNotification, object: nil)
        nc.addObserver(self, selector: #selector(onBecomeActive), name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    deinit { NotificationCenter.default.removeObserver(self) }

    /// { hidden } → { applied, hidden }. The app calls it at every start and whenever the lock setting is saved.
    @objc func setRecentsPreview(_ call: CAPPluginCall) {
        let hidden = call.getBool("hidden") ?? false
        DispatchQueue.main.async {
            self.hideRecents = hidden
            if !hidden { self.removeCover() }
            call.resolve(["applied": true, "hidden": hidden])
        }
    }

    @objc private func onResignActive() {
        guard hideRecents else { return }
        DispatchQueue.main.async { self.addCover() }
    }

    @objc private func onBecomeActive() {
        DispatchQueue.main.async { self.removeCover() }
    }

    private func addCover() {
        guard cover == nil, let window = bridge?.viewController?.view.window else { return }
        let v = UIView(frame: window.bounds)
        v.tag = LcAppLockPlugin.coverTag
        v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        v.backgroundColor = UIColor(red: 0x0f / 255.0, green: 0x17 / 255.0, blue: 0x2a / 255.0, alpha: 1)   // the header navy
        let icon = UIImageView(image: UIImage(systemName: "lock.fill"))
        icon.tintColor = .white
        icon.translatesAutoresizingMaskIntoConstraints = false
        v.addSubview(icon)
        NSLayoutConstraint.activate([
            icon.centerXAnchor.constraint(equalTo: v.centerXAnchor), icon.centerYAnchor.constraint(equalTo: v.centerYAnchor),
            icon.widthAnchor.constraint(equalToConstant: 44), icon.heightAnchor.constraint(equalToConstant: 52)
        ])
        window.addSubview(v)
        cover = v
    }

    private func removeCover() {
        cover?.removeFromSuperview()
        cover = nil
    }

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
