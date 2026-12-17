import http from 'node:http';
import bcrypt from 'bcrypt';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { initSocketIO } from './socket/index.js';
import { User } from './models/User.js';
import { Guideline } from './models/Guideline.js';

async function ensureAdminAndDefaults() {
  if (env.adminEmail && env.adminPassword) {
    const existingAdmin = await User.findOne({ email: env.adminEmail.toLowerCase() });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(env.adminPassword, 12);
      await User.create({
        username: 'unheard_admin',
        email: env.adminEmail.toLowerCase(),
        passwordHash,
        role: 'admin',
        status: 'active',
        preferences: {
          anonymousName: 'Moderator',
        },
      });
      console.log(`Seeded admin account: ${env.adminEmail.toLowerCase()}`);
    }
  }

  const existingGuidelines = await Guideline.findOne({ slug: 'community-guidelines' });
  if (!existingGuidelines) {
    await Guideline.create({ slug: 'community-guidelines' });
  }
}

async function startServer() {
  await connectDB();
  await ensureAdminAndDefaults();

  const app = createApp();
  const httpServer = http.createServer(app);
  initSocketIO(httpServer);

  httpServer.listen(env.port, () => {
    console.log(`UNHEARD server listening on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start UNHEARD server:', err);
  process.exit(1);
});
