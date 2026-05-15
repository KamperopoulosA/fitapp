# Google Play release checklist

## Current app package

- App name: Density Coach
- Android package name: `com.densitycoach.app`
- Target SDK: API 36
- Release artifact: Android App Bundle (`.aab`)

Package names are permanent in Google Play. Confirm `com.densitycoach.app` before the first upload.

## One-time local setup

Install Android Studio or the Android command-line SDK, then set one of:

```powershell
$env:ANDROID_HOME="C:\Users\<you>\AppData\Local\Android\Sdk"
```

or create `frontend-coach/android/local.properties`:

```properties
sdk.dir=C:\\Users\\<you>\\AppData\\Local\\Android\\Sdk
```

## Create a release upload key

Keep this file private. It is ignored by git.

```powershell
keytool -genkeypair `
  -v `
  -keystore density-coach-upload.jks `
  -keyalg RSA `
  -keysize 2048 `
  -validity 10000 `
  -alias density-coach-upload
```

Set signing environment variables:

```powershell
$env:DENSITY_ANDROID_KEYSTORE_FILE="C:\secure\density-coach-upload.jks"
$env:DENSITY_ANDROID_KEYSTORE_PASSWORD="<keystore-password>"
$env:DENSITY_ANDROID_KEY_ALIAS="density-coach-upload"
$env:DENSITY_ANDROID_KEY_PASSWORD="<key-password>"
```

## Build the Play Store bundle

```powershell
cd frontend-coach
npm run android:bundle
```

The output will be:

```text
frontend-coach/android/app/build/outputs/bundle/release/app-release.aab
```

## Play Console setup

1. Create a Google Play developer account.
2. In Play Console, create an app named `Density Coach`.
3. Choose app, not game.
4. Choose free or paid. This cannot be changed from free to paid later.
5. Accept Play App Signing.
6. Upload `app-release.aab` to an internal testing track first.
7. Complete store listing:
   - short description
   - full description
   - app icon
   - feature graphic
   - phone screenshots
   - support email
   - privacy policy URL
8. Complete policy declarations:
   - Data safety
   - App access instructions, because Density Coach requires account login
   - Content rating
   - Target audience
   - Ads declaration
   - Health-app related declarations if Play Console asks based on category/content
9. Run internal testing before production rollout.

## Notes

- Google Play requires new apps and updates to target Android 15/API 35 or higher. This project currently targets API 36.
- The app currently uses email/password JWT login. For Play review, provide a seeded reviewer account in Play Console App access.
- Do not commit keystores, passwords, service account JSON, or Play Console credentials.
