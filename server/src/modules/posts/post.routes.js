import express from 'express';
import {
  createPost,
  getPosts,
  toggleUpvote,
  addComment,
  editPost,
  deletePost,
  toggleCommentUpvote,
  deleteComment,
} from './post.controller.js';
import { protect } from '../../middleware/auth.middleware.js';

const router = express.Router();

router.route('/')
  .post(protect, createPost)
  .get(protect, getPosts);

router.put('/:id/upvote', protect, toggleUpvote);
router.post('/:id/comments', protect, addComment);

router.put('/:id', protect, editPost);
router.delete('/:id', protect, deletePost);

router.put('/:postId/comments/:commentId/upvote', protect, toggleCommentUpvote);
router.delete('/:postId/comments/:commentId', protect, deleteComment);

export default router;
