import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import RegisterScreen from '../screens/RegisterScreen';
import LoginScreen from '../screens/LoginScreen';
import TabNavigator from './TabNavigator';

const Stack = createNativeStackNavigator();

const StackNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#1a1a1a', // SC Hub dark background
        },
        headerTintColor: '#f28500', // accent orange for icons/back button
        headerTitleStyle: {
          fontFamily: 'SpaceMono-Bold', // SC Hub title font
          fontSize: 20,
          color: '#e5e5e5',
          letterSpacing: 0.5,
        },
        contentStyle: {
          backgroundColor: '#1a1a1a', // global screen background
        },
        animation: 'slide_from_right',
      }}
    >

      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="Register"
        component={RegisterScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="Home"
        component={TabNavigator}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
};

export default StackNavigator;
