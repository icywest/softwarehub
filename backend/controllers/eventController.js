// controllers/eventController.js
import Event from '../models/Event.js';
import User from '../models/User.js';
import path from 'path';
import fs from 'fs';

// 🔹 Crear evento (Software Club + EB Members)
export const createEvent = async (req, res) => {
  console.log('🔵 createEvent HIT');
  console.log('🔐 req.user from token:', req.user);
  console.log('📦 req.body:', req.body);

  if (!req.user) {
    console.log('❌ No req.user in createEvent');
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // aquí dejamos que SOFTWARE_CLUB y EB_MEMBER creen eventos
  if (req.user.role !== 'SOFTWARE_CLUB' && req.user.role !== 'EB_MEMBER') {
    console.log('User is not allowed. Role =', req.user.role);
    return res.status(403).json({
      error: 'Forbidden: only Software Club and EB Members can create events',
    });
  }

  const {
    title,
    description,
    event_date,
    event_time,
    location,
    custom_location,
  } = req.body;

  if (!title || !event_date || !event_time || !location) {
    return res.status(400).json({
      error: 'title, event_date, event_time, and location are required',
    });
  }

  try {
    const event = new Event({
      title,
      description: description || '',
      event_date,
      event_time,
      location,
      custom_location: location === 'Other' ? custom_location || null : null,
      user: req.user.id, // dueño del evento (Software Club o EB)
      attendees: [],
      images: [],
      files: [],
    });

    await event.save();
    console.log('✅ Event saved:', event._id);

    return res.status(201).json(event);
  } catch (error) {
    console.error('🔥 Error creating event:', error);
    return res.status(500).json({ error: 'Server error' });
  }
};

// 🔹 Listar eventos
export const getEvents = async (req, res) => {
  try {
    console.log('getEvents HIT');
    const events = await Event.find()
      .populate('user', 'name email')
      .populate('attendees', 'name email');

    console.log(`getEvents returned ${events.length} events`);
    return res.status(200).json(events);
  } catch (error) {
    console.error('Error fetching events:', error.name, error.message);
    return res.status(500).json({ error: error.message });
  }
};

// 🔹 Actualizar evento (solo dueño)
export const updateEvent = async (req, res) => {
  const { id } = req.params;
  const {
    title,
    description,
    event_date,
    event_time,
    location,
    custom_location,
  } = req.body;

  try {
    const event = await Event.findById(id);

    if (!event || event.user.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Event not found or unauthorized' });
    }

    if (title) event.title = title;
    if (description) event.description = description;
    if (event_date) event.event_date = event_date;
    if (event_time) event.event_time = event_time;
    if (location) {
      event.location = location;
      event.custom_location =
        location === 'Other' ? custom_location || null : null;
    }

    await event.save();
    res.status(200).json({ message: 'Event updated successfully', event });
  } catch (error) {
    console.error('Error updating event:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// 🔹 Eliminar evento (solo dueño)
export const deleteEvent = async (req, res) => {
  const { id } = req.params;
  try {
    const event = await Event.findById(id);

    if (!event || event.user.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Event not found or unauthorized' });
    }

    await event.deleteOne();
    res.status(200).json({ message: 'Event deleted successfully' });
  } catch (error) {
    console.error('Error deleting event:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

//
// 🔸 A partir de aquí, si quieres mantener tu sistema de “participants” anterior,
// puedes dejar estas funciones tal cual pero OJO: tu schema ahora tiene "attendees".
// Lo ideal es migrar a un endpoint de "attendance" más adelante.
//

// 🔹 Subir imagen
export const uploadImage = async (req, res) => {
  try {
    const { eventId } = req.params;
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const imagePath = `/uploads/images/${req.file.filename}`;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    event.images.push(imagePath);
    await event.save();

    res.status(200).json({
      message: 'Image uploaded successfully',
      images: event.images,
    });
  } catch (error) {
    console.error('Error uploading image:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// 🔹 Eliminar imagen
export const deleteImage = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { imagePath } = req.body;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const imageIndex = event.images.indexOf(imagePath);
    if (imageIndex === -1) {
      return res.status(404).json({ error: 'Image not found in this event' });
    }

    event.images.splice(imageIndex, 1);
    await event.save();

    const fullImagePath = path.join(process.cwd(), imagePath);
    fs.unlink(fullImagePath, (err) => {
      if (err) console.error('Error deleting file:', err);
    });

    res.status(200).json({
      message: 'Image deleted successfully',
      images: event.images,
    });
  } catch (error) {
    console.error('Error deleting image:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// 🔹 Subir archivo
export const uploadFile = async (req, res) => {
  try {
    const { eventId } = req.params;
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = `/uploads/files/${req.file.filename}`;
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    event.files.push(filePath);
    await event.save();

    res.status(200).json({
      message: 'File uploaded successfully',
      files: event.files,
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// 🔹 Eliminar archivo
export const deleteFile = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { filePath } = req.body;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const fileIndex = event.files.indexOf(filePath);
    if (fileIndex === -1) {
      return res.status(404).json({ error: 'File not found in this event' });
    }

    event.files.splice(fileIndex, 1);
    await event.save();

    const fullFilePath = path.join(process.cwd(), filePath);
    fs.unlink(fullFilePath, (err) => {
      if (err) console.error('Error deleting file:', err);
    });

    res.status(200).json({
      message: 'File deleted successfully',
      files: event.files,
    });
  } catch (error) {
    console.error('Error deleting file:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// 🔹 Obtener media del evento
export const getMedia = async (req, res) => {
  try {
    const { eventId } = req.params;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const images = event.images.map((imagePath) => {
      return `${req.protocol}://${req.get('host')}${imagePath}`;
    });

    res.status(200).json({
      images,
      files: event.files,
    });
  } catch (error) {
    console.error('Error fetching media:', error);
    res.status(500).json({ error: 'Server error' });
  }
};
