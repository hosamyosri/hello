import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { KIND_META, VERDICT_COPY, type AnalysisResult } from '../lib/analyzer';
import { timeAgo } from '../lib/store';
import { colors, radius, verdictTheme } from '../lib/theme';
import { IconBadge, tap, type IconName } from './ui';

export function HistoryItem({ item }: { item: AnalysisResult }) {
  const t = verdictTheme[item.verdict];
  return (
    <Pressable
      onPress={() => { tap(); router.push({ pathname: '/result', params: { id: item.id } }); }}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}
    >
      <IconBadge name={KIND_META[item.kind].icon as IconName} color={t.color} bg={t.soft} size={44} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={styles.title}>{item.input}</Text>
        <View style={styles.meta}>
          <View style={[styles.pill, { backgroundColor: t.soft }]}>
            <Text style={[styles.pillText, { color: t.color }]}>{VERDICT_COPY[item.verdict].title}</Text>
          </View>
          <Text style={styles.time} numberOfLines={1}>{KIND_META[item.kind].label} · {timeAgo(item.createdAt)}</Text>
        </View>
      </View>
      <Text style={[styles.score, { color: t.color }]}>{item.score}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  pillText: { fontSize: 11, fontWeight: '800' },
  time: { fontSize: 12, color: colors.textMuted, flexShrink: 1 },
  score: { fontSize: 20, fontWeight: '800' },
});
