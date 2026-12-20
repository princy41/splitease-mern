# SplitEase – Smart Group Expense & Debt Simplifier

**SplitEase** is a full-stack **MERN** application designed to simplify shared expenses for trips, roommates, and group outings. It tracks who paid, calculates each member's net balance, and simplifies group debts into the **minimum number of transactions** needed to settle up.

---

## 1. Features & Functionality

- **User Authentication (JWT + bcryptjs):**
  - Sign Up and Sign In workflows with hashed passwords and JSON Web Token (JWT) session management.
  - Strong password enforcement on both the frontend (live interactive checklist) and backend (regex validation requiring at least 8 characters, uppercase, lowercase, a number, and a special character).
  - Token storage in `localStorage` with an Axios request interceptor and one-click Logout.
- **Group Management (CRUD):**
  - Create expense groups with multiple comma-separated members.
  - Switch between active groups via the sidebar and delete groups when no longer needed.
- **Expense Management (CRUD):**
  - Add, edit, and delete expenses with description, amount (`₹`), payer selection, and split-between member toggles.
  - Automatic recalculation of Total Group Spend, Member Net Balances, and Settle-Up transfers.
- **Smart Debt Simplification:**
  - Floating-point safe `debtSimplifier.js` algorithm that calculates net balances (`Gets back` / `Owes` / `Settled`) and minimizes the number of transfers required to settle all debts.
- **Modern UI:**
  - Responsive **Teal & Warm Ivory** dashboard built with Tailwind CSS and Lucide icons.
  - Tabbed workspace (`Overview & Add`, `Settle Up`, and `Expenses`), member initial avatars, and dismissible error banners.

---

## 2. Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js (Vite), Tailwind CSS, Axios, Lucide Icons |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB Atlas, Mongoose |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| **Dev Tools** | Nodemon, `dotenv`, `cors`, Code0 VS Code Extension |

---

## 3. Application Architecture
![SplitEase Architecture](./screenshots/architecture.png)

### Project Structure

```text
splitease-mern/
├── backend/
│   ├── middleware/
│   │   └── errorMiddleware.js     # Centralized 404 & global error handler
│   ├── models/
│   │   ├── User.js                # User schema (auth)
│   │   └── Group.js               # Group & embedded expense schema
│   ├── routes/
│   │   ├── authRoutes.js          # POST /api/auth/register & /login
│   │   └── groupRoutes.js         # CRUD APIs for groups & expenses
│   ├── utils/
│   │   └── debtSimplifier.js      # Net balance & minimal transfer logic
│   ├── .env                       # Environment variables (not committed)
│   ├── package.json
│   └── server.js                  # Express app entry point & DB connection
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── AuthPage.jsx       # Login / Sign Up UI with password checklist
│   │   ├── services/
│   │   │   └── api.js             # Axios instance, JWT interceptor & API calls
│   │   ├── App.jsx                # Main dashboard (Teal & Warm Ivory UI)
│   │   └── main.jsx               # React entry point
│   ├── package.json
│   └── vite.config.js
├── screenshots/                   # App screenshots for documentation
└── README.md
Data Flow
Frontend (React + Axios) sends REST API requests to the Express server with the JWT attached via the Axios request interceptor.

Backend (Express + Mongoose) validates payloads (runValidators: true and regex checks), persists data in MongoDB Atlas, and computes simplified settlements using debtSimplifier.js.

Error Handling: Async route errors pass via next(err) to errorMiddleware.js, returning clean JSON error responses displayed in the UI.


Prerequisites
Node.js (v18+ recommended; tested on Node.js v22)

MongoDB Atlas connection string (or local MongoDB instance)

1. Clone the Repository
    git clone [https://github.com/princy41/splitease-mern.git](https://github.com/princy41x/splitease-mern.git)
    cd splitease-mern

2. Backend Setup
    cd backend
    npm install
    Create a .env file inside backend/:

    PORT=5000
    MONGO_URI=your_mongodb_connection_string
    JWT_SECRET=your_jwt_secret_key

3. Frontend Setup
    cd ../frontend
    npm install
    (Optional) Create a .env file inside frontend/ if your backend runs on a different URL:
    VITE_API_URL=http://localhost:5000/api

5. Instructions to Run the Application
    Open two separate terminals:

    Terminal 1 – Start Backend Server
    cd backend
    npm run dev
    Expected output: MongoDB Connected and Server running on port 5000.

    Terminal 2 – Start Frontend Dev Server
    cd frontend
    npm run dev
    Open http://localhost:5173 in your browser.
```

6. Screenshots & Demo
    Login / Sign Up Page (with Live Password Checklist)
    ## <a href="#6-screenshots--demo">6. Screenshots & Demo</a>

  
    ### Login / Sign Up Page (with Live Password Checklist)
    ![Auth Page](./screenshots/auth-page.png)

    ### Dashboard Overview & Member Net Balances
    ![Dashboard Overview](./screenshots/dashboard-overview.png)

    ### Smart Settle-Up (Minimal Transactions)
    ![Settle Up](./screenshots/settle-up.png)

    ### Expense History
    ![Expenses](./screenshots/expenses.png)

    Dashboard Overview & Member Net Balances
    Smart Settle-Up (Minimal Transactions)
    Expense History
    Demo Video: https://drive.google.com/file/d/1nHF-CoW7PG-kwzpVEEagLJCgU8eCyXpZ/view?usp=sharing

7. AI Development Experience (Code0)
    
    During the development of **SplitEase**, I used the **Code0 VS Code Extension** as an AI coding, debugging, and code-review assistant across the full MERN stack. My workflow was to use Code0 to accelerate boilerplate creation, diagnose runtime errors, and refine CRUD workflows—while independently reviewing every line, running local tests against MongoDB Atlas and React, and validating all edge cases before finalizing the implementation.

8. Specific Tasks Where Code0 Was Used
    1. **Implementing Update (Edit) Functionality for Expenses**
   * **How Code0 helped:** Assisted in building the backend `PUT /api/groups/:groupId/expenses/:expenseId` endpoint in `groupRoutes.js` (updating embedded expense subdocuments with Mongoose `runValidators: true`) and wiring the frontend edit state in `App.jsx` so clicking the Edit icon pre-fills the expense form (description, amount, payer, and split-between members) and toggles the button to update mode.
   * **What I independently verified:** Tested editing an existing expense's amount, payer, and selected split members, then refreshed the page (`F5`) to confirm the updated record persisted in MongoDB Atlas and that `Total Group Spend`, `Member Net Balances`, and `Settle Up` transactions recalculated accurately.
   * **Final outcome:** Smooth end-to-end edit/update workflow with instant recalculation and clean cancellation support.

    2. **Implementing Authentication & Strong Password Validation**
   * **How Code0 helped:** Assisted in structuring the `User.js` Mongoose schema, writing the `POST /api/auth/register` and `POST /api/auth/login` endpoints in `authRoutes.js` using `bcryptjs` and JWT, and building the live 5-rule password checklist in `AuthPage.jsx`.
   * **What I independently verified:** Tested both weak passwords (missing uppercase, number, or special character) and strong passwords directly through the Sign Up UI and API responses to confirm the Sign Up button stays disabled on the frontend and the backend regex rejects invalid requests with a `400` status.
   * **Final outcome:** A complete, working JWT authentication flow with hashed password storage, `localStorage` persistence via an Axios interceptor, and real-time user feedback.

    3. **Debugging Runtime Crash (`balances.map is not a function`)**
   * **How Code0 helped:** Quickly traced the data-shape mismatch where the backend returned `balances` as a key-value object while the React frontend attempted to iterate over it using `.map()`.
   * **What I independently verified:** Added defensive normalization (`Array.isArray` check with `Object.entries` fallback) in `App.jsx`, then tested across multiple groups with empty and populated expense lists while checking the browser console for errors.
   * **Final outcome:** Resolved the white-screen crash and ensured member net balances render reliably across all group states.

    4. **Fixing Express Server Initialization & Middleware Order**
   * **How Code0 helped:** Diagnosed the `ReferenceError: Cannot access 'app' before initialization` and `app.use() requires a middleware function` startup crashes in `server.js` and `errorMiddleware.js`.
   * **What I independently verified:** Reordered `const app = express()` before middleware and route registrations, ensured named exports (`{ notFoundHandler, errorHandler }`) matched the imports, and verified clean startup and `404`/error JSON responses under `nodemon`.
   * **Final outcome:** Stable backend startup with centralized error handling wired properly after all API routes.

    5. **UI/UX Refactoring to a Teal & Warm Ivory Theme**
   * **How Code0 helped:** Helped refactor `App.jsx` from a dark header theme into a clean, eye-friendly **Teal & Warm Ivory** dashboard with tabbed navigation (`Overview & Add`, `Settle Up`, `Expenses`), member initial avatars, and clear `Transaction(s)` labeling.
   * **What I independently verified:** Checked text contrast across cards and buttons, tested switching between tabs and groups, verified `₹` currency formatting, and confirmed there were no console warnings or layout breaks.
   * **Final outcome:** A responsive, readable fintech-style interface that makes tracking and settling group expenses straightforward.

9. Known Limitations
    Group and expense routes currently operate on shared group records without strict per-user ownership filtering in the backend middleware.
    Expenses are currently split equally among the selected members (custom percentage or exact-amount splits are not yet implemented).
    No automated unit/integration test suite (Jest/Supertest) is configured yet; workflows were verified through manual end-to-end testing.