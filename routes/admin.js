const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const User = require('../models/User');
const Notice = require('../models/Notice');

// Check if user is admin
const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ msg: 'Access denied. Admin only.' });
  }
  next();
};

// Get system statistics
router.get('/stats', auth, isAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalNotices = await Notice.countDocuments();
    const now = new Date();
    const activeNotices = await Notice.countDocuments({ expiryDate: { $gt: now } });
    const expiredNotices = totalNotices - activeNotices;
    const pendingFaculty = await User.countDocuments({ role: 'faculty', isVerified: false });

    res.json({
      totalUsers,
      totalNotices,
      activeNotices,
      expiredNotices,
      pendingFaculty
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Get all users
router.get('/users', auth, isAdmin, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ date: -1 });
    res.json(users);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Get pending faculty
router.get('/pending-faculty', auth, isAdmin, async (req, res) => {
  try {
    const pendingFaculty = await User.find({ role: 'faculty', isVerified: false })
      .select('-password')
      .sort({ date: -1 });
    res.json(pendingFaculty);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Verify faculty
router.put('/verify-faculty/:id', auth, isAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    if (user.role !== 'faculty') {
      return res.status(400).json({ msg: 'User is not a faculty member' });
    }

    user.isVerified = true;
    await user.save();

    res.json({ msg: 'Faculty verified successfully', user });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Reject/Delete faculty application
router.delete('/reject-faculty/:id', auth, isAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    await user.deleteOne();
    res.json({ msg: 'Faculty application rejected' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Update user role
router.put('/users/:id/role', auth, isAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    if (user._id.toString() === req.user.id) {
      return res.status(400).json({ msg: 'Cannot change your own role' });
    }

    user.role = req.body.role;
    if (req.body.role === 'faculty') {
      user.isVerified = false;
    }
    await user.save();

    res.json({ msg: 'User role updated successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Delete user
router.delete('/users/:id', auth, isAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    if (user._id.toString() === req.user.id) {
      return res.status(400).json({ msg: 'Cannot delete your own account' });
    }

    await user.deleteOne();
    res.json({ msg: 'User removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Backup database (simplified - returns all data as JSON)
router.get('/backup', auth, isAdmin, async (req, res) => {
  try {
    const users = await User.find().select('-password');
    const notices = await Notice.find().populate('postedBy', ['name', 'email']);
    
    const backup = {
      timestamp: new Date(),
      users,
      notices
    };

    res.json(backup);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
