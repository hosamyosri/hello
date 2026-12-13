import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { LayoutAnimation, Platform, Pressable, ScrollView, StyleSheet, Text, UIManager, View } from 'react-native';
import { PageHeader } from '../../components/PageHeader';
import { Card, IconBadge, SectionTitle, tap, type IconName } from '../../components/ui';
import { colors, radius } from '../../lib/theme';

if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

const GOLDEN_RULES: { icon: IconName; text: string }[] = [
  { icon: 'key', text: 'Never share passwords, PINs or one-time codes.' },
  { icon: 'time', text: 'Slow down. Urgency is a scammer’s best weapon.' },
  { icon: 'call', text: 'Verify by contacting the company yourself.' },
  { icon: 'card', text: 'No real business asks for gift cards or crypto.' },
];

const SCAM_TYPES: { icon: IconName; color: string; bg: string; title: string; summary: string; signs: string[] }[] = [
  {
    icon: 'cube', color: '#7C3AED', bg: '#F3EEFF', title: 'Fake delivery SMS',
    summary: 'A text says your parcel is held and asks for a small fee or address update.',
    signs: ['Tiny fee like $1.99 to "release" a parcel', 'Link to a non-official site', 'You weren’t expecting a delivery'],
  },
  {
    icon: 'business', color: '#2563EB', bg: '#EAF1FF', title: 'Bank & account phishing',
    summary: 'Claims your account is locked and you must log in or confirm a code to fix it.',
    signs: ['Asks for OTP / verification code', 'Threatens suspension', 'Link looks like your bank but isn’t'],
  },
  {
    icon: 'heart', color: '#DB2777', bg: '#FDECF5', title: '"Hi Mum" & family scams',
    summary: 'Someone claims to be your child on a new number and urgently needs money.',
    signs: ['Unknown number, "lost my phone"', 'Urgent money request', 'Asks you to keep it secret'],
  },
  {
    icon: 'trending-up', color: '#059669', bg: '#E7F8F1', title: 'Investment & crypto',
    summary: 'Promises of guaranteed high returns, trading bots, or doubling your money.',
    signs: ['"Guaranteed" or "risk-free" profit', 'Pressure to invest quickly', 'Pay in crypto only'],
  },
  {
    icon: 'briefcase', color: '#D97706', bg: '#FFF5E1', title: 'Fake jobs',
    summary: 'Easy, well-paid remote tasks — then you’re asked to pay to unlock earnings.',
    signs: ['Paid to "like" videos or rate products', 'Recruiter on WhatsApp/Telegram', 'You must deposit money first'],
  },
  {
    icon: 'gift', color: '#DC2626', bg: '#FDECEC', title: 'Prizes & lotteries',
    summary: 'You “won” something you never entered and must pay a fee to claim it.',
    signs: ['You never entered a contest', 'Fee to claim a prize', 'Requests personal details'],
  },
  {
    icon: 'headset', color: '#0891B2', bg: '#E6F7FB', title: 'Tech support scams',
    summary: 'Pop-ups or calls saying your device is infected and you must call "support".',
    signs: ['Unsolicited call from "Microsoft/Apple"', 'Asks to install remote-access apps', 'Payment for fake repairs'],
  },
];

export default function LearnScreen() {
  const [open, setOpen] = useState<string | null>(SCAM_TYPES[0].title);
  const toggle = (t: string) => {
    tap();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((o) => (o === t ? null : t));
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 40 }}>
      <PageHeader title="Stay scam-smart" subtitle="Learn the tricks scammers use so you can spot them first." />
      <View style={{ padding: 20 }}>
        <SectionTitle>Golden rules</SectionTitle>
        <View style={styles.grid}>
          {GOLDEN_RULES.map((r) => (
            <View key={r.text} style={styles.rule}>
              <IconBadge name={r.icon} color={colors.primary} bg={colors.primarySoft} size={36} />
              <Text style={styles.ruleText}>{r.text}</Text>
            </View>
          ))}
        </View>

        <SectionTitle>Common scams</SectionTitle>
        <View style={{ gap: 12 }}>
          {SCAM_TYPES.map((s) => {
            const isOpen = open === s.title;
            return (
              <Card key={s.title} style={{ padding: 0 }}>
                <Pressable onPress={() => toggle(s.title)} style={styles.scamHead}>
                  <IconBadge name={s.icon} color={s.color} bg={s.bg} size={46} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.scamTitle}>{s.title}</Text>
                    <Text style={styles.scamSummary} numberOfLines={isOpen ? undefined : 1}>{s.summary}</Text>
                  </View>
                  <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textFaint} />
                </Pressable>
                {isOpen && (
                  <View style={styles.signs}>
                    <Text style={[styles.signsTitle, { color: s.color }]}>WARNING SIGNS</Text>
                    {s.signs.map((sign) => (
                      <View key={sign} style={styles.signRow}>
                        <View style={[styles.dot, { backgroundColor: s.color }]} />
                        <Text style={styles.signText}>{sign}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </Card>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  rule: { width: '48.5%', flexGrow: 1, flexBasis: '46%', backgroundColor: '#fff', borderRadius: radius.md, padding: 14, gap: 10, borderWidth: 1, borderColor: colors.border },
  ruleText: { fontSize: 13.5, fontWeight: '600', color: colors.text, lineHeight: 19 },
  scamHead: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  scamTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  scamSummary: { fontSize: 13.5, color: colors.textMuted, marginTop: 3, lineHeight: 19 },
  signs: { paddingHorizontal: 16, paddingBottom: 16, gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14, marginHorizontal: 0 },
  signsTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  signRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  signText: { fontSize: 14, color: colors.text, flex: 1 },
});
