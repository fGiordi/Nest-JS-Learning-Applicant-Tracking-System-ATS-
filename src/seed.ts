import { NestFactory } from '@nestjs/core';
import { ConflictException } from '@nestjs/common';
import { AppModule } from './app.module';
import { AuthService } from './auth/auth.service';
import { UsersService } from './users/users.service';
import { JobsService } from './jobs/jobs.service';
import { ApplicationsService } from './applications/applications.service';
import { Role } from './users/entities/user.entity';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });

  const authService = app.get(AuthService);
  const usersService = app.get(UsersService);
  const jobsService = app.get(JobsService);
  const appsService = app.get(ApplicationsService);

  console.log('\n🌱 Seeding ATS database...\n');

  // ── Admin ──────────────────────────────────────────────────────────────
  try {
    await authService.register({
      email: 'admin@ats.dev',
      password: 'password123',
      role: Role.ADMIN,
    });
    console.log('  ✓ admin@ats.dev (admin)');
  } catch (e) {
    if (!(e instanceof ConflictException)) throw e;
    console.log('  ~ admin@ats.dev already exists');
  }

  // ── Employer ───────────────────────────────────────────────────────────
  let employerId: number;
  try {
    const { user } = await authService.register({
      email: 'employer@acme.dev',
      password: 'password123',
      role: Role.EMPLOYER,
    });
    employerId = user.id;
    console.log('  ✓ employer@acme.dev (employer)');
  } catch (e) {
    if (!(e instanceof ConflictException)) throw e;
    employerId = (await usersService.findByEmail('employer@acme.dev'))!.id;
    console.log('  ~ employer@acme.dev already exists');
  }

  // ── Candidates ─────────────────────────────────────────────────────────
  let candidate1Id: number;
  let candidate2Id: number;
  try {
    const { user } = await authService.register({
      email: 'alice@candidate.dev',
      password: 'password123',
      role: Role.CANDIDATE,
    });
    candidate1Id = user.id;
    console.log('  ✓ alice@candidate.dev (candidate)');
  } catch (e) {
    if (!(e instanceof ConflictException)) throw e;
    candidate1Id = (await usersService.findByEmail('alice@candidate.dev'))!.id;
    console.log('  ~ alice@candidate.dev already exists');
  }

  try {
    const { user } = await authService.register({
      email: 'bob@candidate.dev',
      password: 'password123',
      role: Role.CANDIDATE,
    });
    candidate2Id = user.id;
    console.log('  ✓ bob@candidate.dev (candidate)');
  } catch (e) {
    if (!(e instanceof ConflictException)) throw e;
    candidate2Id = (await usersService.findByEmail('bob@candidate.dev'))!.id;
    console.log('  ~ bob@candidate.dev already exists');
  }

  // ── Jobs ───────────────────────────────────────────────────────────────
  console.log('\n  Creating jobs...');
  const employer = (await usersService.findById(employerId))!;

  const job1 = await jobsService.create(
    {
      title: 'Senior NestJS Backend Engineer',
      description:
        'We are looking for an experienced NestJS developer to lead our backend team. ' +
        'You will design scalable APIs, mentor junior developers, and drive architecture decisions.',
      location: 'Remote',
      tags: ['nestjs', 'typescript', 'postgresql', 'remote'],
    },
    employer,
  );
  await jobsService.publish(job1.id, employer);
  console.log('  ✓ Senior NestJS Backend Engineer (published)');

  const job2 = await jobsService.create(
    {
      title: 'Frontend React Developer',
      description:
        'Join our product team to build beautiful, performant user interfaces. ' +
        'Strong knowledge of React, TypeScript, and modern CSS required.',
      location: 'New York, NY',
      tags: ['react', 'typescript', 'css', 'frontend'],
    },
    employer,
  );
  await jobsService.publish(job2.id, employer);
  console.log('  ✓ Frontend React Developer (published)');

  const job3 = await jobsService.create(
    {
      title: 'DevOps Engineer (Draft)',
      description: 'We are hiring a DevOps engineer to manage our cloud infrastructure on AWS.',
      location: 'San Francisco, CA',
      tags: ['devops', 'aws', 'kubernetes'],
    },
    employer,
  );
  console.log('  ✓ DevOps Engineer (draft — not published)');

  // ── Applications ───────────────────────────────────────────────────────
  console.log('\n  Creating applications...');
  const candidate1 = (await usersService.findById(candidate1Id))!;
  const candidate2 = (await usersService.findById(candidate2Id))!;

  const app1 = await appsService.apply(
    { jobId: job1.id, resumeUrl: 'https://alice.dev/resume.pdf', coverLetter: 'I love NestJS!' },
    candidate1,
  );
  console.log('  ✓ Alice applied to Senior NestJS Backend Engineer');

  await appsService.updateStatus(app1.id, { status: 'reviewing' as any }, employer);
  console.log('  ✓ Status → reviewing');

  await appsService.apply(
    { jobId: job2.id, resumeUrl: 'https://alice.dev/resume.pdf', coverLetter: 'Big React fan here.' },
    candidate1,
  );
  console.log('  ✓ Alice applied to Frontend React Developer');

  const app2 = await appsService.apply(
    { jobId: job1.id, resumeUrl: 'https://bob.dev/cv.pdf', coverLetter: 'Backend is my passion.' },
    candidate2,
  );
  console.log('  ✓ Bob applied to Senior NestJS Backend Engineer');

  await appsService.updateStatus(app2.id, { status: 'interview' as any }, employer);
  console.log('  ✓ Status → interview');

  console.log('\n✅ Seed complete!\n');
  console.log('Accounts (all passwords: password123)');
  console.log('  admin@ats.dev          role: admin');
  console.log('  employer@acme.dev      role: employer');
  console.log('  alice@candidate.dev    role: candidate');
  console.log('  bob@candidate.dev      role: candidate');
  console.log('\nJobs:');
  console.log(`  #${job1.id} Senior NestJS Backend Engineer  [published]`);
  console.log(`  #${job2.id} Frontend React Developer         [published]`);
  console.log(`  #${job3.id} DevOps Engineer                 [draft]`);
  console.log();

  await app.close();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
