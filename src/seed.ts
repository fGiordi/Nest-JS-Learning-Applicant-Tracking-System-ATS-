import { NestFactory } from '@nestjs/core';
import { ConflictException } from '@nestjs/common';
import { AppModule } from './app.module';
import { AuthService } from './auth/auth.service';
import { ApiKeysService } from './api-keys/api-keys.service';
import { WebhooksService } from './webhooks/webhooks.service';
import { UsersService } from './users/users.service';
import { Plan } from './common/plans';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });

  const authService = app.get(AuthService);
  const apiKeysService = app.get(ApiKeysService);
  const webhooksService = app.get(WebhooksService);
  const usersService = app.get(UsersService);

  console.log('\n🌱 Seeding database...\n');

  // ── Free user ──────────────────────────────────────────────────────
  let freeUserId: number;
  try {
    const { user } = await authService.register({ email: 'free@demo.com', password: 'password123' });
    freeUserId = user.id;
    console.log('  ✓ Created  free@demo.com  (free plan)');
  } catch (e) {
    if (!(e instanceof ConflictException)) throw e;
    const existing = await usersService.findByEmail('free@demo.com');
    freeUserId = existing!.id;
    console.log('  ~ Exists   free@demo.com');
  }

  // ── Pro user ───────────────────────────────────────────────────────
  let proUserId: number;
  try {
    const { user } = await authService.register({ email: 'pro@demo.com', password: 'password123' });
    proUserId = user.id;
    await usersService.updatePlan(proUserId, Plan.PRO);
    console.log('  ✓ Created  pro@demo.com   (pro plan)');
  } catch (e) {
    if (!(e instanceof ConflictException)) throw e;
    const existing = await usersService.findByEmail('pro@demo.com');
    proUserId = existing!.id;
    console.log('  ~ Exists   pro@demo.com');
  }

  // ── API keys ───────────────────────────────────────────────────────
  const freeKey = await apiKeysService.create(freeUserId, { name: 'Free Production Key' });
  const testKey = await apiKeysService.create(freeUserId, { name: 'Free Test Key' });
  const proKey  = await apiKeysService.create(proUserId,  { name: 'Pro Production Key' });
  console.log('\n  ✓ API keys created');

  // ── Webhook placeholder ────────────────────────────────────────────
  await webhooksService.create(freeUserId, { url: 'https://webhook.site/replace-with-your-id' });
  console.log('  ✓ Webhook placeholder created (update the URL via PATCH or DELETE + re-register)');

  console.log('\n✅ Done!\n');
  console.log('Accounts:');
  console.log('  free@demo.com  / password123  →  free plan  (100 req/day)');
  console.log('  pro@demo.com   / password123  →  pro plan   (10,000 req/day)');
  console.log('\nAPI Keys:');
  console.log(`  ${freeKey.key}   Free Production Key`);
  console.log(`  ${testKey.key}   Free Test Key`);
  console.log(`  ${proKey.key}   Pro Production Key`);
  console.log();

  await app.close();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
