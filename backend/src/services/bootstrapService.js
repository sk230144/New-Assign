import { User } from '../models/User.js';

export const bootstrapAdmin = async () => {
  const existingAdmin = await User.findOne({ email: 'admin@example.com' });

  if (existingAdmin) {
    return;
  }

  await User.create({
    name: 'Platform Admin',
    email: 'admin@example.com',
    password: 'admin123',
    role: 'admin',
    tenantId: 'system',
  });
};
