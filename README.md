# mochi n meow — Staff Portal

Glass-effect, animated employee dashboard: Home → Register → Login → Dashboard (check-in/out) → Attendance monitor → Apply for leave.

## Files
```
index.html        Home page
register.html     Employee registration (first time only)
login.html        Login (employees AND admin use this same screen)
admin.html        Admin panel (overview, attendance, leave approval, employees)
dashboard.html    Check in / out, monthly summary, last 7 days
attendance.html   Monthly calendar, daily log, CSV export
leave.html        Apply for leave + request history
css/style.css     Design (glass, themes, animations)
js/core.js        Settings + shared logic  <-- edit settings here
js/admin.js       Admin panel logic
js/*.js           One small script per page
assets/logo.png   Your logo (taken from your Attendance.html)
```

## How to run
* **Local test:** open a terminal in this folder and run `python3 -m http.server 8000`, then open http://localhost:8000
* **Go live:** upload the whole folder to any static host (Netlify Drop, GitHub Pages, Firebase Hosting, or your own domain).
  Leave-request emails only work when the site is served over http(s), not when you double-click the file.

## Admin panel
On the login screen enter username **admin** and password **admin** to open the admin panel:
* **Overview** — who is working right now, late today, today's check-in/out times, pending leave.
* **Attendance** — month grid for every employee (P/L/V/A), a day-by-day timings view with a date picker, per-employee daily log, CSV export.
* **Leave** — approve or reject with an optional note; the employee sees the decision (and your note) in their portal. An "Email employee" button opens a ready-made message.
* **Duty** — set duty start/end time, grace period and weekly off days. Saved in the browser and applied to the whole portal (late/absent/off marking); defaults live in `js/core.js`.
* **Employees** — contact details, this month's attendance %, reset password, remove employee.

**Change the admin password** in `js/core.js` (`admin: { user, pass }`). Anyone who can view the site's source can read it, so treat it as a light lock only.

> The admin panel shows only what is stored in the **same browser** (see "Important to know"). It is ideal if staff check in/out and register on one shared shop computer or tablet, and you open the admin panel on that same device.

## Leave requests → email (one-time activation)
Leave requests are sent to **themochinmeow@gmail.com** through the free FormSubmit service.
1. Open the live site, log in and send one test leave request.
2. FormSubmit emails an **"Activate Form"** message to themochinmeow@gmail.com (check Spam too). Click the button in it.
3. After that, every leave request arrives automatically. The Reply button answers the employee directly.

If an email ever fails, the request is still saved in the portal and the employee sees **Retry email** and **Email manually** buttons.

## Attendance → Google Sheet
Your existing Google Apps Script URL is already wired in. Every check-in / check-out is saved in the portal and also sent to your sheet, exactly like the old Attendance page (Employee name + Login/Logout).

## Settings (js/core.js, top of file)
`shiftStart` (default 10:00), `graceMinutes` (15), `weeklyOff` (Sunday), `ownerEmail`, `sheetUrl`, shop address and phone.

## Important to know
* Accounts, attendance and leave history are stored **in each person's browser** (no server). An employee sees their own data only on the phone/computer where they registered, and clearing browser data removes it. Your Google Sheet and the emails are the permanent records.
* Passwords are stored only as a salted hash in that browser, but this is not a replacement for a real server login. For one shared shop device or light use it is fine; for multi-device accounts, owner approval buttons, or an admin view, a backend (e.g. Firebase or Supabase) is the next step.
* Leave status stays "Pending" — the owner replies by email; there is no approve button inside the portal yet.
