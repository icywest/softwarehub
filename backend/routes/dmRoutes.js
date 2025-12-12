import express from 'express';
import { verifyToken } from '../controllers/sessionController.js';
import {
  getOrCreateDMConversation,
  listMyDMConversations,
  getOrCreateEventSupportConversation,
  listEventSupportInbox,
  getConversationMessages,
  sendConversationMessage,
} from '../controllers/dmController.js';

const router = express.Router();

// DM
router.post('/dm/conversation', verifyToken, getOrCreateDMConversation);
router.get('/dm/conversation', verifyToken, listMyDMConversations);

// Event Support (end user creates/gets thread)
router.post('/support/conversation', verifyToken, getOrCreateEventSupportConversation);

// Event Support inbox (club members)
router.get('/support/inbox', verifyToken, listEventSupportInbox);

// Messages (shared)
router.get('/conversation/:conversationId/messages', verifyToken, getConversationMessages);
router.post('/conversation/message', verifyToken, sendConversationMessage);

export default router;
