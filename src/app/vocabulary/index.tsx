import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { BackButton } from '@/components/BackButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { StatTile } from '@/components/StatTile';
import { TextField } from '@/components/TextField';
import { EmptyState } from '@/components/EmptyState';
import { LEVELS, type Level } from '@/features/onboarding/model';
import { VOCAB_WORDS, type VocabCategory, type VocabWord } from '@/features/vocabulary/words';
import { isDue, isMastered } from '@/features/vocabulary/srs';
import { speakEnglish, stopSpeaking } from '@/services/speech';
import { useSettings } from '@/store/settingsStore';
import { useVocab } from '@/store/vocabStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { localDateKey } from '@/utils/date';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';

type LevelFilter = 'ALL' | 'SAVED' | Level;
type CategoryFilter = 'all' | VocabCategory;
const CATEGORIES: CategoryFilter[] = ['all', 'everyday', 'work', 'travel', 'study', 'exams'];
const PAGE_SIZE = 25;

export default function VocabularyScreen() {
  const t = useT();
  const router = useRouter();
  const { colors } = useTheme();
  const showPhonetics = useSettings((s) => s.showPhonetics);
  const progress = useVocab((s) => s.progress);
  const savedIds = useVocab((s) => s.savedIds);
  const toggleSaved = useVocab((s) => s.toggleSaved);
  const [filter, setFilter] = useState<LevelFilter>('ALL');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    setPage(1);
    setExpandedId(null);
  }, [filter, category, query]);

  const todayKey = localDateKey();

  const stats = useMemo(() => {
    let learned = 0;
    let due = 0;
    let mastered = 0;
    for (const card of progress.values()) {
      if (card.totalReviews > 0) learned += 1;
      if (isDue(card, todayKey)) due += 1;
      if (isMastered(card)) mastered += 1;
    }
    return { learned, due, mastered };
  }, [progress, todayKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VOCAB_WORDS.filter((w) => {
      if (filter === 'SAVED') {
        if (!savedIds.has(w.id)) return false;
      } else if (filter !== 'ALL' && w.level !== filter) {
        return false;
      }
      if (category !== 'all' && w.category !== category) return false;
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.meaningAr.includes(q) ||
        w.meaningEn.toLowerCase().includes(q)
      );
    });
  }, [filter, category, query, savedIds]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageWords = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  function getStatus(w: VocabWord): { label: string; color: string } {
    const card = progress.get(w.id);
    if (!card || card.totalReviews === 0) return { label: t.vocab.statusNew, color: colors.textMuted };
    if (isMastered(card)) return { label: t.vocab.statusMastered, color: colors.success };
    if (isDue(card, todayKey)) return { label: t.vocab.statusDue, color: colors.warning };
    return { label: t.vocab.statusLearning, color: colors.secondary };
  }

  const PaginationBar = () =>
    totalPages > 1 ? (
      <View style={[s.pageBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Pressable
          disabled={safePage <= 1}
          onPress={() => setPage((p) => Math.max(1, p - 1))}
          accessibilityRole="button"
          style={[s.pageBtn, { backgroundColor: colors.surfaceAlt, opacity: safePage <= 1 ? 0.4 : 1 }]}
        >
          <AppText variant="caption" style={{ color: colors.secondary }}>{t.vocab.prevPage}</AppText>
        </Pressable>
        <AppText variant="caption" muted>
          {fmt(t.vocab.pageInfo, { page: safePage, total: totalPages })}
        </AppText>
        <Pressable
          disabled={safePage >= totalPages}
          onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
          accessibilityRole="button"
          style={[s.pageBtn, { backgroundColor: colors.surfaceAlt, opacity: safePage >= totalPages ? 0.4 : 1 }]}
        >
          <AppText variant="caption" style={{ color: colors.secondary }}>{t.vocab.nextPage}</AppText>
        </Pressable>
      </View>
    ) : null;

  return (
    <Screen>
      <BackButton />
      <View>
        <AppText variant="title" accessibilityRole="header">{t.vocab.title}</AppText>
        <AppText muted>{t.vocab.subtitle}</AppText>
      </View>

      <View style={s.tiles}>
        <StatTile icon="book-outline" color={colors.secondary} value={String(stats.learned)} label={t.vocab.learned} />
        <StatTile icon="time-outline" color={colors.warning} value={String(stats.due)} label={t.vocab.dueToday} />
        <StatTile icon="checkmark-circle-outline" color={colors.success} value={String(stats.mastered)} label={t.vocab.mastered} />
      </View>

      <Card style={s.ctaCard}>
        <Button
          label={stats.due > 0 ? t.vocab.startReview : t.vocab.practiceMore}
          onPress={() => router.push('/vocabulary/review')}
        />
      </Card>

      <View style={s.bankHeader}>
        <AppText variant="heading">{t.vocab.wordBank}</AppText>
        <View style={[s.countBadge, { backgroundColor: colors.surfaceAlt }]}>
          <AppText variant="caption" style={{ color: colors.secondary }}>
            {fmt(t.vocab.wordCountBadge, { n: filtered.length })}
          </AppText>
        </View>
      </View>

      <TextField
        value={query}
        onChangeText={setQuery}
        placeholder={t.vocab.searchPlaceholder}
        accessibilityLabel={t.vocab.searchPlaceholder}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {(['ALL', 'SAVED', ...LEVELS] as LevelFilter[]).map((lvl) => {
          const active = filter === lvl;
          const label =
            lvl === 'ALL'
              ? t.vocab.filterAll
              : lvl === 'SAVED'
                ? fmt(t.vocab.myWords, { n: savedIds.size })
                : lvl;
          return (
            <Pressable
              key={lvl}
              onPress={() => setFilter(lvl)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                s.chip,
                {
                  backgroundColor: active ? colors.secondary : colors.surfaceAlt,
                  borderColor: active ? colors.secondary : colors.border,
                },
              ]}
            >
              <AppText variant="caption" style={{ color: active ? colors.onSecondary : colors.text }}>
                {label}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setCategory(cat)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                s.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <AppText variant="caption" style={{ color: active ? colors.onPrimary : colors.textMuted }}>
                {t.vocab.categories[cat]}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      {filtered.length === 0 ? (
        <EmptyState
          icon={filter === 'SAVED' && !query.trim() ? 'bookmark-outline' : 'search-outline'}
          title={filter === 'SAVED' && !query.trim() ? t.vocab.noSavedWords : t.vocab.noResults}
        />
      ) : (
        <View style={s.list}>
          <PaginationBar />
          {pageWords.map((w) => {
            const status = getStatus(w);
            const open = expandedId === w.id;
            const isSaved = savedIds.has(w.id);
            return (
              <Pressable
                key={w.id}
                onPress={() => setExpandedId(open ? null : w.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
              >
                <Card style={s.wordCard}>
                  <View style={s.wordTop}>
                    <View style={s.wordMain}>
                      <View style={s.wordTitleRow}>
                        <AppText variant="heading" style={s.ltrText}>{w.word}</AppText>
                        <View style={[s.badge, { backgroundColor: colors.surfaceAlt }]}>
                          <AppText variant="caption" muted>{w.level}</AppText>
                        </View>
                      </View>
                      {showPhonetics ? (
                        <AppText variant="caption" muted style={s.ltrText}>{w.phonetic}</AppText>
                      ) : null}
                      <AppText>{w.meaningAr}</AppText>
                    </View>
                    <View style={s.wordRight}>
                      <View style={s.actionRow}>
                        <Pressable
                          onPress={() => speakEnglish(w.word)}
                          accessibilityRole="button"
                          accessibilityLabel={`${t.vocab.listen}: ${w.word}`}
                          hitSlop={6}
                          style={[s.iconBtn, { backgroundColor: colors.surfaceAlt }]}
                        >
                          <Ionicons name="volume-high-outline" size={18} color={colors.secondary} />
                        </Pressable>
                        <Pressable
                          onPress={() => { void toggleSaved(w.id); }}
                          accessibilityRole="button"
                          accessibilityLabel={isSaved ? t.vocab.savedWord : t.vocab.saveWord}
                          accessibilityState={{ selected: isSaved }}
                          hitSlop={6}
                          style={[s.iconBtn, { backgroundColor: colors.surfaceAlt }]}
                        >
                          <Ionicons
                            name={isSaved ? 'bookmark' : 'bookmark-outline'}
                            size={18}
                            color={isSaved ? colors.accent : colors.textMuted}
                          />
                        </Pressable>
                      </View>
                      <View style={s.statusRow}>
                        <AppText variant="caption" style={{ color: status.color }}>{status.label}</AppText>
                        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
                      </View>
                    </View>
                  </View>

                  {open ? (
                    <View style={[s.exampleBox, { borderTopColor: colors.border }]}>
                      <AppText variant="caption" muted>{t.vocab.pos[w.partOfSpeech]}</AppText>
                      <AppText variant="caption" muted>{w.meaningEn}</AppText>
                      <View style={s.exampleHeader}>
                        <AppText variant="caption" style={{ color: colors.secondary }}>
                          {t.vocab.example}
                        </AppText>
                        <View style={s.audioInlineRow}>
                          <Pressable
                            onPress={() => speakEnglish(w.exampleEn, false)}
                            accessibilityRole="button"
                            accessibilityLabel={t.vocab.listen}
                            style={[s.audioPill, { backgroundColor: colors.surfaceAlt }]}
                          >
                            <Ionicons name="volume-high-outline" size={14} color={colors.secondary} />
                            <AppText variant="caption" style={{ color: colors.secondary }}>{t.vocab.listen}</AppText>
                          </Pressable>
                          <Pressable
                            onPress={() => speakEnglish(w.exampleEn, true)}
                            accessibilityRole="button"
                            accessibilityLabel={t.vocab.listenSlow}
                            style={[s.audioPill, { backgroundColor: colors.surfaceAlt }]}
                          >
                            <Ionicons name="speedometer-outline" size={14} color={colors.textMuted} />
                            <AppText variant="caption" muted>{t.vocab.listenSlow}</AppText>
                          </Pressable>
                        </View>
                      </View>
                      <AppText style={s.ltrText}>{w.exampleEn}</AppText>
                      <AppText muted>{w.exampleAr}</AppText>
                    </View>
                  ) : null}
                </Card>
              </Pressable>
            );
          })}
          <PaginationBar />
        </View>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: 10 },
  ctaCard: { gap: 10 },
  bankHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  countBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  chips: { gap: 8, paddingVertical: 2 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1 },
  list: { gap: 10 },
  pageBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderRadius: radius.md, borderWidth: 1 },
  pageBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.pill },
  wordCard: { gap: 10 },
  wordTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  wordMain: { flex: 1, gap: 2 },
  wordTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  wordRight: { alignItems: 'flex-end', gap: 8 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: { width: 32, height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  exampleBox: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, gap: 4 },
  exampleHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, gap: 8 },
  audioInlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  audioPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  ltrText: { writingDirection: 'ltr', textAlign: 'left' },
});
