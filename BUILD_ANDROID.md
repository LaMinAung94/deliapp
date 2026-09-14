# Android APK build

The app is configured as one Android package containing the four operational roles: public buyer, customer, courier, and provider. Platform admin controls are also available for operator accounts.

## Prerequisites

Install Node.js 22 and pnpm, then install dependencies:

```bash
pnpm install
```

Install or log in to Expo Application Services:

```bash
npx eas-cli login
```

The EAS account must have access to the Expo project used for this repository. If this is the first build, run `npx eas-cli build:configure` and keep the generated project metadata.

## Installable APK for testing

The `preview` profile produces a directly installable APK:

```bash
pnpm build:android:apk
```

Equivalent command:

```bash
npx eas-cli build --platform android --profile preview
```

After the cloud build completes, EAS prints a download URL. Download the `.apk` file, copy it to an Android device, allow installation from that source when Android asks, and install it. The preview profile forces `EXPO_PUBLIC_APP_ROLE=all`, so the same APK exposes role-based navigation based on the logged-in Odoo account.

## Local APK build without EAS

EAS is not required. A local release APK requires **Android Studio or the Android command-line SDK**, an installed Android SDK platform/build-tools version compatible with Expo SDK 54, Java 17, and Gradle access. Set `ANDROID_HOME` and add `$ANDROID_HOME/platform-tools` and `$ANDROID_HOME/cmdline-tools/latest/bin` to `PATH`. This repository does not commit the generated `android/` directory; Expo creates it from `app.config.ts`.

From the repository root, run:

```bash
pnpm install
pnpm build:android:local
```

The first command in the script runs `expo prebuild --platform android`; the second runs Gradle `assembleRelease`. The APK is created at:

```text
android/app/build/outputs/apk/release/app-release.apk
```

To install on a connected device with USB debugging enabled:

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

If Gradle reports that the Android SDK is missing, install the SDK through Android Studio, accept licenses with `sdkmanager --licenses`, and rerun the command. The current sandbox has Java but no Android SDK/Gradle project, so the local APK cannot be compiled inside this environment; the command is ready for a development machine with the Android toolchain installed.

## Role-specific APKs

The same React Native codebase can produce separate APKs by setting `EXPO_PUBLIC_APP_ROLE`. `app.config.ts` uses that value to change the app name, Expo slug, deep-link scheme, and Android package ID. Because each role has a different package suffix, multiple APKs can be installed on the same Android phone.

| APK | Command | Android package suffix |
|---|---|---|
| All roles | `pnpm build:apk:all` | `all` |
| Public buyer | `pnpm build:apk:public-buyer` | `publicbuyer` |
| Customer | `pnpm build:apk:customer` | `customer` |
| Courier | `pnpm build:apk:courier` | `courier` |
| Provider | `pnpm build:apk:provider` | `provider` |
| Admin | `pnpm build:apk:admin` | `admin` |

Each role command runs a clean Expo prebuild and then Gradle release assembly. The generated APK is always at `android/app/build/outputs/apk/release/app-release.apk`. Copy or rename it after each build because the next role build overwrites that path:

```bash
pnpm build:apk:provider
cp android/app/build/outputs/apk/release/app-release.apk ~/DeliApp-Provider.apk
pnpm build:apk:courier
cp android/app/build/outputs/apk/release/app-release.apk ~/DeliApp-Courier.apk
```

Role-specific APKs only control which role navigation is exposed by the build. Authentication and Odoo permissions remain the final security boundary; do not rely on hiding a tab as the only access control.

## Production Android release

Google Play uses an Android App Bundle rather than an APK:

```bash
pnpm build:android:production
```

Equivalent command:

```bash
npx eas-cli build --platform android --profile production
```

The production profile creates an `.aab`, increments the local app version, and uses the same all-role package. Upload the resulting bundle to Google Play Console after configuring the signing credentials and store listing.

## Backend configuration before testing

Set the Odoo REST API base URL on the login screen. Upgrade the `royal` and `odoo_rest_api_gateway` modules, configure MMK and the main-company monthly fee, configure the main-company payment details, and create at least one approved shop/product/provider. The customer must submit a receipt from **Monthly Fee**; an operator can approve it from **Admin → Monthly fee receipts awaiting approval**. Vendor customers receive pending marketplace orders in **Notifications** and can tap **Accept order**.
