# Nancy Dashboard v9

## 🚀 Quick Start — Fix 404 Error

### Step 1 — Install dependencies
```bash
npm install
```

### Step 2 — Check .env.local
Make sure `.env.local` exists in the project root with:
```
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=any-secret-key-32-chars
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
SETUP_KEY=Nancy@Setup2024
```

### Step 3 — Delete build cache (FIXES 404)
```bash
rm -rf .next
```

### Step 4 — Start the app
```bash
npm run dev
```

### Step 5 — First time only: Create SuperAdmin
Open in browser: **http://localhost:3000/setup**
Fill in name, email, password and click **Create SuperAdmin Account**.

### Step 6 — Login
Open: **http://localhost:3000/login**

---

## 📋 Notes
- The app redirects `/` → `/login` automatically
- If you see 404, always delete `.next` folder and restart
- MongoDB must be running/accessible before starting
- After setup, login works for SuperAdmin, Admin, and User roles
# nancy-dashboard
