# Button Pop — Android wrapper

A minimal WebView shell that runs the game's `web-mobile` build offline.

- The bundled web build is served from a loopback HTTP server (fixed port, so `localStorage` progress survives restarts).
- Fullscreen, portrait, keep-screen-on, hardware accelerated (WebGL).
- No Gradle, no AndroidX: `aapt2` + `javac` + `d8` + `zipalign` + `apksigner`.

## Build

1. In Cocos Creator 2.4.15, build the game for the **web-mobile** platform. The output must be at `../build/web-mobile`.
2. Create a keystore once and keep it safe — you need the same key to sign updates:

   ```bash
   keytool -genkeypair -keystore release.keystore -alias buttonpop \
     -keyalg RSA -keysize 2048 -validity 10000 \
     -dname "CN=Button Pop, O=KatyKKK-c, C=CN"
   ```

3. Build and sign:

   ```bash
   ANDROID_HOME=/path/to/android-sdk KEYSTORE_PASS=yourpass ./build-apk.sh
   ```

The signed APK is written to `android/ButtonPop.apk`.

The `assets/www/`, `build/`, `gen/`, APK and keystore are generated/local and are git-ignored.
