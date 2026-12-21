# Royal Delivery App — Interface Design

## Brand Identity

| Token | Value | Usage |
|-------|-------|-------|
| Primary | `#1A3A8F` (Royal Blue) | Buttons, active tabs, headers, links |
| Accent | `#F97316` (Delivery Orange) | COD amounts, highlights |
| Background | `#FFFFFF` / `#151718` | Screen backgrounds |
| Surface | `#F5F5F5` / `#1E2022` | Cards, elevated surfaces |

## Screen List

1. **Login** — Server URL + credentials entry
2. **Home (Dashboard)** — Stats overview + recent waybills/deliveries
3. **QR Scanner** — Camera-based QR/barcode scan to assign delivery
4. **Waybills** — Paginated list with search + state filter chips
5. **Deliveries** — Paginated list with search + state filter chips
6. **Profile** — User info, server info, logout
7. **Waybill Detail** — Full waybill info with route, parties, financials
8. **Delivery Detail** — Full delivery info with state actions + POD capture

## Key User Flows

### Login Flow
1. User opens app → redirected to Login screen
2. Enters server URL (e.g., https://erp.company.com)
3. Enters email + password → taps Sign In
4. JWT tokens saved to SecureStore → redirected to Home

### QR Scan to Assign
1. User taps Scanner tab → camera activates
2. Points camera at waybill QR code
3. App calls POST /waybill/scan_to_assign with scanned value
4. Success → Alert shows assigned delivery details

### Delivery State Progression
assigned → accepted → ongoing → arrived → completed
On complete: fill recipient name, phone, collected amount, POD photo

## State Badge Colors

| State | Color |
|-------|-------|
| draft | Gray |
| approved | Blue |
| in_transit | Indigo |
| arrived | Purple |
| completed | Green |
| cancelled | Red |
| assigned | Blue |
| accepted | Cyan |
| ongoing | Amber |
| damaged | Orange |
| lost / rejected | Red |
