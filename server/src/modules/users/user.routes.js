import express from 'express';
import { getUserProfile, toggleFollow, updateMe } from './user.controller.js';
import { protect } from '../../middleware/auth.middleware.js';

const router = express.Router();

router.get('/:username', protect, getUserProfile);
router.put('/:id/follow', protect, toggleFollow);
router.put('/me', protect, updateMe);

export default router;
