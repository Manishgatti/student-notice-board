const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/authMiddleware');

// Register
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;

  try {
    if (!name || !email || !password) {
      return res.status(400).json({ msg: 'Please enter all fields' });
    }

    // Check email domain
    if (!email.endsWith('@mrcet.ac.in')) {
      return res.status(400).json({ msg: 'Only @mrcet.ac.in email addresses are allowed' });
    }

    if (password.length < 6) {
      return res.status(400).json({ msg: 'Password must be at least 6 characters' });
    }

    // Cannot register as admin
    if (role === 'admin') {
      return res.status(400).json({ msg: 'Cannot register as admin. Contact system administrator.' });
    }

    let user = await User.findOne({ email: email.toLowerCase().trim() });
    if (user) {
      return res.status(400).json({ msg: 'User already exists with this email' });
    }

    // Faculty needs verification
    const isVerified = role === 'faculty' ? false : true;

    user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: role || 'student',
      isVerified: isVerified
    });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    await user.save();

    if (role === 'faculty') {
      return res.json({ 
        msg: 'Faculty registration successful. Please wait for admin verification.',
        needsVerification: true,
        userId: user.id
      });
    }

    const payload = {
      user: {
        id: user.id,
        role: user.role
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '24h' },
      (err, token) => {
        if (err) throw err;
        res.json({ token });
      }
    );
  } catch (err) {
    console.error('Registration error:', err.message);
    res.status(500).json({ msg: 'Server error during registration' });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      return res.status(400).json({ msg: 'Please enter all fields' });
    }

    if (!email.endsWith('@mrcet.ac.in')) {
      return res.status(400).json({ msg: 'Only @mrcet.ac.in email addresses are allowed' });
    }

    let user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(400).json({ msg: 'Invalid email or password' });
    }

    // Check faculty verification
    if (user.role === 'faculty' && !user.isVerified) {
      return res.status(403).json({ 
        msg: 'Faculty account not verified. Please contact admin.',
        needsVerification: true
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid email or password' });
    }

    const payload = {
      user: {
        id: user.id,
        role: user.role
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '24h' },
      (err, token) => {
        if (err) throw err;
        res.json({ token });
      }
    );
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ msg: 'Server error during login' });
  }
});

// Get user theme preference
router.get('/theme', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('theme');
    res.json({ theme: user.theme });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// Update user theme
router.put('/theme', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.theme = req.body.theme;
    await user.save();
    res.json({ theme: user.theme });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
