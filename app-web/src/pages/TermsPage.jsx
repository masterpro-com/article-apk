import React from 'react';
import { ShieldCheck, FileText, Lock, AlertTriangle } from 'lucide-react';

export function TermsPage() {
  return (
    <div className="grid" style={{ gap: '1.25rem', maxWidth: 860, margin: '0 auto', width: '100%' }}>
      <div className="card">
        <h1 style={{ fontSize: '1.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
          <FileText size={24} color="var(--blue-600)" /> Terms of Service & Payment Policy
        </h1>
        <p className="muted" style={{ fontSize: '0.86rem', margin: 0 }}>
          Effective Date: December 16, 2026 · Article Learning Platform (uzarticle.online)
        </p>
      </div>

      <div className="card grid" style={{ gap: '0.85rem', lineHeight: 1.6, fontSize: '0.93rem' }}>
        <h2 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0 }}>
          <Lock size={18} color="var(--navy-900)" /> 1. Payment Link & Token Integrity (Anti-Tampering Policy)
        </h2>
        <p style={{ margin: 0 }}>
          All payment initiation links (including Telegram Stars deep links <code>?start=p_...</code>), order identifiers,
          and post-payment confirmation tokens (<code>?claim=...</code>) are protected by server-side cryptographic
          signatures (<strong>HMAC-SHA256</strong>).
        </p>
        <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.4rem' }}>
          <li>
            <strong>Prohibition on Modification:</strong> Users must not alter, forge, truncate, or manipulate any
            parameter inside a payment URL, Telegram start payload, or claim token (including order ID, Star amount,
            UZS amount, or signature). Any modified request is automatically rejected by the server.
          </li>
          <li>
            <strong>Account Binding & Single-Use Enforcement:</strong> Every payment order and claim token is strictly
            bound to the originating user account and may be redeemed <strong>once</strong>. Attempting to replay a
            used token or claim another user’s order is prohibited.
          </li>
          <li>
            <strong>Enforcement:</strong> Repeated attempts to tamper with payment links, exploit reward systems, or
            bypass verification checks may result in immediate suspension or permanent termination of the account
            without refund.
          </li>
        </ul>
      </div>

      <div className="card grid" style={{ gap: '0.75rem', lineHeight: 1.6, fontSize: '0.93rem' }}>
        <h2 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0 }}>
          <ShieldCheck size={18} color="var(--emerald-600)" /> 2. Virtual Currencies (Gems & Coins) and Premium Plan
        </h2>
        <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.4rem' }}>
          <li>
            <strong>Gems (Hard Currency):</strong> Acquired via supported payment methods (Telegram Stars, Click, Payme,
            or verified bank card transfer) and used for Premium subscriptions, friend gifts, or conversion into Coins.
          </li>
          <li>
            <strong>Coins (Study Currency):</strong> Earned through learning activities, Spin the Wheel, streaks, and
            promo codes, or converted from Gems. Coins have no cash value outside the platform and cannot be withdrawn.
          </li>
          <li>
            <strong>Digital Delivery & Refunds:</strong> Because Gems, Premium subscriptions, and digital study packs
            are delivered immediately upon confirmation, purchases are final and non-refundable except where required
            by applicable law or in cases of verified technical error.
          </li>
        </ul>
      </div>

      <div className="card grid" style={{ gap: '0.65rem', lineHeight: 1.6, fontSize: '0.93rem', borderColor: '#FCD34D', background: 'var(--amber-50)' }}>
        <h2 style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0, color: '#92400E' }}>
          <AlertTriangle size={18} color="#D97706" /> 3. Fair Use & Platform Conduct
        </h2>
        <p style={{ margin: 0, color: '#78350F' }}>
          Automated bots, spam, or artificial farming of XP/Coins via Spin the Wheel or AI endpoints are strictly
          prohibited. From Level 3+, the platform enforces English-only immersion to support language acquisition.
          If you experience a payment issue, contact support through the official <strong>@article</strong> chat with
          your Order ID.
        </p>
      </div>
    </div>
  );
}
