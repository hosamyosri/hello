import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RiskGauge } from '../components/RiskGauge';
import { Card, GhostButton, PrimaryButton, SectionTitle } from '../components/ui';
import { KIND_META, VERDICT_COPY, type Severity } from '../lib/analyzer';
import { useStore } from '../lib/store';
import { colors, gradients, radius, verdictTheme } from '../lib/theme';

const SEVERITY: Record<Severity, { color: string; bg: string; label: string }> = {
  high: { color: colors.danger, bg: colors.dangerSoft, label: 'HIGH' },
  medium: { color: '#D97706', bg: colors.warnSoft, label: 'MEDIUM' },
  low: { color: colors.textMuted, bg: '#F1F5F9', label: 'LOW' },
};

export default function ResultScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getResult, ready } = useStore();
  const result = getResult(id ?? '');
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 500, delay: 250, useNativeDriver: true }).start();
  }, [fade]);

  if (!result) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 40 }]}>
        <Text style={{ color: colors.textMuted }}>{ready ? 'This check could not be found.' : 'Loading…'}</Text>
        <GhostButton title="Go back" icon="arrow-back" onPress={() => router.back()} />
      </View>
    );
  }

  const t = verdictTheme[result.verdict];
  const copy = VERDICT_COPY[result.verdict];
  const headerGradient = result.verdict === 'safe'
    ? (['#064E3B', '#047857', '#10B981'] as const)
    : result.verdict === 'suspicious'
      ? (['#4A1D04', '#B45309', '#F59E0B'] as const)
      : (['#3B0A0A', '#991B1B', '#EF4444'] as const);

  const onShare = () => Share.share({
    message: `isScam? check: "${copy.title}" (risk ${result.score}/100) — ${result.category}.\n\nChecked: ${result.input.slice(0, 200)}\n\nStay safe: never share passwords or one-time codes.`,
  }).catch(() => {});

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
        <LinearGradient colors={headerGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <View style={styles.topBar}>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.roundBtn} hitSlop={10}>
              <Ionicons name="chevron-down" size={22} color="#fff" />
            </Pressable>
            <Text style={styles.topTitle}>Scan result</Text>
            <Pressable onPress={onShare} style={styles.roundBtn} hitSlop={10}>
              <Ionicons name="share-outline" size={20} color="#fff" />
            </Pressable>
          </View>

          <View style={{ alignItems: 'center', marginTop: 12 }}>
            <RiskGauge score={result.score} verdict={result.verdict} />
            <View style={styles.verdictPill}>
              <Ionicons name={t.icon} size={18} color="#fff" />
              <Text style={styles.verdictPillText}>{copy.title}</Text>
            </View>
            <Text style={styles.subtitle}>{copy.subtitle}</Text>
            <Text style={styles.category}>{result.category}</Text>
          </View>
        </LinearGradient>

        <Animated.View style={[styles.body, { opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
          <Card style={{ marginTop: -36 }}>
            <View style={styles.inputHead}>
              <Ionicons name={KIND_META[result.kind].icon as any} size={16} color={colors.textMuted} />
              <Text style={styles.inputLabel}>{KIND_META[result.kind].label.toUpperCase()} CHECKED</Text>
            </View>
            <Text style={styles.inputText} numberOfLines={6} selectable>{result.input}</Text>
          </Card>

          {result.signals.length > 0 && (
            <>
              <SectionTitle right={<Text style={styles.count}>{result.signals.length} found</Text>}>Red flags</SectionTitle>
              <View style={{ gap: 10 }}>
                {result.signals.map((s) => {
                  const sv = SEVERITY[s.severity];
                  return (
                    <View key={s.id} style={[styles.flag, { borderLeftColor: sv.color }]}>
                      <View style={styles.flagHead}>
                        <Text style={styles.flagTitle}>{s.title}</Text>
                        <View style={[styles.sev, { backgroundColor: sv.bg }]}>
                          <Text style={[styles.sevText, { color: sv.color }]}>{sv.label}</Text>
                        </View>
                      </View>
                      <Text style={styles.flagDetail}>{s.detail}</Text>
                    </View>
                  );
                })}
              </View>
            </>
          )}

          {result.positives.length > 0 && (
            <>
              <SectionTitle>Good signs</SectionTitle>
              <Card style={{ gap: 10 }}>
                {result.positives.map((p) => (
                  <View key={p} style={styles.listRow}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.safe} />
                    <Text style={styles.listText}>{p}</Text>
                  </View>
                ))}
              </Card>
            </>
          )}

          <SectionTitle>What you should do</SectionTitle>
          <Card style={{ gap: 12, backgroundColor: t.soft, shadowOpacity: 0 }}>
            {result.advice.map((a, i) => (
              <View key={a} style={styles.listRow}>
                <View style={[styles.step, { backgroundColor: t.color }]}><Text style={styles.stepText}>{i + 1}</Text></View>
                <Text style={styles.listText}>{a}</Text>
              </View>
            ))}
          </Card>

          <View style={{ gap: 12, marginTop: 22 }}>
            {result.verdict !== 'safe' && (
              <PrimaryButton
                title="Report this scam"
                icon="megaphone"
                colorsOverride={gradients.dangerous}
                onPress={() => router.push({ pathname: '/report', params: { content: result.input, kind: result.kind } })}
              />
            )}
            <GhostButton title="Check something else" icon="scan" onPress={() => router.replace('/')} />
          </View>

          <Text style={styles.disclaimer}>
            isScam? uses pattern analysis and can’t guarantee accuracy. When in doubt, contact the organisation directly through official channels.
          </Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', gap: 16, backgroundColor: colors.bg },
  header: { paddingHorizontal: 20, paddingBottom: 60, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  roundBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  topTitle: { color: '#fff', fontWeight: '700', fontSize: 16 },
  verdictPill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 18, paddingVertical: 9, borderRadius: radius.pill, marginTop: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  verdictPillText: { color: '#fff', fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  subtitle: { color: 'rgba(255,255,255,0.85)', fontSize: 14, marginTop: 8 },
  category: { color: '#fff', fontSize: 13, fontWeight: '700', marginTop: 6, opacity: 0.9, textTransform: 'uppercase', letterSpacing: 1 },
  body: { paddingHorizontal: 20 },
  inputHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  inputLabel: { fontSize: 11, fontWeight: '800', color: colors.textMuted, letterSpacing: 1 },
  inputText: { fontSize: 15, color: colors.text, lineHeight: 22 },
  count: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  flag: { backgroundColor: '#fff', borderRadius: radius.md, padding: 14, borderLeftWidth: 4, borderWidth: 1, borderColor: colors.border },
  flagHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  flagTitle: { fontSize: 15, fontWeight: '700', color: colors.text, flex: 1 },
  sev: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  sevText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  flagDetail: { fontSize: 13.5, color: colors.textMuted, marginTop: 6, lineHeight: 19 },
  listRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  listText: { flex: 1, fontSize: 14.5, color: colors.text, lineHeight: 21 },
  step: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  stepText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  disclaimer: { fontSize: 12, color: colors.textFaint, textAlign: 'center', marginTop: 22, lineHeight: 17, paddingHorizontal: 10 },
});
