import { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '@/constants/theme';
import { streamCoachMessage, QUICK_REPLIES } from '@/lib/anthropic';
import { Message } from '@/types';

const WELCOME_MESSAGE: Message = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hi! I'm Dr. Tonymon's AI health coach. I'm here to answer questions about spinal health, chiropractic care, posture, and overall wellness.\n\nWhat can I help you with today?",
  timestamp: new Date(),
};

function TypingIndicator() {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animate = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.delay(600 - delay),
        ])
      );

    const a1 = animate(dot1, 0);
    const a2 = animate(dot2, 200);
    const a3 = animate(dot3, 400);
    a1.start(); a2.start(); a3.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, [dot1, dot2, dot3]);

  const dotStyle = (anim: Animated.Value) => ({
    opacity: anim,
    transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
  });

  return (
    <View style={styles.bubbleAI}>
      <View style={styles.typingRow}>
        {[dot1, dot2, dot3].map((dot, i) => (
          <Animated.View key={i} style={[styles.typingDot, dotStyle(dot)]} />
        ))}
      </View>
    </View>
  );
}

type ChatBubbleProps = { message: Message };

function ChatBubble({ message }: ChatBubbleProps) {
  const isUser = message.role === 'user';
  return (
    <View style={[styles.bubbleWrapper, isUser ? styles.bubbleWrapperUser : styles.bubbleWrapperAI]}>
      {!isUser && (
        <View style={styles.avatarDot}>
          <Text style={styles.avatarEmoji}>🤖</Text>
        </View>
      )}
      <View style={[isUser ? styles.bubbleUser : styles.bubbleAI]}>
        <Text style={[styles.bubbleText, isUser ? styles.bubbleTextUser : styles.bubbleTextAI]}>
          {message.content}
        </Text>
        <Text style={[styles.bubbleTime, isUser ? styles.bubbleTimeUser : styles.bubbleTimeAI]}>
          {message.timestamp.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
        </Text>
      </View>
    </View>
  );
}

export default function CoachScreen() {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [showQuickReplies, setShowQuickReplies] = useState(true);
  const flatListRef = useRef<FlatList>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isStreaming) return;

      setInput('');
      setShowQuickReplies(false);

      const userMessage: Message = {
        id: Date.now().toString(),
        role: 'user',
        content: trimmed,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsStreaming(true);
      setStreamingContent('');
      scrollToBottom();

      const history = [...messages, userMessage];

      let accumulated = '';

      await streamCoachMessage(
        history,
        (token) => {
          accumulated += token;
          setStreamingContent(accumulated);
          scrollToBottom();
        },
        (fullText) => {
          const aiMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: fullText,
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, aiMessage]);
          setIsStreaming(false);
          setStreamingContent('');
          scrollToBottom();
        },
        (_error) => {
          const errorMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: "I'm having trouble connecting right now. Please try again in a moment.",
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, errorMessage]);
          setIsStreaming(false);
          setStreamingContent('');
        }
      );
    },
    [isStreaming, messages, scrollToBottom]
  );

  const handleQuickReply = useCallback(
    (reply: string) => sendMessage(reply),
    [sendMessage]
  );

  const renderItem = useCallback(
    ({ item }: { item: Message }) => <ChatBubble message={item} />,
    []
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerAvatar}>
              <Text style={{ fontSize: 20 }}>🤖</Text>
            </View>
            <View>
              <Text style={styles.headerTitle}>AI Health Coach</Text>
              <Text style={styles.headerSub}>Powered by Dr. Tonymon</Text>
            </View>
          </View>
          <View style={styles.onlineDot} />
        </View>

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={scrollToBottom}
          ListFooterComponent={
            isStreaming ? (
              streamingContent ? (
                <View style={styles.bubbleWrapperAI}>
                  <View style={styles.avatarDot}>
                    <Text style={styles.avatarEmoji}>🤖</Text>
                  </View>
                  <View style={styles.bubbleAI}>
                    <Text style={styles.bubbleTextAI}>{streamingContent}</Text>
                    <ActivityIndicator
                      size="small"
                      color={COLORS.accent}
                      style={{ marginTop: 4 }}
                    />
                  </View>
                </View>
              ) : (
                <View style={styles.bubbleWrapperAI}>
                  <View style={styles.avatarDot}>
                    <Text style={styles.avatarEmoji}>🤖</Text>
                  </View>
                  <TypingIndicator />
                </View>
              )
            ) : null
          }
        />

        {/* Quick Replies */}
        {showQuickReplies && (
          <View style={styles.quickRepliesContainer}>
            <FlatList
              horizontal
              data={QUICK_REPLIES}
              keyExtractor={(item) => item}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickRepliesList}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.quickReplyChip}
                  onPress={() => handleQuickReply(item)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.quickReplyText}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        )}

        {/* Input */}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask about your health..."
            placeholderTextColor={COLORS.textMuted}
            multiline
            maxLength={500}
            returnKeyType="default"
            editable={!isStreaming}
          />
          <TouchableOpacity
            style={[styles.sendButton, (!input.trim() || isStreaming) && styles.sendButtonDisabled]}
            onPress={() => sendMessage(input)}
            activeOpacity={0.8}
            disabled={!input.trim() || isStreaming}
          >
            <Ionicons name="send" size={18} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
  },
  headerTitle: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  headerSub: {
    fontFamily: FONTS.figtree,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  onlineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.success,
  },

  // Messages
  messageList: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  bubbleWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: SPACING.xs,
    marginVertical: 2,
  },
  bubbleWrapperUser: { justifyContent: 'flex-end' },
  bubbleWrapperAI: { justifyContent: 'flex-start' },
  avatarDot: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    flexShrink: 0,
  },
  avatarEmoji: { fontSize: 16 },
  bubbleAI: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderBottomLeftRadius: 4,
    padding: SPACING.sm + 4,
    maxWidth: '75%',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  bubbleUser: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.lg,
    borderBottomRightRadius: 4,
    padding: SPACING.sm + 4,
    maxWidth: '75%',
  },
  bubbleText: {
    fontFamily: FONTS.figtree,
    fontSize: 14,
    lineHeight: 20,
  },
  bubbleTextAI: { color: COLORS.textPrimary },
  bubbleTextUser: { color: COLORS.white },
  bubbleTime: {
    fontFamily: FONTS.figtree,
    fontSize: 10,
    marginTop: 4,
  },
  bubbleTimeAI: { color: COLORS.textMuted },
  bubbleTimeUser: { color: 'rgba(255,255,255,0.6)' },

  // Typing indicator
  typingRow: {
    flexDirection: 'row',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  typingDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.textSecondary,
  },

  // Quick replies
  quickRepliesContainer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: SPACING.sm,
  },
  quickRepliesList: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
  },
  quickReplyChip: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm + 4,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickReplyText: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 13,
    color: COLORS.textPrimary,
  },

  // Input
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: Platform.OS === 'ios' ? SPACING.sm + 2 : SPACING.sm,
    fontFamily: FONTS.figtree,
    fontSize: 14,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.elevated,
  },
});
