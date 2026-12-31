import type {
  IncidentRecordPreview,
  PaymentScenario,
  ScanRecordPreview,
} from '../types/models';

/**
 * Clearly marked synthetic preview records used strictly in Mission 02 so all
 * seven screens can be evaluated before live backend scanner/incident APIs are
 * implemented (Missions 03-09). Never represent these as real user activity.
 */

export const DEMO_SCANS: ScanRecordPreview[] = [
  {
    id: 'demo-scan-001',
    title: 'Electricity bill SMS',
    inputType: 'text',
    riskScore: 92,
    riskLevel: 'CRITICAL',
    summary: 'Urgent disconnection threat combined with OTP request and unfamiliar domain.',
    createdAt: '2026-12-30T18:14:00+05:30',
    isDemo: true,
    indicators: [
      {
        indicator_id: 'IND-OTP-001',
        category: 'OTP Request',
        description: 'Asks the recipient to share a one-time password.',
        severity: 'CRITICAL',
        matched_evidence: 'share the OTP',
        contribution: 35,
        detection_method: 'sample-preview',
        rule_version: 'preview-m02',
      },
      {
        indicator_id: 'IND-URG-001',
        category: 'Urgency & Coercion',
        description: 'Threatens immediate utility disconnection tonight.',
        severity: 'HIGH',
        matched_evidence: 'disconnected tonight',
        contribution: 30,
        detection_method: 'sample-preview',
        rule_version: 'preview-m02',
      },
      {
        indicator_id: 'IND-URL-001',
        category: 'Suspicious URL',
        description: 'Payment link uses an unverified external example domain.',
        severity: 'HIGH',
        matched_evidence: 'http://power-bill.example/pay',
        contribution: 27,
        detection_method: 'sample-preview',
        rule_version: 'preview-m02',
      },
    ],
    recommendedActions: [
      'Do not open the link or share any OTP, UPI PIN, or password.',
      'Verify your electricity bill directly inside the utility provider’s official app.',
      'If money was already transferred, call your bank and cybercrime helpline 1930 immediately.',
    ],
    explanation:
      'Sample preview explanation: legitimate utility providers do not ask for OTPs over SMS or threaten same-night disconnection through unfamiliar links.',
  },
  {
    id: 'demo-scan-002',
    title: 'QR code at a shop',
    inputType: 'qr',
    riskScore: 38,
    riskLevel: 'MEDIUM',
    summary: 'Payee identifier does not clearly match the printed merchant storefront name.',
    createdAt: '2026-12-29T14:22:00+05:30',
    isDemo: true,
    indicators: [
      {
        indicator_id: 'IND-QR-002',
        category: 'Suspicious QR Destination',
        description: 'Encoded UPI handle appears personal rather than a named merchant account.',
        severity: 'MEDIUM',
        matched_evidence: 'upi://pay?pa=unknown.desk@example',
        contribution: 38,
        detection_method: 'sample-preview',
        rule_version: 'preview-m02',
      },
    ],
    recommendedActions: [
      'Confirm the recipient display name aloud with the merchant before completing any transfer.',
      'Remember: receiving money never requires entering your UPI PIN.',
    ],
    explanation:
      'Sample preview explanation: a QR code itself cannot prove merchant ownership, so always check the verified payee name in your payment app.',
  },
  {
    id: 'demo-scan-003',
    title: 'College fee link',
    inputType: 'url',
    riskScore: 12,
    riskLevel: 'LOW',
    summary: 'No urgent coercion or credential request indicators in preview text.',
    createdAt: '2026-12-28T10:05:00+05:30',
    isDemo: true,
    indicators: [
      {
        indicator_id: 'IND-URL-003',
        category: 'Domain Verification Note',
        description: 'Always confirm institutional portals independently via official bookmarks.',
        severity: 'LOW',
        matched_evidence: 'https://fees.campus.example/portal',
        contribution: 12,
        detection_method: 'sample-preview',
        rule_version: 'preview-m02',
      },
    ],
    recommendedActions: [
      'Low indicator count does not guarantee safety — verify the URL through your institution’s notice board.',
    ],
    explanation:
      'Sample preview explanation: no high-risk scam phrasing was observed, though users should always confirm institutional fee URLs independently.',
  },
];

export const DEMO_INCIDENTS: IncidentRecordPreview[] = [
  {
    id: 'inc-002',
    reference: 'INC-002',
    title: 'Electricity bill scam',
    category: 'Utility Impersonation',
    severity: 'CRITICAL',
    status: 'ACTION_REQUIRED',
    amountLabel: '₹1,840',
    summary: 'Sample report illustrating a utility disconnection SMS involving an unverified payment link.',
    createdAt: '2026-12-30T18:32:00+05:30',
    updatedAt: '2026-12-30T18:32:00+05:30',
    relatedScanId: 'demo-scan-001',
    isDemo: true,
    timeline: [
      { id: 't1', label: 'Message received', timestamp: '30 Dec, 6:10 pm', severity: 'normal' },
      { id: 't2', label: 'Preview check: Critical, 92', timestamp: '30 Dec, 6:14 pm', severity: 'warning' },
      { id: 't3', label: '₹1,840 paid (sample timeline)', timestamp: '30 Dec, 6:20 pm', severity: 'critical' },
      { id: 't4', label: 'Report saved', timestamp: '30 Dec, 6:32 pm', severity: 'normal' },
    ],
    evidence: [
      {
        id: 'ev-001',
        filename: 'sms-screenshot.png',
        mimeType: 'image/png',
        sizeBytes: 184320,
        sha256: 'sample-digest-available-in-mission-09',
        uploadedAt: '2026-12-30T18:35:00+05:30',
      },
    ],
  },
  {
    id: 'inc-001',
    reference: 'INC-001',
    title: 'Fake delivery fee',
    category: 'Delivery Impersonation',
    severity: 'HIGH',
    status: 'OPEN',
    amountLabel: '₹49',
    summary: 'Sample report for a suspicious courier re-delivery fee request.',
    createdAt: '2026-12-22T11:15:00+05:30',
    updatedAt: '2026-12-22T11:15:00+05:30',
    isDemo: true,
    timeline: [
      { id: 't5', label: 'SMS received requesting ₹49 fee', timestamp: '22 Dec, 11:02 am', severity: 'warning' },
      { id: 't6', label: 'Incident logged', timestamp: '22 Dec, 11:15 am', severity: 'normal' },
    ],
    evidence: [],
  },
  {
    id: 'inc-000',
    reference: 'INC-000',
    title: 'Test report',
    category: 'Verification Drill',
    severity: 'LOW',
    status: 'CLOSED',
    summary: 'Synthetic placeholder incident demonstrating a closed case record.',
    createdAt: '2026-12-20T09:00:00+05:30',
    updatedAt: '2026-12-20T17:00:00+05:30',
    isDemo: true,
    timeline: [
      { id: 't7', label: 'Test entry created', timestamp: '20 Dec, 9:00 am', severity: 'normal' },
      { id: 't8', label: 'Marked closed', timestamp: '20 Dec, 5:00 pm', severity: 'normal' },
    ],
    evidence: [],
  },
];

export const DEMO_PAYMENT_SCENARIOS: PaymentScenario[] = [
  {
    id: 'critical-bill',
    label: 'Critical risk: Electricity scam',
    payee: 'billdesk.help@example',
    amountInr: '₹1,840',
    contextMessage:
      'Your electricity will be disconnected tonight. Pay now via http://power-bill.example/pay and share the OTP.',
    riskScore: 92,
    riskLevel: 'CRITICAL',
    flags: [
      { title: 'Asks for your OTP', badge: 'Critical', tone: 'danger' },
      { title: 'Threatens immediate disconnection', badge: 'High risk', tone: 'danger' },
      { title: 'We cannot confirm who gets the money', badge: 'Unverified', tone: 'amber' },
    ],
    guidance:
      'Pause this payment. Official utility providers do not ask for OTPs or threaten same-night disconnection through unverified links.',
    isDemo: true,
  },
  {
    id: 'suspicious-refund',
    label: 'Suspicious: Refund collect request',
    payee: 'refund.verify@example',
    amountInr: '₹3,500',
    contextMessage:
      'Approve this collect request and enter your UPI PIN to receive your ₹3,500 cashback refund.',
    riskScore: 68,
    riskLevel: 'HIGH',
    flags: [
      { title: 'Requests UPI PIN to receive money', badge: 'High risk', tone: 'danger' },
      { title: 'Unexpected refund / cashback claim', badge: 'Caution', tone: 'amber' },
    ],
    guidance:
      'Do not approve. Receiving money on UPI never requires entering your UPI PIN or approving a collect request.',
    isDemo: true,
  },
  {
    id: 'legit-campus',
    label: 'Low risk: Known campus fee',
    payee: 'accounts.campus@example',
    amountInr: '₹1,200',
    contextMessage: 'Hostel mess fee reminder for semester 6. Pay via the official campus portal.',
    riskScore: 12,
    riskLevel: 'LOW',
    flags: [
      { title: 'No OTP or PIN request detected', badge: 'Clear', tone: 'emerald' },
      { title: 'Confirm recipient manually before paying', badge: 'Reminder', tone: 'neutral' },
    ],
    guidance:
      'Low indicator count does not guarantee authenticity. Always cross-check the payee ID inside the official campus notice before paying.',
    isDemo: true,
  },
];

export const DEMO_WEEKLY_ACTIVITY = [
  { day: '25', count: 2 },
  { day: '26', count: 4 },
  { day: '27', count: 3 },
  { day: '28', count: 5 },
  { day: '29', count: 2 },
  { day: '30', count: 6 },
  { day: '31', count: 2 },
] as const;
