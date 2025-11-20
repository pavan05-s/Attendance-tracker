# ClassPulse

ClassPulse is a modern, responsive attendance tracker tailored for students, teachers, and admins. It is a single-page HTML/CSS/JS experience that simulates JWT-style sessions, integrates with Google Sheets for durable storage, and includes extra guardrails such as geo/IP checks, QR fallback, and offline queueing.

## Features

- Role-specific dashboards (Student, Teacher, Admin, Analytics)
- Admin timetable CRUD (6-period default) and CSV upload
- Teacher one-click attendance windows with timers and manual correction tools
- Student live “Mark Present” action, streak tracking, monthly cards, and calendar view
- Google Sheets synchronization via Apps Script or proxy endpoint with offline queueing
- Notifications for low attendance, QR fallback, Geo/IP soft validation, dark mode, and micro-animations
- Export utilities (CSV/PDF txt) and analytics widgets (leaderboard, heatmap, mini chart)

## Project structure

```
.
├── index.html   # DOM scaffolding for all modules and modals
├── styles.css   # Mobile-first theme, dark mode, animations
├── app.js       # Core logic: auth, timers, dashboards, routing
├── sheets.js    # Google Sheets API helper (queues, retry, flush)
└── README.md
```

Open `index.html` in any modern browser to explore the experience—no build step required.

## Google Sheets integration

### Option A: Google Apps Script Web App (recommended for front-end only)

1. Create a Google Sheet with columns:
   ```
   Date | PeriodID | Subject | StudentID | StudentName | Status | Timestamp | TeacherID | Notes
   ```
2. In the Sheet, open Apps Script and paste:
   ```javascript
   const SHEET_NAME = "Sheet1";

   function doPost(e) {
     const body = JSON.parse(e.postData.contents);
     const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
     const row = [
       body.date,
       body.periodId,
       body.subject,
       body.studentId,
       body.studentName,
       body.status,
       body.timestamp,
       body.teacherId,
       body.notes || "",
     ];
     sheet.appendRow(row);
     return ContentService.createTextOutput(
       JSON.stringify({ ok: true })
     ).setMimeType(ContentService.MimeType.JSON);
   }
   ```
3. Deploy → “New deployment” → type “Web app”, allow anonymous access, and copy the URL.
4. Update `ClassPulseSheets.configure({ endpoint: "YOUR_URL" })` in `app.js`.

### Option B: Service account + custom proxy

1. Create a Google Cloud project, enable the Sheets API, and create a service account JSON.
2. Build a minimal proxy (Cloud Run, Cloudflare Worker, etc.) that accepts the SPA POST payload and writes into Sheets with the service account.
3. Set that proxy URL in `ClassPulseSheets.configure`.

### Offline queue & retries

- All attendance payloads are serialized to `localStorage` (`cp_sync_queue`).
- If the network fails, ClassPulse retries automatically once the browser regains connectivity or the user manually taps “Sync queued”.

## Development notes

- Theme preference is stored in `localStorage` (`cp_theme`).
- Sample data lives in `defaultStudents`/`defaultTimetable` inside `app.js`.
- To reset the playground, clear browser storage for the origin.

## Deployment

Serve as static assets (Netlify, Vercel, GitHub Pages, S3, etc.). Ensure the configured Sheets endpoint has proper CORS headers (`Access-Control-Allow-Origin: *`) for the deployed domain.

## Roadmap ideas

- Replace demo auth with real identity provider
- Persist analytics summaries server-side
- Add PWA service worker for richer offline mode

Enjoy the pulse!

