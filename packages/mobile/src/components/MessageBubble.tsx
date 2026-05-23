import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Markdown from 'react-native-markdown-display';

interface Props {
  type: 'user' | 'assistant' | 'error' | 'streaming';
  text?: string;
  thoughts?: string;
  message?: string;
  isStreaming?: boolean;
}

export function MessageBubble({ type, text, thoughts, message, isStreaming }: Props) {
  const [thoughtsExpanded, setThoughtsExpanded] = useState(!!isStreaming);

  if (type === 'error') {
    return (
      <View style={styles.errorBubble}>
        <Text style={styles.errorText}>{message}</Text>
      </View>
    );
  }

  if (type === 'user') {
    return (
      <View style={styles.userRow}>
        <View style={styles.userBubble}>
          <Text style={styles.userText}>{text}</Text>
        </View>
      </View>
    );
  }

  // Assistant or streaming
  return (
    <View style={styles.assistantRow}>
      {/* Thought block */}
      {thoughts ? (
        <TouchableOpacity
          style={styles.thoughtBlock}
          onPress={() => setThoughtsExpanded(!thoughtsExpanded)}
        >
          <Text style={styles.thoughtToggle}>
            {thoughtsExpanded ? '▾' : '▸'} Thinking
          </Text>
          {thoughtsExpanded && (
            <Text style={styles.thoughtText}>{thoughts}</Text>
          )}
        </TouchableOpacity>
      ) : null}

      {/* Message content */}
      {(text || isStreaming) ? (
        <View style={styles.assistantBubble}>
          {isStreaming ? (
            <Text style={styles.assistantText}>
              {text}
              {isStreaming && <Text style={styles.cursor}>|</Text>}
            </Text>
          ) : (
            <Markdown style={markdownStyles}>
              {text || ''}
            </Markdown>
          )}
        </View>
      ) : null}
    </View>
  );
}

const markdownStyles = StyleSheet.create({
  body: { color: '#f1f5f9' },
  heading1: { color: '#f1f5f9', fontSize: 20, fontWeight: '700', marginVertical: 8 },
  heading2: { color: '#f1f5f9', fontSize: 17, fontWeight: '600', marginVertical: 6 },
  heading3: { color: '#f1f5f9', fontSize: 15, fontWeight: '600', marginVertical: 4 },
  paragraph: { color: '#e2e8f0', fontSize: 14, lineHeight: 22 },
  code_block: {
    backgroundColor: '#0f172a',
    padding: 12,
    borderRadius: 8,
    marginVertical: 8,
  },
  code_inline: { color: '#38bdf8', backgroundColor: '#1e293b', paddingHorizontal: 4, borderRadius: 3 },
  fence: {
    backgroundColor: '#0f172a',
    padding: 12,
    borderRadius: 8,
    marginVertical: 8,
  },
  list_item: { color: '#e2e8f0', fontSize: 14 },
  link: { color: '#38bdf8' },
});
const styles = StyleSheet.create({
  userRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 12 },
  userBubble: {
    backgroundColor: '#2563eb',
    borderRadius: 16,
    borderBottomRightRadius: 4,
    padding: 12,
    maxWidth: '80%',
  },
  userText: { color: '#fff', fontSize: 14, lineHeight: 20 },
  assistantRow: { marginBottom: 12, alignItems: 'flex-start' },
  assistantBubble: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    padding: 14,
    maxWidth: '90%',
    alignSelf: 'flex-start',
  },
  assistantText: { color: '#f1f5f9', fontSize: 14, lineHeight: 22 },
  cursor: { color: '#38bdf8' },
  thoughtBlock: {
    backgroundColor: '#1e293b',
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
    alignSelf: 'flex-start',
  },
  thoughtToggle: { color: '#64748b', fontSize: 12, fontWeight: '600' },
  thoughtText: { color: '#94a3b8', fontSize: 12, marginTop: 6, fontStyle: 'italic' },
  errorBubble: {
    backgroundColor: '#451a1a',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  errorText: { color: '#fca5a5', fontSize: 13 },
});
