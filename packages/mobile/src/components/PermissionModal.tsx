import React from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import type { PermissionOption } from '../types';

interface Props {
  title: string;
  options: PermissionOption[];
  onSelect: (optionId: string) => void;
  onCancel: () => void;
}

export function PermissionModal({ title, options, onSelect, onCancel }: Props) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.dialog}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>The agent is requesting permission</Text>

          {options.map((opt) => {
            const isAllow = opt.kind.startsWith('allow');
            return (
              <TouchableOpacity
                key={opt.optionId}
                style={[styles.option, isAllow ? styles.optionAllow : styles.optionDeny]}
                onPress={() => onSelect(opt.optionId)}
              >
                <Text style={[styles.optionText, isAllow ? styles.optionTextAllow : styles.optionTextDeny]}>
                  {isAllow ? '✓' : '✕'} {opt.name}
                </Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dialog: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 360,
  },
  title: { color: '#f1f5f9', fontSize: 17, fontWeight: '600' },
  subtitle: { color: '#94a3b8', fontSize: 13, marginTop: 4, marginBottom: 20 },
  option: {
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  optionAllow: { backgroundColor: '#166534' },
  optionDeny: { backgroundColor: '#451a1a' },
  optionText: { fontSize: 15, fontWeight: '600' },
  optionTextAllow: { color: '#22c55e' },
  optionTextDeny: { color: '#fca5a5' },
  cancelBtn: { padding: 12, alignItems: 'center', marginTop: 8 },
  cancelText: { color: '#64748b', fontSize: 14 },
});
