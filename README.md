# Snaplytics

| Project | Role |
|---------|------|
| **Snaplytics** | Django backend (API, DB, auth, analytics) |
| **snaplytics-desktop** | Electron admin app (staff dashboard) |
| **HeigenKiosk** | Expo kiosk app (customer booking) |

---

## Run commands
 
| Project | Command |
|---------|---------|
| **Backend** | `cd Snaplytics` → `.\.venv_new\Scripts\Activate.ps1` → `python manage.py runserver` |
| **Desktop** | `cd snaplytics-desktop` → `npm install` → `npm start` |
| **Kiosk** | `cd HeigenKiosk` → `npm install` → `npm start` (or `npm run web`) |
| **DB (Docker)** | `cd Snaplytics` → `docker compose up -d` |
| **Migrations** | `cd Snaplytics` → `python manage.py migrate` |
| **Cron (emails)** | `cd Snaplytics` → `python manage.py send_coupon_emails` |

---

See [Snaplytics/README.md](Snaplytics/README.md) for DB, SMTP, and cron setup.
