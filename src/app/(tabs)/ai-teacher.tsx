import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { useRouter } from 'expo-router';
import { isLiveAiConfigured, type TeacherMode } from '@/features/ai-teacher/service';
import { useProfile } from '@/store/profileStore';
import { useSettings } from '@/store/settingsStore';
import { useTeacher } from '@/store/teacherStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { font } from '@/theme/fonts';
import { useT } from '@/i18n';

const MODES: TeacherMode[] = ['chat', 'correct', 'explain', 'roleplay'];

export default function AiTeacherScreen() {
  const t = useT();
  const router = useRouter();
  const geminiApiKey = useSettings((s) => s.geminiApiKey);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const profile = useProfile((s) => s.profile);
  const messages = useTeacher((s) => s.messages);
  const sending = useTeacher((s) => s.sending);
  const error = useTeacher((s) => s.error);
  const send = useTeacher((s) => s.send);
  const clear = useTeacher((s) => s.clear);

  const [mode, setMode] = useState<TeacherMode>('chat');
  const [input, setInput] = useState('');
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    });
    return () => sub.remove();
  }, []);

  const extra = Constants.expoConfig?.extra as { aiProxyUrl?: string } | undefined;
  const liveProxy = isLiveAiConfigured(geminiApiKey, extra?.aiProxyUrl);

  async function handleSend(textOverride?: string) {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;
    if (!textOverride) setInput('');
    await send(text, mode, profile, lang);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  }

  return (
    <KeyboardAvoidingView
      style={[s.flex, { backgroundColor: colors.bg, paddingTop: insets.top + 12 }]}
      behavior="padding"
      keyboardVerticalOffset={Platform.OS === 'ios' ? 84 : 0}
    >
      <View style={s.header}>
        <View style={s.headerLeft}>
          <AppText variant="title" accessibilityRole="header">{t.aiTeacher.title}</AppText>
          <View style={[s.statusPill, { backgroundColor: colors.surfaceAlt }]}>
            <View style={[s.dot, { backgroundColor: liveProxy ? colors.success : colors.warning }]} />
            <AppText variant="caption" style={{ color: liveProxy ? colors.success : colors.warning }}>
              {liveProxy ? t.aiTeacher.liveBadge : t.aiTeacher.demoBadge}
            </AppText>
          </View>
        </View>
        {messages.length > 0 ? (
          <Pressable
            onPress={() => { void clear(); }}
            accessibilityRole="button"
            accessibilityLabel={t.aiTeacher.clear}
            style={[s.clearBtn, { backgroundColor: colors.surfaceAlt }]}
          >
            <AppText variant="caption" muted>{t.aiTeacher.clear}</AppText>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.modesScroll}
        contentContainerStyle={s.modesRow}
      >
        {MODES.map((m) => {
          const active = mode === m;
          return (
            <Pressable
              key={m}
              onPress={() => setMode(m)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                s.modeChip,
                {
                  backgroundColor: active ? colors.secondary : colors.surfaceAlt,
                  borderColor: active ? colors.secondary : colors.border,
                },
              ]}
            >
              <AppText variant="caption" style={{ color: active ? colors.onSecondary : colors.text }}>
                {t.aiTeacher.modes[m]}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        ref={scrollRef}
        style={s.flex}
        contentContainerStyle={s.chatContent}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {!liveProxy ? (
          <Card style={[s.noticeCard, { borderColor: colors.warning, borderWidth: 1 }]}>
            <AppText variant="caption" muted>{t.aiTeacher.demoNotice}</AppText>
            <Pressable onPress={() => router.push('/(tabs)/profile')} accessibilityRole="button" style={{ marginTop: 6 }}>
              <AppText variant="caption" style={{ color: colors.secondary }}>{t.aiTeacher.configureGemini}</AppText>
            </Pressable>
          </Card>
        ) : null}
        {error ? (
          <Card style={[s.noticeCard, { borderColor: colors.danger, borderWidth: 1 }]}>
            <AppText variant="caption" style={{ color: colors.danger }}>{error}</AppText>
          </Card>
        ) : null}

        {messages.length === 0 ? (
          <Card style={s.welcomeCard}>
            <View style={[s.welcomeIcon, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="sparkles-outline" size={28} color={colors.secondary} />
            </View>
            <AppText variant="heading" style={s.center}>{t.aiTeacher.welcomeTitle}</AppText>
            <AppText variant="caption" muted style={s.center}>{t.aiTeacher.welcomeBody}</AppText>

            <Pressable
              onPress={() => { void handleSend(t.aiTeacher.starters[mode]); }}
              style={[s.starterBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
              accessibilityRole="button"
            >
              <AppText variant="caption" style={{ color: colors.secondary }}>
                {t.aiTeacher.starters[mode]}
              </AppText>
            </Pressable>
          </Card>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <View
                key={msg.id}
                style={[
                  s.bubble,
                  isUser
                    ? [s.userBubble, { backgroundColor: colors.secondary }]
                    : [s.assistantBubble, { backgroundColor: colors.surface, borderColor: colors.border }],
                ]}
              >
                <AppText style={{ color: isUser ? colors.onSecondary : colors.text }}>
                  {msg.content}
                </AppText>
                <View style={s.bubbleMeta}>
                  <AppText
                    variant="caption"
                    style={{ color: isUser ? colors.onSecondary : colors.textMuted, opacity: 0.75 }}
                  >
                    {t.aiTeacher.modes[msg.mode]}
                    {!isUser && msg.isDemo ? ` · ${t.aiTeacher.demoBadge}` : ''}
                  </AppText>
                </View>
              </View>
            );
          })
        )}

        {sending ? (
          <View style={[s.bubble, s.assistantBubble, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ActivityIndicator color={colors.secondary} size="small" />
          </View>
        ) : null}
      </ScrollView>

      <View style={[s.composer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={t.aiTeacher.placeholder}
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={500}
          style={[s.input, { color: colors.text, backgroundColor: colors.surfaceAlt }]}
        />
        <Pressable
          disabled={!input.trim() || sending}
          onPress={() => { void handleSend(); }}
          accessibilityRole="button"
          accessibilityLabel={t.aiTeacher.send}
          style={[
            s.sendBtn,
            { backgroundColor: colors.secondary, opacity: !input.trim() || sending ? 0.45 : 1 },
          ]}
        >
          <Ionicons name="send" size={18} color={colors.onSecondary} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  dot: { width: 7, height: 7, borderRadius: 4 },
  clearBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  modesScroll: { maxHeight: 48, marginTop: 10 },
  modesRow: { paddingHorizontal: 20, gap: 8, alignItems: 'center' },
  modeChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1 },
  chatContent: { padding: 20, gap: 12, paddingBottom: 20 },
  noticeCard: { paddingVertical: 10 },
  welcomeCard: { alignItems: 'center', paddingVertical: 24, gap: 10 },
  welcomeIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  starterBtn: { marginTop: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1 },
  bubble: { maxWidth: '86%', padding: 14, borderRadius: radius.md, gap: 6 },
  userBubble: { alignSelf: 'flex-end' },
  assistantBubble: { alignSelf: 'flex-start', borderWidth: 1 },
  bubbleMeta: { flexDirection: 'row', justifyContent: 'flex-end' },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, padding: 12, borderTopWidth: 1 },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: font.regular,
    fontSize: 15,
  },
  sendBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
});
