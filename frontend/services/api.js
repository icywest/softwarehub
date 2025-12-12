// services/api.js
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { scheduleLocalNotification } from './notifications';
import { Platform } from 'react-native';

const PC_WIFI_IP = '172.20.10.7';
const PORT = 5000;

// Helper so it works in emulator & simulator too
const getBaseURL = () => {
  // Android emulator: use 10.0.2.2 to reach host
  if (__DEV__ && Platform.OS === 'android' && !PC_WIFI_IP) {
    return `http://10.0.2.2:${PORT}/api`;
  }

  // iOS simulator: localhost works
  if (__DEV__ && Platform.OS === 'ios' && !PC_WIFI_IP) {
    return `http://localhost:${PORT}/api`;
  }

  // Physical device (Expo on phone) OR you explicitly set PC_WIFI_IP
  return `http://${PC_WIFI_IP}:${PORT}/api`;
};

const api = axios.create({
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// ✅ Helpers: prevent calling backend with local-only SQLite ids
const isMongoObjectId = (id) =>
  typeof id === 'string' && /^[a-fA-F0-9]{24}$/.test(id);

const canCallEventBackend = (eventId) => isMongoObjectId(eventId);

// Attach token to every request
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem(TOKEN_KEY);

  console.log('🪪 Token exists?', !!token, '→', config.url);

  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ---- Health check ----
export const checkBackendStatus = async () => {
  try {
    const response = await api.get('/users/health');
    return response.status === 200;
  } catch (error) {
    console.log('Backend is not running or not reachable:', error.message);
    return false;
  }
};

// ---- Events ----
export const createEvent = async (eventData) => {
  try {
    console.log('Sending eventData to backend:', eventData);
    const response = await api.post('/events', eventData);
    return response.data;
  } catch (error) {
    console.log('Error creating event (raw):', error);
    console.log('error.message:', error.message);
    console.log('error.code:', error.code);
    console.log('error.response.status:', error.response && error.response.status);
    console.log('error.response.data:', error.response && error.response.data);
    throw error;
  }
};

export const deleteEventById = async (eventId) => {
  try {
    // if local-only event, backend delete isn't possible
    if (!canCallEventBackend(eventId)) {
      console.log(`ℹ️ deleteEventById skipped (local-only event): ${eventId}`);
      return { localOnly: true };
    }

    const response = await api.delete(`/events/${eventId}`);
    await scheduleLocalNotification(
      'Event deleted!',
      'The event has been sucessfully deleted!',
    );
    return response.data;
  } catch (error) {
    console.error('Error deleting event:', error);
    throw error;
  }
};

// ---- Participants ----
export const getParticipants = async (eventId) => {
  try {
    // ✅ Prevent 404 spam for local-only events
    if (!canCallEventBackend(eventId)) {
      console.log(`ℹ️ getParticipants skipped (local-only event): ${eventId}`);
      return [];
    }

    const response = await api.get(`/events/${eventId}/participants`);
    return response.data;
  } catch (error) {
    if (error?.response?.status === 404) {
      console.log(`⚠️ getParticipants 404 for event ${eventId} (returning [])`);
      return [];
    }
    console.error('Error fetching participants:', error?.message || error);
    throw error;
  }
};

export const addParticipantsByEmail = async (eventId, emails) => {
  try {
    const emailList = Array.isArray(emails) ? emails : [emails];

    // ✅ Skip backend for local-only events
    if (!canCallEventBackend(eventId)) {
      console.log(`ℹ️ addParticipants skipped (local-only event): ${eventId}`);
      return { participants: emailList, localOnly: true };
    }

    const response = await api.post(`/events/${eventId}/participants`, {
      emails: emailList,
    });

    await scheduleLocalNotification(
      'Participant added',
      'A new participant has been added to your event!',
    );

    return response.data;
  } catch (error) {
    if (error?.response?.status === 404) {
      console.log(`⚠️ addParticipants 404 for event ${eventId} (localOnly fallback)`);
      return { participants: Array.isArray(emails) ? emails : [emails], localOnly: true };
    }
    console.log('Error adding participants:', error?.message || error);
    throw error;
  }
};

export const removeParticipantByEmail = async (eventId, participantEmail) => {
  try {
    // ✅ Skip backend for local-only events
    if (!canCallEventBackend(eventId)) {
      console.log(`ℹ️ removeParticipant skipped (local-only event): ${eventId}`);
      return { removed: participantEmail, localOnly: true };
    }

    const response = await api.delete(`/events/${eventId}/participants`, {
      data: { participantEmail },
    });

    return response.data;
  } catch (error) {
    if (error?.response?.status === 404) {
      console.log(`⚠️ removeParticipant 404 for event ${eventId} (localOnly fallback)`);
      return { removed: participantEmail, localOnly: true };
    }
    console.error('Error removing participant:', error?.message || error);
    throw error;
  }
};

// ---- Media (images + files) ----
export const uploadEventImage = async (eventId, imageUri) => {
  try {
    // ✅ Skip backend for local-only events
    if (!canCallEventBackend(eventId)) {
      console.log(`ℹ️ uploadEventImage skipped (local-only event): ${eventId}`);
      return { localOnly: true };
    }

    const formData = new FormData();
    formData.append('image', {
      uri: imageUri,
      name: `image-${Date.now()}.jpg`,
      type: 'image/jpeg',
    });

    const response = await api.post(`/events/${eventId}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: (data) => data, // ✅ keep FormData intact
    });

    return response.data;
  } catch (error) {
    console.error('Error uploading image:', error?.response?.data || error?.message || error);
    throw error;
  }
};

export const getEventMedia = async (eventId) => {
  try {
    // ✅ Skip backend for local-only events
    if (!canCallEventBackend(eventId)) {
      console.log(`ℹ️ getEventMedia skipped (local-only event): ${eventId}`);
      return { images: [], files: [] };
    }

    const response = await api.get(`/events/${eventId}/media`);
    return response.data;
  } catch (error) {
    if (error?.response?.status === 404) {
      console.log(`⚠️ getEventMedia 404 for event ${eventId} (returning empty)`);
      return { images: [], files: [] };
    }
    console.error('Error fetching media:', error?.message || error);
    throw error;
  }
};

export const uploadEventFile = async (eventId, fileUri, fileType) => {
  try {
    // ✅ Skip backend for local-only events
    if (!canCallEventBackend(eventId)) {
      console.log(`ℹ️ uploadEventFile skipped (local-only event): ${eventId}`);
      return { localOnly: true };
    }

    const formData = new FormData();
    formData.append('file', {
      uri: fileUri,
      name: fileUri.split('/').pop() || `file-${Date.now()}`,
      type: fileType || 'application/octet-stream',
    });

    const response = await api.post(`/events/${eventId}/files`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: (data) => data,
    });

    return response.data;
  } catch (error) {
    console.error('Error uploading file:', error?.response?.data || error?.message || error);
    throw error;
  }
};

export const deleteEventImage = async (eventId, imagePath) => {
  try {
    if (!canCallEventBackend(eventId)) {
      console.log(`ℹ️ deleteEventImage skipped (local-only event): ${eventId}`);
      return { localOnly: true };
    }

    const response = await api.delete(`/events/${eventId}/images`, {
      data: { imagePath },
    });
    return response.data;
  } catch (error) {
    console.error('Error deleting image:', error?.message || error);
    throw error;
  }
};

export const deleteEventFile = async (eventId, filePath) => {
  try {
    if (!canCallEventBackend(eventId)) {
      console.log(`ℹ️ deleteEventFile skipped (local-only event): ${eventId}`);
      return { localOnly: true };
    }

    const response = await api.delete(`/events/${eventId}/files`, {
      data: { filePath },
    });
    return response.data;
  } catch (error) {
    console.error('Error deleting file:', error?.message || error);
    throw error;
  }
};

// ---- Chat messages ----
export const fetchEventMessages = async (eventId) => {
  try {
    const response = await api.get(`/messages/${eventId}/messages`);
    return response.data;
  } catch (error) {
    if (error?.response?.status === 401) {
      console.log('⚠️ Messages blocked (401). User not authenticated.');
      return [];
    }
    throw error;
  }
};


export const getEventMessages = async (eventId) => {
  const res = await api.get(`/messages/${eventId}/messages`);
  return res.data;
};

// ---- Direct Messages ----
export const getOrCreateConversation = async (otherUserId) => {
  const res = await api.post('/dm/conversation', { otherUserId });
  return res.data;
};

export const listMyConversations = async () => {
  const res = await api.get('/dm/conversation');
  return res.data;
};

export const fetchDMMessages = async (conversationId) => {
  const res = await api.get(`/dm/conversation/${conversationId}/messages`);
  return res.data;
};

export const sendDMMessage = async (conversationId, text) => {
  const res = await api.post('/dm/message', { conversationId, text });
  return res.data;
};

// ---- Notifications ----
export const updateNotificationPreference = async (notificationsEnabled) => {
  const response = await api.put('/users/notifications', { notificationsEnabled })
  return response.data.notificationsEnabled;
};

export const getNotificationPreference = async () => {
  const response = await api.get('/users/notifications');
  return response.data.notificationsEnabled;
};

export default api;
