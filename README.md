# eLearning Platform

A full-stack, decoupled e-learning web application built with **Django**, **React + TypeScript**, **Redis**, **Celery**, and **Docker**. It supports role-based course management, an asynchronous AI assignment generator, and a real-time classroom with an interactive whiteboard, live chat, and audio streaming.

<!-- Optional: Add screenshots or a demo GIF here -->
<!-- ![Classroom Demo](docs/screenshots/classroom.png) -->

## Tech Stack

| Layer                 | Technologies                                                                         |
| --------------------- | ------------------------------------------------------------------------------------ |
| **Frontend**          | React 18, TypeScript, Vite, React Router 6, Axios, Bootstrap 5, Tailwind CSS         |
| **Backend**           | Python 3.11, Django 5.2 LTS, Django REST Framework, Django Channels 4, Daphne (ASGI) |
| **Async & Messaging** | Celery 5.3, Celery Beat, Redis (Channel Layer & Message Broker)                      |
| **AI & API Docs**     | OpenAI API (`gpt-3.5-turbo`), `pypdf`, `drf-spectacular` (Swagger UI / ReDoc)        |
| **Testing**           | Django `APITestCase`, Jest, React Testing Library                                    |
| **Infrastructure**    | Docker, Docker Compose, Nginx (Reverse Proxy), AWS EC2 (Ubuntu 22.04)                |

## Key Features

- **Real-Time Classroom (WebSockets)**
  - Multiplexes live chat, HTML5 Canvas whiteboard, and **live teacher audio streaming via Web Audio API** over a single WebSocket connection per room (Django Channels + Redis).
  - Teacher-controlled whiteboard with resolution-independent coordinates, move/undo tools, and full state replay for late joiners.
  - Persistent live chat with message history and automatic REST API fallback if the WebSocket disconnects.

  <img src="docs/demo_classroom.gif" alt="live classroom demo" />

- **Async AI Assignment Generator**
  - Teachers upload PDF lecture notes; the backend extracts text with `pypdf`, returns `202 Accepted` immediately, and offloads quiz/flashcard generation to a Celery worker.
  - Supports automatic quiz grading on submission and per-teacher OpenAI API keys.
- **Role-Based Access & Invitation Onboarding**
  - Open registration is restricted to students; teacher accounts require expiring invitation tokens, supporting both single invites and validated bulk CSV uploads.
  - Role-based permissions enforced across DRF views, object ownership checks, and scoped querysets, alongside course-level and platform-level user blocking.
- **Course Management & Notifications**
  - Course CRUD, drag-and-drop material uploads with file-type validation, student enrolment, course feedback, status feeds, and debounced user search.
  - Dual-channel notifications (in-app feed + async Celery email delivery) that keep in-app records intact even if SMTP fails.

## Architecture

```text
                        [ Browser (HTTP / WS) ]
                                   │
                                  :80
┌────────────────────── Docker Compose Network ──────────────────────┐
│                                                                    │
│                    ┌───────────────────────────┐                   │
│                    │   Nginx (Reverse Proxy)   │  (Production)     │
│                    └──────┬─────────────┬──────┘                   │
│               Static SPA  │             │  /api/, /ws/, /media/    │
│                           ▼             ▼                          │
│              ┌──────────────────┐ ┌─────────────────────────┐      │
│              │ React + TS (SPA) │ │ Django 5.2 + Daphne     │      │
│              │ Vite / dist vol  │ │ (ASGI: HTTP + WebSocket)│      │
│              └──────────────────┘ └────────────┬────────────┘      │
│                                                │                   │
│                                Broker / Layer  ▼                   │
│                                         ┌────────────┐             │
│                                         │   Redis    │             │
│                                         └─────┬──────┘             │
│                                       ┌───────┴───────┐            │
│                                       ▼               ▼            │
│                            ┌────────────────┐ ┌─────────────────┐  │
│                            │ Celery Worker  │ │   Celery Beat   │  │
│                            │ (OpenAI/SMTP)  │ │   (Scheduler)   │  │
│                            └────────────────┘ └─────────────────┘  │
│                                                                    │
│  Shared Volumes:  [ db_data (SQLite) ]   [ media_data (Uploads) ]  │
└────────────────────────────────────────────────────────────────────┘
```

- **Docker Compose Multi-Service Stack**: Runs `backend`, `frontend`, `redis`, `celery_worker`, and `celery_beat` on a shared Docker network in development, adding an `nginx` reverse proxy and static frontend build in production (`docker-compose.prod.yml`).
- **Shared Image & Volumes**: `backend`, `celery_worker`, and `celery_beat` share one Docker image with different startup commands, using named volumes (`media_data`, `db_data`) to share uploaded files and database state while keeping Redis and Daphne internal.
- **Decoupled SPA + ASGI**: Prevents full-page reloads from dropping active WebSocket connections in the classroom.
- **Token Authentication**: Uses DRF database-backed tokens via `Authorization` headers (and custom query-string middleware for WebSocket handshakes) to support CORS and instant server-side revocation.
- **API Documentation**: Auto-generated OpenAPI docs available at `/api/docs/` (Swagger UI) and `/api/redoc/`.

## Quick Start (Docker)

### Prerequisites

- Docker & Docker Compose

### 1. Configure Environment

```bash
cp .env.dev.sample .env
```

Update `.env` with your local settings (and optional Gmail SMTP credentials for live emails).

### 2. Build & Start

```bash
docker compose up --build -d
```

On first startup, the backend entrypoint automatically runs migrations, collects static files, and seeds sample data.

### 3. Access Locally

- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:8080/api/`
- **Swagger UI**: `http://localhost:8080/api/docs/`
- **Django Admin**: `http://localhost:8080/admin/`

### Demo Accounts (Seeded)

| Role        | Username        | Password     |
| ----------- | --------------- | ------------ |
| **Admin**   | `admin`         | `admin123`   |
| **Teacher** | `paul_teacher`  | `teacher123` |
| **Student** | `alice_student` | `student123` |

_(To test AI assignment generation, add an OpenAI API key under Profile → AI Key Settings as a teacher.)_

### 4. Run Tests

```bash
# Backend
docker compose exec backend python manage.py test

# Frontend
docker compose exec frontend npm test
```

## Production Deployment

Production uses `docker-compose.prod.yml` on **AWS EC2 (`t3.small`, Ubuntu 22.04)**. Nginx serves the compiled React bundle and proxies `/api/`, `/ws/`, `/admin/`, and `/media/` to Daphne. AWS Security Groups only expose ports `22` (SSH) and `80` (HTTP), keeping Redis and internal application ports private inside the Docker network.
