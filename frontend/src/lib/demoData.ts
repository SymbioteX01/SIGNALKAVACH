import type { PaymentScenario } from '../types/models';

/**
 * Demonstration payment scenarios strictly for the Payment Protection simulation
 * screen (/protection). Clearly labelled in UI as simulation-only examples.
 */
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
