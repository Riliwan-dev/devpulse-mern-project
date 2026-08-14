# DevPulse — Collaborative Developer Workspace &amp; Sprint Planner

A production-ready, full-stack **MERN** application for engineering teams to plan sprints, run an interactive Kanban board, and track developer productivity with real analytics — sprint velocity, burndown charts, and task distribution.

---

## 1. Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────────┐
│                              DEVPULSE MERN STACK                          │
└──────────────────────────────────────────────────────────────────────────┘

  ┌───────────────────────┐        HTTPS / JSON        ┌────────────────────────┐
  │        CLIENT          │  ───────────────────────▶  │         SERVER          │
  │  React 18 + Vite        │  ◀───────────────────────  │  Node.js + Express      │
  │                         │      (Axios + JWT)          │                         │
  │  ┌───────────────────┐ │                             │ ┌─────────────────────┐ │
  │  │ Pages              │ │                             │ │ Routes               │ │
  │  │  • AuthPage         │ │                             │ │  /api/auth           │ │
  │  │  • Dashboard        │ │                             │ │  /api/users          │ │
  │  │  • SprintPlanner    │ │                             │ │  /api/projects       │ │
  │  │  • TaskManagement   │ │                             │ │  /api/sprints        │ │
  │  │  • NotFound         │ │                             │ │  /api/tasks          │ │
  │  └───────────────────┘ │                             │ └──────────┬──────────┘ │
  │  ┌───────────────────┐ │                             │            │            │
  │  │ Components          │ │                             │ ┌──────────▼──────────┐ │
  │  │  • Sidebar/Navbar   │ │                             │ │ Middleware           │ │
  │  │  • KanbanBoard      │ │                             │ │  • authMiddleware    │ │
  │  │    (drag & drop)    │ │                             │ │    (JWT verify)      │ │
  │  │  • TaskModal        │ │                             │ │  • roleMiddleware    │ │
  │  │  • VelocityChart    │ │                             │ │    (RBAC + row-level │ │
  │  │    (Recharts)       │ │                             │ │     ownership)       │ │
  │  │  • StatCard         │ │                             │ │  • errorMiddleware   │ │
  │  └───────────────────┘ │                             │ └──────────┬──────────┘ │
  │  ┌───────────────────┐ │                             │            │            │
  │  │ Context             │ │                             │ ┌──────────▼──────────┐ │
  │  │  • AuthContext      │ │                             │ │ Controllers          │ │
  │  │  • ThemeContext     │ │                             │ │  auth / user /       │ │
  │  │    (dark/light,     │ │                             │ │  project / sprint /  │ │
  │  │     persisted)      │ │                             │ │  task                │ │
  │  └───────────────────┘ │                             │ └──────────┬──────────┘ │
  └───────────────────────┘                             │            │            │
                                                          │ ┌──────────▼──────────┐ │
                                                          │ │ Mongoose Models       │ │
                                                          │ │  User / Project /     │ │
                                                          │ │  Sprint / Task        │ │
                                                          │ └──────────┬──────────┘ │
                                                          └────────────┼────────────┘
                                                                       │
                                                          ┌────────────▼────────────┐
                                                          │        MongoDB            │
                                                          │  devpulse database         │
                                                          │  collections: users,       │
                                                          │  projects, sprints, tasks  │
                                                          └────────────────────────────┘
```

### Folder Structure

```
devpulse/
├── package.json                # root orchestration (concurrently)
├── generate-zip.js             # bundles the whole project into a .zip
├── README.md
│
├── server/
│   ├── package.json
│   ├── .env.example
│   ├── server.js                # Express app, CORS, global error handler
│   ├── seed.js                  # database seeder (accounts, projects, sprints, tasks)
│   ├── config/
│   │   └── db.js                # Mongoose connection
│   ├── models/
│   │   ├── User.js
│   │   ├── Project.js
│   │   ├── Sprint.js
│   │   └── Task.js
│   ├── middleware/
│   │   ├── authMiddleware.js    # JWT verification (cookie or Bearer)
│   │   ├── roleMiddleware.js    # RBAC + row-level ownership
│   │   └── errorMiddleware.js   # centralized error handler
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── projectController.js
│   │   ├── sprintController.js  # includes /velocity and /burndown analytics
│   │   └── taskController.js    # CRUD, drag-and-drop reorder, CSV export
│   └── routes/
│       ├── authRoutes.js
│       ├── userRoutes.js
│       ├── projectRoutes.js
│       ├── sprintRoutes.js
│       └── taskRoutes.js
│
└── client/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── .env.example
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── api/
        │   └── axios.js         # Axios instance + interceptors
        ├── context/
        │   ├── AuthContext.jsx
        │   └── ThemeContext.jsx # dark/light mode with localStorage persistence
        ├── components/
        │   ├── Sidebar.jsx
        │   ├── Navbar.jsx
        │   ├── StatCard.jsx
        │   ├── KanbanBoard.jsx  # @hello-pangea/dnd drag-and-drop board
        │   ├── TaskCard.jsx
        │   ├── TaskModal.jsx    # create/edit issue, RBAC-aware fields, comments
        │   ├── VelocityChart.jsx# Recharts: velocity, burndown, priority pie
        │   └── ProtectedRoute.jsx
        └── pages/
            ├── AuthPage.jsx
            ├── Dashboard.jsx
            ├── SprintPlanner.jsx
            ├── TaskManagement.jsx
            └── NotFound.jsx
```

---

## 2. Roles & Permissions (RBAC)

| Capability                                   | Admin / Engineering Manager | Developer                          |
|-----------------------------------------------|:---------------------------:|:-----------------------------------:|
| Create / edit / delete projects               | ✅                           | ❌                                   |
| Create / edit / delete sprints                | ✅                           | ❌                                   |
| Assign story points                           | ✅                           | ❌                                   |
| Assign issues to teammates / sprints          | ✅                           | ❌                                   |
| Move task cards across the board              | ✅                           | ✅                                   |
| Edit title/description/priority/tag           | ✅ (any issue)               | ✅ (only issues they own/reported)   |
| Log hours / report blockers                   | ✅ (any issue)               | ✅ (only issues assigned to them)    |
| View team velocity & burndown analytics       | ✅                           | ✅                                   |
| Delete tasks/projects/sprints                 | ✅                           | ❌                                   |

Enforcement happens server-side in `roleMiddleware.js` (`authorize()` for route-level gating, `enforceOwnership()` for row-level checks) — the frontend simply reflects these rules by disabling fields, but the API is the source of truth.

---

## 3. API Endpoint Reference

Base URL: `http://localhost:5000/api`

Authentication: send the JWT either as an **httpOnly cookie** (`token`, set automatically on login) or as a **Bearer token** in the `Authorization` header. The included client uses both — cookie for the browser session, plus a `localStorage`-backed Bearer header as a fallback.

### Auth — `/api/auth`

| Method | Route             | Access  | Description                  |
|--------|--------------------|---------|-------------------------------|
| POST   | `/register`        | Public  | Create a new account          |
| POST   | `/login`            | Public  | Authenticate and receive JWT  |
| POST   | `/logout`           | Private | Clear the auth cookie         |
| GET    | `/me`               | Private | Get the current user profile  |

**POST `/api/auth/login`**
```json
// Request
{ "email": "admin@devpulse.io", "password": "Admin123!" }

// Response 200
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "_id": "665f1c2e...",
    "name": "Sarah Chen",
    "email": "admin@devpulse.io",
    "role": "admin",
    "title": "Engineering Manager"
  }
}
```

### Users — `/api/users`

| Method | Route   | Access        | Description                          |
|--------|---------|---------------|----------------------------------------|
| GET    | `/`     | Private       | List all team members                  |
| GET    | `/:id`  | Private       | Get profile + workload stats           |
| PUT    | `/:id`  | Private       | Update own profile (or admin edits any)|
| DELETE | `/:id`  | Private/Admin | Remove a user                          |

### Projects — `/api/projects`

| Method | Route   | Access        | Description                    |
|--------|---------|---------------|----------------------------------|
| GET    | `/`     | Private       | List visible projects + stats    |
| GET    | `/:id`  | Private       | Get a single project              |
| POST   | `/`     | Private/Admin | Create a project                  |
| PUT    | `/:id`  | Private/Admin | Update a project                  |
| DELETE | `/:id`  | Private/Admin | Delete project (cascades sprints + tasks) |

**POST `/api/projects`**
```json
// Request
{
  "name": "Atlas Platform",
  "key": "ATL",
  "description": "Core multi-tenant SaaS platform.",
  "repository": "github.com/org/atlas-platform",
  "color": "#6366f1"
}

// Response 201
{
  "success": true,
  "message": "Project created successfully",
  "data": { "_id": "...", "name": "Atlas Platform", "key": "ATL", "owner": { "...": "..." } }
}
```

### Sprints — `/api/sprints`

| Method | Route                        | Access        | Description                                  |
|--------|-------------------------------|---------------|------------------------------------------------|
| GET    | `/?project=&status=`          | Private       | List sprints, optionally filtered              |
| GET    | `/:id`                        | Private       | Get sprint + its tasks                          |
| POST   | `/`                           | Private/Admin | Create a sprint                                 |
| PUT    | `/:id`                        | Private/Admin | Update sprint (incl. retrospective notes)       |
| DELETE | `/:id`                        | Private/Admin | Delete sprint (tasks return to backlog)         |
| GET    | `/analytics/velocity?project=`| Private       | Committed vs. completed points per sprint       |
| GET    | `/:id/burndown`                | Private       | Ideal vs. actual burndown series for a sprint   |

**GET `/api/sprints/analytics/velocity?project=665f...`**
```json
{
  "success": true,
  "data": [
    { "sprint": "Atlas Sprint 12", "committed": 33, "completed": 33 },
    { "sprint": "Atlas Sprint 13", "committed": 26, "completed": 26 },
    { "sprint": "Atlas Sprint 14", "committed": 26, "completed": 0 }
  ]
}
```

### Tasks — `/api/tasks`

| Method | Route                                                       | Access        | Description                                     |
|--------|---------------------------------------------------------------|---------------|----------------------------------------------------|
| GET    | `/?project=&sprint=&status=&priority=&tag=&assignee=&search=&sortBy=&order=` | Private | Search / filter / sort tasks                |
| GET    | `/:id`                                                          | Private       | Get a single task with comments                     |
| POST   | `/`                                                             | Private       | Create a task                                        |
| PUT    | `/:id`                                                          | Private       | Update a task (RBAC enforced field-by-field)         |
| POST   | `/:id/comments`                                                 | Private       | Add a comment                                        |
| DELETE | `/:id`                                                          | Private/Admin | Delete a task                                        |
| PUT    | `/reorder`                                                      | Private       | Bulk-update status/order after a drag-and-drop move  |
| GET    | `/export/csv?project=&sprint=&status=&priority=&tag=`           | Private       | Export the filtered task list as CSV                |

**POST `/api/tasks`**
```json
// Request
{
  "title": "Fix null pointer in checkout flow",
  "project": "665f1c2e...",
  "status": "todo",
  "priority": "high",
  "tag": "bug",
  "storyPoints": 5,
  "assignee": "665f1c30..."
}

// Response 201
{
  "success": true,
  "message": "Task created successfully",
  "data": {
    "_id": "665f2a11...",
    "title": "Fix null pointer in checkout flow",
    "status": "todo",
    "priority": "high",
    "tag": "bug",
    "storyPoints": 5,
    "assignee": { "_id": "...", "name": "Jordan Reyes", "avatarColor": "#22c55e" },
    "reporter": { "_id": "...", "name": "Sarah Chen" }
  }
}
```

**PUT `/api/tasks/reorder`** (called automatically by the Kanban board on drag end)
```json
// Request
{
  "updates": [
    { "id": "665f2a11...", "status": "in-progress", "order": 0 },
    { "id": "665f2a12...", "status": "in-progress", "order": 1 }
  ]
}
```

All error responses follow a consistent shape:
```json
{ "success": false, "message": "Human-readable error description" }
```

---

## 4. Quick Start Guide

### Prerequisites
- Node.js **v18+**
- A running MongoDB instance — local (`mongodb://127.0.0.1:27017`) or a hosted cluster (e.g. MongoDB Atlas)

### Step 1 — Install dependencies
From the project root:
```bash
npm run install:all
```
This installs the root, `server/`, and `client/` dependencies in one shot (root `package.json` includes `concurrently`; you can also run `npm run install:server` / `npm run install:client` individually).

### Step 2 — Configure environment variables

**Server** — copy `server/.env.example` to `server/.env`:
```bash
cp server/.env.example server/.env
```
```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/devpulse
JWT_SECRET=devpulse_super_secret_jwt_key_change_me_in_production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

**Client** — copy `client/.env.example` to `client/.env`:
```bash
cp client/.env.example client/.env
```
```env
VITE_API_URL=http://localhost:5000/api
```

### Step 3 — Seed the database
```bash
npm run seed
```
This wipes and repopulates the `devpulse` database with:
- **6 user accounts** (1 Admin + 5 Developers)
- **3 active projects** (Atlas Platform, Nimbus Mobile, Forge Internal Tools)
- **6 sprint cycles** (4 completed with retrospectives, 2 currently active)
- **34 realistic tasks** spanning every status, priority, and tag combination

Demo credentials printed at the end of seeding:

| Role      | Email                  | Password    |
|-----------|--------------------------|-------------|
| Admin     | `admin@devpulse.io`      | `Admin123!` |
| Developer | `developer@devpulse.io`  | `Dev123!`   |

### Step 4 — Launch the app
From the project root:
```bash
npm start
```
This runs `concurrently` to boot both processes:
- **API server** → `http://localhost:5000`
- **React client** → `http://localhost:5173`

Open `http://localhost:5173`, log in with the demo credentials above, and explore the Dashboard, Sprint Planner, and Task Board.

### Optional — Package the project as a ZIP
```bash
npm install jszip   # only needed once, at the project root
npm run package
```
Produces `devpulse-mern-project.zip` in the project root containing the full client + server source tree.

---

## 5. Tech Stack Summary

| Layer      | Technologies                                                                 |
|------------|--------------------------------------------------------------------------------|
| Frontend   | React 18 (Vite), React Router v6, Tailwind CSS, Lucide-React, Recharts, Axios, `@hello-pangea/dnd` |
| Backend    | Node.js, Express.js, Mongoose, JSON Web Tokens, bcryptjs, cors, dotenv, morgan  |
| Database   | MongoDB                                                                        |
| Tooling    | Vite, concurrently, nodemon, JSZip (packaging)                                 |

## 6. Notes on Production Hardening

This project is built to be portfolio-ready and functionally complete. Before a real production deploy, consider:
- Moving `JWT_SECRET` to a secrets manager and rotating it
- Adding rate limiting (`express-rate-limit`) on `/api/auth/login`
- Adding request validation (e.g. `zod` or `joi`) at the controller boundary
- Enabling `secure: true` cookies behind HTTPS and setting a locked-down CORS allowlist
- Adding automated tests (Jest/Supertest for the API, React Testing Library for the client)
