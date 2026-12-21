# Role-Specific Deliapp Repositories — Plan

## Scope and boundaries
Create four separate private GitHub repositories for the mobile apps: customer, independent rider, taxi/large-vehicle driver, and provider. Keep the Odoo backend in its existing `LaMinAung94/odoo19_royal_addons` repository. Preserve the current API contract and operational behavior during the repository split.

## Implementation
- Keep the existing `LaMinAung94/deliapp` repository as the customer app to avoid renaming or breaking its existing remote.
- Create `LaMinAung94/deliapp-independent-rider`, `LaMinAung94/deliapp-vehicle-driver`, and `LaMinAung94/deliapp-provider`, each from the existing mobile app code/history.
- Configure each app's Expo identity, default build role, and EAS preview/production build roles independently. The customer app must admit both current customer and public-buyer accounts.
- Add mobile-only role aliases for independent rider and vehicle driver. Both map to the existing Odoo courier identity for compatibility; no Odoo model, access rule, delivery routing, package threshold, vehicle assignment, or pricing behavior is changed by this repository split.
- Document the four mobile repos and the Odoo backend as the shared API/source of truth in each repo.

## Project structure
Each role app keeps the current Expo Router layout (`app/` routes and role-gated tabs), reusable UI (`components/`), API/auth client (`lib/`), shared client types (`shared/`), Odoo integration contract, Expo/EAS configuration, and tests. The current app code remains duplicated to produce independent repositories; the Odoo backend stays outside these repos.

## Design
No screen redesign is part of this repository-organization request. Preserve the current user experience, theme, and branding assets; distinguish the apps using role-specific app names, schemes, and native bundle identifiers already supported by the Expo configuration.
