# 💸 SpendWise — MERN Expense Tracker

A small full-stack app for recording personal expenses, filtering them, and seeing where the money goes.

**Problem it solves:** people lose track of spending when it lives in notes or memory. SpendWise gives a fast way to log an expense, find it again (search, category, date range) and see totals per category.

## Features
- Add, edit and delete expenses (title, amount, category, date, note)
- Filter by free-text search, category and date range (combinable)
- Live summary: overall total, count, per-category breakdown (MongoDB aggregation; also exposes monthly totals)
- Validation on both client (instant feedback) and server (source of truth, field-level errors shown in the form)
- Consistent JSON error responses (400 validation / bad id / bad JSON, 404, 500)

## Tech stack
MongoDB + Mongoose · Express 4 · React 18 (Vite) · Node 20+ · `node:test` + Supertest + mongodb-memory-server for tests

## Architecture
```
spendwise/
├── server/
│   ├── src/
│   │   ├── models/Expense.js          # schema, validation rules, indexes
│   │   ├── controllers/expenseController.js  # CRUD, filter builder, aggregation
│   │   ├── routes/expenses.js
│   │   ├── middleware/errorHandler.js # ApiError + error → JSON mapping
│   │   ├── app.js                     # Express app (no listen; testable)
│   │   └── server.js                  # DB connect + listen
│   └── tests/                         # API tests
└── client/
    └── src/
        ├── api/client.js              # fetch wrapper
        ├── components/                # ExpenseForm, ExpenseList, Filters, Summary
        └── App.jsx                    # state + data loading
```
`app.js` is separate from `server.js` so tests can import the app without opening a port.
In dev, Vite proxies `/api` to the Express server, so no CORS setup is needed in the browser.

### API
| Method | Path | Notes |
|---|---|---|
| GET | `/api/expenses?q=&category=&from=&to=` | newest first |
| POST | `/api/expenses` | 201 + created doc |
| PUT | `/api/expenses/:id` | validators run on update |
| DELETE | `/api/expenses/:id` | 204 |
| GET | `/api/expenses/summary` | same filters; totals by category and month |
| GET | `/api/categories` | allowed categories |

## Setup
Requires Node 20+ and a MongoDB instance (local `mongod` or a free Atlas cluster).

```bash
git clone <your-repo-url> && cd spendwise

# backend
cd server
cp .env.example .env        # edit MONGODB_URI if needed
npm install
npm run dev                 # http://localhost:5000

# frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

## Tests
```bash
cd server
npm test            # full API suite (downloads an in-memory MongoDB on first run)
npm run test:nodb   # model/validation/error-handling tests, no database needed
```
The full suite covers: create, validation errors, malformed JSON, filtering (category/date/search), update + 404 + bad id, delete, summary aggregation, unknown route.

### Verification status (honest note)
In the environment this was built in, the MongoDB binary could not be downloaded, so there:
- ✅ `npm run test:nodb` passed (5/5) and `client` production build succeeded
- ⚠️ `npm test` (DB-backed suite) was **written but not executed** — run it locally before submitting and fix anything it surfaces.
- ⚠️ The UI was not manually clicked through. Do a quick pass (add → edit → filter → delete) and take screenshots.

## Known limitations
- No authentication; all expenses are shared in one collection
- Single currency (USD formatting); amounts stored as floating-point numbers (rounded in summaries) — integer cents would be more robust for production
- No pagination (fine for hundreds of rows, not tens of thousands)
- Dates are treated as UTC days
- No frontend automated tests

## Screenshots
_Add 2–3 screenshots here (`docs/` folder) or a link to a short screen recording._

## AI development experience — Code0
> ⚠️ **Fill this section in with what you actually did.** The evaluation asks for real, specific usage; the scaffold below is a structure, not a record. The code in this repo was drafted outside the Code0 extension, so do not submit this section unedited.

For each of 3–5 activities, record these four things:

| # | Task | What I asked Code0 | What I verified myself | Outcome |
|---|---|---|---|---|
| 1 | e.g. Understanding / structuring the project | _prompt used_ | _e.g. read the generated structure, removed unused files_ | _result_ |
| 2 | e.g. Express API + Mongoose model | | _e.g. exercised each endpoint with curl/Supertest_ | |
| 3 | e.g. Summary aggregation pipeline | | _e.g. compared against manual totals_ | |
| 4 | e.g. Debugging (a real bug you hit) | | | |
| 5 | e.g. Writing/refactoring tests | | | |

Suggested places where an assistant naturally helps in this codebase: the `buildFilter` date/regex handling, the `$group` aggregations in `summary`, the error-handler mapping, and the form's client/server error merging.
