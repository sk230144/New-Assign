# Tenant Video Platform

Full-stack assignment implementation for a multi-tenant video moderation platform with JWT auth, RBAC, live processing updates over Socket.io, and secure HTTP range streaming.

## Stack

- Backend: Node.js, Express, MongoDB, Mongoose, Multer, Socket.io, JWT
- Frontend: React, Vite, Axios, Socket.io client
- Processing: FFmpeg when available, with a safe fallback copy pipeline for local development

## Features

- Register and log in with `viewer`, `editor`, or `admin` roles
- Enforce tenant isolation on every protected video route
- Upload validated video files from editor/admin accounts
- Store video metadata in MongoDB
- Run an asynchronous moderation pipeline with live status updates
- Mark videos as `safe` or `flagged`
- Stream processed MP4 files through byte-range requests
- Filter the dashboard by processing status or sensitivity result

## Project structure

```text
backend/
  src/
    config/
    controllers/
    middleware/
    models/
    routes/
    services/
    utils/
  test/
frontend/
  src/
    components/
    context/
    pages/
    services/
```

## Setup

1. Copy [backend/.env.example](/c:/Users/PC-8/Desktop/New%20Assign/backend/.env.example) to `backend/.env`.
2. Copy [frontend/.env.example](/c:/Users/PC-8/Desktop/New%20Assign/frontend/.env.example) to `frontend/.env`.
3. Install dependencies:

```bash
npm run install:all
```

4. Start MongoDB locally or point `MONGODB_URI` to MongoDB Atlas.
5. Run the backend:

```bash
npm run dev:backend
```

6. In a second terminal, run the frontend:

```bash
npm run dev:frontend
```

## Seeded admin

- Email: `admin@example.com`
- Password: `admin123`

This account is created automatically on backend startup.

## Processing model

The moderation service is assignment-oriented rather than ML-heavy. Each upload moves through these states:

1. `uploaded`
2. `validating`
3. `stored`
4. `analyzing`
5. `optimizing`
6. `completed` or `failed`

Sensitivity classification is rule-based:

- filenames or titles containing `violence`, `adult`, `graphic`, `sensitive`, or `weapon` are flagged
- very large files are also flagged for manual review
- all other uploads are marked safe

## Key API routes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/auth/users`
- `GET /api/videos`
- `GET /api/videos/:videoId`
- `POST /api/videos/upload`
- `GET /api/videos/:videoId/stream`
- `DELETE /api/videos/:videoId`

## RBAC behavior

- `viewer`: can browse and stream videos inside the same tenant
- `editor`: can browse, stream, upload, and delete videos inside the same tenant
- `admin`: can access all tenants and list all users

## Streaming notes

- The stream endpoint supports `Range` headers and returns `206 Partial Content`
- The React player passes the JWT as a query token because browser media elements do not attach custom authorization headers

## Tests

Run backend tests with:

```bash
npm test --prefix backend
```

The current suite verifies tenant isolation and range-based streaming.

## Deployment notes

- Backend can be deployed to Render, Railway, Fly.io, or similar Node hosts
- Frontend can be deployed to Vercel or Netlify
- Replace local uploads with S3-compatible storage for production
- Replace the mock moderation logic with a real screening service if required
