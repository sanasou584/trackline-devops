<div align="center">

# 🛤️ Trackline

**A team task manager with real role-based access control, not just a login screen that pretends to have one.**

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Sequelize](https://img.shields.io/badge/Sequelize-ORM-52B0E7?logo=sequelize&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Deploy](https://img.shields.io/badge/Deploy-Railway-0B0D0E?logo=railway&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue.svg)

[Features](#-features) • [Architecture](#-architecture) • [RBAC Model](#-role-based-access-control) • [Getting Started](#-getting-started) • [API Reference](#-api-reference) • [Deployment](#-deployment-railway)

</div>

---

## Overview

Trackline is a full-stack project and task management tool — think a small, focused slice of Trello or Asana. Users sign up, create projects, invite teammates, and track work on a status board. What sets it apart from a typical assignment build is the permission model: roles are scoped **per project** rather than globally, and every rule is enforced server-side, not just hidden in the UI. An Admin manages tasks and members; a Member sees the whole board but can only move the status of what's assigned to them. Try logging in as the demo Member account below and you'll find every "manage" button is simply absent — because the API would reject the request anyway.

The visual language leans into that idea: every task and stat card carries a thin colored **status rail** on its left edge — slate for To Do, amber for In Progress, green for Done, red for overdue — so the state of a project is readable at a glance, before you read a single word.

---

## ✨ Features

- **Authentication** — signup and login backed by JWTs, passwords hashed with bcrypt
- **Projects** — create a project and become its Admin automatically; Admins add or remove teammates by email and can promote/demote their role
- **Tasks** — title, description, priority, due date, assignee, and a three-state status (To Do / In Progress / Done)
- **Dashboards** — a personal overview across every project you're on, plus a per-project breakdown of totals, status counts, overdue items, and tasks-per-user
- **Filtering** — the task board filters by assignee and by "overdue only"
- **Role-based access control** — see the [full matrix](#-role-based-access-control) below; enforced in backend middleware, not just conditionally rendered components

---

## 🏗 Architecture

```mermaid
graph LR
    A["React SPA<br/>(Vite + Tailwind)"] -- "REST API<br/>JWT Bearer auth" --> B["Express API<br/>(Node.js)"]
    B -- "Sequelize ORM" --> C[("PostgreSQL")]
```

Two independently deployable services — a static React build and a stateless Express API — talking over a versioned REST contract, backed by a single relational database.

### Data model

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    USERS ||--o{ PROJECT_MEMBERS : "belongs to"
    PROJECTS ||--o{ PROJECT_MEMBERS : has
    PROJECTS ||--o{ TASKS : contains
    USERS ||--o{ TASKS : "assigned"
    USERS ||--o{ TASKS : "created"

    USERS {
        uuid id PK
        string name
        string email UK
        string passwordHash
    }
    PROJECTS {
        uuid id PK
        string name
        string description
        uuid ownerId FK
    }
    PROJECT_MEMBERS {
        uuid id PK
        uuid projectId FK
        uuid userId FK
        enum role
    }
    TASKS {
        uuid id PK
        string title
        enum status
        enum priority
        date dueDate
        uuid projectId FK
        uuid assigneeId FK
        uuid createdById FK
    }
```

A user's role lives on `PROJECT_MEMBERS`, not on `USERS` — the same person can be an Admin on one project and a Member on another. Deleting a project cascades to its members and tasks; unassigning a user from a task just nulls the foreign key rather than deleting the task.

---

## 🔐 Role-Based Access Control

This is the part worth reading closely — it's a specific split, not just "Admins can do more."

| Action                                                          |  Admin  |     Member      |
| ----------------------------------------------------------------- | :-----: | :--------------: |
| View projects they belong to                                      |    ✅    |         ✅         |
| View every task in a project                                      |    ✅    |         ✅         |
| Create a project                                                   |    ✅    | ✅ (becomes Admin of it) |
| Add / remove project members                                       |    ✅    |         ❌         |
| Change a member's role                                              |    ✅    |         ❌         |
| Create a task                                                       |    ✅    |         ❌         |
| Fully edit a task (title, description, priority, due date, assignee) |    ✅    |         ❌         |
| Delete a task                                                       |    ✅    |         ❌         |
| Update the **status** of a task assigned to them                   | ✅ (any task) | ✅ (only their own) |

> **Admins manage tasks and members. Members see everything in the project but can only move their own assigned tasks across To Do → In Progress → Done.** Every rule above is re-checked in Express middleware on every request — a Member calling the "delete task" endpoint directly gets a `403`, whether or not the button exists in their UI.

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A PostgreSQL database — local, or a free instance from Railway, Supabase, or Neon

### 1. Clone and install

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd team-task-manager
```

### 2. Backend

```bash
cd backend
cp .env.example .env   # fill in DATABASE_URL and JWT_SECRET
npm install
npm start               # tables are created automatically on first boot
npm run seed             # optional: demo accounts + sample project
```

The API boots on `http://localhost:5000` — check `GET /health` for a heartbeat.

### 3. Frontend

```bash
cd frontend
cp .env.example .env   # set VITE_API_URL to your backend's /api URL
npm install
npm run dev
```

Open `http://localhost:5173`.

### Demo login

| Role   | Email             | Password      |
| ------ | ----------------- | ------------- |
| Admin  | admin@demo.com    | Password123   |
| Member | member@demo.com   | Password123   |

*(Created by `npm run seed` in the backend.)*

---

## ⚙️ Environment Variables

**backend/.env**

| Variable         | Description                                   |
| ------------------ | ---------------------------------------------- |
| `DATABASE_URL`    | PostgreSQL connection string                    |
| `JWT_SECRET`      | Secret used to sign auth tokens                 |
| `JWT_EXPIRES_IN`  | Token lifetime, e.g. `7d`                        |
| `PORT`            | Port the API listens on                         |
| `CORS_ORIGIN`     | Allowed frontend origin(s), comma-separated      |

**frontend/.env**

| Variable        | Description                                |
| ----------------- | -------------------------------------------- |
| `VITE_API_URL`   | Base URL of the backend API, including `/api` |

---

## 📡 API Reference

Base path: `/api`. Every route except signup/login requires `Authorization: Bearer <token>`.

<details>
<summary><strong>Auth</strong></summary>

| Method | Path            | Body                          | Notes                       |
| ------ | ---------------- | ------------------------------ | ----------------------------- |
| POST   | `/auth/signup`  | `{ name, email, password }`  | 201 → `{ user, token }`     |
| POST   | `/auth/login`   | `{ email, password }`        | 200 → `{ user, token }`     |
| GET    | `/auth/me`      | —                             | Current user                 |

</details>

<details>
<summary><strong>Projects</strong></summary>

| Method | Path                              | Role   | Notes                                  |
| ------ | ----------------------------------- | ------ | ----------------------------------------- |
| POST   | `/projects`                       | any    | `{ name, description? }` — creator becomes Admin |
| GET    | `/projects`                       | any    | Projects the user belongs to             |
| GET    | `/projects/:id`                   | member | Detail + member list                     |
| PUT    | `/projects/:id`                   | admin  | Rename / update description              |
| DELETE | `/projects/:id`                   | admin  | Cascades to members & tasks              |
| GET    | `/projects/:id/members`           | member | List members                             |
| POST   | `/projects/:id/members`           | admin  | `{ email, role? }` — user must already have an account |
| PATCH  | `/projects/:id/members/:userId`   | admin  | `{ role }`                               |
| DELETE | `/projects/:id/members/:userId`   | admin  | Owner can't be removed                   |
| GET    | `/projects/:id/dashboard`         | member | Project-level stats                      |

</details>

<details>
<summary><strong>Tasks</strong></summary>

| Method | Path                        | Role                | Notes                                            |
| ------ | ----------------------------- | -------------------- | --------------------------------------------------- |
| POST   | `/projects/:id/tasks`       | admin                | `{ title, description?, priority?, dueDate?, assigneeId? }` |
| GET    | `/projects/:id/tasks`       | member                | Query: `status`, `assigneeId`, `overdue=true`      |
| GET    | `/tasks/:id`                 | member                | Single task                                        |
| PUT    | `/tasks/:id`                 | admin                | Full edit                                          |
| PATCH  | `/tasks/:id/status`         | admin or assignee     | `{ status }`                                       |
| DELETE | `/tasks/:id`                 | admin                | —                                                  |

</details>

<details>
<summary><strong>Dashboard</strong></summary>

| Method | Path         | Notes                                              |
| ------ | -------------- | ----------------------------------------------------- |
| GET    | `/dashboard` | Personal overview across every project the user is on |

</details>

Every error response follows `{ "error": "message" }`; validation failures also include a `details` array of `{ field, message }` pairs.

---

## 📁 Project Structure

```
team-task-manager/
├── backend/
│   ├── src/
│   │   ├── config/db.js          # Sequelize connection
│   │   ├── models/                # User, Project, ProjectMember, Task
│   │   ├── middleware/            # auth, RBAC guards, error handler
│   │   ├── controllers/           # auth, project, task, dashboard
│   │   ├── routes/
│   │   ├── validators/            # Zod request schemas
│   │   ├── seed.js                # demo data
│   │   └── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/client.js          # fetch wrapper, attaches JWT
│   │   ├── context/AuthContext.jsx
│   │   ├── components/            # AppShell, TaskCard, MembersPanel, modals…
│   │   └── pages/                 # Login, Signup, Dashboard, Projects, ProjectDetail
│   └── package.json
├── README.md
└── README.txt
```

---

## ✅ Testing

Every endpoint in the API reference above was exercised with real HTTP requests against a live PostgreSQL instance during development — signup and login, validation errors, project membership, and the complete RBAC matrix (a Member is blocked from creating, editing, or deleting tasks and from assigning work to others, and can move only their own assigned tasks; a project owner cannot be removed as a member). The frontend was built with Vite's production bundler, which resolves every import in the project and fails loudly on structural errors.

---

## 🗺 Roadmap

Ideas that didn't make the cut for this version, but would be natural next steps:

- Drag-and-drop between status columns instead of a dropdown
- Real-time updates across clients via WebSockets
- Email invitations for members who don't have an account yet
- File attachments and comments on tasks
- An activity log / audit trail per project

---

## License

Released under the [MIT License](https://opensource.org/licenses/MIT).
