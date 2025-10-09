# MRCET Notice Board

## How to Setup

1. Clone this repo
2. Run: npm install
3. Create .env file with:
   MONGODB_URI=mongodb://localhost:27017/student-notice-board
   JWT_SECRET=your_secret_key
   PORT=5000
4. Run: npm run dev
5. Open: http://localhost:5000

## Create Admin
1. Register with @mrcet.ac.in email
2. Open MongoDB Compass
3. Change your role to "admin" in users collection

## Features
- Email restriction (@mrcet.ac.in only)
- Faculty verification
- Priority notices
- Dark mode
- PDF export
- Admin panel
