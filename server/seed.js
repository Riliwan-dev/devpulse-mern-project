/**
 * DevPulse Database Seeder
 * ------------------------
 * Wipes and repopulates the configured MongoDB database with:
 *   - 2 login-ready accounts (1 Admin, 1 Developer) + 4 extra developers
 *   - 3 active projects
 *   - 2 historical sprint cycles per project (completed) + 1 active sprint
 *   - 25+ realistic tasks with varied status/priority/tag/story points
 *
 * Run with: npm run seed  (from /server, or `npm run seed` from repo root)
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');

const User = require('./models/User');
const Project = require('./models/Project');
const Sprint = require('./models/Sprint');
const Task = require('./models/Task');

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);
const daysFromNow = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const seed = async () => {
  try {
    await connectDB();
    console.log('[Seeder] Connected. Wiping existing collections...');

    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Sprint.deleteMany({}),
      Task.deleteMany({})
    ]);

    // ---------------- Users ----------------
    console.log('[Seeder] Creating user accounts...');

    const admin = await User.create({
      name: 'Sarah Chen',
      email: 'admin@devpulse.io',
      password: 'Admin123!',
      role: 'admin',
      title: 'Engineering Manager',
      avatarColor: '#6366f1'
    });

    const devMain = await User.create({
      name: 'Jordan Reyes',
      email: 'developer@devpulse.io',
      password: 'Dev123!',
      role: 'developer',
      title: 'Senior Full-Stack Developer',
      avatarColor: '#22c55e'
    });

    const dev2 = await User.create({
      name: 'Priya Nair',
      email: 'priya@devpulse.io',
      password: 'Dev123!',
      role: 'developer',
      title: 'Backend Engineer',
      avatarColor: '#f59e0b'
    });

    const dev3 = await User.create({
      name: 'Marcus Webb',
      email: 'marcus@devpulse.io',
      password: 'Dev123!',
      role: 'developer',
      title: 'Frontend Engineer',
      avatarColor: '#ec4899'
    });

    const dev4 = await User.create({
      name: 'Elena Volkov',
      email: 'elena@devpulse.io',
      password: 'Dev123!',
      role: 'developer',
      title: 'DevOps Engineer',
      avatarColor: '#06b6d4'
    });

    const dev5 = await User.create({
      name: 'Tomás Ibarra',
      email: 'tomas@devpulse.io',
      password: 'Dev123!',
      role: 'developer',
      title: 'QA Engineer',
      avatarColor: '#8b5cf6'
    });

    const team = [devMain, dev2, dev3, dev4, dev5];
    console.log(`[Seeder] Created ${team.length + 1} users.`);

    // ---------------- Projects ----------------
    console.log('[Seeder] Creating projects...');

    const projectAtlas = await Project.create({
      name: 'Atlas Platform',
      key: 'ATL',
      description: 'Core multi-tenant SaaS platform powering account management, billing, and the public API.',
      repository: 'github.com/devpulse-demo/atlas-platform',
      status: 'active',
      color: '#6366f1',
      owner: admin._id,
      members: [admin._id, devMain._id, dev2._id, dev4._id]
    });

    const projectNimbus = await Project.create({
      name: 'Nimbus Mobile',
      key: 'NIM',
      description: 'Cross-platform React Native mobile client with offline-first sync.',
      repository: 'github.com/devpulse-demo/nimbus-mobile',
      status: 'active',
      color: '#ec4899',
      owner: admin._id,
      members: [admin._id, dev3._id, dev5._id]
    });

    const projectForge = await Project.create({
      name: 'Forge Internal Tools',
      key: 'FRG',
      description: 'Internal admin dashboard, feature-flagging service, and CI/CD tooling.',
      repository: 'github.com/devpulse-demo/forge-tools',
      status: 'active',
      color: '#06b6d4',
      owner: admin._id,
      members: [admin._id, devMain._id, dev4._id, dev5._id]
    });

    console.log('[Seeder] Created 3 projects.');

    // ---------------- Sprints ----------------
    console.log('[Seeder] Creating sprint cycles...');

    // Atlas: 2 completed sprints + 1 active
    const atlasSprint1 = await Sprint.create({
      name: 'Atlas Sprint 12',
      project: projectAtlas._id,
      goal: 'Ship multi-currency billing and finalize SSO rollout.',
      startDate: daysAgo(42),
      endDate: daysAgo(28),
      status: 'completed',
      createdBy: admin._id
    });

    const atlasSprint2 = await Sprint.create({
      name: 'Atlas Sprint 13',
      project: projectAtlas._id,
      goal: 'Harden API rate limiting and reduce P95 latency below 200ms.',
      startDate: daysAgo(28),
      endDate: daysAgo(14),
      status: 'completed',
      createdBy: admin._id
    });

    const atlasSprint3 = await Sprint.create({
      name: 'Atlas Sprint 14',
      project: projectAtlas._id,
      goal: 'Launch usage-based billing dashboard and audit logging.',
      startDate: daysAgo(7),
      endDate: daysFromNow(7),
      status: 'active',
      createdBy: admin._id
    });

    // Nimbus: 1 completed sprint + 1 active
    const nimbusSprint1 = await Sprint.create({
      name: 'Nimbus Sprint 5',
      project: projectNimbus._id,
      goal: 'Ship offline-first sync engine for task lists.',
      startDate: daysAgo(35),
      endDate: daysAgo(21),
      status: 'completed',
      createdBy: admin._id
    });

    const nimbusSprint2 = await Sprint.create({
      name: 'Nimbus Sprint 6',
      project: projectNimbus._id,
      goal: 'Push notification reliability and biometric login.',
      startDate: daysAgo(7),
      endDate: daysFromNow(7),
      status: 'active',
      createdBy: admin._id
    });

    // Forge: 1 completed sprint, tasks mostly in backlog/planned
    const forgeSprint1 = await Sprint.create({
      name: 'Forge Sprint 3',
      project: projectForge._id,
      goal: 'Stand up feature-flag service with gradual rollout support.',
      startDate: daysAgo(30),
      endDate: daysAgo(16),
      status: 'completed',
      createdBy: admin._id
    });

    console.log('[Seeder] Created 6 sprint cycles (2+ historical per major project).');

    // ---------------- Tasks ----------------
    console.log('[Seeder] Creating tasks/issues...');

    const priorities = ['low', 'medium', 'high', 'urgent'];
    const tags = ['bug', 'feature', 'chore', 'refactor'];

    const taskDefs = [
      // --- Atlas Sprint 12 (completed) ---
      { title: 'Implement multi-currency support in billing engine', project: projectAtlas, sprint: atlasSprint1, status: 'done', priority: 'high', tag: 'feature', points: 8, assignee: devMain, hours: 22 },
      { title: 'Add SSO (SAML) login flow for enterprise tenants', project: projectAtlas, sprint: atlasSprint1, status: 'done', priority: 'urgent', tag: 'feature', points: 13, assignee: dev2, hours: 30 },
      { title: 'Fix race condition in invoice generation queue', project: projectAtlas, sprint: atlasSprint1, status: 'done', priority: 'urgent', tag: 'bug', points: 5, assignee: devMain, hours: 10 },
      { title: 'Refactor tenant middleware for connection pooling', project: projectAtlas, sprint: atlasSprint1, status: 'done', priority: 'medium', tag: 'refactor', points: 5, assignee: dev4, hours: 12 },
      { title: 'Update dependency versions flagged by Dependabot', project: projectAtlas, sprint: atlasSprint1, status: 'done', priority: 'low', tag: 'chore', points: 2, assignee: dev2, hours: 3 },

      // --- Atlas Sprint 13 (completed) ---
      { title: 'Add sliding-window rate limiter to public API gateway', project: projectAtlas, sprint: atlasSprint2, status: 'done', priority: 'high', tag: 'feature', points: 8, assignee: dev4, hours: 18 },
      { title: 'Optimize N+1 queries on /accounts endpoint', project: projectAtlas, sprint: atlasSprint2, status: 'done', priority: 'high', tag: 'refactor', points: 5, assignee: devMain, hours: 14 },
      { title: 'Fix memory leak in websocket notification service', project: projectAtlas, sprint: atlasSprint2, status: 'done', priority: 'urgent', tag: 'bug', points: 8, assignee: dev4, hours: 20 },
      { title: 'Add Redis caching layer for tenant config lookups', project: projectAtlas, sprint: atlasSprint2, status: 'done', priority: 'medium', tag: 'feature', points: 5, assignee: dev2, hours: 11 },

      // --- Atlas Sprint 14 (active) ---
      { title: 'Build usage-based billing dashboard UI', project: projectAtlas, sprint: atlasSprint3, status: 'in-progress', priority: 'high', tag: 'feature', points: 8, assignee: devMain, hours: 9, blocker: '' },
      { title: 'Implement audit log export to CSV/PDF', project: projectAtlas, sprint: atlasSprint3, status: 'in-progress', priority: 'medium', tag: 'feature', points: 5, assignee: dev2, hours: 6 },
      { title: 'Investigate intermittent 502s from billing microservice', project: projectAtlas, sprint: atlasSprint3, status: 'code-review', priority: 'urgent', tag: 'bug', points: 5, assignee: dev4, hours: 8, blocker: 'Waiting on staging environment access from infra team' },
      { title: 'Add unit tests for currency conversion edge cases', project: projectAtlas, sprint: atlasSprint3, status: 'todo', priority: 'medium', tag: 'chore', points: 3, assignee: devMain, hours: 0 },
      { title: 'Design audit log retention policy doc', project: projectAtlas, sprint: atlasSprint3, status: 'todo', priority: 'low', tag: 'chore', points: 2, assignee: null, hours: 0 },
      { title: 'Fix inconsistent timezone rendering on invoice PDFs', project: projectAtlas, sprint: atlasSprint3, status: 'backlog', priority: 'medium', tag: 'bug', points: 3, assignee: null, hours: 0 },

      // --- Atlas backlog (no sprint) ---
      { title: 'Evaluate migration path to Postgres partitioning', project: projectAtlas, sprint: null, status: 'backlog', priority: 'low', tag: 'chore', points: 5, assignee: null, hours: 0 },
      { title: 'Spike: GraphQL gateway feasibility for public API', project: projectAtlas, sprint: null, status: 'backlog', priority: 'low', tag: 'feature', points: 8, assignee: null, hours: 0 },

      // --- Nimbus Sprint 5 (completed) ---
      { title: 'Build offline-first sync engine for task lists', project: projectNimbus, sprint: nimbusSprint1, status: 'done', priority: 'urgent', tag: 'feature', points: 13, assignee: dev3, hours: 34 },
      { title: 'Fix crash on iOS 17 when rotating device mid-sync', project: projectNimbus, sprint: nimbusSprint1, status: 'done', priority: 'urgent', tag: 'bug', points: 5, assignee: dev5, hours: 9 },
      { title: 'Add conflict resolution UI for offline edits', project: projectNimbus, sprint: nimbusSprint1, status: 'done', priority: 'high', tag: 'feature', points: 8, assignee: dev3, hours: 21 },
      { title: 'Upgrade React Native to 0.74 and patch breaking changes', project: projectNimbus, sprint: nimbusSprint1, status: 'done', priority: 'medium', tag: 'chore', points: 5, assignee: dev5, hours: 13 },

      // --- Nimbus Sprint 6 (active) ---
      { title: 'Improve push notification delivery reliability', project: projectNimbus, sprint: nimbusSprint2, status: 'in-progress', priority: 'high', tag: 'bug', points: 8, assignee: dev3, hours: 10 },
      { title: 'Add Face ID / biometric login support', project: projectNimbus, sprint: nimbusSprint2, status: 'in-progress', priority: 'medium', tag: 'feature', points: 5, assignee: dev5, hours: 7 },
      { title: 'Refactor navigation stack to React Navigation v7', project: projectNimbus, sprint: nimbusSprint2, status: 'code-review', priority: 'medium', tag: 'refactor', points: 5, assignee: dev3, hours: 12, blocker: '' },
      { title: 'Fix layout shift on Android tablets in split view', project: projectNimbus, sprint: nimbusSprint2, status: 'todo', priority: 'low', tag: 'bug', points: 3, assignee: dev5, hours: 0 },
      { title: 'Add analytics events for onboarding funnel', project: projectNimbus, sprint: nimbusSprint2, status: 'backlog', priority: 'low', tag: 'feature', points: 3, assignee: null, hours: 0 },

      // --- Nimbus backlog ---
      { title: 'Investigate battery drain reported by beta testers', project: projectNimbus, sprint: null, status: 'backlog', priority: 'high', tag: 'bug', points: 5, assignee: null, hours: 0 },

      // --- Forge Sprint 3 (completed) ---
      { title: 'Stand up feature-flag service with gradual rollout', project: projectForge, sprint: forgeSprint1, status: 'done', priority: 'high', tag: 'feature', points: 13, assignee: dev4, hours: 28 },
      { title: 'Add feature-flag admin UI with kill-switch controls', project: projectForge, sprint: forgeSprint1, status: 'done', priority: 'medium', tag: 'feature', points: 8, assignee: devMain, hours: 16 },
      { title: 'Write integration tests for CI/CD deploy pipeline', project: projectForge, sprint: forgeSprint1, status: 'done', priority: 'medium', tag: 'chore', points: 5, assignee: dev5, hours: 11 },
      { title: 'Fix flaky test suite in nightly build job', project: projectForge, sprint: forgeSprint1, status: 'done', priority: 'high', tag: 'bug', points: 3, assignee: dev5, hours: 6 },

      // --- Forge current backlog/todo (unplanned/no active sprint yet) ---
      { title: 'Add role-based access control to internal dashboard', project: projectForge, sprint: null, status: 'todo', priority: 'high', tag: 'feature', points: 8, assignee: devMain, hours: 2 },
      { title: 'Migrate internal tools CI from Jenkins to GitHub Actions', project: projectForge, sprint: null, status: 'in-progress', priority: 'medium', tag: 'chore', points: 8, assignee: dev4, hours: 15, blocker: 'Blocked on new self-hosted runner provisioning' },
      { title: 'Fix broken Slack alert webhook for failed deploys', project: projectForge, sprint: null, status: 'code-review', priority: 'urgent', tag: 'bug', points: 2, assignee: dev4, hours: 3 },
      { title: 'Document internal API conventions in README', project: projectForge, sprint: null, status: 'backlog', priority: 'low', tag: 'chore', points: 2, assignee: null, hours: 0 },
      { title: 'Add dark mode support to admin dashboard', project: projectForge, sprint: null, status: 'backlog', priority: 'low', tag: 'feature', points: 3, assignee: null, hours: 0 }
    ];

    let order = 0;
    const statusOrderCounters = {};

    const createdTasks = [];
    for (const def of taskDefs) {
      const key = `${def.project._id}-${def.status}`;
      statusOrderCounters[key] = (statusOrderCounters[key] || 0) + 1;

      const task = await Task.create({
        title: def.title,
        description: `${def.title}. Part of the ${def.project.name} roadmap — tracked for ${def.sprint ? def.sprint.name : 'the backlog'}.`,
        project: def.project._id,
        sprint: def.sprint ? def.sprint._id : null,
        status: def.status,
        priority: def.priority || pick(priorities),
        tag: def.tag || pick(tags),
        storyPoints: def.points,
        loggedHours: def.hours || 0,
        blocker: def.blocker || '',
        assignee: def.assignee ? def.assignee._id : null,
        reporter: admin._id,
        dueDate: def.sprint ? def.sprint.endDate : null,
        order: statusOrderCounters[key],
        comments:
          def.status === 'done'
            ? [{ author: admin._id, text: 'Verified in staging — looks good, shipping to prod.' }]
            : def.blocker
            ? [{ author: def.assignee ? def.assignee._id : admin._id, text: def.blocker }]
            : []
      });
      createdTasks.push(task);
    }

    console.log(`[Seeder] Created ${createdTasks.length} tasks.`);

    // ---------------- Sync sprint point totals ----------------
    console.log('[Seeder] Syncing sprint committed/completed points...');
    const allSprints = [atlasSprint1, atlasSprint2, atlasSprint3, nimbusSprint1, nimbusSprint2, forgeSprint1];
    for (const sprint of allSprints) {
      const tasksInSprint = await Task.find({ sprint: sprint._id });
      const committed = tasksInSprint.reduce((sum, t) => sum + t.storyPoints, 0);
      const completed = tasksInSprint.filter((t) => t.status === 'done').reduce((sum, t) => sum + t.storyPoints, 0);
      await Sprint.findByIdAndUpdate(sprint._id, { committedPoints: committed, completedPoints: completed });
    }

    // Add retrospective notes to completed sprints for demo richness
    await Sprint.findByIdAndUpdate(atlasSprint1._id, {
      retrospective: {
        wentWell: 'Multi-currency billing shipped on time with zero rollback incidents.',
        toImprove: 'SSO testing took longer than estimated — need earlier staging access.',
        actionItems: 'Set up dedicated SSO staging tenant before next enterprise feature sprint.'
      }
    });
    await Sprint.findByIdAndUpdate(atlasSprint2._id, {
      retrospective: {
        wentWell: 'P95 latency dropped 38% after the rate limiter and caching work.',
        toImprove: 'The websocket memory leak took 3 days to root-cause; needs better observability.',
        actionItems: 'Add heap-snapshot alerting to the notification service dashboards.'
      }
    });
    await Sprint.findByIdAndUpdate(nimbusSprint1._id, {
      retrospective: {
        wentWell: 'Offline sync engine passed all conflict-resolution test cases.',
        toImprove: 'RN 0.74 upgrade surfaced unexpected breaking changes in third-party libs.',
        actionItems: 'Pin third-party library versions and review changelogs before future upgrades.'
      }
    });
    await Sprint.findByIdAndUpdate(forgeSprint1._id, {
      retrospective: {
        wentWell: 'Feature-flag service adopted by 2 other teams within a week of launch.',
        toImprove: 'Flaky nightly tests ate into sprint capacity.',
        actionItems: 'Quarantine flaky tests and assign dedicated stabilization time next sprint.'
      }
    });

    console.log('\n[Seeder] ✅ Database seeded successfully!\n');
    console.log('----------------------------------------------------');
    console.log(' DEMO LOGIN CREDENTIALS');
    console.log('----------------------------------------------------');
    console.log(' Admin / Engineering Manager');
    console.log('   email:    admin@devpulse.io');
    console.log('   password: Admin123!');
    console.log('');
    console.log(' Developer');
    console.log('   email:    developer@devpulse.io');
    console.log('   password: Dev123!');
    console.log('----------------------------------------------------\n');

    process.exit(0);
  } catch (error) {
    console.error('[Seeder] ❌ Seeding failed:', error);
    process.exit(1);
  }
};

seed();
