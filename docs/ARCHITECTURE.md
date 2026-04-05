# Architecture Overview

## Backend

The backend is an Express API with a service-oriented layout:

- `controllers/` handle request and response orchestration
- `models/` define `User` and `Video` MongoDB schemas
- `middleware/` applies JWT auth, RBAC, uploads, and error handling
- `services/` contains socket setup, bootstrapping, access checks, and the moderation pipeline
- `routes/` exposes auth and video endpoints

## Frontend

The frontend is a Vite + React SPA:

- `context/AuthContext.jsx` stores the current JWT and user identity
- `pages/` contains the auth view, dashboard, and player
- `components/` contains upload, shell, route guard, status badge, and table UI
- `services/` holds the Axios client and Socket.io client singleton

## Data flow

1. User authenticates and receives a JWT.
2. Editor or admin uploads a video with multipart form data.
3. Metadata is saved immediately in MongoDB.
4. An asynchronous processor updates video status and emits Socket.io events.
5. The dashboard updates in place from the socket stream.
6. When processing completes, the player streams the processed file using HTTP range requests.

## Security model

- Every protected request resolves the current user from a JWT.
- `admin` can access all tenants.
- `viewer` and `editor` are limited to their own `tenantId`.
- Upload and delete actions are blocked for viewers.
- Streaming uses the same JWT through a query token because the HTML5 video element cannot attach custom auth headers.
