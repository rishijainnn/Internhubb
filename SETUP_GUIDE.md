# InternTrack Setup Guide

This project is now split into three folders:

```
Intern/
├── backend/
│   └── server.js
├── frontend/
│   └── index.html
├── database/
│   └── schema.sql
├── package.json
└── server.js
```

The root `server.js` is only a launcher now. The real API is in `backend/server.js`, the UI is in `frontend/index.html`, and the database schema is in `database/schema.sql`.

## 1. Install prerequisites

Install Node.js LTS and MySQL Server. On Windows, install MySQL Workbench at the same time so you can manage the database visually.

Verify Node:

```bash
node --version
```

## 2. Import the database in MySQL Workbench

1. Open MySQL Workbench.
2. Create or open a local connection to `localhost:3306`.
3. Connect with your MySQL root username and password.
4. Go to File → Open SQL Script.
5. Select `database/schema.sql`.
6. Click the lightning bolt to execute the script.

That script creates the `interntrack` database, all tables, the `compute_gap_score` procedure, and starter skills/companies.

If you prefer the terminal, run:

```bash
mysql -u root -p < database/schema.sql
```

## 3. Confirm the Workbench connection

In Workbench, run:

```sql
USE interntrack;
SHOW TABLES;
```

You should see these tables:

`admins`, `applications`, `companies`, `internships`, `internship_skills`, `skill_gap_analysis`, `skills`, `student_skills`, `students`

## 4. Configure the backend

The backend reads MySQL credentials from environment variables. You can start with defaults:

```text
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=interntrack
JWT_SECRET=interntrack_secret_2025
```

If your MySQL root account has a password, set `DB_PASSWORD` before starting the server.

## 5. Install dependencies

From the project root, run:

```bash
npm install
```

## 6. Run the app

Use either command:

```bash
npm run dev
```

or:

```bash
npm start
```

Then open:

```text
http://localhost:3000
```

The backend serves the frontend from the `frontend` folder, so the UI and API stay on the same origin.

## 7. Add demo admin accounts

Run the helper script in `database/seed-admins.js` after your database is imported:

```bash
node database/seed-admins.js
```

It creates two demo accounts:

`admin@demo.com / admin123`

`recruiter@demo.com / rec123`

## 8. Quick test flow

1. Register a student account.
2. Open Workbench and confirm the new row appears in `students`.
3. Log in as admin and post an internship.
4. Confirm new rows appear in `internships` and `internship_skills`.
5. Apply as a student and confirm the row appears in `applications`.
GROUP BY s.student_id;

-- See all applications with match scores
SELECT s.full_name, i.title, a.gap_score, a.status
FROM applications a
JOIN students s ON a.student_id = s.student_id
JOIN internships i ON a.internship_id = i.internship_id
ORDER BY a.applied_at DESC;

-- Top matched students for a specific internship (id=1)
SELECT s.full_name, a.gap_score, a.status
FROM applications a JOIN students s ON a.student_id = s.student_id
WHERE a.internship_id = 1 ORDER BY a.gap_score DESC;

-- Skills most students are missing
SELECT sk.skill_name, COUNT(*) AS how_many_internships_need_it
FROM internship_skills ist JOIN skills sk ON ist.skill_id = sk.skill_id
WHERE ist.priority = 'mandatory' GROUP BY sk.skill_name ORDER BY 2 DESC;
```

---

## ❌ Common Errors & Fixes

| Error | Fix |
|-------|-----|
| `ECONNREFUSED 3306` | MySQL is not running. Start it: `sudo service mysql start` (Linux) or start from MySQL Workbench |
| `Access denied for user 'root'` | Wrong password in `server.js`. Update the `password` field. |
| `Unknown database 'interntrack'` | Run `CREATE DATABASE interntrack;` in MySQL |
| `Cannot GET /` | Make sure `index.html` is in the same folder as `server.js` |
| `npm: command not found` | Node.js not installed. Go back to Step 1 |
| `net::ERR_CONNECTION_REFUSED` | Server not running. Run `node server.js` first |

---

## 🏗 Architecture Summary

```
Browser (index.html)
       │
       │  HTTP requests (fetch API calls)
       │  e.g. POST /api/auth/login
       │       GET  /api/internships
       │       POST /api/applications
       ▼
Node.js Server (server.js on port 3000)
       │
       │  SQL queries via mysql2
       │  e.g. SELECT * FROM internships
       │       INSERT INTO applications ...
       │       CALL compute_gap_score(...)
       ▼
MySQL Database (interntrack)
       └── students, internships, applications,
           skills, companies, skill_gap_analysis ...
```

---

*This is a standard 3-tier architecture: Presentation → Application → Data*
*The same pattern used by companies like Zomato, Swiggy, and Infosys!*
