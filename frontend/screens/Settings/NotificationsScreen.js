import React, { useContext } from 'react';
import {
  SafeAreaView,
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  Switch,
  Alert,
  Image,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import AntDesign from '@expo/vector-icons/AntDesign';
import { AuthContext } from '../../AuthContext';
import { scheduleLocalNotification } from '../../services/notifications';

const NotificationsScreen = ({ navigation }) => {
  const { notificationsEnabled, toggleNotifications } = useContext(AuthContext);

  const toggleSwitch = async () => {
    try {
      await toggleNotifications();
      await scheduleLocalNotification(
        'Notifications are on!',
        'You will now receive notifications!',
      );
    } catch (error) {
      console.log('Error toggling notifications:', error);
      Alert.alert(
        'Error',
        'Could not update notification preference. Please try again.'
      );
    }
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
              <Text style={styles.title}>Notifications</Text>
            </View>
          </View>
        </View>

        {/* Notifications toggle card */}
        <View style={styles.row}>
          <View style={styles.rowContent}>
            <Ionicons
              name={notificationsEnabled ? 'notifications' : 'notifications-outline'}
              size={24}
              color={notificationsEnabled ? '#f28500' : '#5c67f8'}
              style={styles.icon}
            />
            <Text style={styles.rowText}>Receive Notifications</Text>
          </View>
          <Switch
            trackColor={{ false: '#8991fa', true: '#3c49f6' }}
            thumbColor="#ffffff"
            ios_backgroundColor="#8991fa"
            onValueChange={toggleSwitch}
            value={notificationsEnabled}
          />
        </View>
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

  // Row
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#e5e5e5',
    padding: 15,
    borderRadius: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#8991fa',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: 15,
  },
  rowText: {
    fontSize: 16,
    color: '#1a1a1a',
    fontFamily: 'Helvetica',
  },
});

export default NotificationsScreen;
