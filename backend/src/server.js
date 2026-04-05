import http from 'node:http';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { createSocketServer } from './services/socketServer.js';
import { bootstrapAdmin } from './services/bootstrapService.js';

const start = async () => {
  await connectDatabase();

  const app = createApp();
  const server = http.createServer(app);
  const io = createSocketServer(server);

  app.set('io', io);

  await bootstrapAdmin();

  server.listen(env.port, () => {
    console.log(`API listening on port ${env.port}`);
  });
};

start().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
