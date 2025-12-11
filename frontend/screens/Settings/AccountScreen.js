import React, { useContext, useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
  Image,
} from 'react-native';
import { AuthContext } from '../../AuthContext';
import AntDesign from '@expo/vector-icons/AntDesign';
import { updateUserNameLocal } from '../../database/db';

const AccountScreen = ({ navigation }) => {
  const { user, logout, updateUserName, isBackendActive } = useContext(AuthContext);
  const [isModalVisible, setModalVisible] = useState(false);
  const [newName, setNewName] = useState(user?.name || '');
  const [canEdit, setCanEdit] = useState(isBackendActive);

  useEffect(() => {
    setCanEdit(isBackendActive);
    console.log(user.user_id);
  }, [isBackendActive]);

  const handleSave = async () => {
    const success = await updateUserName(newName);
    if (success) {
      try {
        await updateUserNameLocal(user?.user_id, newName);
        console.log('Name updated locally');
      } catch (error) {
        console.error('Error updating user name locally:', error);
      }
      setModalVisible(false);
    } else {
      Alert.alert('Error', 'You can only update your name while online.');
    }
  };

  const handleLogout = () => {
    logout();
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header with back + logo + title */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.navigate('SettingsHome')}
          >
            <AntDesign name="back" size={26} color="#f28500" />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Image
              source={require('../../assets/bluesc.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <View>
              <Text style={styles.appName}>SC Hub</Text>
              <Text style={styles.title}>Account</Text>
            </View>
          </View>
        </View>

        {/* User info cards */}
        <View style={styles.card}>
          <Text style={styles.label}>Name</Text>
          <Text style={styles.value}>{user?.name || 'Not available'}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>{user?.email || 'Not available'}</Text>
        </View>

        {/* Edit button */}
        <TouchableOpacity
          style={[styles.editButton, !canEdit && styles.disabledButton]}
          onPress={() => setModalVisible(true)}
          disabled={!canEdit}
        >
          <Text style={styles.buttonText}>Edit</Text>
        </TouchableOpacity>

        {/* Logout button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.buttonText}>Logout</Text>
        </TouchableOpacity>

        {/* Edit Name Modal */}
        <Modal visible={isModalVisible} animationType="slide" transparent>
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
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.modalButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                  <Text style={styles.modalButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 20,
    paddingTop: 10,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 4,
  },
  backButton: {
    paddingRight: 10,
    paddingVertical: 4,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: {
    width: 44,
    height: 44,
    marginRight: 10,
  },
  appName: {
    fontSize: 14,
    color: '#8991fa',
    fontFamily: 'Roboto-Regular',
  },
  title: {
    fontSize: 28,
    color: '#e5e5e5',
    fontFamily: 'SpaceMono-Bold',
    letterSpacing: 0.5,
  },

  // Info card
  card: {
    backgroundColor: '#e5e5e5',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#8991fa',
  },
  label: {
    fontSize: 14,
    color: '#5c67f8',
    fontFamily: 'Roboto-Medium',
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    color: '#1a1a1a',
    fontFamily: 'Helvetica',
  },

  // Buttons
  editButton: {
    marginTop: 20,
    backgroundColor: '#3c49f6',
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#3c49f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 5,
  },
  disabledButton: {
    backgroundColor: '#8991fa',
    opacity: 0.6,
    shadowOpacity: 0.2,
  },
  logoutButton: {
    marginTop: 10,
    backgroundColor: '#f28500',
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#f28500',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontFamily: 'Roboto-Medium',
  },

  // Modal
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    width: '85%',
    backgroundColor: '#e5e5e5',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#8991fa',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 22,
    fontFamily: 'SpaceMono-Bold',
    color: '#3c49f6',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalLabel: {
    fontSize: 14,
    fontFamily: 'Roboto-Medium',
    color: '#5c67f8',
    marginBottom: 8,
  },
  modalInput: {
    height: 48,
    borderWidth: 1,
    borderColor: '#8991fa',
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
    marginBottom: 20,
    fontFamily: 'Helvetica',
    color: '#1a1a1a',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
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
  modalButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontFamily: 'Roboto-Medium',
  },
});

export default AccountScreen;
