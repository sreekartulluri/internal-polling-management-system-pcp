# Internal Polling Management System

A full-stack web application that allows users to participate in polls while administrators manage poll creation and results. Built with the MERN stack (MongoDB, Express.js, React, Node.js).

## 🚀 Tech Stack

### Backend
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB (Mongoose ODM)
- **Authentication:** JWT (JSON Web Tokens)
- **Validation:** express-validator
- **Password Hashing:** bcryptjs

### Frontend
- **Library:** React 18
- **Build Tool:** Vite
- **Routing:** React Router DOM v6
- **HTTP Client:** Axios
- **Notifications:** React Toastify

---

## 👥 User Roles & Permissions

### USER
| Permission | Description |
|---|---|
| Register & Login | Create account and authenticate |
| View Active Polls | See all currently active polls |
| Cast Vote | Vote once per poll (enforced) |
| View Voting Status | See personal voting history |

### ADMIN
| Permission | Description |
|---|---|
| Login | Authenticate with admin credentials |
| Create Polls | Create new polls with multiple options |
| Manage Polls | Activate/Deactivate/Delete polls |
| View Results | See detailed poll results with percentages |

---

## 🔐 Authentication & Authorization

- JWT-based authentication for all protected routes
- Role-based access control (RBAC) on both backend APIs and frontend views
- Token stored in localStorage and sent via `Authorization: Bearer <token>` header
- Automatic redirect on token expiry

---

## ⚠️ Business Rule (Critical)

**A user is allowed to vote only once per poll.**

This is enforced at multiple levels:
1. **Database Level:** Compound unique index on `(poll, user)` in the Vote collection
2. **Application Level:** Pre-vote check in the API before creating a vote record
3. **Frontend Level:** UI disables voting controls after a vote is cast

---

## 📡 API Endpoints

### Authentication
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Login and get JWT token |
| GET | `/api/auth/me` | Private | Get current user profile |

### Polls
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/polls` | Admin | Create a new poll |
| GET | `/api/polls` | Private | Get polls (active for users, all for admin) |
| GET | `/api/polls/:id` | Private | Get single poll by ID |
| PUT | `/api/polls/:id/toggle` | Admin | Toggle poll active/inactive |
| DELETE | `/api/polls/:id` | Admin | Delete poll and associated votes |
| GET | `/api/polls/:id/results` | Admin | Get detailed poll results |

### Votes
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/votes/:pollId` | User | Cast a vote in a poll |
| GET | `/api/votes/my-votes` | Private | Get current user's vote history |
| GET | `/api/votes/check/:pollId` | Private | Check if user voted in a poll |

---

## 🗄️ Database Schema

### User Collection
```
{
  name:      String (required),
  email:     String (required, unique),
  password:  String (required, hashed, min 6 chars),
  role:      String (enum: ['user', 'admin'], default: 'user'),
  timestamps: true
}
```

### Poll Collection
```
{
  question:   String (required),
  options:    [{
    text:  String (required),
    votes: Number (default: 0)
  }],
  createdBy:  ObjectId (ref: User, required),
  isActive:   Boolean (default: true),
  timestamps: true
}
```

### Vote Collection
```
{
  poll:           ObjectId (ref: Poll, required),
  user:           ObjectId (ref: User, required),
  selectedOption: ObjectId (required),
  timestamps:     true
}
// Compound unique index: { poll: 1, user: 1 }
```

---

## 🛠️ Setup & Installation

### Prerequisites
- Node.js (v18+)
- MongoDB Atlas account or local MongoDB

### 1. Clone the Repository
```bash
git clone <repository-url>
cd pcp
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` directory:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/polling_system?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret_key
NODE_ENV=development
```

Start the backend server:
```bash
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

The frontend will run on `http://localhost:3000` and proxy API requests to `http://localhost:5000`.

---

## 🌐 Live Deployment Links

- **Frontend:** [Add deployment URL here]
- **Backend API:** [Add deployment URL here]

---

## 📁 Project Structure

```
pcp/
├── backend/
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── middleware/
│   │   └── auth.js            # JWT & role-based middleware
│   ├── models/
│   │   ├── User.js            # User schema
│   │   ├── Poll.js            # Poll schema
│   │   └── Vote.js            # Vote schema (unique index)
│   ├── routes/
│   │   ├── auth.js            # Auth routes (register/login)
│   │   ├── polls.js           # Poll CRUD routes
│   │   └── votes.js           # Voting routes
│   ├── .env                   # Environment variables
│   ├── server.js              # Express app entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── Navbar.jsx     # Navigation bar
│   │   ├── context/
│   │   │   └── AuthContext.jsx # Auth state management
│   │   ├── pages/
│   │   │   ├── Login.jsx      # Login page
│   │   │   ├── Register.jsx   # Registration page
│   │   │   ├── UserDashboard.jsx  # User voting interface
│   │   │   └── AdminDashboard.jsx # Admin management panel
│   │   ├── services/
│   │   │   └── api.js         # Axios API service
│   │   ├── App.jsx            # Main app with routing
│   │   ├── main.jsx           # React entry point
│   │   └── index.css          # Global styles
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

## ✅ Evaluation Criteria Covered

- ✅ JWT-based authentication
- ✅ Role-based access control (Admin/User)
- ✅ All data persisted in MongoDB database
- ✅ No hardcoded or in-memory storage
- ✅ One vote per user per poll (enforced at DB + API + UI levels)
- ✅ Environment variables for sensitive configuration
- ✅ Protected backend APIs
- ✅ Role-based frontend views
- ✅ Poll creation with multiple options (Admin)
- ✅ Dynamic poll results calculation
- ✅ User voting status tracking
