# SkillSprint Full-Stack v2

Course-management learning portal upgraded from the original four-page website.
Stack: HTML5 / CSS3 / JavaScript + Node.js 22 / Express 5 + PostgreSQL 16.
Includes login, registration, dashboard, JWT sessions, admin/user permissions,
database-backed contact messages, Docker and deployment configuration.

## Local installation (Docker Desktop)
1. Copy .env.example to .env. Replace all placeholder secrets with unique values.
   Generate a JWT secret using `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
   Choose a URL-safe random database password and a unique admin password of at
   least 12 characters and no more than 72 UTF-8 bytes. Never commit .env.
2. Run `docker compose up --build` in the terminal.
3. Open http://localhost:3000. The admin account is created from ADMIN_EMAIL
   and ADMIN_PASSWORD on the first start. Registration creates only User accounts.
4. Run `docker compose down` to stop; the database volume persists.

Without Docker: run a PostgreSQL 16 instance, update DATABASE_URL in .env,
then `npm ci`, `npm run build`, `npm start`. The schema and initial data are
created automatically on startup. An existing admin's password is not reset.

## Database schema
- users: id, name, email (unique), password_hash, role, created_at
- courses: id, title, category, description, level, lessons, topics, created_at
- enrollments: composite primary key user_id and course_id, enrollment date
- sessions: JWT ID, user ID, expiry. Deletion revokes the token on logout.
- contacts: submitted name, email, subject, message, created_at
- app_migrations: applied seed marker
Course categories, user roles, foreign keys and lesson-count limits are constrained.
SQL queries use parameter binding; sort expressions are whitelisted.

## API endpoints
| Method | Endpoint | Permission |
|---|---|---|
| GET | /api/health | Public |
| POST | /api/auth/register | Public, role always user |
| POST | /api/auth/login | Public |
| GET | /api/auth/me | Authenticated |
| POST | /api/auth/logout | Authenticated |
| GET | /api/courses?q=css&category=Frontend&sort=lessons | Public |
| GET | /api/courses/stats | Public, SQL COUNT/SUM/AVG/GROUP BY |
| GET | /api/courses/:id | Public |
| POST | /api/courses | Admin |
| PUT | /api/courses/:id | Admin |
| DELETE | /api/courses/:id | Admin |
| GET | /api/enrollments | Authenticated, own only |
| POST | /api/enrollments/:id | Authenticated, own only |
| DELETE | /api/enrollments/:id | Authenticated, own only |
| POST | /api/contact | Public, validated |
| GET | /api/contact | Admin |

## Cloud deployment (Render + Netlify)
The supplied Blueprint and build configuration are ready for provider setup.
Use free plans only if suitable; verify current provider limits and costs.
Render free databases are not suitable for permanent production storage.

1. Push this source to the intended GitHub branch (fullstack or main). In Render,
   create a Blueprint connected to that branch using render.yaml. Choose a
   unique service/database name if needed. Render generates JWT_SECRET and
   connects DATABASE_URL automatically. Set ADMIN_EMAIL, ADMIN_PASSWORD and
   FRONTEND_ORIGINS (exact HTTPS Netlify URL after it is known; comma separated
   if also using a GitHub Pages preview). Do not put credentials in source.
2. Verify the deployed backend using the actual service URL plus /api/health.
   Render also serves the built frontend at its root, for same-origin testing.
3. In Netlify, import the same GitHub branch. Build command: npm run build;
   publish directory: dist (already configured in netlify.toml).
   Set API_BASE_URL to the Render backend origin, no path/trailing slash.
   Deploy the site, then add its exact origin in Render FRONTEND_ORIGINS and
   redeploy the backend. The public API origin is not a secret.
4. Test Register, Login, Dashboard, Enroll, admin Add/Edit/Delete and Logout.
   For public GitHub Pages, edit config.js to set the Render URL and include
   that GitHub Pages origin in FRONTEND_ORIGINS; no secret is needed.
5. In Render, create/copy the service deploy hook. In Netlify, create a build
   hook for the same branch. In GitHub Settings > Secrets and variables >
   Actions, create RENDER_DEPLOY_HOOK and NETLIFY_BUILD_HOOK from the hook URLs.
   Never publish these URLs. The supplied workflow runs build, tests and
   Docker build, then triggers both hooks on push to main/fullstack. If hooks
   are missing it reports that deployment setup is incomplete. Configure
   provider auto-deploy settings to prevent redundant builds if desired.

## Tests
`npm ci && npm run build && npm test` runs an API integration test against
PGlite (embedded PostgreSQL engine), testing schema, registration, login,
JWT verification, role protections, CRUD, SQL filters/sorting/aggregates,
enrollments, contacts and logout/revocation. The Docker/PostgreSQL server
configuration still requires a real Docker runtime or cloud deployment test.

## Security notes
Passwords are bcrypt-hashed; tokens expire after one hour and are kept in
sessionStorage (not persistent localStorage). Logout revokes the server
session when the request succeeds. No public admin signup. All dynamic values
are rendered as text rather than HTML. Never store passwords, JWT secrets or
deploy hooks in Git. This is an educational module, not a production security
audit; add production monitoring, backups, abuse protection and email
verification before public production use.
