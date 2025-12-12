import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from '@expo/vector-icons/Ionicons';

import EventsScreen from '../screens/EventsScreen';
import CommunityScreen from '../screens/CommunityScreen';
import ChatScreen from '../screens/ChatScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Tab = createBottomTabNavigator();

const TabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: '#f28500',   // accent orange
        tabBarInactiveTintColor: '#8991fa', // soft primary
        tabBarStyle: {
          backgroundColor: '#1a1a1a',       // brand dark
          borderTopWidth: 1,
          borderTopColor: '#3c49f6',
          elevation: 12,
          height: 64,
          paddingBottom: 6,
          paddingTop: 4,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: 'Roboto-Medium',
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Events') {
            iconName = focused ? 'calendar' : 'calendar-outline';

          } else if (route.name === 'Community') {
            // Icono más representativo para comunidad
            iconName = focused ? 'people' : 'people-outline';

          } else if (route.name === 'Chat') {
            iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';

          } else if (route.name === 'Settings') {
            iconName = focused ? 'settings' : 'settings-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Events" component={EventsScreen} />
      <Tab.Screen
        name="Community"
        component={CommunityScreen}
      />
      <Tab.Screen name="Chat" component={ChatScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
};

export default TabNavigator;
