# TrackerGo

A lightweight product tracker for indie hackers and developers. Track products from idea → launch with milestones and activity history.

## Architecture

- **Backend** — Go + Chi router + SQLite (no external DB needed)
- **Frontend** — Next.js 16 (App Router) + TypeScript + Tailwind CSS
- **Auth** — JWT-based, bcrypt password hashing

## Prerequisites

- Go 1.22+
- Node.js 18+
- npm

## Quick Start

### 1. Start the backend

```bash
cd backend
go mod tidy
go run cmd/server/main.go
```

The API server runs on **http://localhost:8080**.

#### Environment variables (optional)

| Variable     | Default                          | Description          |
| ------------ | -------------------------------- | -------------------- |
| `PORT`       | `8080`                           | API server port      |
| `DB_PATH`    | `trackergo.db`                   | SQLite database path |
| `JWT_SECRET` | `dev-secret-change-in-production`| JWT signing secret   |

### 2. Start the frontend

```bash
cd frontend
npm install   # only needed the first time
npm run dev
```

The app runs on **http://localhost:3000**.

## API Endpoints

### Auth (public)

| Method | Path                 | Description     |
| ------ | -------------------- | --------------- |
| POST   | `/api/auth/register` | Create account  |
| POST   | `/api/auth/login`    | Log in          |

### Products (requires `Authorization: Bearer <token>`)

| Method | Path                         | Description          |
| ------ | ---------------------------- | -------------------- |
| GET    | `/api/products`              | List products        |
| GET    | `/api/products?status=idea`  | Filter by status     |
| POST   | `/api/products`              | Create product       |
| GET    | `/api/products/:id`          | Get product          |
| PATCH  | `/api/products/:id/status`   | Update status        |
| DELETE | `/api/products/:id`          | Delete product       |

### Milestones (requires auth)

| Method | Path                                               | Description          |
| ------ | -------------------------------------------------- | -------------------- |
| GET    | `/api/products/:id/milestones`                     | List milestones      |
| POST   | `/api/products/:id/milestones`                     | Add milestone        |
| PATCH  | `/api/products/:id/milestones/:milestoneId/complete` | Complete milestone |

### Activity (requires auth)

| Method | Path             | Description        |
| ------ | ---------------- | ------------------ |
| GET    | `/api/activity`  | Recent activity    |

### Error format

All errors return:

```json
{
  "error": "message"
}
```

## Project Structure

```
TrackerGo/
├── backend/
│   ├── cmd/server/main.go          # Entry point
│   ├── internal/
│   │   ├── auth/auth.go            # JWT + bcrypt
│   │   ├── handler/                # HTTP handlers
│   │   │   ├── auth.go
│   │   │   ├── product.go
│   │   │   ├── milestone.go
│   │   │   ├── activity.go
│   │   │   └── helpers.go
│   │   ├── middleware/auth.go      # JWT middleware
│   │   ├── model/model.go          # Types & DTOs
│   │   ├── router/router.go        # Route definitions
│   │   └── store/                   # SQLite data layer
│   │       ├── db.go
│   │       └── store.go
│   ├── go.mod
│   └── go.sum
├── frontend/
│   ├── src/
│   │   ├── app/                     # Next.js App Router pages
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── dashboard/
│   │   │       ├── layout.tsx
│   │   │       ├── page.tsx
│   │   │       └── product/[id]/page.tsx
│   │   ├── components/
│   │   │   ├── activity-feed.tsx
│   │   │   ├── create-product-modal.tsx
│   │   │   ├── product-card.tsx
│   │   │   └── status-badge.tsx
│   │   └── lib/
│   │       ├── api.ts               # API client
│   │       └── auth-context.tsx     # Auth state management
│   ├── package.json
│   └── tsconfig.json
└── README.md
```
