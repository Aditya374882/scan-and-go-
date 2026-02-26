---
description: How to run the Scan & Go project
---

# Running the Scan & Go Project

## Prerequisites
- Node.js installed
- MongoDB running locally (or connection string in `.env`)

## First Time Setup
// turbo
1. Install dependencies:
```
npm install
```

// turbo
2. Seed the database with sample data (admin user, products, coupons):
```
npm run seed
```

## Starting the Server
// turbo
3. Start the server:
```
npm start
```

4. Open browser and go to: `http://localhost:5000`

## Login Credentials

### Admin
- **Email:** admin@scanandgo.com
- **Password:** Admin@123

### Customer
- **Email:** aditya@example.com
- **Password:** password123

## Quick Start (Windows)
- **First time:** Double-click `setup.bat`
- **Every time after:** Double-click `start.bat`

## Troubleshooting
- If login fails with "Something went wrong": Make sure MongoDB is running and server is started
- If "EADDRINUSE" error: The server is already running on port 5000. Kill it first:
  ```
  # Find and kill process on port 5000
  netstat -ano | findstr :5000
  taskkill /PID <PID> /F
  ```
- To reset all data: Run `npm run seed` again
