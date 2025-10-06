const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const Notice = require('../models/Notice');

// @route   POST /api/notices
// @desc    Create a new notice
router.post('/', auth, async (req, res) => {
  const { title, content, category, durationDays } = req.body;

  try {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + parseInt(durationDays || 7));

    const newNotice = new Notice({
      title,
      content,
      category,
      postedBy: req.user.id,
      expiryDate
    });

    const notice = await newNotice.save();
    await notice.populate('postedBy', ['name', 'email']);
    
    res.json(notice);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/notices
// @desc    Get all notices
router.get('/', async (req, res) => {
  try {
    const notices = await Notice.find()
      .populate('postedBy', ['name', 'email'])
      .sort({ datePosted: -1 });
    res.json(notices);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/notices/:id
// @desc    Get single notice by ID
router.get('/:id', async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id)
      .populate('postedBy', ['name', 'email']);
    
    if (!notice) {
      return res.status(404).json({ msg: 'Notice not found' });
    }
    
    res.json(notice);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   DELETE /api/notices/:id
// @desc    Delete a notice
router.delete('/:id', auth, async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id);
    
    if (!notice) {
      return res.status(404).json({ msg: 'Notice not found' });
    }

    if (notice.postedBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ msg: 'User not authorized' });
    }

    await notice.deleteOne();
    res.json({ msg: 'Notice removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
