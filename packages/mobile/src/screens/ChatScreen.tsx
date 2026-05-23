import React, { useCallback } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { useStore } from '../store';
import { useWebSocket } from '../ws/useWebSocket';
import { MessageList } from '../components/MessageList';
import { ChatInput } from '../components/ChatInput';
import { SessionBanner } from '../components/SessionBanner';
import { ConfigOptionsBar } from '../components/ConfigOptionsBar';
import { PermissionModal } from '../components/PermissionModal';

export function ChatScreen({ navigation, route }: any) {
  const { send } = useWebSocket();
  const isProcessing = useStore((s) => s.isProcessing);
  const isLoading = useStore((s) => s.isLoadingSession);
  const pendingPermission = useStore((s) => s.pendingPermission);

  const handleSend = useCallback((text: string) => {
    useStore.getState().addUserMessage(text);
    send({ type: 'sendPrompt', text });
  }, [send]);

  const handleCancel = useCallback(() => {
    send({ type: 'cancelTurn' });
  }, [send]);

  const handleNewConversation = useCallback(() => {
    send({ type: 'newConversation' });
  }, [send]);

  const handleDisconnect = useCallback(() => {
    send({ type: 'disconnect' });
    navigation.goBack();
  }, [send, navigation]);

  const handlePermissionResponse = useCallback((optionId: string) => {
    const sessionId = pendingPermission?.sessionId || '';
    send({ type: 'permissionResponse', sessionId, optionId });
    useStore.getState().setPendingPermission(null);
  }, [send, pendingPermission]);

  const handlePermissionCancel = useCallback(() => {
    const sessionId = pendingPermission?.sessionId || '';
    send({ type: 'permissionCancel', sessionId });
    useStore.getState().setPendingPermission(null);
  }, [send, pendingPermission]);

  return (
    <View style={styles.container}>
      <SessionBanner
        onBack={() => navigation.goBack()}
        onDisconnect={handleDisconnect}
        onNewConversation={handleNewConversation}
      />

      <ConfigOptionsBar send={send} />

      <MessageList />

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingBox}>
            <Text style={styles.loadingText}>Loading session...</Text>
          </View>
        </View>
      )}

      <ChatInput
        onSend={handleSend}
        onCancel={handleCancel}
        isProcessing={isProcessing}
      />

      {pendingPermission && (
        <PermissionModal
          title={pendingPermission.title}
          options={pendingPermission.options}
          onSelect={handlePermissionResponse}
          onCancel={handlePermissionCancel}
        />
      )}
    </View>
  );
}

import { Text } from 'react-native';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingBox: {
    backgroundColor: '#1e293b',
    padding: 24,
    borderRadius: 12,
  },
  loadingText: { color: '#f1f5f9', fontSize: 16 },
});
