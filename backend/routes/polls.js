const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Poll = require('../models/Poll');
const Vote = require('../models/Vote');
const { protect, adminOnly } = require('../middleware/auth');

// @route   POST /api/polls
// @desc    Create a new poll (Admin only)
// @access  Private/Admin
router.post('/', protect, adminOnly, [
  body('question').trim().notEmpty().withMessage('Poll question is required'),
  body('options').isArray({ min: 2 }).withMessage('At least 2 options are required'),
  body('options.*.text').trim().notEmpty().withMessage('Option text is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { question, options } = req.body;

    const poll = await Poll.create({
      question,
      options: options.map(opt => ({ text: opt.text, votes: 0 })),
      createdBy: req.user._id,
      isActive: true
    });

    res.status(201).json(poll);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/polls
// @desc    Get all active polls (for users) or all polls (for admin)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    let polls;
    if (req.user.role === 'admin') {
      // Admin sees all polls
      polls = await Poll.find().populate('createdBy', 'name email').sort({ createdAt: -1 });
    } else {
      // Users see only active polls
      polls = await Poll.find({ isActive: true }).sort({ createdAt: -1 });
    }
    res.json(polls);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/polls/:id
// @desc    Get single poll by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.id).populate('createdBy', 'name email');
    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }
    res.json(poll);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/polls/:id/toggle
// @desc    Toggle poll active/inactive (Admin only)
// @access  Private/Admin
router.put('/:id/toggle', protect, adminOnly, async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.id);
    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }

    poll.isActive = !poll.isActive;
    await poll.save();

    res.json(poll);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/polls/:id
// @desc    Delete a poll (Admin only)
// @access  Private/Admin
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.id);
    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }

    // Delete all votes associated with this poll
    await Vote.deleteMany({ poll: req.params.id });
    
    // Delete the poll
    await Poll.findByIdAndDelete(req.params.id);

    res.json({ message: 'Poll deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/polls/:id/results
// @desc    Get poll results (Admin only)
// @access  Private/Admin
router.get('/:id/results', protect, adminOnly, async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.id);
    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }

    const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes, 0);

    const results = {
      _id: poll._id,
      question: poll.question,
      isActive: poll.isActive,
      totalVotes,
      options: poll.options.map(opt => ({
        _id: opt._id,
        text: opt.text,
        votes: opt.votes,
        percentage: totalVotes > 0 ? ((opt.votes / totalVotes) * 100).toFixed(1) : 0
      })),
      createdAt: poll.createdAt
    };

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
