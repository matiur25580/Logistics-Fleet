# Security and deployment operations

## Required backend configuration
Configure these values in the backend host; never commit real values:
- `MONGO_URI`: MongoDB connection string using a least-privilege database user.
- `JWT_SECRET`: unique high-entropy signing secret (at least 32 random bytes).
- `CORS_ORIGINS`: comma-separated exact HTTP(S) browser origins with no paths or wildcards; include the production frontend origin.
- Mailjet API credentials and verified sender settings for email workflows.

The checked-in environment example contains placeholders. Rotate any credential previously committed or exposed.

## Authorization boundaries
- Business API routers require bearer authentication; the authenticated user's role is reloaded from MongoDB.
- Route handlers enforce explicit role allowlists. Client invoice reads and notification reads/updates are scoped to the authenticated user's email. Driver trip updates and GPS publishing are scoped to assigned resources.
- Socket.IO authenticates its handshake, reloads the user, accepts GPS updates only from Driver accounts, validates coordinate ranges, and publishes only to Admin/Fleet Manager subscribers.
- Audit actor identity comes from the authenticated database user. Audit read and clear operations require Admin.
- Notification creation is restricted to Admin/Fleet Manager, validates content and recipient, confirms the recipient account, and ignores caller-supplied actor/read fields.

## Fail-closed startup and CORS
The API does not listen unless MongoDB connects successfully. Express and Socket.IO share the exact-origin allowlist. Requests without an Origin header are allowed for non-browser clients but remain subject to authentication and authorization.

## Before using real operational data
Run `cd server && npm ci && npm test` and the GitHub Actions workflow. Verify deployed CORS, database permissions, JWT secret rotation, TLS, backups, monitoring, and authorization with synthetic accounts. Do not use real driver locations, customer, shipment, or financial data until deployment checks are complete.
