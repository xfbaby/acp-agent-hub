import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useStore } from '../store';

interface Props {
  onBack: () => void;
  onDisconnect: () => void;
  onNewConversation: () => void;
}

export function SessionBanner({ onBack, onDisconnect, onNewConversation }: Props) {
  const session = useStore((s) => s.session);
  const wsConnected = useStore((s) => s.wsConnected);

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Text style={styles.backText}>{'<'}</Text>
      </TouchableOpacity>

      <View style={styles.center}>
        <Text style={styles.agentName} numberOfLines={1}>
          {session?.agentDisplayName || 'Chat'}
        </Text>
        <View style={styles.statusRow}>
          <View style={[styles.dot, { backgroundColor: wsConnected ? '#22c55e' : '#ef4444' }]} />
          <Text style={styles.statusText}>
            {wsConnected ? 'Connected' : 'Disconnected'}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity onPress={onNewConversation} style={styles.actionBtn}>
          <Text style={styles.actionText}>+</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onDisconnect} style={styles.actionBtn}>
          <Text style={styles.disconnectText}>✕</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    backgroundColor: '#0f172a',
  },
  backBtn: { padding: 8 },
  backText: { color: '#38bdf8', fontSize: 20, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center' },
  agentName: { color: '#f1f5f9', fontSize: 15, fontWeight: '600' },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { color: '#94a3b8', fontSize: 11 },
  actions: { flexDirection: 'row', gap: 4 },
  actionBtn: { padding: 8 },
  actionText: { color: '#38bdf8', fontSize: 22, fontWeight: '300' },
  disconnectText: { color: '#ef4444', fontSize: 16 },
});
