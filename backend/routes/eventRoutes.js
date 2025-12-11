// routes/events.js
import express from 'express';
import {
  createEvent,
  getEvents,
  updateEvent,
  deleteEvent,
  uploadImage,
  deleteImage,
  uploadFile,
  deleteFile,
  getMedia,
} from '../controllers/eventController.js';
import { verifyToken } from '../controllers/sessionController.js';
import multer from 'multer';

const router = express.Router();

const upload = multer({ dest: 'uploads/tmp' });

router.get('/', getEvents);
router.post('/', verifyToken, createEvent);
router.put('/:id', verifyToken, updateEvent);
router.delete('/:id', verifyToken, deleteEvent);

router.post('/:eventId/images', verifyToken, upload.single('image'), uploadImage);
router.delete('/:eventId/images', verifyToken, deleteImage);

router.post('/:eventId/files', verifyToken, upload.single('file'), uploadFile);
router.delete('/:eventId/files', verifyToken, deleteFile);

router.get('/:eventId/media', getMedia);

export default router;
