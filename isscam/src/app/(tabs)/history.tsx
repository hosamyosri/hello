import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { HistoryItem } from '../../components/HistoryItem';
import { PageHeader } from '../../components/PageHeader';
import { PrimaryButton, tap } from '../../components/ui';
import type { Verdict } from '../../lib/analyzer';
import { useStore } from '../../lib/store';
import { colors, radius, verdictTheme } from '../../lib/theme';

type Filter = 'all' | Verdict;
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'dangerous', label: 'Scams' },
  { key: 'suspicious', label: 'Suspicious' },
  { key: 'safe', label: 'Safe' },
];

export default function HistoryScreen() {
  const { history, clearHistory } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const data = useMemo(() => (filter === 'all' ? history : history.filter((h) => h.verdict === filter)), [history, filter]);
  const counts = useMemo(() => ({
    dangerous: history.filter((h) => h.verdict === 'dangerous').length,
    suspicious: history.filter((h) => h.verdict === 'suspicious').length,
    safe: history.filter((h) => h.verdict === 'safe').length,
  }), [history]);

  const onClear = () => {
    if (Platform.OS === 'web') { clearHistory(); return; }
    Alert.alert('Clear history?', 'This removes all your past checks from this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearHistory },
    ]);
  };

  return (
    <View style={styles.screen}>
      <PageHeader
        title="History"
        subtitle="Everything you’ve checked, stored only on this device."
        right={history.length > 0 ? (
          <Pressable onPress={onClear} style={styles.clear} hitSlop={8}>
            <Ionicons name="trash-outline" size={18} color="#fff" />
          </Pressable>
        ) : undefined}
      />

      {history.length > 0 && (
        <View style={styles.summary}>
          {(['dangerous', 'suspicious', 'safe'] as Verdict[]).map((v) => (
            <View key={v} style={[styles.sumCard, { backgroundColor: verdictTheme[v].soft }]}>
              <Ionicons name={verdictTheme[v].icon} size={18} color={verdictTheme[v].color} />
              <Text style={[styles.sumValue, { color: verdictTheme[v].color }]}>{counts[v]}</Text>
              <Text style={styles.sumLabel}>{v === 'dangerous' ? 'Scams' : v === 'suspicious' ? 'Suspicious' : 'Safe'}</Text>
            </View>
          ))}
        </View>
      )}

      <FlatList
        data={data}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 10, flexGrow: 1 }}
        ListHeaderComponent={history.length > 0 ? (
          <View style={styles.filters}>
            {FILTERS.map((f) => {
              const active = f.key === filter;
              return (
                <Pressable key={f.key} onPress={() => { tap(); setFilter(f.key); }} style={[styles.filter, active && styles.filterActive]}>
                  <Text style={[styles.filterText, active && { color: '#fff' }]}>{f.label}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : undefined}
        renderItem={({ item }) => <HistoryItem item={item} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Ionicons name="time-outline" size={34} color={colors.primary} /></View>
            <Text style={styles.emptyTitle}>{history.length ? 'Nothing here' : 'No checks yet'}</Text>
            <Text style={styles.emptyText}>{history.length ? 'No checks match this filter.' : 'When you check a message, link or number it will show up here.'}</Text>
            {!history.length && <PrimaryButton title="Run your first check" icon="scan" onPress={() => router.push('/')} style={{ alignSelf: 'stretch', marginTop: 8 }} />}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  clear: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  summary: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginTop: 16 },
  sumCard: { flex: 1, borderRadius: radius.md, padding: 12, alignItems: 'flex-start', gap: 2 },
  sumValue: { fontSize: 22, fontWeight: '800', marginTop: 4 },
  sumLabel: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  filters: { flexDirection: 'row', gap: 8, marginBottom: 6, marginTop: 6 },
  filter: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border },
  filterActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, gap: 8 },
  emptyIcon: { width: 72, height: 72, borderRadius: 24, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 19, fontWeight: '800', color: colors.text },
  emptyText: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
});
