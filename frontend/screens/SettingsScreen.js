import React, { useContext, useMemo, useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Modal,
  TextInput,
  Alert,
  Switch,
  ActivityIndicator,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import AntDesign from '@expo/vector-icons/AntDesign';
import * as ImagePicker from 'expo-image-picker';

import { AuthContext } from '../AuthContext';
import { scheduleLocalNotification } from '../services/notifications';
import { updateUserNameLocal } from '../database/db';
import { uploadProfilePhoto } from '../services/api';

const API_BASE = 'http://192.168.6.61:5000';

const SettingsScreen = ({ navigation }) => {
  const {
    user,
    setUser,
    logout,
    updateUserName,
    isBackendActive,
    notificationsEnabled,
    toggleNotifications,
  } = useContext(AuthContext);

  // name edit
  const [isNameModalVisible, setNameModalVisible] = useState(false);
  const [newName, setNewName] = useState(user?.name || '');
  const [savingName, setSavingName] = useState(false);

  // photo upload
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    setNewName(user?.name || '');
  }, [user?.name]);

  const profilePhotoUrl = useMemo(() => {
    if (!user?.profilePhoto) return null;
    return `${API_BASE}/uploads/images/${user.profilePhoto}`;
  }, [user?.profilePhoto]);

  const initials = useMemo(() => {
    const name = (user?.name || '').trim();
    if (!name) return 'SC';
    const parts = name.split(/\s+/);
    const first = parts[0]?.[0] || '';
    const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] || '') : '';
    return (first + last).toUpperCase() || 'SC';
  }, [user?.name]);

  const handleLogout = () => {
    logout();
    navigation.navigate('Login');
  };

  const handleSaveName = async () => {
    if (!newName.trim()) {
      Alert.alert('Invalid name', 'Name cannot be empty.');
      return;
    }

    if (!isBackendActive) {
      Alert.alert('Offline', 'You can only update your name while online.');
      return;
    }

    try {
      setSavingName(true);
      const success = await updateUserName(newName.trim());

      if (!success) {
        Alert.alert('Error', 'Could not update your name.');
        return;
      }

      // update local db too
      try {
        await updateUserNameLocal(user?.user_id, newName.trim());
      } catch (e) {
        console.log('Local name update failed:', e?.message);
      }

      setNameModalVisible(false);
    } catch (e) {
      console.log(e);
      Alert.alert('Error', 'Could not update your name.');
    } finally {
      setSavingName(false);
    }
  };

  const handlePickAndUploadPhoto = async () => {
    if (!isBackendActive) {
      Alert.alert('Offline', 'You can only update your photo while online.');
      return;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Media library permission is needed.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (result.canceled) return;

    const imageUri = result.assets?.[0]?.uri;
    if (!imageUri) return;

    try {
      setUploadingPhoto(true);
      const data = await uploadProfilePhoto(imageUri);

      // ✅ update AuthContext user if you exposed setUser
      if (typeof setUser === 'function' && data?.user) {
        setUser(data.user);
      } else {
        // fallback: at least tell the user it uploaded
        // (best is adding setUser in AuthContext)
        Alert.alert('Updated', 'Photo uploaded. If it doesn’t refresh, re-login once.');
      }
    } catch (e) {
      console.log(e);
      Alert.alert('Upload failed', 'Could not upload your profile photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleToggleNotifications = async () => {
  try {
    await toggleNotifications();
  } catch (error) {
    console.log('Error toggling notifications:', error);
    Alert.alert('Error', 'Could not update notification preference.');
  }
};




  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header (no stack needed, still feels like a page) */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Image
              source={require('../assets/bluesc.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <View>
              <Text style={styles.appName}>SC Hub</Text>
              <Text style={styles.title}>Settings</Text>
            </View>
          </View>
        </View>

        <View style={styles.profileHeader}>
          <View style={styles.avatarWrap}>
            {profilePhotoUrl ? (
              <Image source={{ uri: profilePhotoUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.cameraBtn, (!isBackendActive || uploadingPhoto) && styles.disabledBtn]}
              onPress={handlePickAndUploadPhoto}
              disabled={!isBackendActive || uploadingPhoto}
            >
              {uploadingPhoto ? (
                <ActivityIndicator />
              ) : (
                <AntDesign name="camera" size={16} color="#fff" />
              )}
            </TouchableOpacity>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.profileName}>{user?.name || 'SC Hub User'}</Text>
            <Text style={styles.profileEmail}>{user?.email || 'Not available'}</Text>
            <Text style={[styles.profileStatus, { color: isBackendActive ? '#7fd38b' : '#f2c879' }]}>
              {isBackendActive ? 'Online' : 'Offline mode'}
            </Text>
          </View>
        </View>

        {/* Section */}
        <Text style={styles.sectionTitle}>Account</Text>

        {/* Name row */}
        <TouchableOpacity
          style={styles.row}
          onPress={() => setNameModalVisible(true)}
          disabled={!isBackendActive}
          activeOpacity={0.9}
        >
          <View style={styles.rowLeft}>
            <View style={[styles.iconBubble, { backgroundColor: '#3c49f6' }]}>
              <Ionicons name="person" size={18} color="#fff" />
            </View>
            <View>
              <Text style={styles.rowText}>Name</Text>
              <Text style={styles.rowSubText}>
                {user?.name || 'Not available'}
                {!isBackendActive ? ' (offline)' : ''}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#7a7a7a" />
        </TouchableOpacity>

        {/* Notifications toggle row */}
        <Text style={styles.sectionTitle}>Preferences</Text>

        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconBubble, { backgroundColor: '#f28500' }]}>
              <Ionicons
                name={notificationsEnabled ? 'notifications' : 'notifications-outline'}
                size={18}
                color="#fff"
              />
            </View>
            <View>
              <Text style={styles.rowText}>Notifications</Text>
              <Text style={styles.rowSubText}>
                {notificationsEnabled ? 'Enabled' : 'Disabled'}
              </Text>
            </View>
          </View>

          <Switch
            trackColor={{ false: '#3a3a3a', true: '#3c49f6' }}
            thumbColor="#fffffa"
            ios_backgroundColor="#3a3a3a"
            onValueChange={handleToggleNotifications}
            value={notificationsEnabled}
          />
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        {/* Edit name modal */}
        <Modal visible={isNameModalVisible} animationType="slide" transparent>
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Edit Name</Text>

              <Text style={styles.modalLabel}>Name</Text>
              <TextInput
                style={styles.modalInput}
                value={newName}
                onChangeText={setNewName}
                placeholder="Enter your new name"
                placeholderTextColor="#8991fa"
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setNameModalVisible(false)}
                  disabled={savingName}
                >
                  <Text style={styles.modalButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.saveButton, savingName && styles.disabledBtn]}
                  onPress={handleSaveName}
                  disabled={savingName}
                >
                  {savingName ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.modalButtonText}>Save</Text>
                  )}
                </TouchableOpacity>
              </View>

              {!isBackendActive && (
                <Text style={styles.offlineHint}>
                  You’re offline. Name changes require an online connection.
                </Text>
              )}
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#111111' },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },

  header: { marginBottom: 14, marginTop: 4 },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  logo: { width: 44, height: 44, marginRight: 10 },
  appName: { fontSize: 14, color: '#8991fa', fontFamily: 'Roboto-Regular' },
  title: { fontSize: 28, color: '#e5e5e5', fontFamily: 'SpaceMono-Bold', letterSpacing: 0.5 },

  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginBottom: 16,
  },

  avatarWrap: { width: 64, height: 64, marginRight: 12, justifyContent: 'center' },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  avatarFallback: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#3c49f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { color: '#fff', fontFamily: 'SpaceMono-Bold', fontSize: 16 },

  cameraBtn: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f28500',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#111111',
  },

  profileName: { color: '#eaeaea', fontSize: 16, fontFamily: 'SpaceMono-Bold' },
  profileEmail: { color: '#a5a5a5', fontSize: 12, marginTop: 2, fontFamily: 'Roboto-Regular' },
  profileStatus: { fontSize: 12, marginTop: 6, fontFamily: 'Roboto-Regular' },

  sectionTitle: {
    color: '#8a8a8a',
    fontSize: 12,
    fontFamily: 'Roboto-Medium',
    marginBottom: 10,
    paddingLeft: 6,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1a1a1a',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginBottom: 12,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBubble: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { color: '#eaeaea', fontSize: 15, fontFamily: 'Roboto-Medium' },
  rowSubText: { color: '#9a9a9a', fontSize: 12, marginTop: 2, fontFamily: 'Roboto-Regular' },

  logoutButton: {
    marginTop: 8,
    backgroundColor: '#f28500',
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: 'center',
  },
  logoutText: { color: '#fff', fontSize: 16, fontFamily: 'Roboto-Medium' },

  disabledBtn: { opacity: 0.6 },

  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  modalContent: {
    width: '88%',
    backgroundColor: '#e5e5e5',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#8991fa',
  },
  modalTitle: {
    fontSize: 22,
    fontFamily: 'SpaceMono-Bold',
    color: '#3c49f6',
    marginBottom: 14,
    textAlign: 'center',
  },
  modalLabel: { fontSize: 14, fontFamily: 'Roboto-Medium', color: '#5c67f8', marginBottom: 8 },
  modalInput: {
    height: 48,
    borderWidth: 1,
    borderColor: '#8991fa',
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
    marginBottom: 16,
    fontFamily: 'Helvetica',
    color: '#1a1a1a',
  },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between' },
  cancelButton: {
    backgroundColor: '#1a1a1a',
    paddingVertical: 12,
    borderRadius: 12,
    flex: 1,
    marginRight: 8,
    alignItems: 'center',
  },
  saveButton: {
    backgroundColor: '#3c49f6',
    paddingVertical: 12,
    borderRadius: 12,
    flex: 1,
    marginLeft: 8,
    alignItems: 'center',
  },
  modalButtonText: { color: '#ffffff', fontSize: 15, fontFamily: 'Roboto-Medium' },
  offlineHint: { marginTop: 10, color: '#444', fontFamily: 'Roboto-Regular', textAlign: 'center' },
});

export default SettingsScreen;
