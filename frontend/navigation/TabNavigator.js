import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from '@expo/vector-icons/Ionicons';

import EventsScreen from '../screens/EventsScreen';
import DayScreen from '../screens/DayScreen';
import ChatScreen from '../screens/ChatScreen';
import SettingsNavigator from '../screens/Settings/SettingsNavigator';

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
            // more “event”-ish icon
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'IDK YET??') {
            // keep sunny vibe for “day” for now
            iconName = focused ? 'sunny' : 'sunny-outline';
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
        name="IDK YET??"
        component={DayScreen}
        options={{ title: 'Today' }} // nicer label, same route name
      />
      <Tab.Screen name="Chat" component={ChatScreen} />
      <Tab.Screen name="Settings" component={SettingsNavigator} />
    </Tab.Navigator>
  );
};

export default TabNavigator;
