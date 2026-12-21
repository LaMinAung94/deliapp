# Royal Delivery App — TODO

## Core Architecture
- [x] Expo SDK 54 + TypeScript + NativeWind project scaffold
- [x] JWT authentication with SecureStore token storage
- [x] Axios API client with auto token refresh interceptor
- [x] AuthProvider context with login/logout/refresh
- [x] Root layout with auth guard and QueryClient
- [x] Shared TypeScript types for all API models

## Screens
- [x] Login screen (server URL + email + password)
- [x] Home dashboard (stats + recent waybills/deliveries)
- [x] QR Scanner screen (CameraView + barcode scan-to-assign)
- [x] Waybills list (search + state filter chips + pagination)
- [x] Deliveries list (search + state filter chips + pagination)
- [x] Profile screen (user info + server URL + logout)
- [x] Waybill Detail screen (full info display)
- [x] Delivery Detail screen (state actions + POD capture)

## UI Components
- [x] StateBadge component (color-coded delivery/waybill states)
- [x] WaybillCard component
- [x] DeliveryCard component
- [x] StatCard component (dashboard stats)
- [x] Icon mappings for all 5 tabs + common actions

## Navigation
- [x] 5-tab bottom navigation (Home, Scanner, Waybills, Deliveries, Profile)
- [x] Stack navigation for detail screens (modal presentation)
- [x] Auth guard redirects (login to main app)

## API Integration
- [x] POST /auth/login
- [x] GET /auth/me
- [x] GET /waybills (paginated + filtered)
- [x] GET /waybills/:id
- [x] POST /waybill/scan_to_assign
- [x] GET /deliveries (paginated + filtered)
- [x] GET /deliveries/:id
- [x] PUT /deliveries/:id (state update + POD)

## Branding
- [x] Royal Blue + Delivery Orange theme
- [x] Custom app icon (Royal Delivery truck)
- [x] Dark mode support

## Permissions
- [x] Camera permission (QR scanner)
- [x] Photo library permission (POD capture)
