import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useStore } from '../store';
import type { ClientMessage } from '../types';

interface Props {
  send: (msg: ClientMessage) => void;
}

export function ConfigOptionsBar({ send }: Props) {
  const configOptions = useStore((s) => s.configOptions);
  const modes = useStore((s) => s.modes);
  const models = useStore((s) => s.models);

  // If agent uses configOptions API
  if (configOptions && Array.isArray(configOptions)) {
    return (
      <ScrollView horizontal style={styles.bar} contentContainerStyle={styles.barContent}>
        {configOptions.map((opt: any) => (
          <TouchableOpacity
            key={opt.id}
            style={styles.chip}
            onPress={() => {
              // For simplicity, we cycle through values — a real app would use a picker
              const nextVal = opt.currentValue !== opt.defaultValue ? opt.defaultValue : opt.values?.[1] || opt.values?.[0];
              if (nextVal) {
                send({ type: 'setConfigOption', configId: opt.id, value: nextVal });
              }
            }}
          >
            <Text style={styles.chipLabel}>{opt.label || opt.id}</Text>
            <Text style={styles.chipValue}>{opt.currentValue || opt.defaultValue || '—'}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  }

  // Legacy modes/models
  if (modes?.modes?.length > 1) {
    return (
      <ScrollView horizontal style={styles.bar} contentContainerStyle={styles.barContent}>
        {modes.modes.map((m: any) => (
          <TouchableOpacity
            key={m.id}
            style={[styles.chip, m.id === modes.currentModeId && styles.chipActive]}
            onPress={() => send({ type: 'setMode', modeId: m.id })}
          >
            <Text style={[styles.chipLabel, m.id === modes.currentModeId && styles.chipLabelActive]}>
              {m.name || m.id}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  bar: {
    maxHeight: 44,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  barContent: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  chip: {
    backgroundColor: '#1e293b',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  chipActive: { backgroundColor: '#1e3a5f' },
  chipLabel: { color: '#94a3b8', fontSize: 12 },
  chipLabelActive: { color: '#38bdf8' },
  chipValue: { color: '#38bdf8', fontSize: 12, fontWeight: '600' },
});
