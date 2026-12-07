<div align="center">
  <img src="Orbit.png" width="100%" alt="Orbit Website">
</div>

<h1 align="center">Orbit</h1>
<p align="center"><b>Project Management & Team Collaboration Platform</b><br/>Built with the MERN stack and Socket.IO</p>

---

## About

Orbit is a Trello/Asana-style collaboration tool. Teams create group projects, invite members, assign tasks on a board, discuss inside each task, and see live updates and notifications the moment something changes.

Built as **Task 3** of my **CodeAlpha Full Stack Development Internship**.

## Features

- **Authentication:** register, login, logout, JWT-protected routes
- **Group projects:** create, edit, delete, colour-code
- **Team members:** owner adds members by email, members can leave
- **Tasks:** create, assign to one or more people, edit, delete
- **Board:** To Do, In Progress, Review, Completed with drag and drop
- **Priorities and deadlines:** Low to Urgent, overdue highlighting
- **Comments:** conversation inside every task
- **Dashboard:** projects, tasks, progress, upcoming deadlines
- **Real-time (Socket.IO):** live board and comment updates, online presence dots
- **Notifications:** live bell for invites, assignments, completions, comments
- **Responsive UI** with a custom design system

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router, Axios, Lucide icons, custom CSS |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Auth | JSON Web Tokens, bcryptjs |
| Real-time | Socket.IO |

## Project Structure

```
CodeAlpha_Orbit/
├── client/    React frontend (pages, components, context, design system)
└── server/    Express API (models, controllers, routes, middleware, socket)
```

## Getting Started

**Requirements:** Node.js 18+, MongoDB (local or Atlas)

```bash
# 1. Clone
git clone https://github.com/Samia-Afroz/CodeAlpha_Orbit.git
cd CodeAlpha_Orbit

# 2. Install
npm install --prefix server
npm install --prefix client

# 3. Environment
cd server
cp .env.example .env      # then edit MONGO_URI and JWT_SECRET
cd ..

# 4. Run (two terminals)
cd server && npm run dev       # API on http://localhost:5000
cd client && npm run dev       # App on http://localhost:5173
```

### Environment variables (`server/.env`)

| Variable | Example |
|---|---|
| `PORT` | `5000` |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/orbit` |
| `JWT_SECRET` | a long random string |
| `JWT_EXPIRES_IN` | `7d` |
| `CLIENT_URL` | `http://localhost:5173` |

## API Overview

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `login`, `logout`, `GET /api/auth/me` |
| Projects | `GET/POST /api/projects`, `GET/PUT/DELETE /api/projects/:id`, members under `/api/projects/:id/members` |
| Tasks | `GET/POST /api/projects/:projectId/tasks`, `PUT/DELETE /api/tasks/:id` |
| Comments | `GET/POST /api/tasks/:taskId/comments`, `DELETE /api/comments/:id` |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/read-all` |
| Dashboard | `GET /api/dashboard` |

## Author

**Samia Afroz**
GitHub: [@Samia-Afroz](https://github.com/Samia-Afroz)

## Acknowledgement

Developed during the CodeAlpha Full Stack Development Internship.
