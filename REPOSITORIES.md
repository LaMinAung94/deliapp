# Deliapp repositories

The Deliapp mobile clients are split by role/type while retaining one Odoo backend: customer/public buyer (`deliapp`), independent rider (`deliapp-independent-rider`), taxi/large-vehicle driver (`deliapp-vehicle-driver`), and provider admin (`deliapp-provider`). Backend domain logic and API remain in `odoo19_royal_addons`. Coordinate API changes across mobile repos; the backend remains the source of truth.

Rider and vehicle-driver apps presently share the existing Odoo courier API role. Separate backend identities, independent-provider assignment, load thresholds, vehicle dispatch, and related price rules are not implemented by splitting the mobile repositories.
