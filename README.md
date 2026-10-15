# Deliapp Customer

This repository is the customer/public-buyer mobile app. It uses the shared Odoo backend at [`LaMinAung94/odoo19_royal_addons`](https://github.com/LaMinAung94/odoo19_royal_addons) for accounts, provider/route configuration, delivery pricing, and order operations.

## Mobile app repositories

- Customer / public buyer: `LaMinAung94/deliapp` (this repo)
- Independent rider: `LaMinAung94/deliapp-independent-rider`
- Taxi / large-vehicle driver: `LaMinAung94/deliapp-vehicle-driver`
- Provider admin: `LaMinAung94/deliapp-provider`
- Shared Odoo backend: `LaMinAung94/odoo19_royal_addons`

The rider and vehicle-driver clients currently authenticate using the backend's existing courier identity. This app split does not create a backend distinction for provider independence, vehicle class, load thresholds, dispatch, or vehicle-specific rates; those rules must be added to Odoo before those client types can enforce them.

## Builds

The Expo config defaults to the customer app identity. EAS profiles `preview`, `production`, and `customer` set `APP_ROLE=customer`; the customer build accepts both customer and public-buyer accounts. Configure a distinct Expo/EAS project identifier per app before creating release builds.
