import React, { useRef, useCallback } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { useStore } from '../store';
import { MessageBubble } from './MessageBubble';
import type { ChatHistoryItem } from '../types';

export function MessageList() {
  const chatHistory = useStore((s) => s.chatHistory);
  const currentAssistantText = useStore((s) => s.currentAssistantText);
  const currentThoughtText = useStore((s) => s.currentThoughtText);
  const isProcessing = useStore((s) => s.isProcessing);
  const listRef = useRef<FlatList>(null);

  // Build display data: existing messages + streaming content
  const displayData = useCallback(() => {
    const items: (ChatHistoryItem | { type: 'streaming'; text: string; thoughts: string; id: string })[] = [...chatHistory];
    if (isProcessing && (currentAssistantText || currentThoughtText)) {
      items.push({
        type: 'streaming',
        text: currentAssistantText,
        thoughts: currentThoughtText,
        id: 'streaming',
      });
    }
    return items;
  }, [chatHistory, isProcessing, currentAssistantText, currentThoughtText]);

  const data = displayData();

  return (
    <FlatList
      ref={listRef}
      data={data}
      keyExtractor={(item) => item.id}
      style={styles.list}
      contentContainerStyle={styles.content}
      inverted={false}
      onContentSizeChange={() => {
        if (data.length > 0) {
          listRef.current?.scrollToEnd({ animated: true });
        }
      }}
      renderItem={({ item }) => {
        if (item.type === 'streaming') {
          return (
            <MessageBubble
              type="assistant"
              text={item.text}
              thoughts={item.thoughts}
              isStreaming
            />
          );
        }
        return (
          <MessageBubble
            type={item.type}
            text={'text' in item ? item.text : undefined}
            thoughts={'thoughts' in item ? item.thoughts : undefined}
            message={'message' in item ? item.message : undefined}
          />
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  content: { padding: 16, paddingBottom: 8 },
});
