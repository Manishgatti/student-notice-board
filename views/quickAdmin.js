const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
require('dotenv').config();

async function createAdmin() {
  await mongoose.connect(process.env.MONGODB_URI);
  
  const User = require('./models/User');
  
  await User.deleteOne({ email: 'admin@mrcet.ac.in' });
  
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash('admin123', salt);
  
  const admin = new User({
    name: 'System Admin',
    email: 'admin@mrcet.ac.in',
    password: hashedPassword,
    role: 'admin',
    isVerified: true,
    theme: 'light'
  });
  
  await admin.save();
  console.log('✅ ADMIN CREATED!');
  console.log('Email: admin@mrcet.ac.in');
  console.log('Password: admin123');
  process.exit(0);
}

createAdmin().catch(err => {
  console.error(err);
  process.exit(1);
});
