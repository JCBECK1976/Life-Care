# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# ── v2.150.1 (night run P1, Architect 20 Dec): R8 for Play's 10 MB DEX limit (deadline 15 Feb 2027). ─────────────
# Capacitor core ships its own consumer rules (plugin classes and @PluginMethod / callbacks). These are deliberately
# wide keeps: every plugin package whole, plus the libraries they reach by reflection, so shrinking removes unused
# library code but never renames or drops anything the web layer or a plugin calls by name.
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,Exceptions,SourceFile,LineNumberTable
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }

# Capacitor core and the bridge
-keep class com.getcapacitor.** { *; }
# Our own plugins (age signals, App Check, app info, app lock, share) and MainActivity
-keep class com.companionappsstudio.lifecare.** { *; }
# Official plugins: app (app links / back button), filesystem, share, text zoom
-keep class com.capacitorjs.plugins.** { *; }
# Health Connect (@capgo/capacitor-health) and the Health Connect client
-keep class app.capgo.plugin.health.** { *; }
-keep class androidx.health.connect.client.** { *; }
-keep class androidx.health.platform.client.** { *; }
# Play Billing (@capgo/native-purchases)
-keep class ee.forgr.nativepurchases.** { *; }
-keep class com.android.billingclient.** { *; }
# Google sign-in (@capgo/capacitor-social-login; it also ships its own consumer rules)
-keep class ee.forgr.capacitor.social.login.** { *; }
-keep class androidx.credentials.** { *; }
-keep class com.google.android.libraries.identity.googleid.** { *; }
# Play Age Signals, Play Integrity / App Check, biometric app lock
-keep class com.google.android.play.agesignals.** { *; }
-keep class com.google.firebase.appcheck.** { *; }
-keep class androidx.biometric.** { *; }
# Kotlin metadata and coroutines used by the plugins
-keep class kotlin.Metadata { *; }
-dontwarn org.slf4j.**
-dontwarn javax.annotation.**
