import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useStore } from '../store';
import { useWebSocket } from '../ws/useWebSocket';

export function AgentsScreen({ navigation }: any) {
  const agents = useStore((s) => s.agents);
  const wsConnected = useStore((s) => s.wsConnected);
  const connectedAgent = useStore((s) => s.session?.agentName);
  const { send } = useWebSocket();

  const handleConnect = (agentName: string) => {
    send({ type: 'connect', agentName });
    navigation.navigate('Chat', { agentName });
  };

  const handleSettings = () => navigation.navigate('Settings');
  const handleSessions = (agentName: string) =>
    navigation.navigate('Sessions', { agentName });

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>ACP Mobile</Text>
        <View style={styles.statusRow}>
          <View style={[styles.dot, { backgroundColor: wsConnected ? '#22c55e' : '#ef4444' }]} />
          <Text style={styles.statusText}>{wsConnected ? 'Connected' : 'Disconnected'}</Text>
        </View>
        <TouchableOpacity onPress={handleSettings} style={styles.settingsBtn}>
          <Text style={styles.settingsText}>Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Agent list */}
      <FlatList
        data={agents}
        keyExtractor={(item) => item.name}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No agents configured on the server.</Text>
            <Text style={styles.emptySub}>Go to Settings to configure the server URL.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const isConnected = connectedAgent === item.name;
          return (
            <TouchableOpacity
              style={[styles.card, isConnected && styles.cardConnected]}
              onPress={() => handleConnect(item.name)}
              onLongPress={() => handleSessions(item.name)}
            >
              <View style={styles.cardLeft}>
                <Text style={styles.cardTitle}>{item.displayName || item.name}</Text>
                <Text style={styles.cardSub}>{item.name}</Text>
              </View>
              <View style={[styles.connectBtn, isConnected && styles.connectBtnActive]}>
                <Text style={styles.connectBtnText}>
                  {isConnected ? 'Connected' : 'Connect'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: 24, fontWeight: '700', color: '#f1f5f9' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { color: '#94a3b8', fontSize: 13 },
  settingsBtn: { padding: 8 },
  settingsText: { color: '#38bdf8', fontSize: 14 },
  list: { padding: 16 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: '#94a3b8', fontSize: 16 },
  emptySub: { color: '#64748b', fontSize: 13, marginTop: 8 },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardConnected: { borderColor: '#22c55e', borderWidth: 1 },
  cardLeft: { flex: 1 },
  cardTitle: { color: '#f1f5f9', fontSize: 16, fontWeight: '600' },
  cardSub: { color: '#64748b', fontSize: 12, marginTop: 2 },
  connectBtn: {
    backgroundColor: '#38bdf8',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  connectBtnActive: { backgroundColor: '#166534' },
  connectBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
});
