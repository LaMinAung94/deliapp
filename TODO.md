# Deliapp Role Repository Split — TODO

## Customer app (`LaMinAung94/deliapp`)
- [ ] Keep customer and public-buyer accounts usable in the customer build; give the app a customer-specific Expo identity and preview/production build configuration.

## Independent rider app (`LaMinAung94/deliapp-independent-rider`)
- [ ] Publish a separate mobile repository and build identity for independent riders, using the existing delivery courier API identity without changing Odoo authorization or dispatch behavior.

## Taxi / large-vehicle driver app (`LaMinAung94/deliapp-vehicle-driver`)
- [ ] Publish a separate mobile repository and build identity for taxi/large-vehicle drivers, using the existing delivery courier API identity without claiming a distinct large-load dispatch policy.

## Provider app (`LaMinAung94/deliapp-provider`)
- [ ] Publish a separate mobile repository and build identity for provider administrators, preserving the existing provider API integration.

## Shared backend boundary
- [ ] Keep `LaMinAung94/odoo19_royal_addons` as the separate Odoo backend and document that it remains the shared API/source of truth; record independent assignment and vehicle/load routing as a backend follow-up rather than implementing it in this split.
