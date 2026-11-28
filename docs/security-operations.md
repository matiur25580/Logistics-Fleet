# Security and deployment operations

## Required backend configuration

Configure these values in the backend hosting provider; do not commit real values:

- `MONGO_URI`: production MongoDB connection string with a least-privilege database user.
- `JWT_SECRET`: a unique, high-entropy signing secret (at least 32 random bytes).
- `CORS_ORIGINS`: comma-separated exact browser origins, with no paths or wildcards. Include the production frontend origin and any explicitly approved development origin.
- Mailjet credentials and verified sender settings required by the email workflows.

The checked-in `server/.env.example` contains placeholders and the current frontend origin examples only. Rotate any credential that was previously committed or exposed.

## Authorization boundaries

- Every business API router is mounted behind database-backed JWT authentication. The authenticated user's role is reloaded from MongoDB; role claims supplied by request bodies, query parameters, or unverified JWT payloads are not authorization inputs.
- Route handlers enforce explicit role allowlists. Client invoice reads and notification reads/updates are scoped to the authenticated user's email. Driver trip updates and GPS publishing are scoped to assigned resources.
- Socket.IO requires a valid JWT, reloads the user record, accepts location updates only from Driver accounts, validates coordinate ranges, and publishes only to Admin/Fleet Manager subscribers.
- Audit actor identity comes from the authenticated database user. Audit read/clear routes require the Admin role.
- Notification creation is limited to Admin/Fleet Manager, validates the recipient and content, verifies the recipient account, and ignores caller-supplied delivery/read/actor fields.

## Fail-closed startup and origin policy

The API does not listen unless MongoDB connects successfully. Express and Socket.IO share the same exact-origin allowlist. Requests without an Origin header are permitted for non-browser clients but remain subject to authentication and authorization.

## Verification before real operational data

Run `cd server && npm ci && npm test` and the repository CI workflow. Then verify the deployed CORS allowlist, MongoDB least-privilege account, JWT secret rotation, TLS, backups, monitoring, and authorization behavior using synthetic accounts. Do not use real driver locations, customer records, shipment records, or financial data until those deployment checks are complete.
