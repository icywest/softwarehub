import React from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

const SettingsScreen = ({ navigation }) => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header with logo + title */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Image
              source={require('../../assets/bluesc.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <View>
              <Text style={styles.appName}>SC Hub</Text>
              <Text style={styles.title}>Settings</Text>
            </View>
          </View>
        </View>

        {/* Account row */}
        <TouchableOpacity
          style={styles.row}
          onPress={() => navigation.navigate('Account')}
        >
          <View style={styles.rowContent}>
            <Ionicons
              name="person"
              size={24}
              color="#3c49f6"
              style={styles.icon}
            />
            <Text style={styles.rowText}>Account</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#8991fa" />
        </TouchableOpacity>

        {/* Notifications row */}
        <TouchableOpacity
          style={styles.row}
          onPress={() => navigation.navigate('Notifications')}
        >
          <View style={styles.rowContent}>
            <Ionicons
              name="notifications"
              size={24}
              color="#f28500"
              style={styles.icon}
            />
            <Text style={styles.rowText}>Notifications</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#8991fa" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1a1a1a', // brand dark background
  },
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  header: {
    marginBottom: 24,
    marginTop: 4,
  },
  headerLeft: {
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

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#e5e5e5', // light card on dark bg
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
    fontSize: 18,
    color: '#1a1a1a',
    fontFamily: 'Helvetica',
  },
});

export default SettingsScreen;
