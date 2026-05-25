# 💜 FinTrack — AI-Powered Finance Tracker (MERN Stack)

## 🚀 How to Run

### Step 1 — Backend
```bash
cd server
npm install
npm run dev
```
You should see: `MongoDB connected!` and `Server is running on port 5000`

### Step 2 — Frontend (open a second terminal)
```bash
cd client
npm install
npm start
```
Open http://localhost:3000 in your browser.

---

## 📁 Project Structure

```
finance-tracker/
├── server/
│   ├── server.js      ← ALL backend code (Express + MongoDB + JWT)
│   ├── .env           ← Environment variables
│   └── package.json
│
└── client/
    └── src/
        ├── App.js              ← Main app + routing
        ├── context/
        │   ├── AuthContext.js  ← Login/logout state
        │   └── FinanceContext.js ← Income/expense state
        ├── pages/
        │   ├── Login.js
        │   ├── Register.js
        │   ├── Dashboard.js    ← Charts + AI insights + chatbot
        │   ├── Income.js
        │   └── Expenses.js
        └── components/
            ├── Layout.js          ← Sidebar
            └── TransactionForm.js ← AI auto-categorize form
```

## 🤖 AI Features
- **AI Insights** — Automatic spending analysis on dashboard
- **AI Chatbot** — Ask financial questions in plain English
- **AI Auto-Categorize** — Type a transaction title, AI picks the category

## 🔑 API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /auth/register | Register |
| POST | /auth/login | Login |
| GET | /income | Get all income |
| POST | /income | Add income |
| PUT | /income/:id | Update income |
| DELETE | /income/:id | Delete income |
| GET | /expense | Get all expenses |
| POST | /expense | Add expense |
| PUT | /expense/:id | Update expense |
| DELETE | /expense/:id | Delete expense |
