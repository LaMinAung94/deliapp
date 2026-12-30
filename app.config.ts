import "./scripts/load-env.js";
import type { ExpoConfig } from "expo/config";

const rawBundleId = "com.app.deliappmarketplace";
const bundleId = rawBundleId.replace(/[-_]/g, ".").replace(/[^a-zA-Z0-9.]/g, "").replace(/\.+/g, ".").replace(/^\.+|\.+$/g, "").toLowerCase() || "com.app.deliappmarketplace";
const timestamp = bundleId.split(".").pop()?.replace(/^t/, "") ?? "";
const scheme = `manus${timestamp}deliapp`;
const buildRole = process.env.EXPO_PUBLIC_APP_ROLE || process.env.APP_ROLE || "customer";
const roleConfig = {
  all: { name: "DeliApp Marketplace", slug: "deliapp-marketplace", suffix: "all", icon: "./assets/images/aok-icon-all.png", splash: "./assets/images/aok-splash-all.png", favicon: "./assets/images/aok-favicon-all.png", sound: "./assets/sounds/all.wav", color: "#1D4ED8" },
  public_buyer: { name: "DeliApp Public Buyer", slug: "deliapp-marketplace", suffix: "publicbuyer", icon: "./assets/images/aok-icon-publicbuyer.png", splash: "./assets/images/aok-splash-publicbuyer.png", favicon: "./assets/images/aok-favicon-publicbuyer.png", sound: "./assets/sounds/publicbuyer.wav", color: "#7C3AED" },
  customer: { name: "DeliApp Customer", slug: "deliapp-marketplace", suffix: "customer", icon: "./assets/images/aok-icon-customer.png", splash: "./assets/images/aok-splash-customer.png", favicon: "./assets/images/aok-favicon-customer.png", sound: "./assets/sounds/customer.wav", color: "#0F766E" },
  courier: { name: "DeliApp Courier", slug: "deliapp-logistics", suffix: "courier", icon: "./assets/images/aok-icon-courier.png", splash: "./assets/images/aok-splash-courier.png", favicon: "./assets/images/aok-favicon-courier.png", sound: "./assets/sounds/courier.wav", color: "#EA580C" },
  independent_rider: { name: "DeliApp Independent Rider", slug: "deliapp-independent-rider", suffix: "independentrider", icon: "./assets/images/aok-icon-courier.png", splash: "./assets/images/aok-splash-courier.png", favicon: "./assets/images/aok-favicon-courier.png", sound: "./assets/sounds/courier.wav", color: "#EA580C" },
  vehicle_driver: { name: "DeliApp Taxi & Large Vehicle", slug: "deliapp-vehicle-driver", suffix: "vehicledriver", icon: "./assets/images/aok-icon-courier.png", splash: "./assets/images/aok-splash-courier.png", favicon: "./assets/images/aok-favicon-courier.png", sound: "./assets/sounds/courier.wav", color: "#B45309" },
  provider: { name: "DeliApp Provider", slug: "deliapp-provider", suffix: "provider", icon: "./assets/images/aok-icon-provider.png", splash: "./assets/images/aok-splash-provider.png", favicon: "./assets/images/aok-favicon-provider.png", sound: "./assets/sounds/provider.wav", color: "#059669" },
  admin: { name: "DeliApp Admin", slug: "deliapp-admin", suffix: "admin", icon: "./assets/images/aok-icon-admin.png", splash: "./assets/images/aok-splash-admin.png", favicon: "./assets/images/aok-favicon-admin.png", sound: "./assets/sounds/admin.wav", color: "#475569" },
} as const;
const selectedRole = roleConfig[buildRole as keyof typeof roleConfig] || roleConfig.all;

const config: ExpoConfig = {
  name: selectedRole.name,
  slug: selectedRole.slug,
  extra: { appRole: buildRole in roleConfig ? buildRole : "all", logoUrl: "./assets/images/aok-icon-customer.png", eas: { projectId: process.env.EXPO_PUBLIC_EXPO_PROJECT_ID || undefined } },
  version: "1.0.0",
  orientation: "portrait",
  icon: selectedRole.icon,
  scheme: `${scheme}${selectedRole.suffix}`,
  userInterfaceStyle: "automatic",
  ios: { supportsTablet: true, bundleIdentifier: `${bundleId}.${selectedRole.suffix}`, infoPlist: { ITSAppUsesNonExemptEncryption: false } },
  android: {
    adaptiveIcon: { backgroundColor: "#FFFFFF", foregroundImage: selectedRole.icon },
    predictiveBackGestureEnabled: false,
    package: `${bundleId}.${selectedRole.suffix}`,
    permissions: ["POST_NOTIFICATIONS", "BLUETOOTH", "BLUETOOTH_ADMIN", "BLUETOOTH_SCAN", "BLUETOOTH_CONNECT"],
    intentFilters: [{ action: "VIEW", autoVerify: true, data: [{ scheme: `${scheme}${selectedRole.suffix}`, host: "*" }], category: ["BROWSABLE", "DEFAULT"] }],
  },
  web: { bundler: "metro", output: "static", favicon: selectedRole.favicon },
  plugins: [
    "expo-router",
    "expo-asset",
    "expo-audio",
    "expo-font",
    "expo-image",
    "expo-secure-store",
    "expo-sharing",
    "expo-status-bar",
    "expo-video",
    "expo-web-browser",
    ["expo-camera", { cameraPermission: "Allow $(PRODUCT_NAME) to scan logistics QR codes.", microphonePermission: false, recordAudioAndroid: false }],
    ["expo-image-picker", { photosPermission: "Allow $(PRODUCT_NAME) to attach profile and payment receipts.", cameraPermission: "Allow $(PRODUCT_NAME) to take photos of receipts." }],
    ["expo-notifications", { icon: selectedRole.icon, color: selectedRole.color, sounds: [selectedRole.sound] }],
    ["expo-splash-screen", { image: selectedRole.splash, imageWidth: 200, resizeMode: "contain", backgroundColor: "#ffffff", dark: { backgroundColor: "#000000" } }],
    ["expo-build-properties", { android: { buildArchs: ["armeabi-v7a", "arm64-v8a"], minSdkVersion: 24 } }],
  ],
  experiments: { typedRoutes: true, reactCompiler: true },
};

export default config;
