// App.js
import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import StackNavigator from './navigation/StackNavigator';
import { AuthProvider } from './AuthContext';
import { initializeDatabase } from './database/db';
import { configureNotifications } from './services/notifications';

export default function App() {
  useEffect(() => {
    initializeDatabase();
    configureNotifications();
  }, []); 

  return (
    <AuthProvider>
      <NavigationContainer>
        <StackNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}
