Here’s a full breakdown of the document and what it asks you to build: 

## What this assignment is about

This is a **full-stack video platform assignment**.

You need to build an app where users can:

* upload videos
* have those videos processed for **content sensitivity analysis**
* see **live progress updates**
* stream processed videos smoothly
* access only the content they are allowed to see based on **tenant separation** and **role permissions**

So this is not just a file upload app. It combines:

* backend API development
* frontend UI
* real-time communication
* video processing
* streaming
* authentication and authorization
* multi-tenant design
* role-based access control

---

## Main goal

The document wants a **complete end-to-end system** that handles the full lifecycle of a video:

1. user signs in
2. uploads a video
3. video gets validated and stored
4. processing starts
5. sensitivity analysis runs
6. progress is shown live
7. result is marked as **safe** or **flagged**
8. user can stream the video
9. user manages videos through a dashboard/library

---

## Required tech stack

### Backend

You are expected to use:

* **Node.js**
* **Express.js**
* **MongoDB**
* **Mongoose**
* **Socket.io**
* **JWT** or similar token-based auth
* **Multer** or similar for uploads
* **FFmpeg** or similar for video processing

### Frontend

You are expected to use:

* **React**
* **Vite**
* **Context API or Redux**
* **Axios or Fetch**
* **Socket.io client**
* styling with one of:

  * CSS Modules
  * Styled Components
  * Tailwind CSS

### Infrastructure

You need:

* file storage: local or cloud like **AWS S3 / Google Cloud**
* hosting: **Heroku, Netlify, Vercel, or similar**
* DB hosting: **MongoDB Atlas or similar**

---

## Core features you must build

## 1. Full-stack architecture

The assignment clearly says the system must be split into:

* **backend** using Node + Express + MongoDB
* **frontend** using React + Vite

This means they want proper separation of concerns, not everything mixed together.

Likely expected folder structure:

* `/backend`
* `/frontend`

---

## 2. Video upload and storage system

You need a complete upload flow.

That includes:

* selecting a video file
* validating file type, size, and format
* sending it to the backend
* storing it safely
* saving metadata in MongoDB

Metadata may include things like:

* filename
* original filename
* size
* upload date
* uploader
* tenant/user ID
* processing status
* sensitivity result
* video path/url
* duration
* mime type

The document also mentions **secure storage**, so file handling should not be careless.

---

## 3. Content sensitivity analysis

The system must process videos and classify them as:

* **safe**
* **flagged**

The document does not force one specific AI/ML method, which means you can implement a simpler logic if you explain your assumption well.

What matters is that:

* each uploaded video goes through a processing step
* the result is stored
* the frontend displays the result

Since it says “automated content screening and classification,” they want a pipeline, not manual review.

---

## 4. Real-time processing updates

This is a major requirement.

You must use **Socket.io** so users can see live progress while the video is being processed.

Examples of progress states:

* uploaded
* validating
* stored
* analyzing
* optimizing for streaming
* completed
* failed

And maybe numeric progress like:

* 10%
* 30%
* 60%
* 100%

The frontend dashboard must update in real time without page refresh.

---

## 5. Video streaming with HTTP range requests

This is an important backend requirement.

The app should support streaming videos through **HTTP range requests**, which means:

* the browser/player can request chunks of a video
* users can seek forward/backward
* playback is smoother
* large files do not need to be downloaded all at once

This is more advanced than just returning a static file URL.

So the backend must implement a streaming endpoint that handles:

* `Range` header
* partial content response (`206`)
* correct content length and content range headers

---

## 6. Multi-tenant architecture

The document expects **tenant-based isolation**.

That means one user or organization should not see another user’s videos unless allowed.

This can be implemented in a simpler assignment-friendly way as:

* every video belongs to a user
* queries always filter by owner/tenant ID
* access checks happen on every protected route

A more advanced version would support organizations/groups, but at minimum the idea is:

* **data segregation**
* **user isolation**

This is a security requirement, not just a UI feature.

---

## 7. Role-based access control (RBAC)

Three roles are defined:

### Viewer

* read-only access
* can view assigned videos

### Editor

* can upload
* edit
* manage video content

### Admin

* full system access
* user management
* system settings

This means your backend should protect routes based on role.

Example:

* viewer: can list/watch
* editor: can upload/update/delete their content
* admin: can manage all users/videos

This also needs to reflect in the frontend UI, so different roles see different actions.

---

## Backend requirements explained

The backend must include these main capabilities:

### REST API endpoints

You need endpoints for:

* authentication
* upload video
* list videos
* filter videos
* get video details
* stream video
* maybe delete/update video
* maybe manage users/roles

Examples of likely routes:

* `POST /auth/register`
* `POST /auth/login`
* `POST /videos/upload`
* `GET /videos`
* `GET /videos/:id`
* `GET /videos/:id/stream`
* `GET /videos/:id/status`
* `PATCH /videos/:id`
* `DELETE /videos/:id`

### Content processing

Once uploaded, the backend should trigger analysis.

This likely means:

* queue/start processing
* update DB status
* emit progress through Socket.io
* save final classification result

### Database use

MongoDB must store:

* user data
* roles
* video metadata
* processing status
* sensitivity result
* tenant ownership

### Authentication and authorization

You must secure endpoints properly.

This includes:

* login/register or at least login
* JWT token generation
* auth middleware
* role middleware
* route protection
* user validation

---

## Frontend requirements explained

## 1. Upload interface

The frontend must provide a nice upload experience with:

* file picker
* upload progress
* feedback for invalid files
* success/error messages

This should feel user-friendly, not raw or broken.

## 2. Real-time dashboard

There should be a dashboard showing:

* uploaded videos
* current processing state
* live progress updates
* safe/flagged status

Since Socket.io is required, the dashboard should update automatically.

## 3. Video library

Need a video listing page with:

* list of all user’s videos
* status indicators
* maybe upload date, duration, size
* filter support

Status examples:

* uploading
* processing
* safe
* flagged
* failed

## 4. Media player

There should be an integrated player for processed videos.

This player should consume the streaming endpoint and support playback controls.

## 5. Responsive design

The UI must work across devices and should feel polished.

This means:

* desktop and mobile layout support
* clean navigation
* intuitive interface

---

## Video processing pipeline explained

The document defines a step-by-step pipeline:

### 1. Upload validation

You must check:

* file type
* size
* format

This prevents invalid or dangerous uploads.

### 2. Storage management

The uploaded file should be stored securely with proper naming.

This implies:

* unique filenames
* avoiding collisions
* probably sanitizing file names
* clear folder structure

### 3. Sensitivity analysis

The video must be screened automatically and labeled.

Again, exact method is flexible, but the system must simulate or perform real analysis.

### 4. Status updates

Progress should be communicated live to frontend users.

### 5. Streaming preparation

The video should be prepared for efficient playback.

That could mean:

* transcoding
* generating a streamable format
* optimizing codec/resolution
* keeping it in a browser-friendly format like MP4

---

## Project structure expectations

The assignment strongly cares about code organization.

They expect:

* separate frontend/backend folders
* modular architecture
* config files for environments
* clean separation of business logic, routes, models, middleware, services

A good backend structure might be:

* `src/routes`
* `src/controllers`
* `src/models`
* `src/middleware`
* `src/services`
* `src/utils`
* `src/config`

A good frontend structure might be:

* `src/pages`
* `src/components`
* `src/hooks`
* `src/context` or `src/store`
* `src/services`
* `src/utils`

---

## Development standards expected

The document is not only asking for working code, but also professional quality.

It expects:

### Clean code

* readable
* maintainable
* commented where needed

### Version control

* good git history
* meaningful commit messages

### Documentation

You must include setup and usage instructions

### Testing

Basic testing should exist for critical functionality

Likely enough:

* a few backend API tests
* maybe auth/upload/stream route tests
* maybe frontend component tests if possible

---

## Optional stretch goals

These are not mandatory, but can make your project stronger.

### Advanced filtering

Support filtering videos by:

* safety status
* upload date
* file size
* duration
* categories

### Performance optimization

Possible extras:

* video compression
* multi-quality output
* caching
* CDN support

These are good bonus points, especially if core features are already complete.

---

## Deliverables required

The assignment expects more than just code.

## 1. Functional demo

You need to show the whole workflow:

* video upload
* real-time progress
* sensitivity analysis
* streaming

## 2. Code quality

They want:

* clean folder structure
* separation of concerns
* error handling
* security best practices

## 3. Documentation package

You must provide:

* installation/setup guide
* API docs
* user manual
* architecture overview
* assumptions/design decisions

This part is very important. Many people ignore it, but the document clearly lists it.

## 4. Deployment

You need:

* a publicly accessible deployed app
* a demo video
* a GitHub repo with source code

So local-only submission is not enough.

---

## Full user workflow they expect

The document outlines the intended journey:

### 1. User registration/login

Secure auth system

### 2. Video upload

User uploads with visible progress

### 3. Processing phase

System analyzes video and sends live updates

### 4. Content review

User sees safe/flagged status and possible actions

### 5. Video streaming

Processed video can be played smoothly

### 6. Management tools

User can browse/filter/manage videos in a library

This means your project should feel like a real product flow, not isolated features.

---

## Success criteria

To succeed, your app should demonstrate all of these:

### Functional

* upload and storage work
* real-time processing works
* sensitivity analysis works
* secure range-based streaming works
* tenant isolation works
* RBAC works

### Quality

* clean code
* documentation
* secure auth
* responsive UI
* error handling
* deployed demo

---

## What is most important in this assignment

If I rank the most critical parts, they are:

### Must-have

1. authentication
2. video upload
3. save metadata in MongoDB
4. process video with safe/flagged result
5. real-time updates via Socket.io
6. stream video using range requests
7. tenant isolation
8. RBAC
9. polished frontend dashboard
10. deployment + documentation

### Bonus

* compression
* advanced search/filter
* caching
* CDN

---

## Hidden expectations behind the document

Even though not directly stated, evaluators will likely judge these too:

### Security

* protected upload endpoints
* file validation
* access control on stream routes
* no public exposure of all files

### Architecture maturity

* service layer
* reusable middleware
* proper models
* organized code

### Product thinking

* user-friendly UI
* clear statuses
* failure states handled well
* no confusing UX

### Reliability

* processing failures handled gracefully
* progress doesn’t break
* streaming works correctly
* unauthorized access is blocked

---

## Simple interpretation of what you need to build

In one sentence:

You need to build a **role-based multi-tenant video platform** where authenticated users upload videos, the system analyzes them for sensitivity, shows live progress, stores metadata, and streams the videos securely.

---

## Best way to implement it

A practical implementation would be:

### Backend

* Express API
* MongoDB models: User, Video
* JWT auth middleware
* role middleware
* Multer upload
* local/S3 storage
* processing service using FFmpeg
* simulated or rule-based sensitivity analysis
* Socket.io progress events
* range request streaming route

### Frontend

* login/register pages
* upload page
* dashboard page
* video library page
* player page
* protected routes
* socket listener for progress updates

---

## Important note about the sensitivity analysis

The assignment says “sensitivity detection,” but does not specify a mandatory AI model or third-party service.

So unless they specifically require AI elsewhere, you can reasonably implement:

* a mock analysis pipeline
* frame extraction + simple keyword/tag logic
* simulated processing with final classification
* or an explainable placeholder approach

What matters most is the **pipeline and system design**, not necessarily a production-grade moderation model.

---

## Final summary

This document asks for a **complete production-style full-stack assignment** with these major themes:

* full-stack engineering
* video upload/storage
* video processing
* real-time updates
* secure streaming
* auth + RBAC
* tenant isolation
* clean architecture
* deployment
* documentation

It is a fairly advanced assignment because it combines backend, frontend, real-time systems, and media streaming in one project. 

If you want, I can next turn this into:

* a **step-by-step implementation plan**
* a **folder structure**
* or a **full explanation in simpler interview-style language**.
