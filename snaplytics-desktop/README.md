# Snaplytics Desktop (Heigen Admin)

Electron desktop frontend for the Snaplytics backend. Staff admin (dashboard, customer data, packages), guest flows, and auth talk to the **Snaplytics** Django API.

## Prerequisites

- **Backend:** [Snaplytics](../Snaplytics) (Django) must be running. From the `Snaplytics` folder:
  ```bash
  .\.venv_new\Scripts\Activate.ps1
  python manage.py runserver
  ```
- Node.js and npm.

## Setup

```bash
cd snaplytics-desktop
npm install
```

Optional: copy `.env.example` to `.env` and set `SNAPLYTICS_API_URL` if your backend is not at `http://127.0.0.1:8000`.

## Run

```bash
npm start
```

The app loads the login page and then staff/guest flows. All API calls go to the Snaplytics backend (default `http://127.0.0.1:8000/api`).

## Configuration

| Env variable             | Description                                      | Default                    |
|--------------------------|--------------------------------------------------|----------------------------|
| `SNAPLYTICS_API_URL`     | Backend base URL (no trailing slash)             | `http://127.0.0.1:8000`    |
| `AUTO_START_BACKEND`     | Set to `1` to start Django from `../Snaplytics` on launch | not set (run backend yourself) |

## Project layout

- **Frontend (this repo):** Electron app — HTML/CSS/JS, staff and guest UIs.
- **Backend:** [Snaplytics](../Snaplytics) — Django API, DB, auth, analytics.
