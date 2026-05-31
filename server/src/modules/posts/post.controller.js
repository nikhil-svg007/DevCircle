import asyncHandler from 'express-async-handler';
import Post from './post.model.js';

// @desc    Create a post
// @route   POST /api/posts
// @access  Private
export const createPost = asyncHandler(async (req, res) => {
  const { text, image, tags } = req.body;

  if (!text) {
    res.status(400);
    throw new Error('Text is required');
  }

  const post = await Post.create({
    user: req.user._id,
    text,
    image,
    tags,
  });

  const populatedPost = await Post.findById(post._id).populate('user', 'username avatar');
  res.status(201).json(populatedPost);
});

// @desc    Get feed (all posts)
// @route   GET /api/posts
// @access  Private
export const getPosts = asyncHandler(async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Math.min(Number(req.query.limit || 10), 50);
  const q = (req.query.q || '').trim();
  const tag = (req.query.tag || '').trim();

  const filter = {};
  if (q) {
    filter.text = { $regex: q, $options: 'i' };
  }
  if (tag) {
    filter.tags = tag;
  }

  const total = await Post.countDocuments(filter);
  const posts = await Post.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('user', 'username avatar')
    .populate('comments.user', 'username avatar');

  res.status(200).json({
    posts,
    page,
    limit,
    total,
    hasMore: page * limit < total,
  });
});

// @desc    Upvote/Downvote a post
// @route   PUT /api/posts/:id/upvote
// @access  Private
export const toggleUpvote = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    res.status(404);
    throw new Error('Post not found');
  }

  const isUpvoted = post.upvotes.some(
    (id) => String(id) === String(req.user._id)
  );

  if (isUpvoted) {
    post.upvotes = post.upvotes.filter((id) => String(id) !== String(req.user._id));
  } else {
    post.upvotes.push(req.user._id);
  }

  await post.save();
  res.status(200).json(post.upvotes);
});

// @desc    Add comment to a post
// @route   POST /api/posts/:id/comments
// @access  Private
export const addComment = asyncHandler(async (req, res) => {
  const { text } = req.body;
  
  if (!text) {
    res.status(400);
    throw new Error('Comment text is required');
  }

  const post = await Post.findById(req.params.id);

  if (!post) {
    res.status(404);
    throw new Error('Post not found');
  }

  const comment = {
    user: req.user._id,
    text,
  };

  post.comments.push(comment);
  await post.save();
  
  const updatedPost = await Post.findById(req.params.id)
    .populate('comments.user', 'username avatar');
    
  res.status(201).json(updatedPost.comments);
});

// @desc    Edit a post (owner only)
// @route   PUT /api/posts/:id
// @access  Private
export const editPost = asyncHandler(async (req, res) => {
  const { text, image, tags } = req.body;

  if (text !== undefined && !String(text).trim()) {
    res.status(400);
    throw new Error('Text cannot be empty');
  }

  const post = await Post.findById(req.params.id);
  if (!post) {
    res.status(404);
    throw new Error('Post not found');
  }

  if (post.user.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('You can only edit your own posts');
  }

  if (text !== undefined) post.text = text;
  if (image !== undefined) post.image = image;
  if (tags !== undefined) post.tags = tags;

  await post.save();

  const updatedPost = await Post.findById(post._id)
    .populate('user', 'username avatar')
    .populate('comments.user', 'username avatar');

  res.status(200).json(updatedPost);
});

// @desc    Delete a post (owner only)
// @route   DELETE /api/posts/:id
// @access  Private
export const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) {
    res.status(404);
    throw new Error('Post not found');
  }

  if (post.user.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('You can only delete your own posts');
  }

  await Post.deleteOne({ _id: post._id });
  res.status(200).json({ success: true });
});

// @desc    Upvote/Downvote a comment
// @route   PUT /api/posts/:postId/comments/:commentId/upvote
// @access  Private
export const toggleCommentUpvote = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.postId);
  if (!post) {
    res.status(404);
    throw new Error('Post not found');
  }

  const comment = post.comments.id(req.params.commentId);
  if (!comment) {
    res.status(404);
    throw new Error('Comment not found');
  }

  const isUpvoted = comment.upvotes.some((id) => id.toString() === req.user._id.toString());
  if (isUpvoted) {
    comment.upvotes = comment.upvotes.filter((id) => id.toString() !== req.user._id.toString());
  } else {
    comment.upvotes.push(req.user._id);
  }

  await post.save();

  const updatedPost = await Post.findById(req.params.postId).populate('comments.user', 'username avatar');
  res.status(200).json(updatedPost.comments);
});

// @desc    Delete a comment (comment owner or post owner)
// @route   DELETE /api/posts/:postId/comments/:commentId
// @access  Private
export const deleteComment = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.postId);
  if (!post) {
    res.status(404);
    throw new Error('Post not found');
  }

  const comment = post.comments.id(req.params.commentId);
  if (!comment) {
    res.status(404);
    throw new Error('Comment not found');
  }

  const isPostOwner = post.user.toString() === req.user._id.toString();
  const isCommentOwner = comment.user.toString() === req.user._id.toString();
  if (!isPostOwner && !isCommentOwner) {
    res.status(403);
    throw new Error('You can only delete your own comments');
  }

  comment.remove();
  await post.save();

  const updatedPost = await Post.findById(req.params.postId).populate('comments.user', 'username avatar');
  res.status(200).json(updatedPost.comments);
});
