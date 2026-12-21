import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { SymbolWeight, SymbolViewProps } from "expo-symbols";
import { ComponentProps } from "react";
import { OpaqueColorValue, type StyleProp, type TextStyle } from "react-native";

type IconMapping = Record<SymbolViewProps["name"], ComponentProps<typeof MaterialIcons>["name"]>;
type IconSymbolName = keyof typeof MAPPING;

const MAPPING = {
  // Tab icons
  "house.fill": "home",
  "qrcode.viewfinder": "qr-code-scanner",
  "doc.text.fill": "description",
  "shippingbox.fill": "local-shipping",
  'person.fill': 'person',
  'creditcard.fill': 'account-balance-wallet',
  'bag.fill': 'shopping-bag',
  // Navigation
  "chevron.left.forwardslash.chevron.right": "code",
  "chevron.right": "chevron-right",
  "chevron.left": "chevron-left",
  "chevron.down": "expand-more",
  "chevron.up": "expand-less",
  // Actions
  "magnifyingglass": "search",
  "xmark": "close",
  "xmark.circle.fill": "cancel",
  "plus": "add",
  "plus.circle.fill": "add-circle",
  "arrow.clockwise": "refresh",
  "arrow.left": "arrow-back",
  "checkmark": "check",
  "checkmark.circle.fill": "check-circle",
  "checkmark.seal.fill": "verified",
  "exclamationmark.circle.fill": "error",
  "exclamationmark.triangle.fill": "warning",
  "info.circle.fill": "info",
  "bell.fill": "notifications",
  "gear": "settings",
  "camera.fill": "camera-alt",
  "trash.fill": "delete",
  "pencil": "edit",
  "eye.fill": "visibility",
  "eye.slash.fill": "visibility-off",
  "arrow.up.arrow.down": "swap-vert",
  "line.3.horizontal.decrease.circle": "filter-list",
  "clock.fill": "access-time",
  "location.fill": "location-on",
  "phone.fill": "phone",
  "envelope.fill": "email",
  "star.fill": "star",
  "ellipsis": "more-horiz",
  "ellipsis.circle": "more-horiz",
  "square.and.arrow.up": "share",
  "arrow.right.circle.fill": "arrow-circle-right",
  "bolt.fill": "bolt",
  "tag.fill": "label",
  "cube.box.fill": "inventory",
  "map.fill": "map",
  "building.2.fill": "business",
  "person.2.fill": "group",
  "banknote.fill": "payments",
  "barcode.viewfinder": "qr-code",
  "arrow.triangle.2.circlepath": "sync",
  "nosign": "block",
  "paperplane.fill": "send",
} as IconMapping;

export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
