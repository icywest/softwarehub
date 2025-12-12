import express from 'express';
import {
  updateUserName,
  updateNotificationPreference,
  getNotificationPreference,
  healthCheck,
} from '../controllers/userController.js';
import { verifyToken } from '../controllers/sessionController.js';

const router = express.Router();
router.get('/health', healthCheck);

router.put('/name', verifyToken, updateUserName);
router.put('/notifications', verifyToken, updateNotificationPreference);
router.get('/notifications', verifyToken, getNotificationPreference);

export default router;
