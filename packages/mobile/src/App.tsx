import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useStore } from './store';
import { useWebSocket } from './ws/useWebSocket';
import { AgentsScreen } from './screens/AgentsScreen';
import { ChatScreen } from './screens/ChatScreen';
import { SessionsScreen } from './screens/SessionsScreen';
import { SettingsScreen } from './screens/SettingsScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  const serverUrl = useStore((s) => s.serverUrl);

  // Initialize WebSocket if server URL is configured
  if (serverUrl) {
    useWebSocket();
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={serverUrl ? 'Agents' : 'Settings'}
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Agents" component={AgentsScreen} />
        <Stack.Screen name="Chat" component={ChatScreen} />
        <Stack.Screen name="Sessions" component={SessionsScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
