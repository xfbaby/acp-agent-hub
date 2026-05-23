import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useStore } from '../store';

export function SettingsScreen({ navigation }: any) {
  const serverUrl = useStore((s) => s.serverUrl);
  const setServerUrl = useStore((s) => s.setServerUrl);
  const wsConnected = useStore((s) => s.wsConnected);
  const [inputUrl, setInputUrl] = useState(serverUrl);

  const handleSave = () => {
    setServerUrl(inputUrl.trim());
    if (inputUrl.trim()) {
      navigation.navigate('Agents');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 50 }} />
      </View>

      <View style={styles.content}>
        <Text style={styles.label}>Server URL</Text>
        <TextInput
          style={styles.input}
          value={inputUrl}
          onChangeText={setInputUrl}
          placeholder="ws://192.168.1.100:3100"
          placeholderTextColor="#475569"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Save & Connect</Text>
        </TouchableOpacity>

        <View style={styles.statusSection}>
          <Text style={styles.statusLabel}>Connection Status:</Text>
          <View style={[styles.dot, { backgroundColor: wsConnected ? '#22c55e' : '#ef4444', marginLeft: 8 }]} />
          <Text style={styles.statusValue}>
            {wsConnected ? 'Connected' : 'Disconnected'}
          </Text>
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.infoTitle}>About</Text>
          <Text style={styles.infoText}>ACP Mobile v0.1.0</Text>
          <Text style={styles.infoText}>Connect to AI coding agents from your phone.</Text>
          <Text style={styles.infoText}>Configure your ACP server URL above and select an agent to start chatting.</Text>
        </View>
      </View>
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
  content: { padding: 20 },
  label: { color: '#94a3b8', fontSize: 14, marginBottom: 8 },
  input: {
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 14,
    color: '#f1f5f9',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  saveBtn: {
    backgroundColor: '#38bdf8',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  saveBtnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  statusSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  statusLabel: { color: '#94a3b8', fontSize: 14 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusValue: { color: '#f1f5f9', fontSize: 14, marginLeft: 6, fontWeight: '500' },
  infoSection: { marginTop: 32 },
  infoTitle: { color: '#94a3b8', fontSize: 13, fontWeight: '600', marginBottom: 8 },
  infoText: { color: '#64748b', fontSize: 13, marginBottom: 4 },
});
