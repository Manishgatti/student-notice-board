const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const Notice = require('../models/Notice');

// Create notice
router.post('/', auth, async (req, res) => {
  const { title, content, category, durationDays, priority, link, scheduledDate } = req.body;

  try {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + parseInt(durationDays || 7));

    const isPublished = scheduledDate ? false : true;

    const newNotice = new Notice({
      title,
      content,
      category,
      priority: priority || 'normal',
      link: link || null,
      postedBy: req.user.id,
      expiryDate,
      scheduledDate: scheduledDate || null,
      isPublished
    });

    const notice = await newNotice.save();
    await notice.populate('postedBy', ['name', 'email']);
    
    res.json(notice);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Get all notices (only published or scheduled ones that are due)
router.get('/', async (req, res) => {
  try {
    const now = new Date();
    const notices = await Notice.find({
      $or: [
        { isPublished: true },
        { scheduledDate: { $lte: now } }
      ]
    })
      .populate('postedBy', ['name', 'email'])
      .sort({ priority: -1, datePosted: -1 });
    
    res.json(notices);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Get single notice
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

// Update notice (faculty can edit their own)
router.put('/:id', auth, async (req, res) => {
  const { title, content, category, priority, link, durationDays } = req.body;

  try {
    let notice = await Notice.findById(req.params.id);
    
    if (!notice) {
      return res.status(404).json({ msg: 'Notice not found' });
    }

    // Check ownership
    if (notice.postedBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    // Update fields
    if (title) notice.title = title;
    if (content) notice.content = content;
    if (category) notice.category = category;
    if (priority) notice.priority = priority;
    if (link !== undefined) notice.link = link;
    
    if (durationDays) {
      const newExpiry = new Date();
      newExpiry.setDate(newExpiry.getDate() + parseInt(durationDays));
      notice.expiryDate = newExpiry;
    }

    await notice.save();
    await notice.populate('postedBy', ['name', 'email']);
    
    res.json(notice);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Increment view count
router.post('/:id/view', auth, async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id);
    
    if (!notice) {
      return res.status(404).json({ msg: 'Notice not found' });
    }

    // Check if user already viewed
    if (!notice.viewedBy.includes(req.user.id)) {
      notice.views += 1;
      notice.viewedBy.push(req.user.id);
      await notice.save();
    }

    res.json({ views: notice.views });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Delete notice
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
