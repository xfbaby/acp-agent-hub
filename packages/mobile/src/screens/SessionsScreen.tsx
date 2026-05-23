import React, { useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useStore } from '../store';
import { useWebSocket } from '../ws/useWebSocket';
import type { SessionSummary } from '../types';

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function SessionsScreen({ navigation, route }: any) {
  const agentName = route.params?.agentName || '';
  const sessions = useStore((s) => s.sessionList);
  const { send } = useWebSocket();

  useEffect(() => {
    if (agentName) {
      send({ type: 'listSessions', agentName });
    }
  }, [agentName]);

  const handleLoad = (session: SessionSummary) => {
    send({ type: 'loadSession', agentName, sessionId: session.sessionId });
    navigation.navigate('Chat', { agentName });
  };

  const label = (s: SessionSummary): string =>
    s.title || s.firstPrompt || s.sessionId.slice(0, 8);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{agentName} Sessions</Text>
        <View style={{ width: 50 }} />
      </View>

      <FlatList
        data={sessions}
        keyExtractor={(s) => s.sessionId}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No past sessions</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => handleLoad(item)}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {label(item)}
            </Text>
            <Text style={styles.cardTime}>{relativeTime(item.lastActiveAt)}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  header: {
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  backBtn: { color: '#38bdf8', fontSize: 16 },
  title: { color: '#f1f5f9', fontSize: 18, fontWeight: '600' },
  list: { padding: 16 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: '#64748b', fontSize: 15 },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: { color: '#f1f5f9', fontSize: 15, flex: 1, marginRight: 12 },
  cardTime: { color: '#64748b', fontSize: 12 },
});
