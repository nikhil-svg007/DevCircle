import asyncHandler from 'express-async-handler';
import User from './user.model.js';
import Post from '../posts/post.model.js';

// @desc    Get user profile by username
// @route   GET /api/users/:username
// @access  Private
export const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findOne({ username: req.params.username }).select('-password');

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  const posts = await Post.find({ user: user._id })
    .sort({ createdAt: -1 })
    .populate('user', 'username avatar');

  res.status(200).json({ user, posts });
});

// @desc    Follow / Unfollow a user
// @route   PUT /api/users/:id/follow
// @access  Private
export const toggleFollow = asyncHandler(async (req, res) => {
  if (req.user._id.toString() === req.params.id) {
    res.status(400);
    throw new Error('You cannot follow yourself');
  }

  const userToFollow = await User.findById(req.params.id);
  const currentUser = await User.findById(req.user._id);

  if (!userToFollow || !currentUser) {
    res.status(404);
    throw new Error('User not found');
  }

  const isFollowing = currentUser.following.some(
    (id) => String(id) === String(userToFollow._id)
  );
  const shouldNotify = !isFollowing;

  if (isFollowing) {
    // Unfollow
    currentUser.following = currentUser.following.filter(id => id.toString() !== userToFollow._id.toString());
    userToFollow.followers = userToFollow.followers.filter(id => id.toString() !== currentUser._id.toString());
  } else {
    // Follow
    currentUser.following.push(userToFollow._id);
    userToFollow.followers.push(currentUser._id);
  }

  await currentUser.save();
  await userToFollow.save();

  if (shouldNotify) {
    const io = req.app.get('io');
    if (io) {
      io.emit('receive_notification', {
        receiverId: String(userToFollow._id),
        message: `${currentUser.username} started following you!`,
      });
    }
  }

  res.status(200).json({ followers: userToFollow.followers, following: currentUser.following });
});

// @desc    Update current user's profile
// @route   PUT /api/users/me
// @access  Private
export const updateMe = asyncHandler(async (req, res) => {
  const { bio, skills, githubUrl, avatar } = req.body;

  const user = await User.findById(req.user._id).select('-password');
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  if (bio !== undefined) user.bio = bio;

  if (skills !== undefined) {
    // Accept either: array of strings OR comma-separated string.
    if (Array.isArray(skills)) {
      user.skills = skills.map((s) => String(s).trim()).filter(Boolean);
    } else {
      user.skills = String(skills)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  if (githubUrl !== undefined) user.githubUrl = githubUrl;
  if (avatar !== undefined) user.avatar = avatar;

  await user.save();

  res.status(200).json(user);
});
