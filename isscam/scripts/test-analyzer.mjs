// Quick sanity checks for the analyzer: `npm run test:analyzer`
// Node 22.18+ runs TypeScript directly (type stripping)
const { analyze } = await import('../src/lib/analyzer.ts');

const cases = [
  ['DHL: Your parcel is on hold due to unpaid customs fee of $1.99. Pay within 24 hours: https://dhl-redelivery.top/pay', 'dangerous'],
  ['URGENT: Your bank account has been suspended. Verify your account details and confirm your OTP: http://secure-login-verify.xyz', 'dangerous'],
  ["Hi Mum, this is my new number, I lost my phone. Can you send me money today? Don't tell dad", 'dangerous'],
  ['https://paypa1-account-verify.com/login', 'dangerous'],
  ['https://www.paypal.com/myaccount', 'safe'],
  ['https://bit.ly/3xYz12', 'suspicious'],
  ['+882 1234 5678', 'dangerous'],
  ['+1 415 555 0132', 'safe'],
  ['support.apple@gmail.com', 'dangerous'],
  ['Congratulations! You have won a free iPhone. Claim your prize now!!!', 'dangerous'],
  ['Hey! Are we still meeting for coffee at 5pm tomorrow?', 'safe'],
  ['Your Amazon order #123 has shipped and will arrive Thursday.', 'safe'],
];

let fail = 0;
for (const [input, expected] of cases) {
  const r = analyze(input);
  const ok = r.verdict === expected;
  if (!ok) fail++;
  console.log(`${ok ? '✔' : '✘'} [${r.kind}] ${r.verdict.padEnd(10)} ${String(r.score).padStart(3)}  ${input.slice(0, 60)}${ok ? '' : `  (expected ${expected})`}`);
}
console.log(fail ? `\n${fail} failed` : '\nAll passed');
process.exit(fail ? 1 : 0);
