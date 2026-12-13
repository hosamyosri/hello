import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { PageHeader } from '../../components/PageHeader';
import { Card, GhostButton, PrimaryButton, SectionTitle, tap, type IconName } from '../../components/ui';
import { KIND_META, type CheckKind } from '../../lib/analyzer';
import { timeAgo, useStore } from '../../lib/store';
import { colors, radius } from '../../lib/theme';

const CHANNELS: { key: string; icon: IconName }[] = [
  { key: 'SMS', icon: 'chatbox-ellipses-outline' },
  { key: 'WhatsApp', icon: 'logo-whatsapp' },
  { key: 'Email', icon: 'mail-outline' },
  { key: 'Phone call', icon: 'call-outline' },
  { key: 'Social media', icon: 'people-outline' },
  { key: 'Website', icon: 'globe-outline' },
];

export default function ReportScreen() {
  const params = useLocalSearchParams<{ content?: string; kind?: CheckKind }>();
  const { reports, addReport } = useStore();
  const [content, setContent] = useState('');
  const [kind, setKind] = useState<CheckKind>('message');
  const [channel, setChannel] = useState('SMS');
  const [notes, setNotes] = useState('');
  const [lostMoney, setLostMoney] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (params.content) {
      setContent(params.content);
      setSubmitted(false);
    }
    if (params.kind) setKind(params.kind);
  }, [params.content, params.kind]);

  const submit = () => {
    addReport({ kind, content: content.trim(), channel, notes: notes.trim(), lostMoney });
    setSubmitted(true);
    setContent(''); setNotes(''); setLostMoney(false);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <PageHeader title="Report a scam" subtitle="Help protect others by reporting scams you’ve received." />

        <View style={{ padding: 20 }}>
          {submitted && (
            <View style={styles.success}>
              <Ionicons name="checkmark-circle" size={28} color={colors.safe} />
              <View style={{ flex: 1 }}>
                <Text style={styles.successTitle}>Thank you for reporting!</Text>
                <Text style={styles.successText}>Your report was saved. Every report helps keep people safe.</Text>
              </View>
            </View>
          )}

          <Card style={{ gap: 16 }}>
            <View>
              <Text style={styles.label}>What did you receive?</Text>
              <View style={styles.kindRow}>
                {(Object.keys(KIND_META) as CheckKind[]).map((k) => (
                  <Pressable key={k} onPress={() => { tap(); setKind(k); }} style={[styles.kind, kind === k && styles.kindActive]}>
                    <Ionicons name={KIND_META[k].icon as IconName} size={18} color={kind === k ? '#fff' : colors.textMuted} />
                    <Text style={[styles.kindText, kind === k && { color: '#fff' }]}>{KIND_META[k].label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View>
              <Text style={styles.label}>Scam content</Text>
              <TextInput
                value={content}
                onChangeText={setContent}
                placeholder={KIND_META[kind].placeholder}
                placeholderTextColor={colors.textFaint}
                multiline
                autoCapitalize="none"
                style={[styles.input, { minHeight: 100 }]}
                textAlignVertical="top"
              />
            </View>

            <View>
              <Text style={styles.label}>Where did it come from?</Text>
              <View style={styles.chips}>
                {CHANNELS.map((c) => {
                  const active = c.key === channel;
                  return (
                    <Pressable key={c.key} onPress={() => { tap(); setChannel(c.key); }} style={[styles.chip, active && styles.chipActive]}>
                      <Ionicons name={c.icon} size={15} color={active ? colors.primary : colors.textMuted} />
                      <Text style={[styles.chipText, active && { color: colors.primary }]}>{c.key}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View>
              <Text style={styles.label}>Extra details <Text style={{ color: colors.textFaint, fontWeight: '500' }}>(optional)</Text></Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Who did they pretend to be? What did they ask for?"
                placeholderTextColor={colors.textFaint}
                multiline
                style={[styles.input, { minHeight: 70 }]}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>I lost money or shared details</Text>
                <Text style={styles.switchSub}>We’ll show you urgent next steps.</Text>
              </View>
              <Switch value={lostMoney} onValueChange={setLostMoney} trackColor={{ true: colors.danger, false: colors.border }} thumbColor="#fff" />
            </View>

            {lostMoney && (
              <View style={styles.urgent}>
                <Text style={styles.urgentTitle}>Act quickly:</Text>
                {[
                  'Call your bank using the number on the back of your card.',
                  'Change passwords for any account you shared, and enable 2-step verification.',
                  'Report the fraud to your local police or national fraud centre.',
                ].map((s) => (
                  <View key={s} style={{ flexDirection: 'row', gap: 8 }}>
                    <Ionicons name="alert-circle" size={16} color={colors.danger} style={{ marginTop: 2 }} />
                    <Text style={styles.urgentText}>{s}</Text>
                  </View>
                ))}
              </View>
            )}

            <PrimaryButton title="Submit report" icon="send" onPress={submit} disabled={!content.trim()} />
          </Card>

          {reports.length > 0 && (
            <>
              <SectionTitle right={<Text style={styles.count}>{reports.length}</Text>}>Your reports</SectionTitle>
              <View style={{ gap: 10 }}>
                {reports.slice(0, 10).map((r) => (
                  <View key={r.id} style={styles.reportRow}>
                    <Ionicons name={KIND_META[r.kind].icon as IconName} size={18} color={colors.primary} />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={styles.reportText}>{r.content}</Text>
                      <Text style={styles.reportMeta}>{r.channel} · {timeAgo(r.createdAt)}</Text>
                    </View>
                    <Ionicons name="checkmark-done" size={18} color={colors.safe} />
                  </View>
                ))}
              </View>
            </>
          )}

          <SectionTitle>Official reporting</SectionTitle>
          <Card style={{ gap: 10 }}>
            <Text style={styles.offText}>You can also forward scam text messages to your mobile carrier’s spam number (e.g. 7726 in the US & UK) and report fraud to your national authorities.</Text>
            <GhostButton title="Report done? Check another" icon="scan" onPress={() => setSubmitted(false)} />
          </Card>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  label: { fontSize: 14, fontWeight: '800', color: colors.text, marginBottom: 8 },
  kindRow: { flexDirection: 'row', gap: 8 },
  kind: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, borderRadius: radius.md, backgroundColor: colors.bg },
  kindActive: { backgroundColor: colors.primary },
  kindText: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: 14, fontSize: 15, color: colors.text, backgroundColor: '#FBFCFE' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  chipText: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  switchSub: { fontSize: 12.5, color: colors.textMuted, marginTop: 2 },
  urgent: { backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: 14, gap: 8 },
  urgentTitle: { fontSize: 14, fontWeight: '800', color: colors.danger },
  urgentText: { flex: 1, fontSize: 13.5, color: colors.text, lineHeight: 19 },
  success: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: colors.safeSoft, borderRadius: radius.md, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#A7F3D0' },
  successTitle: { fontSize: 15, fontWeight: '800', color: '#065F46' },
  successText: { fontSize: 13, color: '#047857', marginTop: 2 },
  count: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  reportRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  reportText: { fontSize: 14.5, fontWeight: '600', color: colors.text },
  reportMeta: { fontSize: 12, color: colors.textMuted, marginTop: 3 },
  offText: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
});
