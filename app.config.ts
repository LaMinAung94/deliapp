import "./scripts/load-env.js";
import type { ExpoConfig } from "expo/config";

const rawBundleId = "com.app.deliappmarketplace";
const bundleId = rawBundleId.replace(/[-_]/g, ".").replace(/[^a-zA-Z0-9.]/g, "").replace(/\.+/g, ".").replace(/^\.+|\.+$/g, "").toLowerCase() || "com.app.deliappmarketplace";
const timestamp = bundleId.split(".").pop()?.replace(/^t/, "") ?? "";
const scheme = `manus${timestamp}deliapp`;
const buildRole = process.env.EXPO_PUBLIC_APP_ROLE || process.env.APP_ROLE || "all";
const roleConfig = {
  all: { name: "DeliApp Marketplace", slug: "deliapp-marketplace", suffix: "all" },
  public_buyer: { name: "DeliApp Marketplace", slug: "deliapp-marketplace", suffix: "public-buyer" },
  customer: { name: "DeliApp Marketplace", slug: "deliapp-marketplace", suffix: "customer" },
  courier: { name: "DeliApp Logistics", slug: "deliapp-logistics", suffix: "courier" },
  provider: { name: "DeliApp Provider", slug: "deliapp-provider", suffix: "provider" },
  admin: { name: "DeliApp Admin", slug: "deliapp-admin", suffix: "admin" },
} as const;
const selectedRole = roleConfig[buildRole as keyof typeof roleConfig] || roleConfig.all;

const config: ExpoConfig = {
  name: selectedRole.name,
  slug: selectedRole.slug,
  extra: { appRole: buildRole in roleConfig ? buildRole : "all" },
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/aok-icon.png",
  scheme: `${scheme}${selectedRole.suffix}`,
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  ios: { supportsTablet: true, bundleIdentifier: `${bundleId}.${selectedRole.suffix}`, infoPlist: { ITSAppUsesNonExemptEncryption: false } },
  android: {
    adaptiveIcon: { backgroundColor: "#FFFFFF", foregroundImage: "./assets/images/android-icon-foreground.png" },
    edgeToEdgeEnabled: true,
    predictiveBackGestureEnabled: false,
    package: `${bundleId}.${selectedRole.suffix}`,
    permissions: ["POST_NOTIFICATIONS"],
    intentFilters: [{ action: "VIEW", autoVerify: true, data: [{ scheme: `${scheme}${selectedRole.suffix}`, host: "*" }], category: ["BROWSABLE", "DEFAULT"] }],
  },
  web: { bundler: "metro", output: "static", favicon: "./assets/images/aok-favicon.png" },
  plugins: [
    "expo-router",
    ["expo-camera", { cameraPermission: "Allow $(PRODUCT_NAME) to scan logistics QR codes.", microphonePermission: false, recordAudioAndroid: false }],
    ["expo-image-picker", { photosPermission: "Allow $(PRODUCT_NAME) to attach profile and payment receipts.", cameraPermission: "Allow $(PRODUCT_NAME) to take photos of receipts." }],
    ["expo-splash-screen", { image: "./assets/images/aok-splash.png", imageWidth: 200, resizeMode: "contain", backgroundColor: "#ffffff", dark: { backgroundColor: "#000000" } }],
    ["expo-build-properties", { android: { buildArchs: ["armeabi-v7a", "arm64-v8a"], minSdkVersion: 24 } }],
  ],
  experiments: { typedRoutes: true, reactCompiler: true },
};

export default config;
