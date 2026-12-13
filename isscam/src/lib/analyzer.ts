/**
 * isScam? on-device analysis engine.
 *
 * Runs entirely offline using weighted heuristics that look for the
 * patterns most common in phishing SMS, scam links, fake support
 * numbers and fraudulent emails. Every signal that fires is returned
 * so the user can see *why* something was flagged.
 */

export type CheckKind = 'message' | 'link' | 'phone' | 'email';
export type Verdict = 'safe' | 'suspicious' | 'dangerous';
export type Severity = 'low' | 'medium' | 'high';

export interface Signal {
  id: string;
  title: string;
  detail: string;
  severity: Severity;
  weight: number;
}

export interface AnalysisResult {
  id: string;
  kind: CheckKind;
  input: string;
  score: number; // 0 – 100, higher = riskier
  verdict: Verdict;
  category: string;
  signals: Signal[];
  positives: string[];
  advice: string[];
  createdAt: number;
}

// ---------------------------------------------------------------------------
// Reference data
// ---------------------------------------------------------------------------

const SHORTENERS = [
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'cutt.ly',
  'rebrand.ly', 'shorturl.at', 'rb.gy', 'tiny.cc', 'bl.ink', 's.id', 'v.gd', 'shorte.st',
];

const RISKY_TLDS = [
  'xyz', 'top', 'click', 'link', 'info', 'buzz', 'icu', 'cyou', 'rest', 'monster', 'gq',
  'tk', 'ml', 'cf', 'ga', 'work', 'support', 'live', 'shop', 'loan', 'win', 'bid', 'zip',
  'mov', 'country', 'kim', 'date', 'review', 'party', 'cam', 'sbs', 'cfd',
];

const BRANDS = [
  'paypal', 'apple', 'icloud', 'amazon', 'netflix', 'microsoft', 'outlook', 'office365',
  'google', 'gmail', 'facebook', 'instagram', 'whatsapp', 'dhl', 'fedex', 'ups', 'usps',
  'royalmail', 'aramex', 'chase', 'wellsfargo', 'hsbc', 'barclays', 'citi', 'bankofamerica',
  'binance', 'coinbase', 'metamask', 'irs', 'hmrc', 'stc', 'mobily', 'etisalat', 'vodafone',
];

const OFFICIAL_DOMAINS: Record<string, string[]> = {
  paypal: ['paypal.com'],
  apple: ['apple.com'],
  icloud: ['icloud.com'],
  amazon: ['amazon.com', 'amazon.co.uk', 'amazon.de', 'amazon.ae', 'amazon.sa', 'amazon.eg'],
  netflix: ['netflix.com'],
  microsoft: ['microsoft.com', 'live.com', 'office.com'],
  google: ['google.com'],
  facebook: ['facebook.com'],
  instagram: ['instagram.com'],
  whatsapp: ['whatsapp.com'],
  dhl: ['dhl.com'],
  fedex: ['fedex.com'],
  ups: ['ups.com'],
  usps: ['usps.com'],
};

const FREE_EMAIL = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com', 'proton.me', 'protonmail.com', 'mail.ru', 'yandex.com', 'icloud.com'];

const PREMIUM_PREFIXES = ['+882', '+881', '+870', '+979', '+1900', '1900', '0900', '+44070', '+4470', '+232', '+234', '+225', '+371', '+252'];

interface TextRule {
  id: string;
  title: string;
  detail: string;
  severity: Severity;
  weight: number;
  pattern: RegExp;
  category?: string;
}

const TEXT_RULES: TextRule[] = [
  {
    id: 'urgency',
    title: 'Creates urgency or pressure',
    detail: 'Scammers rush you so you act before thinking ("act now", "within 24 hours", "final notice").',
    severity: 'medium',
    weight: 14,
    pattern: /\b(urgent|immediately|act now|right away|within (24|48|12) ?(hours|hrs|h)|final (notice|warning|reminder)|last chance|expires? (today|soon)|limited time|asap|today only)\b/i,
  },
  {
    id: 'account-threat',
    title: 'Threatens your account',
    detail: 'Claims your account is locked, suspended or compromised to scare you into clicking.',
    severity: 'high',
    weight: 20,
    pattern: /\b(account|card|wallet|apple ?id|profile)\b.{0,40}\b(suspend|suspended|locked|blocked|disabled|restricted|deactivat|compromised|unusual activity|on hold|frozen)/i,
    category: 'Account phishing',
  },
  {
    id: 'verify',
    title: 'Asks you to verify or confirm details',
    detail: 'Legitimate companies rarely ask you to "verify" your identity through a link in a message.',
    severity: 'medium',
    weight: 14,
    pattern: /\b(verify|confirm|validate|update|re-?activate|unlock)\b.{0,30}\b(account|identity|details|information|info|payment|card|billing)/i,
    category: 'Account phishing',
  },
  {
    id: 'credentials',
    title: 'Requests sensitive information',
    detail: 'Never share passwords, PINs, OTP codes, CVV or full card numbers — no real company asks for them.',
    severity: 'high',
    weight: 26,
    pattern: /\b(password|passcode|pin\b|otp|one[- ]time (code|password)|verification code|cvv|cvc|security code|ssn|social security|card number|login details|seed phrase|recovery phrase|private key)\b/i,
    category: 'Credential theft',
  },
  {
    id: 'prize',
    title: 'Too-good-to-be-true reward',
    detail: 'Unexpected prizes, gifts or lottery wins are a classic hook.',
    severity: 'high',
    weight: 22,
    pattern: /\b(you('ve| have)? won|winner|congratulations|claim your (prize|reward|gift)|free (gift|iphone|prize)|lottery|jackpot|selected (to|for) (receive|win)|gift ?card)\b/i,
    category: 'Prize / lottery scam',
  },
  {
    id: 'delivery',
    title: 'Fake delivery notice',
    detail: 'Messages about failed deliveries, customs or redelivery fees are among the most common SMS scams.',
    severity: 'medium',
    weight: 16,
    pattern: /\b(parcel|package|shipment|delivery|courier)\b.{0,50}\b(failed|held|pending|unable|missed|reschedul|fee|customs|address|attempt)/i,
    category: 'Delivery scam',
  },
  {
    id: 'payment',
    title: 'Asks for unusual payment',
    detail: 'Requests for gift cards, crypto or wire transfers are almost always scams.',
    severity: 'high',
    weight: 24,
    pattern: /\b(gift ?cards?|itunes card|google play card|bitcoin|btc|usdt|crypto(currency)?|wire transfer|western union|moneygram|send (money|payment)|small fee|processing fee|pay (a|the) fee)\b/i,
    category: 'Payment fraud',
  },
  {
    id: 'investment',
    title: 'Investment or income promise',
    detail: 'Guaranteed returns, doubling money or easy work-from-home income are red flags.',
    severity: 'high',
    weight: 20,
    pattern: /\b(guaranteed (return|profit|income)|double your|risk[- ]free|passive income|earn \$?\d+.{0,15}(day|daily|week|hour)|trading (signal|bot)|investment opportunity|work from home|part[- ]time job|daily commission)\b/i,
    category: 'Investment / job scam',
  },
  {
    id: 'authority',
    title: 'Impersonates an authority',
    detail: 'Fake tax office, police, court or government messages use fear to make you comply.',
    severity: 'high',
    weight: 18,
    pattern: /\b(irs|hmrc|tax (refund|office|authority)|police|court|warrant|legal action|arrest|government|ministry|immigration|fine (of|has))\b/i,
    category: 'Government impersonation',
  },
  {
    id: 'family',
    title: '"Hi Mum / Dad" new number trick',
    detail: 'Someone claiming to be a relative on a new number who suddenly needs money.',
    severity: 'high',
    weight: 22,
    pattern: /\b(hi|hey|hello) (mum|mom|dad|mama|papa)\b|\b(this is my new number|lost my phone|new phone)\b/i,
    category: 'Family impersonation',
  },
  {
    id: 'refund',
    title: 'Unexpected refund or charge',
    detail: 'Fake refunds or unknown charges are used to get you to "cancel" by entering card details.',
    severity: 'medium',
    weight: 14,
    pattern: /\b(refund|overpaid|overpayment|unauthori[sz]ed (charge|payment|transaction)|charged \$?\d|subscription (renew|expired)|invoice attached)\b/i,
    category: 'Refund scam',
  },
  {
    id: 'click',
    title: 'Pushes you to tap a link',
    detail: 'Calls to action such as "click here" or "tap the link below" are typical of phishing.',
    severity: 'low',
    weight: 8,
    pattern: /\b(click (here|the link|below)|tap (here|the link|below)|follow (this|the) link|visit the link|open the link)\b/i,
  },
  {
    id: 'generic-greeting',
    title: 'Generic greeting',
    detail: 'Real companies usually address you by name instead of "Dear customer".',
    severity: 'low',
    weight: 6,
    pattern: /\b(dear (customer|user|client|member|sir|madam|account holder)|valued customer)\b/i,
  },
  {
    id: 'secrecy',
    title: 'Asks you to keep it secret',
    detail: 'Telling you not to tell anyone or not to contact your bank is a manipulation tactic.',
    severity: 'high',
    weight: 18,
    pattern: /\b(don'?t tell|do not tell|keep (this|it) (secret|confidential|between us)|do not contact (your )?bank)\b/i,
  },
  {
    id: 'romance',
    title: 'Romance / emotional manipulation',
    detail: 'Unknown contacts building affection quickly and then asking for help are a known pattern.',
    severity: 'medium',
    weight: 12,
    pattern: /\b(my (love|dear|darling)|soulmate|i('m| am) (stuck|stranded)|need (your )?help .{0,20}(money|pay|ticket|hospital))\b/i,
    category: 'Romance scam',
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const URL_REGEX = /\b((?:https?:\/\/|www\.)[^\s<>"']+|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|io|co|info|xyz|top|click|link|ly|me|app|site|online|live|shop|store|support|tk|ml|ga|cf|gq|icu|buzz|cyou|sbs|cfd|uk|sa|ae|eg|de|fr|in|ru|cn)(?:\/[^\s<>"']*)?)/gi;

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function extractUrls(text: string): string[] {
  return Array.from(new Set((text.match(URL_REGEX) || []).map((u) => u.replace(/[).,;!?]+$/, ''))));
}

export function detectKind(input: string): CheckKind {
  const t = input.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return 'email';
  if (/^\+?[\d\s().-]{6,20}$/.test(t)) return 'phone';
  if (!/\s/.test(t) && extractUrls(t).length === 1) return 'link';
  return 'message';
}

function parseHost(raw: string): { host: string; path: string; protocol: string } | null {
  let u = raw.trim();
  if (!/^[a-z]+:\/\//i.test(u)) u = `http://${u}`;
  const m = u.match(/^([a-z]+):\/\/([^/?#]+)([^]*)$/i);
  if (!m) return null;
  const hostPart = m[2].split('@').pop() || '';
  return { protocol: m[1].toLowerCase(), host: hostPart.split(':')[0].toLowerCase(), path: m[3] || '' };
}

function registrableDomain(host: string): string {
  const parts = host.split('.');
  if (parts.length <= 2) return host;
  const sld = parts[parts.length - 2];
  if (['co', 'com', 'org', 'net', 'gov', 'ac'].includes(sld) && parts[parts.length - 1].length === 2) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

const deLeet = (s: string) =>
  s.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/rn/g, 'm').replace(/vv/g, 'w');

// ---------------------------------------------------------------------------
// Analysers
// ---------------------------------------------------------------------------

function analyzeUrl(raw: string, signals: Signal[], positives: string[]) {
  const parsed = parseHost(raw);
  if (!parsed) return;
  const { host, path, protocol } = parsed;
  const domain = registrableDomain(host);
  const label = domain.split('.')[0];
  const tld = host.split('.').pop() || '';
  const add = (s: Omit<Signal, 'id'> & { id?: string }) =>
    signals.push({ id: s.id || `${s.title}-${host}`, ...s } as Signal);

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    add({ title: 'Link uses a raw IP address', detail: `"${host}" has no domain name — legitimate services almost never do this.`, severity: 'high', weight: 28 });
  }
  if (host.startsWith('xn--') || host.includes('.xn--')) {
    add({ title: 'Look-alike characters in address', detail: 'The domain uses encoded international characters that can imitate real brands.', severity: 'high', weight: 26 });
  }
  if (SHORTENERS.includes(domain)) {
    add({ title: 'Shortened link hides destination', detail: `${domain} masks where the link really goes. Be careful before opening.`, severity: 'medium', weight: 16 });
  }
  if (RISKY_TLDS.includes(tld)) {
    add({ title: `High-risk domain ending ".${tld}"`, detail: 'This domain ending is cheap and frequently abused by scam sites.', severity: 'medium', weight: 16 });
  }
  if (protocol === 'http' && /^https?:\/\//i.test(raw)) {
    add({ title: 'Connection is not secure (http)', detail: 'The link does not use HTTPS encryption.', severity: 'low', weight: 8 });
  }
  if (raw.includes('@') && /^[a-z]+:\/\/[^/]*@/i.test(raw)) {
    add({ title: 'Hidden real address (@ trick)', detail: 'Everything before "@" in a link is ignored — it is used to disguise the real site.', severity: 'high', weight: 26 });
  }
  if (host.split('.').length > 4) {
    add({ title: 'Unusually many sub-domains', detail: `"${host}" stacks sub-domains to look like a trusted site.`, severity: 'medium', weight: 12 });
  }
  if ((host.match(/-/g) || []).length >= 2) {
    add({ title: 'Many hyphens in domain', detail: 'Domains like "secure-login-account" are a common phishing pattern.', severity: 'low', weight: 8 });
  }
  if (/\b(login|signin|sign-in|verify|secure|account|update|wallet|banking|confirm|unlock|support)\b/i.test(host + path)) {
    add({ title: 'Login / verify wording in link', detail: 'Words like "secure", "verify" or "login" in an unknown link are used to look trustworthy.', severity: 'medium', weight: 12 });
  }

  // Brand impersonation & typo-squatting
  const official = Object.values(OFFICIAL_DOMAINS).flat();
  const isOfficial = official.some((d) => domain === d || host.endsWith(`.${d}`));
  if (isOfficial) {
    positives.push(`Link points to the official domain ${domain}.`);
    return;
  }
  const brandInHost = BRANDS.find((b) => host.includes(b));
  if (brandInHost) {
    add({ id: 'brand-impersonation', title: `Impersonates "${brandInHost}"`, detail: `Mentions ${brandInHost} but is not an official ${brandInHost} website (${domain}).`, severity: 'high', weight: 30 });
  } else if (BRANDS.some((b) => deLeet(host).includes(b))) {
    const b = BRANDS.find((x) => deLeet(host).includes(x))!;
    add({ id: 'typosquat', title: `Look-alike of "${b}"`, detail: `"${domain}" swaps letters for numbers to look like ${b} — a typical typo-squatting trick.`, severity: 'high', weight: 34 });
  } else {
    const norm = deLeet(label);
    const typo = BRANDS.find((b) => b.length >= 4 && norm !== b && levenshtein(norm, b) <= (b.length > 6 ? 2 : 1));
    const leet = BRANDS.find((b) => norm === b && label !== b);
    const hit = leet || typo;
    if (hit) {
      add({ id: 'typosquat', title: `Look-alike of "${hit}"`, detail: `"${domain}" is spelled to look like ${hit} — a typical typo-squatting trick.`, severity: 'high', weight: 32 });
    }
  }
}

function analyzePhone(raw: string, signals: Signal[], positives: string[]) {
  const digits = raw.replace(/[^\d+]/g, '');
  const bare = digits.replace(/^\+/, '');
  if (bare.length < 7 || bare.length > 15) {
    signals.push({ id: 'phone-len', title: 'Unusual number length', detail: 'This number has an unusual length for a real phone line.', severity: 'medium', weight: 14 });
  }
  if (PREMIUM_PREFIXES.some((p) => digits.startsWith(p))) {
    signals.push({ id: 'phone-premium', title: 'Premium-rate or high-risk prefix', detail: 'Calling back this number may be charged at very high rates ("Wangiri" scam).', severity: 'high', weight: 32 });
  }
  if (/(\d)\1{5,}/.test(bare)) {
    signals.push({ id: 'phone-repeat', title: 'Repeated digits pattern', detail: 'Numbers with long repeated digits are often spoofed.', severity: 'low', weight: 8 });
  }
  if (signals.length === 0) positives.push('No known risky prefix for this number.');
}

function analyzeEmail(raw: string, signals: Signal[], positives: string[]) {
  const [local, domainRaw] = raw.trim().toLowerCase().split('@');
  const domain = domainRaw || '';
  const brand = BRANDS.find((b) => local.includes(b) || domain.includes(b));
  if (brand && FREE_EMAIL.includes(domain)) {
    signals.push({ id: 'email-free-brand', title: `"${brand}" using a free email`, detail: `Real ${brand} staff never email from ${domain}.`, severity: 'high', weight: 30 });
  } else if (brand) {
    const officials = OFFICIAL_DOMAINS[brand] || [];
    if (officials.length && !officials.some((d) => domain === d || domain.endsWith(`.${d}`))) {
      signals.push({ id: 'email-brand-domain', title: `Not an official ${brand} domain`, detail: `${domain} is not a domain owned by ${brand}.`, severity: 'high', weight: 28 });
    }
  }
  if (/\d{4,}/.test(local)) {
    signals.push({ id: 'email-digits', title: 'Random-looking sender', detail: 'Long number strings in the address suggest an auto-generated account.', severity: 'low', weight: 8 });
  }
  if (/\b(support|security|service|billing|admin|noreply|helpdesk)\b/.test(local) && FREE_EMAIL.includes(domain)) {
    signals.push({ id: 'email-fake-support', title: '"Support" on a personal email', detail: 'Official support teams use their company domain, not a free webmail.', severity: 'medium', weight: 18 });
  }
  analyzeUrl(domain, signals, positives);
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function analyze(rawInput: string, forcedKind?: CheckKind): AnalysisResult {
  const input = rawInput.trim();
  const kind = forcedKind ?? detectKind(input);
  const signals: Signal[] = [];
  const positives: string[] = [];
  const categories: Record<string, number> = {};

  if (kind === 'link') {
    analyzeUrl(input, signals, positives);
  } else if (kind === 'phone') {
    analyzePhone(input, signals, positives);
  } else if (kind === 'email') {
    analyzeEmail(input, signals, positives);
  }

  if (kind === 'message' || kind === 'email') {
    for (const rule of TEXT_RULES) {
      if (rule.pattern.test(input)) {
        signals.push({ id: rule.id, title: rule.title, detail: rule.detail, severity: rule.severity, weight: rule.weight });
        if (rule.category) categories[rule.category] = (categories[rule.category] || 0) + rule.weight;
      }
    }
    const urls = kind === 'message' ? extractUrls(input) : [];
    if (urls.length) {
      signals.push({ id: 'has-link', title: `Contains ${urls.length > 1 ? `${urls.length} links` : 'a link'}`, detail: 'Unsolicited messages with links deserve extra caution.', severity: 'low', weight: 6 });
      urls.slice(0, 3).forEach((u) => analyzeUrl(u, signals, positives));
    }
    const letters = input.replace(/[^a-zA-Z]/g, '');
    const caps = input.replace(/[^A-Z]/g, '');
    if (letters.length > 20 && caps.length / letters.length > 0.5) {
      signals.push({ id: 'caps', title: 'Shouting in capitals', detail: 'Excessive capital letters are used to create alarm.', severity: 'low', weight: 6 });
    }
    if ((input.match(/!/g) || []).length >= 3) {
      signals.push({ id: 'exclaim', title: 'Lots of exclamation marks', detail: 'Over-excited tone is common in scam messages.', severity: 'low', weight: 4 });
    }
  }

  // Deduplicate by id
  const unique = Array.from(new Map(signals.map((s) => [s.id, s])).values());
  unique.sort((a, b) => b.weight - a.weight);

  // Diminishing-returns scoring so many small flags don't max out instantly
  const raw = unique.reduce((sum, s) => sum + s.weight, 0);
  const score = Math.min(99, Math.round(100 * (1 - Math.exp(-raw / 45))));
  const hasHigh = unique.some((s) => s.severity === 'high');
  const verdict: Verdict = score >= 60 || (hasHigh && score >= 40) ? 'dangerous' : score >= 25 ? 'suspicious' : 'safe';

  let category = Object.entries(categories).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!category) {
    if (unique.some((s) => s.id === 'brand-impersonation' || s.id === 'typosquat')) category = 'Brand impersonation';
    else if (unique.some((s) => s.id === 'phone-premium')) category = 'Wangiri / premium-rate';
    else if (verdict === 'safe') category = 'No scam pattern found';
    else category = kind === 'link' ? 'Suspicious website' : 'Suspicious content';
  }

  if (verdict === 'safe' && positives.length === 0) {
    positives.push('No common scam patterns were detected.');
  }

  return {
    id: uid(),
    kind,
    input,
    score,
    verdict,
    category,
    signals: unique,
    positives: Array.from(new Set(positives)),
    advice: buildAdvice(kind, verdict, unique),
    createdAt: Date.now(),
  };
}

function buildAdvice(kind: CheckKind, verdict: Verdict, signals: Signal[]): string[] {
  const ids = new Set(signals.map((s) => s.id));
  const out: string[] = [];
  if (verdict === 'safe') {
    out.push('Looks okay, but always stay alert — scammers constantly change tactics.');
    if (kind === 'link') out.push('Still double-check the address before entering any login details.');
    out.push('If in doubt, contact the company using its official app or website.');
    return out;
  }
  out.push(kind === 'link' ? 'Do not open this link or enter any information on it.' : 'Do not reply, call back, or tap any links in it.');
  if (ids.has('credentials')) out.push('Never share passwords, PINs or one-time codes — not even with "support".');
  if (ids.has('payment')) out.push('Never pay with gift cards, crypto or wire transfers to people you do not know.');
  if (ids.has('family')) out.push('Call your relative on their old number or ask a personal question only they would know.');
  if (ids.has('delivery')) out.push('Track parcels only in the official courier app or website.');
  if (ids.has('authority')) out.push('Government agencies don\'t demand instant payment by text. Verify on the official site.');
  out.push('Contact the organisation directly using details you already trust.');
  out.push('Block the sender and report it to your mobile carrier or local authorities.');
  if (verdict === 'dangerous') out.push('If you already shared details, change your passwords and call your bank immediately.');
  return out;
}

export const VERDICT_COPY: Record<Verdict, { title: string; subtitle: string }> = {
  safe: { title: 'Looks Safe', subtitle: 'No major red flags detected' },
  suspicious: { title: 'Be Careful', subtitle: 'Some warning signs detected' },
  dangerous: { title: 'Likely a Scam', subtitle: 'Strong scam indicators found' },
};

export const KIND_META: Record<CheckKind, { label: string; icon: string; placeholder: string }> = {
  message: { label: 'Message', icon: 'chatbubble-ellipses', placeholder: 'Paste the SMS, WhatsApp or chat message you received…' },
  link: { label: 'Link', icon: 'link', placeholder: 'Paste a website address, e.g. paypa1-secure.com/login' },
  phone: { label: 'Phone', icon: 'call', placeholder: 'Enter the phone number, e.g. +882 1234 5678' },
  email: { label: 'Email', icon: 'mail', placeholder: 'Enter the sender email, e.g. support.apple@gmail.com' },
};

export const SAMPLES: { kind: CheckKind; label: string; text: string }[] = [
  { kind: 'message', label: 'Delivery SMS', text: 'DHL: Your parcel is on hold due to unpaid customs fee of $1.99. Pay within 24 hours or it will be returned: https://dhl-redelivery.top/pay' },
  { kind: 'message', label: 'Bank alert', text: 'URGENT: Your bank account has been suspended due to unusual activity. Verify your account details now and confirm your OTP: http://secure-login-verify.xyz' },
  { kind: 'message', label: 'Hi Mum', text: 'Hi Mum, this is my new number, I lost my phone. Can you send me money for a bill today? Don\'t tell dad' },
  { kind: 'link', label: 'Fake PayPal', text: 'https://paypa1-account-verify.com/login' },
  { kind: 'message', label: 'Normal text', text: 'Hey! Are we still meeting for coffee at 5pm tomorrow?' },
];
