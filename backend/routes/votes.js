const express = require('express');
const router = express.Router();
const Vote = require('../models/Vote');
const Poll = require('../models/Poll');
const { protect, userOnly } = require('../middleware/auth');

// @route   POST /api/votes/:pollId
// @desc    Cast a vote in a poll (User only, one vote per poll)
// @access  Private/User
router.post('/:pollId', protect, userOnly, async (req, res) => {
  try {
    const { optionId } = req.body;
    const { pollId } = req.params;

    // Check if poll exists and is active
    const poll = await Poll.findById(pollId);
    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }
    if (!poll.isActive) {
      return res.status(400).json({ message: 'This poll is no longer active' });
    }

    // Check if the option exists in the poll
    const optionExists = poll.options.id(optionId);
    if (!optionExists) {
      return res.status(400).json({ message: 'Invalid option selected' });
    }

    // CRITICAL BUSINESS RULE: Check if user has already voted in this poll
    const existingVote = await Vote.findOne({ poll: pollId, user: req.user._id });
    if (existingVote) {
      return res.status(400).json({ message: 'You have already voted in this poll. Only one vote per poll is allowed.' });
    }

    // Create vote record in database
    const vote = await Vote.create({
      poll: pollId,
      user: req.user._id,
      selectedOption: optionId
    });

    // Increment the vote count on the selected option
    await Poll.findOneAndUpdate(
      { _id: pollId, 'options._id': optionId },
      { $inc: { 'options.$.votes': 1 } }
    );

    res.status(201).json({ message: 'Vote cast successfully', vote });
  } catch (error) {
    // Handle duplicate key error (additional safety net)
    if (error.code === 11000) {
      return res.status(400).json({ message: 'You have already voted in this poll. Only one vote per poll is allowed.' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/votes/my-votes
// @desc    Get all votes cast by the current user
// @access  Private/User
router.get('/my-votes', protect, async (req, res) => {
  try {
    const votes = await Vote.find({ user: req.user._id })
      .populate('poll', 'question options isActive')
      .sort({ createdAt: -1 });

    res.json(votes);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/votes/check/:pollId
// @desc    Check if user has voted in a specific poll
// @access  Private
router.get('/check/:pollId', protect, async (req, res) => {
  try {
    const vote = await Vote.findOne({ poll: req.params.pollId, user: req.user._id });
    res.json({ hasVoted: !!vote, vote });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
