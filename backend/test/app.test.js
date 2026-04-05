import fs from 'node:fs/promises';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;
let createApp;
let createToken;
let User;
let Video;
let app;
let uploadsRoot;

before(async () => {
  mongod = await MongoMemoryServer.create();
  uploadsRoot = path.resolve(process.cwd(), 'test-uploads');

  process.env.MONGODB_URI = mongod.getUri();
  process.env.JWT_SECRET = 'test-secret';
  process.env.UPLOAD_DIR = uploadsRoot;

  ({ createApp } = await import('../src/app.js'));
  ({ createToken } = await import('../src/utils/jwt.js'));
  ({ User } = await import('../src/models/User.js'));
  ({ Video } = await import('../src/models/Video.js'));
  const { connectDatabase } = await import('../src/config/db.js');

  await connectDatabase();
  await fs.mkdir(path.join(uploadsRoot, 'processed'), { recursive: true });

  app = createApp();
  app.set('io', {
    to() {
      return { emit() {} };
    },
  });
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await mongod.stop();
  await fs.rm(uploadsRoot, { recursive: true, force: true });
});

// ─── helpers ────────────────────────────────────────────────────────────────

const makeUser = (overrides = {}) =>
  User.create({
    name: 'Test User',
    email: `user-${Date.now()}-${Math.random()}@example.com`,
    password: 'secret123',
    role: 'editor',
    tenantId: 'tenant-test',
    ...overrides,
  });

const makeVideo = (userId, overrides = {}) =>
  Video.create({
    title: 'Test Video',
    originalName: 'test.mp4',
    filename: `test-${Date.now()}-${Math.random()}.mp4`,
    mimeType: 'video/mp4',
    size: 128,
    uploader: userId,
    tenantId: 'tenant-test',
    status: 'completed',
    progress: 100,
    sensitivity: 'safe',
    sensitivityReason: 'Safe',
    streamReady: false,
    ...overrides,
  });

// ─── auth ────────────────────────────────────────────────────────────────────

describe('auth', () => {
  test('register creates a user and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'New User',
      email: `register-${Date.now()}@example.com`,
      password: 'secret123',
      role: 'viewer',
      tenantId: 'tenant-reg',
    });

    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.role, 'viewer');
  });

  test('register rejects duplicate email', async () => {
    const email = `dup-${Date.now()}@example.com`;
    await request(app).post('/api/auth/register').send({
      name: 'First',
      email,
      password: 'secret123',
      tenantId: 'tenant-dup',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Second',
      email,
      password: 'secret123',
      tenantId: 'tenant-dup',
    });

    assert.equal(res.status, 409);
  });

  test('login returns token for valid credentials', async () => {
    const email = `login-${Date.now()}@example.com`;
    await User.create({ name: 'Login User', email, password: 'mypass', role: 'viewer', tenantId: 'tx' });

    const res = await request(app).post('/api/auth/login').send({ email, password: 'mypass' });

    assert.equal(res.status, 200);
    assert.ok(res.body.token);
  });

  test('login rejects wrong password', async () => {
    const email = `badpass-${Date.now()}@example.com`;
    await User.create({ name: 'Bad Pass', email, password: 'correct', role: 'viewer', tenantId: 'tx' });

    const res = await request(app).post('/api/auth/login').send({ email, password: 'wrong' });

    assert.equal(res.status, 401);
  });

  test('GET /me returns current user', async () => {
    const user = await makeUser();
    const token = createToken({ userId: user._id.toString() });

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, user.email);
  });

  test('protected route rejects missing token', async () => {
    const res = await request(app).get('/api/auth/me');
    assert.equal(res.status, 401);
  });
});

// ─── tenant isolation ────────────────────────────────────────────────────────

describe('tenant isolation', () => {
  test('videos are isolated by tenant for non-admin users', async () => {
    const userA = await makeUser({ email: `ta-${Date.now()}@example.com`, tenantId: 'tenant-a' });
    const userB = await makeUser({ email: `tb-${Date.now()}@example.com`, tenantId: 'tenant-b' });

    await makeVideo(userA._id, { tenantId: 'tenant-a', filename: `fa-${Date.now()}.mp4` });
    await makeVideo(userB._id, { tenantId: 'tenant-b', filename: `fb-${Date.now()}.mp4` });

    const tokenA = createToken({ userId: userA._id.toString() });
    const res = await request(app).get('/api/videos').set('Authorization', `Bearer ${tokenA}`);

    assert.equal(res.status, 200);
    assert(res.body.videos.every((v) => v.tenantId === 'tenant-a'));
  });

  test('admin can see all tenant videos', async () => {
    const admin = await makeUser({ email: `admin-${Date.now()}@example.com`, role: 'admin', tenantId: 'admin-tenant' });
    const other = await makeUser({ email: `other-${Date.now()}@example.com`, tenantId: 'other-tenant' });

    await makeVideo(other._id, { tenantId: 'other-tenant', filename: `adm-${Date.now()}.mp4` });

    const token = createToken({ userId: admin._id.toString() });
    const res = await request(app).get('/api/videos').set('Authorization', `Bearer ${token}`);

    assert.equal(res.status, 200);
    // admin sees videos from multiple tenants
    const tenants = new Set(res.body.videos.map((v) => v.tenantId));
    assert(tenants.size >= 2);
  });

  test('cross-tenant access to a specific video is denied', async () => {
    const userA = await makeUser({ email: `ctA-${Date.now()}@example.com`, tenantId: 'ct-a' });
    const userB = await makeUser({ email: `ctB-${Date.now()}@example.com`, tenantId: 'ct-b' });

    const video = await makeVideo(userA._id, { tenantId: 'ct-a', filename: `ct-${Date.now()}.mp4` });

    const tokenB = createToken({ userId: userB._id.toString() });
    const res = await request(app).get(`/api/videos/${video._id}`).set('Authorization', `Bearer ${tokenB}`);

    assert.equal(res.status, 403);
  });
});

// ─── video CRUD ──────────────────────────────────────────────────────────────

describe('video routes', () => {
  test('GET /videos/:id returns video details', async () => {
    const user = await makeUser({ email: `gv-${Date.now()}@example.com` });
    const video = await makeVideo(user._id, { filename: `gv-${Date.now()}.mp4` });
    const token = createToken({ userId: user._id.toString() });

    const res = await request(app).get(`/api/videos/${video._id}`).set('Authorization', `Bearer ${token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.video.id, video._id.toString());
  });

  test('GET /videos/:id/status returns status fields', async () => {
    const user = await makeUser({ email: `gs-${Date.now()}@example.com` });
    const video = await makeVideo(user._id, { filename: `gs-${Date.now()}.mp4`, status: 'analyzing', progress: 60 });
    const token = createToken({ userId: user._id.toString() });

    const res = await request(app).get(`/api/videos/${video._id}/status`).set('Authorization', `Bearer ${token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'analyzing');
    assert.equal(res.body.progress, 60);
    assert.ok('sensitivity' in res.body);
  });

  test('PATCH /videos/:id updates title', async () => {
    const user = await makeUser({ email: `patch-${Date.now()}@example.com` });
    const video = await makeVideo(user._id, { filename: `patch-${Date.now()}.mp4` });
    const token = createToken({ userId: user._id.toString() });

    const res = await request(app)
      .patch(`/api/videos/${video._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated Title' });

    assert.equal(res.status, 200);
    assert.equal(res.body.video.title, 'Updated Title');
  });

  test('PATCH /videos/:id rejects viewer role', async () => {
    const editor = await makeUser({ email: `pe-${Date.now()}@example.com` });
    const viewer = await makeUser({ email: `pv-${Date.now()}@example.com`, role: 'viewer' });
    const video = await makeVideo(editor._id, { filename: `perm-${Date.now()}.mp4` });
    const token = createToken({ userId: viewer._id.toString() });

    const res = await request(app)
      .patch(`/api/videos/${video._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Hacked' });

    assert.equal(res.status, 403);
  });

  test('DELETE /videos/:id removes the video', async () => {
    const user = await makeUser({ email: `del-${Date.now()}@example.com` });
    const video = await makeVideo(user._id, { filename: `del-${Date.now()}.mp4` });
    const token = createToken({ userId: user._id.toString() });

    const res = await request(app)
      .delete(`/api/videos/${video._id}`)
      .set('Authorization', `Bearer ${token}`);

    assert.equal(res.status, 200);

    const found = await Video.findById(video._id);
    assert.equal(found, null);
  });

  test('DELETE /videos/:id rejects viewer role', async () => {
    const editor = await makeUser({ email: `de-${Date.now()}@example.com` });
    const viewer = await makeUser({ email: `dv-${Date.now()}@example.com`, role: 'viewer' });
    const video = await makeVideo(editor._id, { filename: `delperm-${Date.now()}.mp4` });
    const token = createToken({ userId: viewer._id.toString() });

    const res = await request(app)
      .delete(`/api/videos/${video._id}`)
      .set('Authorization', `Bearer ${token}`);

    assert.equal(res.status, 403);
  });

  test('GET /videos supports status filter', async () => {
    const user = await makeUser({ email: `filter-${Date.now()}@example.com`, tenantId: 'filter-tenant' });
    await makeVideo(user._id, { tenantId: 'filter-tenant', filename: `fc-${Date.now()}.mp4`, status: 'completed' });
    await makeVideo(user._id, { tenantId: 'filter-tenant', filename: `ff-${Date.now()}.mp4`, status: 'failed' });

    const token = createToken({ userId: user._id.toString() });
    const res = await request(app)
      .get('/api/videos?status=completed')
      .set('Authorization', `Bearer ${token}`);

    assert.equal(res.status, 200);
    assert(res.body.videos.every((v) => v.status === 'completed'));
  });
});

// ─── streaming ───────────────────────────────────────────────────────────────

describe('streaming', () => {
  test('stream endpoint returns partial content for byte ranges', async () => {
    const user = await makeUser({ email: `stream-${Date.now()}@example.com`, tenantId: 'tenant-stream' });

    const processedFilename = `stream-${Date.now()}.mp4`;
    const processedPath = path.join(uploadsRoot, 'processed', processedFilename);
    await fs.writeFile(processedPath, Buffer.from('0123456789abcdef'));

    const video = await makeVideo(user._id, {
      tenantId: 'tenant-stream',
      filename: processedFilename,
      processedFilename,
      streamReady: true,
    });

    const token = createToken({ userId: user._id.toString() });
    const res = await request(app)
      .get(`/api/videos/${video._id}/stream?token=${token}`)
      .set('Range', 'bytes=0-3');

    assert.equal(res.status, 206);
    assert.equal(res.headers['content-range'], 'bytes 0-3/16');
    assert.equal(Buffer.from(res.body).toString('utf8'), '0123');
  });

  test('stream endpoint without Range returns full file', async () => {
    const user = await makeUser({ email: `stream2-${Date.now()}@example.com`, tenantId: 'tenant-stream2' });

    const processedFilename = `stream2-${Date.now()}.mp4`;
    const processedPath = path.join(uploadsRoot, 'processed', processedFilename);
    await fs.writeFile(processedPath, Buffer.from('abcdefgh'));

    const video = await makeVideo(user._id, {
      tenantId: 'tenant-stream2',
      filename: processedFilename,
      processedFilename,
      streamReady: true,
    });

    const token = createToken({ userId: user._id.toString() });
    const res = await request(app).get(`/api/videos/${video._id}/stream?token=${token}`);

    assert.equal(res.status, 200);
  });

  test('stream endpoint rejects unready video', async () => {
    const user = await makeUser({ email: `notready-${Date.now()}@example.com` });
    const video = await makeVideo(user._id, { filename: `nr-${Date.now()}.mp4`, streamReady: false, status: 'analyzing' });
    const token = createToken({ userId: user._id.toString() });

    const res = await request(app)
      .get(`/api/videos/${video._id}/stream`)
      .set('Authorization', `Bearer ${token}`);

    assert.equal(res.status, 409);
  });
});
