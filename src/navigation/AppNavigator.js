import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import NearbyPlacesScreen from '../screens/NearbyPlacesScreen';
import AIAssistantScreen from '../screens/AIAssistantScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();

const ICON_MAP = {
  Mapa: ['map', 'map-outline'],
  Lugares: ['location', 'location-outline'],
  'IA Chat': ['chatbubble-ellipses', 'chatbubble-ellipses-outline'],
  Perfil: ['person', 'person-outline'],
};

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            const [active, inactive] = ICON_MAP[route.name] || ['help', 'help-outline'];
            return <Ionicons name={focused ? active : inactive} size={size} color={color} />;
          },
          tabBarActiveTintColor: '#4F46E5',
          tabBarInactiveTintColor: '#9CA3AF',
          tabBarStyle: {
            backgroundColor: '#FFFFFF',
            borderTopColor: '#E5E7EB',
            paddingBottom: 6,
            paddingTop: 4,
            height: 62,
          },
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
          headerStyle: { backgroundColor: '#4F46E5' },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontWeight: 'bold', fontSize: 18 },
        })}
      >
        <Tab.Screen
          name="Mapa"
          component={HomeScreen}
          options={{ title: 'GeoExplorer AI', headerTitle: 'GeoExplorer AI' }}
        />
        <Tab.Screen name="Lugares" component={NearbyPlacesScreen} options={{ title: 'Lugares' }} />
        <Tab.Screen name="IA Chat" component={AIAssistantScreen} options={{ title: 'Assistente IA' }} />
        <Tab.Screen name="Perfil" component={ProfileScreen} options={{ title: 'Perfil' }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
