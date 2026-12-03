# Minimal owner admin

/admin/ is now an owner-only signup inbox (walkers and providers). It deliberately does not include website editing, booking, marketing, user management, exporting or automated data sharing.

Authentication: the existing GitHub OAuth app is used only for identity, with signed short-lived state, PKCE, a fixed callback and an immutable allowlisted owner ID. The access token stays server-side and is discarded after identity verification. Production-only server keys sign the 8-hour session and authorize access to the existing signup table. Anonymous visitors cannot read signup data or change its status without the server-side admin key. The only permitted admin mutation is status. No signup rows or public content are deleted or migrated.

Required production configuration: OAUTH_GITHUB_CLIENT_ID, OAUTH_GITHUB_CLIENT_SECRET, VIERDAAGSE_ADMIN_SESSION_KEY, VIERDAAGSE_ADMIN_DB_KEY, VIERDAAGSE_DB_URL, VIERDAAGSE_DB_PUBLISHABLE_KEY. OAuth callback: https://www.vierdaagselogeren.nl/api/callback. Preview does not enable admin authentication.

The database migration vierdaagse_owner_admin_access adds an isolated server-admin SELECT policy and status-only UPDATE policy to vierdaagse_aanmeldingen; existing public INSERT authorization remains unchanged. The secret itself is never in the repository. No other tables are modified.

Partner-contact preference is NOT permission to share contact details with an unspecified partner; separate specific approval is still required. No automated emails, exports or transfers are added.

Build checks: npm run test:admin (mock-only; never sends live emails or accesses live records), npm run test:seo. Real OAuth login must be checked by the owner after deployment.
