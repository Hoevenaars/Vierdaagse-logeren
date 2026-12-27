# Minimal owner admin

/admin/ is an owner-only signup inbox (walkers and providers) with a compact Partnercampagnes section for temporary on-site partner notices. It deliberately does not include website editing, booking, user management, exporting or automated data sharing. Partnercampagnes store only campaign copy, schedule, placement and anonymous impression/click counts.

Authentication: the existing GitHub OAuth app is used only for identity, with signed short-lived state, PKCE, a fixed callback and an immutable allowlisted owner ID. The access token stays server-side and is discarded after identity verification. Production-only server keys sign the 8-hour session and authorize access to the existing signup table. Anonymous visitors cannot read signup data or change its status without the server-side admin key. The only permitted admin mutation is status. No signup rows or public content are deleted or migrated.

Failed GitHub callbacks are counted server-side per IP. After three failures within 15 minutes that IP is blocked for 60 minutes. The owner account itself is not locked, so another network can still sign in. Each new lockout sends one security email to nhoevenaars@gmail.com through Resend with project, time, IP and lockout end. Attempts, lockouts, successful logins and logouts are stored in `vierdaagse_admin_login_state` and `vierdaagse_admin_auth_audit`. Apply migration `20261224220000_vierdaagse_admin_login_guard.sql` only after explicit approval. Recovery: wait until the lockout ends, sign in from another IP, or delete the matching `ip_hash` row. If the guard tables are unavailable, admin login stays closed.

Required production configuration: OAUTH_GITHUB_CLIENT_ID, OAUTH_GITHUB_CLIENT_SECRET, VIERDAAGSE_ADMIN_SESSION_KEY, VIERDAAGSE_ADMIN_DB_KEY, VIERDAAGSE_DB_URL, VIERDAAGSE_DB_PUBLISHABLE_KEY. OAuth callback: https://www.vierdaagselogeren.nl/api/callback. Preview does not enable admin authentication.

The database migration vierdaagse_owner_admin_access adds an isolated server-admin SELECT policy and status-only UPDATE policy to vierdaagse_aanmeldingen; existing public INSERT authorization remains unchanged. The secret itself is never in the repository. No other tables are modified.

Partner-contact preference is NOT permission to share contact details with an unspecified partner; separate specific approval is still required. No automated emails, exports or transfers are added.

Build checks: npm run test:admin (mock-only; never sends live emails or accesses live records), npm run test:seo. Real OAuth login must be checked by the owner after deployment.
