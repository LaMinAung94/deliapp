# Application repositories and configuration

This mobile client is kept separate from the Odoo backend. The companion backend lives in [`LaMinAung94/odoo19_royal_addons`](https://github.com/LaMinAung94/odoo19_royal_addons), with domain logic in the `royal` addon. This repository owns the Expo/React Native experience; Odoo is the source of truth for providers, route tariffs, and delivery price calculations.

Make UI/client changes here and Odoo model/API/access-control changes in the backend repository. Coordinate any API contract changes across both. Deploy and upgrade the Odoo addon before releasing a client that requires new backend behavior. Avoid combining these repositories into a monorepo: their release and runtime responsibilities are separate already.

## Price configuration

The client requests price previews from Odoo and selects provider-scoped configuration. To change delivery tariffs, edit the provider's tariff/zone in Odoo under **Waybill → Configuration → Services & Pricing → Provider Tariffs**. Do not hard-code tariff values in this client. Past tariff versions are available in Odoo's **Archived Price History** and are read-only.
