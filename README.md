# SpendWise

SpendWise is a small expense tracker I built with the MERN stack. You add what you spent, give it a category and a date, and the app shows your list plus a running total per category. I picked it because it's a problem I actually have: spending ends up scattered across notes and memory, and I wanted one place to see where the money goes.

Repo: https://github.com/sudharsan-ps/Spend_Wise

## What it does

- Add, edit and delete expenses (title, amount, category, date, optional note)
- Search by title, filter by category, filter by date range, or combine them
- A summary panel with the overall total and a breakdown by category
- Validation in the form (so you get instant feedback) and again on the server (which is the one that really counts). If the server rejects something, the message shows up under the right field.
- Errors come back as JSON with a sensible status code instead of crashing: 400 for bad input or a bad id, 404 for something that doesn't exist, 500 for anything unexpected

## Tech

MongoDB (Mongoose), Express 4, React 18 with Vite, Node 22. Tests use Node's built-in test runner, Supertest and mongodb-memory-server.

## How it's laid out

```
server/
  src/
    models/Expense.js           schema and validation rules
    controllers/                request handling, filters, summary query
    routes/expenses.js
    middleware/errorHandler.js  turns errors into JSON responses
    app.js                      the Express app
    server.js                   connects to MongoDB and starts listening
  tests/
client/
  src/
    api/client.js               small fetch wrapper
    components/                 ExpenseForm, ExpenseList, Filters, Summary
    App.jsx                     holds state and loads data
```

I kept `app.js` and `server.js` separate so the tests can import the app without opening a port or needing a database connection.

In development, Vite forwards `/api` requests to the Express server, so there's no CORS setup to deal with in the browser.

### API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/expenses?q=&category=&from=&to=` | newest first |
| POST | `/api/expenses` | returns 201 and the new expense |
| PUT | `/api/expenses/:id` | validation runs on updates too |
| DELETE | `/api/expenses/:id` | returns 204 |
| GET | `/api/expenses/summary` | same filters; totals by category and by month |
| GET | `/api/categories` | list of allowed categories |

## Running it

You need Node 22 or newer and a MongoDB database. A free MongoDB Atlas cluster works fine, or you can run MongoDB locally.

```bash
git clone https://github.com/sudharsan-ps/Spend_Wise.git
cd Spend_Wise
```

Backend:

```bash
cd server
cp .env.example .env     # on Windows: copy .env.example .env
npm install
npm run dev
```

Open `.env` and set `MONGODB_URI`. For Atlas it looks like
`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/spendwise`. You may also need to add your IP (or `0.0.0.0/0` for a demo) under Network Access in Atlas. The API runs on http://localhost:5000.

Frontend, in a second terminal:

```bash
cd client
npm install
npm run dev
```

Then open http://localhost:5173.

## Tests

```bash
cd server
npm test
```

All 13 tests pass. Eight of them hit the API against a temporary in-memory MongoDB (create, validation errors, filters, update, delete, summary totals, 404s). The other five cover the model validation and error handling and don't need a database; you can run just those with `npm run test:nodb`. The first `npm test` downloads a MongoDB binary, so it needs internet and takes a moment.

I tested the frontend by hand: adding, editing and deleting expenses, each filter on its own and combined, and the validation messages. There are no automated frontend tests.

## Screenshots

![Expense list](docs/list.png)
![Filtered view](docs/filter.png)
![Validation error](docs/validation.png)

## Known limitations

- No login. Everyone shares the same expenses.
- One currency (USD formatting). Amounts are stored as plain numbers, so I round in the summary; for real money I'd store cents as integers.
- No pagination. It's fine for hundreds of expenses, not for tens of thousands.
- Dates are treated as UTC days.
- No automated frontend tests.
- JavaScript accepts impossible dates like 31 February and shifts them to the next month instead of rejecting them. The date picker in the form prevents this, but a direct API call can store it.

## How I used AI

I used AI tools for this project, and I want to be clear about where.



**Code0** (running on GitHub Copilot CLI as its agent) is what I used to understand and review the code. Here is what I did with it:

### 1. Understanding the architecture
- **Asked:** "Explain the architecture of this project and how a request flows from the React form to MongoDB."
- **What it gave me:** A step-by-step trace of adding an expense: form validation, `App.save`, the API client, the Vite proxy, the route, the controller, the Mongoose schema, and the 201 response.
- **What I checked:** I read `ExpenseForm.jsx`, `expenseController.js` and `models/Expense.js` against its explanation. Validation really does run twice: the form checks title, amount and date before sending, and the Mongoose schema enforces the same rules (plus a category list and length limits) when the document is saved. The controller only copies the allowed fields from the request body.
- **Result:** I can follow one request through every layer. It also explained why `app.js` and `server.js` are separate: the tests import the app without opening a port or connecting to a database.

### 2. Tracing the filter feature
- **Asked:** "Trace the expense filtering feature from the Filters component to the MongoDB query."
- **What it gave me:** The path from `Filters.jsx` to `App.jsx` (with a 200 ms debounce), through `client.js`, the route and `buildFilter`, to `Expense.find` and the `$match` stage of the summary query. It pointed out that the list and the summary use the same filter code.
- **What I checked:** I read `buildFilter` in `expenseController.js`. The `from` date becomes `$gte`. The `to` date is moved to the end of that UTC day (23:59:59.999) so expenses on the last day are included. The search text is regex-escaped before it goes into the query, so characters like `(` or `.` can't break it.
- **Result:** The list and the summary both call `buildFilter`, which is why changing a filter updates the expenses and the totals together.

### 3. Fixing a layout bug
- **Asked:** "In the Add expense form, the Date input overflows the card's right edge. Find the cause in client/src/styles.css and propose a minimal fix."
- **What I checked:** I added the two CSS rules, refreshed the app, and looked at the Add expense card at a normal width and with the window narrowed. The Date field now stays inside the card edge in both cases. I compared it against my screenshot from before the change.
- **Result:** Two rules added at the end of `styles.css`: `min-width: 0` on the row labels and `width: 100%` on the inputs in that row.

### 4. Reviewing the error handling
- **Asked:** "Review server/src/middleware/errorHandler.js and expenseController.js for bugs or edge cases."
- **What it gave me:** Three findings: a `null` body possibly causing a 500, an oversized body returning 500 instead of 413, and impossible dates being shifted to the next month.
- **What I checked:** I tested each finding against the running API. A `null` body returned 400 "Malformed JSON body", so that finding was wrong: Express's strict JSON parsing rejects it before the controller sees it. A 20 KB body returned 500 instead of 413, so that one was real. `new Date('2026-02-31')` in Node gives `2026-03-03` instead of an error, so that one is real too.
- **Result:** I rejected the first finding, fixed the second by adding a 413 case to `errorHandler.js` (and re-tested it, now returns 413), and documented the third as a known limitation.