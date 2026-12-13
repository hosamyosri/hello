import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HistoryItem } from '../../components/HistoryItem';
import { Card, PrimaryButton, SectionTitle, tap, type IconName } from '../../components/ui';
import { analyze, detectKind, KIND_META, SAMPLES, type CheckKind } from '../../lib/analyzer';
import { useStore } from '../../lib/store';
import { colors, gradients, radius, shadow } from '../../lib/theme';

const KINDS: CheckKind[] = ['message', 'link', 'phone', 'email'];

export default function CheckScreen() {
  const insets = useSafeAreaInsets();
  const { history, addResult } = useStore();
  const [kind, setKind] = useState<CheckKind>('message');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const stats = useMemo(() => ({
    total: history.length,
    flagged: history.filter((h) => h.verdict !== 'safe').length,
  }), [history]);

  const onPaste = async () => {
    let value = '';
    try {
      value = await Clipboard.getStringAsync();
    } catch {
      // clipboard access can be refused (e.g. some browsers); user can still paste manually
    }
    if (value) {
      setText(value);
      setKind(detectKind(value));
    }
  };

  const onCheck = () => {
    if (!text.trim()) return;
    setLoading(true);
    // brief delay gives a sense of scanning and lets the button animate
    setTimeout(() => {
      const result = analyze(text, kind);
      addResult(result);
      setLoading(false);
      router.push({ pathname: '/result', params: { id: result.id } });
    }, 650);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 18 }]}>
          <View style={styles.blobA} />
          <View style={styles.blobB} />
          <View style={styles.brandRow}>
            <View style={styles.logo}>
              <Ionicons name="shield-half" size={22} color="#fff" />
            </View>
            <Text style={styles.brand}>is<Text style={{ color: '#A5B4FF' }}>Scam</Text>?</Text>
          </View>
          <Text style={styles.heroTitle}>Not sure if it’s a scam?</Text>
          <Text style={styles.heroSub}>Paste any suspicious message, link, phone number or email. We’ll check it instantly.</Text>
          <View style={styles.statsRow}>
            <Stat value={stats.total} label="Checks done" />
            <View style={styles.statDivider} />
            <Stat value={stats.flagged} label="Threats caught" />
            <View style={styles.statDivider} />
            <Stat value="100%" label="On-device" />
          </View>
        </LinearGradient>

        <View style={styles.body}>
          <Card style={styles.checkCard}>
            <View style={styles.segment}>
              {KINDS.map((k) => {
                const active = k === kind;
                return (
                  <Pressable key={k} onPress={() => { tap(); setKind(k); }} style={[styles.segItem, active && styles.segActive]}>
                    <Ionicons name={KIND_META[k].icon as IconName} size={16} color={active ? colors.primary : colors.textMuted} />
                    <Text style={[styles.segText, active && { color: colors.primary }]}>{KIND_META[k].label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.inputWrap}>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder={KIND_META[kind].placeholder}
                placeholderTextColor={colors.textFaint}
                multiline={kind === 'message'}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType={kind === 'phone' ? 'phone-pad' : kind === 'email' ? 'email-address' : kind === 'link' ? 'url' : 'default'}
                style={[styles.input, kind === 'message' ? { minHeight: 130 } : { minHeight: 54 }]}
                textAlignVertical="top"
              />
              <View style={styles.inputActions}>
                {text ? (
                  <Pressable onPress={() => setText('')} style={styles.chipBtn} hitSlop={8}>
                    <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                    <Text style={styles.chipBtnText}>Clear</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={onPaste} style={styles.chipBtn} hitSlop={8}>
                    <Ionicons name="clipboard-outline" size={16} color={colors.primary} />
                    <Text style={[styles.chipBtnText, { color: colors.primary }]}>Paste</Text>
                  </Pressable>
                )}
                <Text style={styles.counter}>{text.length > 0 ? `${text.length} chars` : ''}</Text>
              </View>
            </View>

            <PrimaryButton title={loading ? 'Scanning…' : 'Check now'} icon="scan" onPress={onCheck} disabled={!text.trim()} loading={loading} />
            <View style={styles.privacy}>
              <Ionicons name="lock-closed" size={12} color={colors.textFaint} />
              <Text style={styles.privacyText}>Analysed privately on your device. Nothing is uploaded.</Text>
            </View>
          </Card>

          <SectionTitle>Try an example</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 20 }} style={{ marginHorizontal: -20, paddingLeft: 20 }}>
            {SAMPLES.map((s) => (
              <Pressable key={s.label} onPress={() => { tap(); setKind(s.kind); setText(s.text); }} style={({ pressed }) => [styles.sample, pressed && { opacity: 0.8 }]}>
                <Ionicons name={KIND_META[s.kind].icon as IconName} size={14} color={colors.primary} />
                <Text style={styles.sampleText}>{s.label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={{ height: 18 }} />
          <SectionTitle right={history.length > 0 ? (
            <Pressable onPress={() => router.push('/history')}><Text style={styles.link}>See all</Text></Pressable>
          ) : undefined}>Recent checks</SectionTitle>
          {history.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="sparkles-outline" size={22} color={colors.textFaint} />
              <Text style={styles.emptyText}>Your checks will appear here.</Text>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {history.slice(0, 3).map((h) => <HistoryItem key={h.id} item={h} />)}
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  hero: { paddingHorizontal: 22, paddingBottom: 72, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' },
  blobA: { position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(165,180,255,0.16)', top: -90, right: -80 },
  blobB: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.07)', bottom: -60, left: -40 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  brand: { color: '#fff', fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  heroTitle: { color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 26, letterSpacing: -0.8 },
  heroSub: { color: 'rgba(255,255,255,0.78)', fontSize: 15, lineHeight: 22, marginTop: 8 },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 22, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radius.md, paddingVertical: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  statDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.18)' },
  statValue: { color: '#fff', fontSize: 20, fontWeight: '800' },
  statLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '600', marginTop: 2 },
  body: { paddingHorizontal: 20, marginTop: -52 },
  checkCard: { padding: 16, gap: 14, marginBottom: 20 },
  segment: { flexDirection: 'row', backgroundColor: colors.bg, borderRadius: radius.md, padding: 4 },
  segItem: { flex: 1, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 12 },
  segActive: { backgroundColor: '#fff', ...shadow, shadowOpacity: 0.06, elevation: 2 },
  segText: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  inputWrap: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, backgroundColor: '#FBFCFE' },
  input: { fontSize: 16, color: colors.text, padding: 14, lineHeight: 22 },
  inputActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 10 },
  chipBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.primarySoft },
  chipBtnText: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  counter: { fontSize: 12, color: colors.textFaint },
  privacy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  privacyText: { fontSize: 12, color: colors.textFaint },
  sample: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border },
  sampleText: { fontSize: 13, fontWeight: '700', color: colors.text },
  link: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  empty: { alignItems: 'center', gap: 8, padding: 24, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border },
  emptyText: { color: colors.textMuted, fontSize: 14 },
});
