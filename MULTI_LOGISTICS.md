# Multi-Company Logistics App

Deliapp is now company-aware through the Odoo REST API. The logged-in user's Odoo company and allowed-company list are returned by `/api/v1/auth/me`; all waybill, delivery, customer, pickup, notification, and message calls are filtered server-side.

The app adds a **Pickup** tab for pickup requests and a **Alerts** tab for completion/message notifications. Delivery detail pages include an operator/courier conversation thread. Existing QR scanning and delivery state progression remain available.

## Required Odoo setup

Create one Odoo `res.company` per logistics provider. Put each courier in the `Logistics Courier` group and keep that courier's provider company as the only allowed company whenever strict isolation is required. Put dispatch/call-center users in `Logistics Operator`; they may work across the provider companies listed in their allowed companies.

## API contract additions

| Client method | Odoo endpoint |
| --- | --- |
| `apiListCities` | `GET /api/v1/config/cities` |
| `apiListServiceTypes` | `GET /api/v1/config/service-types` |
| `apiListPickupRequests` | `GET /api/v1/pickup-requests` |
| `apiCreatePickupRequest` | `POST /api/v1/pickup-requests` |
| `apiUpdatePickupRequest` | `PATCH /api/v1/pickup-requests/<id>` |
| `apiListNotifications` | `GET /api/v1/notifications` |
| `apiMarkNotificationRead` | `POST /api/v1/notifications/<id>/read` |
| `apiListDeliveryMessages` | `GET /api/v1/deliveries/<id>/messages` |
| `apiSendDeliveryMessage` | `POST /api/v1/deliveries/<id>/messages` |

For true OS-level push notifications, configure a push provider later. The implemented notification inbox is durable and is polled every 30 seconds for an unread badge, so no third-party credential is required for the core workflow.
