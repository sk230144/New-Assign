# API Reference

## Auth

### `POST /api/auth/register`

Request body:

```json
{
  "name": "Ava Editor",
  "email": "ava@example.com",
  "password": "secret123",
  "tenantId": "tenant-acme",
  "role": "editor"
}
```

### `POST /api/auth/login`

Request body:

```json
{
  "email": "ava@example.com",
  "password": "secret123"
}
```

### `GET /api/auth/me`

Requires `Authorization: Bearer <token>`.

### `GET /api/auth/users`

Requires editor or admin role.

## Videos

### `GET /api/videos`

Optional query params:

- `status`
- `sensitivity`

### `GET /api/videos/:videoId`

Returns one video if the authenticated user can access it.

### `POST /api/videos/upload`

Multipart form data:

- `title`
- `video`

Requires editor or admin role.

### `GET /api/videos/:videoId/stream`

Requires an authenticated token through either:

- `Authorization: Bearer <token>`
- `?token=<jwt>`

Supports `Range` headers for partial content.

### `DELETE /api/videos/:videoId`

Requires editor or admin role and valid tenant access.

## Socket events

Client emit:

- `auth:join` with `{ "userId": "...", "tenantId": "..." }`

Server emit:

- `video:update` with the latest `status`, `progress`, `sensitivity`, `sensitivityReason`, and `streamReady` values
