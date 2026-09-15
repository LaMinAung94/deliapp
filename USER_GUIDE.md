# DeliApp Role APK and Notification User Guide

## 1. What is included

DeliApp can be built as one all-role app or as separate APKs for Public Buyer, Customer, Courier, Provider, and Admin. Each variant has its own display name, Android package ID, icon color, splash image, and notification sound. The app also registers a device push token with Odoo and opens the relevant order or notification when a push alert is tapped.

The app uses Odoo/PostgreSQL as the business source of truth. The mobile app is only the role-specific user interface; Odoo permissions still enforce access control.

## 2. Development machine setup

Install Node.js 22, pnpm, Java 17, Android Studio, and the Android SDK. In Android Studio install an Android SDK Platform compatible with Expo SDK 54, Android SDK Build-Tools, and Android SDK Platform-Tools. Then set the SDK environment variables.

Linux/macOS example:

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
```

Windows PowerShell equivalent:

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path += ";$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\cmdline-tools\latest\bin"
```

From the repository root:

```bash
git clone https://github.com/LaMinAung94/deliapp.git
cd deliapp
pnpm install
pnpm check
pnpm test
```

## 3. Build role-specific APKs locally without EAS builds

The repository uses `EXPO_PUBLIC_APP_ROLE` to select the build branding and navigation. Each command performs a clean Expo prebuild and a Gradle release build. The generated file is always `android/app/build/outputs/apk/release/app-release.apk`, so copy it after each build.

```bash
pnpm build:apk:all
cp android/app/build/outputs/apk/release/app-release.apk ~/DeliApp-All.apk

pnpm build:apk:public-buyer
cp android/app/build/outputs/apk/release/app-release.apk ~/DeliApp-Public-Buyer.apk

pnpm build:apk:customer
cp android/app/build/outputs/apk/release/app-release.apk ~/DeliApp-Customer.apk

pnpm build:apk:courier
cp android/app/build/outputs/apk/release/app-release.apk ~/DeliApp-Courier.apk

pnpm build:apk:provider
cp android/app/build/outputs/apk/release/app-release.apk ~/DeliApp-Provider.apk

pnpm build:apk:admin
cp android/app/build/outputs/apk/release/app-release.apk ~/DeliApp-Admin.apk
```

Install an APK on a USB-debugging-enabled device:

```bash
adb install -r ~/DeliApp-Provider.apk
```

The package IDs are `com.app.deliappmarketplace.all`, `com.app.deliappmarketplace.publicbuyer`, `com.app.deliappmarketplace.customer`, `com.app.deliappmarketplace.courier`, `com.app.deliappmarketplace.provider`, and `com.app.deliappmarketplace.admin`. Because they differ, all variants can be installed on one phone.

The role scripts use `cross-env`, and the local build runner automatically uses `gradlew.bat` on Windows or `./gradlew` on macOS/Linux. Therefore the same `pnpm build:apk:<role>` commands work in Windows PowerShell, Windows cmd, macOS, and Linux. Do not prefix the command with Unix syntax such as `EXPO_PUBLIC_APP_ROLE=customer`; that syntax is not understood by Windows. If the dependency is not installed yet, run `pnpm install` first.

Windows PowerShell or cmd examples:

```powershell
pnpm install
pnpm build:apk:customer
pnpm build:apk:provider
pnpm build:apk:courier
```

For a one-off manual build in PowerShell, use:

```powershell
$env:EXPO_PUBLIC_APP_ROLE = "customer"
pnpm build:android:local
Remove-Item Env:EXPO_PUBLIC_APP_ROLE
```

If Gradle says that the SDK is missing, open Android Studio, install the SDK and Build-Tools, accept licenses with `sdkmanager --licenses`, and rerun the build. The generated `android/` directory is intentionally not committed; `expo prebuild --clean` recreates it from configuration.

## 4. Push notification setup

The mobile app uses Expo Push Service for delivery. This does not require EAS to compile the APK, but it does require an Expo project ID for push-token generation. Set the project ID before building:

```bash
export EXPO_PUBLIC_EXPO_PROJECT_ID="YOUR_EXPO_PROJECT_ID"
pnpm build:apk:provider
```

For Android remote notifications, configure Firebase Cloud Messaging credentials for the Expo project and include the appropriate `google-services.json` in the native build configuration as required by your Expo SDK setup. Test on a physical Android phone; Android emulators and Expo Go are not reliable for remote push testing.

After installing and signing in, the app requests notification permission and sends `{ token, platform, app_role }` to:

```text
POST /api/v1/notifications/push-token
```

When Odoo creates a `royal.notification`, the Odoo module sends an Expo push message to all active devices belonging to the recipient user. The payload includes `marketplaceOrderId` when the event belongs to a marketplace order. Tapping that push opens the order detail; other pushes open the Notifications tab.

Upgrade the Odoo modules after pulling the code:

```bash
git pull origin main
./odoo-bin -d YOUR_DATABASE -u royal,odoo_rest_api_gateway --stop-after-init
```

Odoo must be able to make outbound HTTPS requests to `https://exp.host/--/api/v2/push/send`. If outbound internet is blocked, push delivery will fail safely while in-app notifications continue to work.

## 5. Role workflows

### Public Buyer

Register or sign in, pay the monthly fee if configured, browse shops and products, place an order, and open **Order History** to see Placed, Accepted, Pickup requested, or Completed status. A pending order can be edited or cancelled until the vendor customer accepts it.

### Vendor Customer

Open **Notifications** or **Marketplace** when a new buyer order arrives. Tap **Accept order**. After acceptance, select an approved active logistics provider and tap **Request pickup from selected provider**. The buyer receives an order status notification.

### Courier

Use the Courier APK to view assigned deliveries, scan waybills, update delivery status, and complete proof-of-delivery actions.

### Provider

Use the Provider APK to manage provider customers, top-ups, product/provider operations, and provider waybills. Provider activation and marketplace configuration are controlled by the admin/Odoo back office.

### Admin

Use the Admin APK to configure providers and products, review customer monthly-fee receipts, preview uploaded receipts, and approve or reject access. Approval enables marketplace/order access for the current configured month.

## 6. Troubleshooting checklist

If no push notification appears, confirm that notification permission is granted, the app is a release APK on a physical device, `EXPO_PUBLIC_EXPO_PROJECT_ID` was present at build time, Firebase/Android push credentials are configured, the Odoo server has outbound HTTPS access, and the Odoo modules were upgraded.

If the app name or icon is unchanged, delete the old APK from the device, run the role command again, and install the new APK. Android caches launcher icons for some launchers, so a launcher restart may be required.

If the backend returns a 404 for push-token registration, upgrade both `royal` and `odoo_rest_api_gateway` modules and restart Odoo.

## 7. Courier Bluetooth waybill printing

The Courier APK now includes **Print Waybill** on the waybill detail screen. This uses an Android native ESC/POS Bluetooth module, so it works only in a locally generated native APK, not in Expo Go or the browser.

1. Pair the 58 mm or 80 mm Bluetooth thermal printer in Android Settings.
2. Install the Courier APK and allow Bluetooth permissions.
3. Open a courier waybill and tap **Print Waybill**.
4. Tap **Scan again**, select the paired printer, and tap **Connect & Print**.

The ticket prints the waybill number, date, route, sender, receiver, weight, COD amount, and status. Burmese text rendering depends on the printer's installed code page; English/number fields are the safest default for inexpensive ESC/POS printers.

The native package is `react-native-bluetooth-escpos-printer`. After changing native permissions or this dependency, always run the clean local build again:

```powershell
pnpm build:apk:courier
```

## 8. Current platform architecture change

The product direction is now **one main configuration company** with providers treated as logistics partners rather than separate tenant companies. New API exposure removes settlement metadata and sticker selection/generation from the mobile waybill flow; existing legacy database columns/models are retained temporarily so an Odoo module upgrade does not destroy old records. Before physically deleting legacy settlement/sticker tables, export any historical records and run a separate migration after confirming that no accounting or report depends on them.
