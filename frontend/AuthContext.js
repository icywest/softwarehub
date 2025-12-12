// AuthContext.js
import React, { createContext, useState, useEffect } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, {
  checkBackendStatus,
  getNotificationPreference,
  updateNotificationPreference,
} from './services/api';
import { insertUser, findUserByEmail } from './database/db';
import {
  scheduleLocalNotification,
  requestNotificationPermission,
  cancelAllNotifications,
} from './services/notifications';

export const AuthContext = createContext();

const NOTIF_KEY = '@notificationsEnabled';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isBackendActive, setIsBackendActive] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  // 1) Check if backend is alive
  useEffect(() => {
    const verifyBackend = async () => {
      const status = await checkBackendStatus();
      setIsBackendActive(status);
    };
    verifyBackend();
  }, []);

  // 2) Load local notification preference first (for offline)
  useEffect(() => {
    const loadLocalNotifPref = async () => {
      try {
        const stored = await AsyncStorage.getItem(NOTIF_KEY);
        if (stored !== null) {
          setNotificationsEnabled(stored === 'true');
        }
      } catch (e) {
        console.log('Error loading local notification pref:', e?.message);
      }
    };
    loadLocalNotifPref();
  }, []);

  // 3) If user + backend, try to sync preference from backend (but handle 401)
  useEffect(() => {
    if (user && isBackendActive) {
      const fetchNotificationPreference = async () => {
        try {
          const preference = await getNotificationPreference();
          console.log('Notification preference fetched:', preference);
          setNotificationsEnabled(preference);
          await AsyncStorage.setItem(NOTIF_KEY, String(preference));
        } catch (error) {
          const status = error?.response?.status;
          if (status === 401) {
            console.log(
              '401 when fetching notification preference → using local AsyncStorage only.'
            );
            // do nothing: we already loaded local preference
          } else {
            console.log('Error fetching notification preference:', error);
          }
        }
      };

      fetchNotificationPreference();
    }
  }, [user, isBackendActive]);

  const register = async (name, email, password) => {
    try {
      const response = await api.post('/users/register', {
        name,
        email,
        password,
      });

      const userId = response.data?._id;
      await insertUser(email, password, name, userId);
      console.log('User registered and stored locally.');

      return true;
    } catch (error) {
      console.log('Error during registration:', error);
      return false;
    }
  };

  const login = async (email, password) => {
    try {
      const backendIsActive = await checkBackendStatus();
      if (backendIsActive) {
        try {
          const response = await api.post('/users/login', { email, password });
          const { token, user: userData } = response.data;
          console.log(response.data);

          await AsyncStorage.setItem('token', token);

          setUser({
            user_id: userData.id,
            name: userData.name,
            email: userData.email,
            profilePhoto: userData.profilePhoto,
          });
          console.log('Online login successful');
          return true;
        } catch (error) {
          console.log('Error logging in with backend', error);
        }
      }

      // OFFLINE LOGIN
      const localUser = await findUserByEmail(email);

      if (localUser) {
        console.log('Using local user from database:', localUser);

        if (localUser.password === password) {
          setUser({
            user_id: localUser.user_id,
            name: localUser.name,
            email: localUser.email,
          });
          console.log('Offline login successful');
          return true;
        } else {
          console.log('Wrong password');
          return false;
        }
      } else {
        console.log('No user was found with the provided email');
        return false;
      }
    } catch (error) {
      console.error('Error during login:', error);
      return false;
    }
  };

  const logout = async () => {
    await AsyncStorage.removeItem('token');
    setUser(null);
  };

  const getToken = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      return token;
    } catch (error) {
      console.error('Error retrieving token:', error);
      return null;
    }
  };

  const updateUserName = async (name) => {
    try {
      const backendIsActive = await checkBackendStatus();
      if (backendIsActive) {
        const response = await api.put('/users/update-name', { name });
        await scheduleLocalNotification(
          'Name updated successfully! 🎉',
          'What a nice name you’ve got, friend.'
        );
        const updatedUser = response.data.user;
        setUser((prev) => ({
          ...prev,
          ...updatedUser,
        }));
        return true;
      } else {
        throw new Error('You can only update your name while online.');
      }
    } catch (error) {
      console.log('Update name error:', error);
      return false;
    }
  };

  // 4) FINAL: toggleNotifications with iOS permission + offline fallback
  const toggleNotifications = async () => {
    try {
      const newNotificationStatus = !notificationsEnabled;
      console.log('Attempting to update notification preference to:', newNotificationStatus);

      // If turning ON → iOS permission
      if (newNotificationStatus) {
        const granted = await requestNotificationPermission();
        if (!granted) {
          Alert.alert(
            'Permission needed',
            'Please enable notifications for SC Hub in iOS Settings to receive alerts.'
          );
          console.log('Notification permission not granted; keeping it disabled.');
          return;
        }
      } else {
        // Turning OFF → cancel any scheduled local notifications
        await cancelAllNotifications();
      }

      // Update local state immediately (UX)
      setNotificationsEnabled(newNotificationStatus);
      await AsyncStorage.setItem(NOTIF_KEY, String(newNotificationStatus));

      // If we have backend + token, try to sync; otherwise just stay local
      if (user && user.user_id && isBackendActive) {
        try {
          const updatedStatus = await updateNotificationPreference(newNotificationStatus);
          console.log('Backend confirmed new notification status:', updatedStatus);

          setNotificationsEnabled(updatedStatus);
          await AsyncStorage.setItem(NOTIF_KEY, String(updatedStatus));

          if (updatedStatus) {
            await scheduleLocalNotification(
              'Notifications enabled ✅',
              'You will now receive updates from SC Hub.'
            );
          }
        } catch (error) {
          const status = error?.response?.status;
          if (status === 401) {
            console.log(
              '401 when updating notification preference → backend auth missing, keeping local setting only.'
            );
            // We already updated local state, so just bail.
            return;
          }
          console.error('Error updating notification preference on backend:', error);
        }
      } else {
        console.log(
          'Backend not active or user not authenticated → using local notification preference only.'
        );
      }
    } catch (error) {
      console.error('Error updating notification preference:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        register,
        login,
        logout,
        getToken,
        isBackendActive,
        updateUserName,
        notificationsEnabled,
        toggleNotifications,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
