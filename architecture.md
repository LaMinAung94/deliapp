# Architecture

Existing Expo SDK 54 / React Native / Expo Router / NativeWind app from `LaMinAung94/deliapp`. Preserve its existing role-colored branding, compact mobile cards, typography, role-specific builds and navigation. No redesign and no replacement of Odoo account authentication.

Business data and authentication remain on the user's Odoo 19 server (`aok` and `odoo_rest_api_gateway`). The Expo app stores bearer/refresh tokens using its existing SecureStore/native or browser storage boundary. `lib/odoo-api-utils.ts` normalizes server URLs and response envelopes. `lib/api-client.ts` calls the authenticated `/api/v1` gateway and shares one pending refresh per client.

The backend `aok.import.service` owns role decisions, provider/company scoping, workbook templates, validation, staff/config import and transactional previews. Authenticated `/api/v1/imports/*` routes expose capabilities, templates, preview and execute. No client-supplied role or arbitrary model import is permitted. Standard-library XLSX parsing avoids a required spreadsheet package on the Odoo server.

A reusable native/web import panel reads uploaded files as base64 and calls the server. The server response determines allowed import types and companies. Staff/settings operations require preview and a controlled confirmation modal. Customer imports return editable pickup draft items to the existing form; final creation continues through the existing authoritative pickup API. File I/O is platform-gated through Expo document picker, filesystem and sharing.

The managed Expo project supplies Preview and a source checkpoint, not a replacement production Odoo database. The existing Express service remains on port 3000 and Metro/Web on 8081. User production data is not copied, seeded or modified during tests. Runtime Odoo integration and native file-picking/sharing must be validated on the user's staging server/device before rollout.
