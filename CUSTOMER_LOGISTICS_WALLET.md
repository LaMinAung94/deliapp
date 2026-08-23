# Deliapp Customer Dashboard

Customer accounts assigned to the Odoo **Logistics Customer** group see a customer dashboard instead of the courier operations dashboard. The dashboard lists pickup-enabled logistics companies, each company’s prepaid balance, pickup fee, free-waybill threshold, and total waybill count. Selecting a provider opens the pickup form with provider-specific cities and service types.

The Pickup tab allows one request to contain multiple waybill items. Each item has its own receiver, receiver city, weight, service type, and package description. The app shows the configured pickup fee before submission. A pickup with ten or more items is shown as free by default; otherwise the provider’s configured charge is shown. The server remains authoritative and blocks requests when the customer’s wallet balance is insufficient.

The Wallet tab displays the provider-specific prepaid balance and the configured MM QR image, bank account, and payment instructions. After completing a transfer, the customer enters the amount and transfer reference, attaches the receipt image, and submits it for approval. The top-up remains pending until a backoffice operator approves it. The same screen shows pending, approved, or rejected submissions.

Waybill detail includes the logistics company, parent pickup request, delivery progress, and tracking timeline. Alerts are available to both customers and logistics users. The app refreshes the in-app notification inbox every 30 seconds and receives wallet approval, pickup lifecycle, delivery completion, and operator message alerts.

## Customer prerequisites

The Odoo user must be linked to a customer partner and assigned the **Logistics Customer** group. The selected provider must have **Is Logistics Provider**, **Customer Pickup Enabled**, provider-specific cities and service types, an active pickup charge rule, and an active MM QR configuration.

## Important implementation note

Receipt images are sent to the existing Odoo gateway as JSON base64 (`receipt_base64`), so no separate object-storage service is required. Native OS push, SMS, and email delivery are not enabled in this version; alerts are durable in-app records and are fetched by the app’s existing polling mechanism.
