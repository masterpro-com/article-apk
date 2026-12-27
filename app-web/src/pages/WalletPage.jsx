import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Wallet, Crown, Gem, Coins, Gift, ArrowRightLeft, ShoppingBag, Ticket, CreditCard, CheckCircle2 , Sparkles } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/UI';

export function WalletPage() {
  const { user, refreshUser, isTvMode } = useAuth();
  const { addToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('topup');

  const [selectedPkg, setSelectedPkg] = useState('standard');
  const [provider, setProvider] = useState('stars');
  const [manualNote, setManualNote] = useState('');
  const [convertGems, setConvertGems] = useState(5);
  const isOwner = user?.role === 'super_admin';
  const [giftForm, setGiftForm] = useState({ username: '', gift_type: 'gems', amount: 15, note: '', sender_mode: 'personal' });

  const handleStartTrial = async () => {
    setBusy(true);
    try {
      await apiRequest('/profile/start-trial', { method: 'POST' });
      addToast('3-Day Free Premium Trial activated!', 'success');
      await refreshUser();
      await loadWallet();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  const [promoCode, setPromoCode] = useState('');
  const [claimCode, setClaimCode] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const [busy, setBusy] = useState(false);

  const loadWallet = () => {
    apiRequest('/wallet')
      .then((res) => {
        setData(res);
        setProvider('stars');
      })
      .catch((err) => addToast(err.message || 'Failed to load wallet', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const submitClaim = async (token) => {
    if (!token || isTvMode) return;
    setBusy(true);
    try {
      const res = await apiRequest('/wallet/claim-stars', { method: 'POST', body: { claim: token } });
      if (res.already_claimed) {
        addToast('This Stars payment was already credited to your account.', 'info');
      } else {
        addToast(`+${res.gems_added} Gems credited from Telegram Stars!`, 'success');
      }
      setClaimCode('');
      loadWallet();
    } catch (err) {
      addToast(err.message || 'Invalid claim code.', 'error');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const c = searchParams.get('claim');
    if (c) {
      submitClaim(c);
      searchParams.delete('claim');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams]);

  if (loading || !data) return <LoadingState />;

  const rate = data.rates?.gem_to_coin_rate || 20;
  const premiumPrice = data.rates?.premium_price_gems || 100;

  const handleTopup = async (e) => {
    e.preventDefault();
    if (isTvMode) return;
    setBusy(true);
    try {
      const res = await apiRequest('/wallet/topup', {
        method: 'POST',
        body: { package_code: selectedPkg, provider, note: manualNote },
      });
      if (res.checkout_url) {
        window.location.href = res.checkout_url;
        return;
      }
      setManualNote('');
      addToast('Top-up request submitted! Admin will approve your Gems shortly.', 'success');
      loadWallet();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleBuyPremium = async () => {
    if (isTvMode) return;
    setBusy(true);
    try {
      await apiRequest('/wallet/premium', { method: 'POST', body: {} });
      addToast('30-day Premium Plan activated!', 'success');
      loadWallet();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleConvert = async (e) => {
    e.preventDefault();
    if (isTvMode) return;
    setBusy(true);
    try {
      const res = await apiRequest('/wallet/convert', { method: 'POST', body: { gems: Number(convertGems) } });
      addToast(`Converted ${res.gems_spent} Gems to ${res.coins_added} Coins!`, 'success');
      loadWallet();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleGift = async (e) => {
    e.preventDefault();
    if (isTvMode) return;
    setBusy(true);
    try {
      const res = await apiRequest('/wallet/gift', {
        method: 'POST',
        body: {
          username: giftForm.username,
          gift_type: giftForm.gift_type,
          amount: Number(giftForm.amount),
          note: giftForm.note,
          sender_mode: isOwner ? giftForm.sender_mode : 'personal',
        },
      });
      addToast(`Gift (${res.gift_title || ''}) sent to @${res.recipient} in Chats!`, 'success');
      setGiftForm({ username: '', gift_type: 'gems', amount: 15, note: '', sender_mode: giftForm.sender_mode });
      await refreshUser();
      loadWallet();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handlePromo = async (e) => {
    e.preventDefault();
    if (isTvMode || !promoCode.trim()) return;
    setBusy(true);
    try {
      const res = await apiRequest('/wallet/promo', { method: 'POST', body: { code: promoCode.trim() } });
      addToast(`Promo redeemed: +${res.amount} ${res.currency === 'gems' ? 'Gems' : 'Coins'}!`, 'success');
      setPromoCode('');
      loadWallet();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleBuyShop = async (itemId) => {
    if (isTvMode) return;
    setBusy(true);
    try {
      const res = await apiRequest(`/wallet/shop/${itemId}/buy`, { method: 'POST', body: {} });
      addToast(`Purchased: ${res.item}`, 'success');
      loadWallet();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid" style={{ gap: '1.25rem' }}>
      {/* Balance Header Cards */}
      <div className="grid grid-3">
        <div className="card" style={{ background: 'linear-gradient(135deg, #0B1F3A, #1E4273)', color: '#fff' }}>
          <div className="flex items-center justify-between" style={{ marginBottom: '0.35rem' }}>
            <span style={{ fontSize: '0.82rem', color: '#93C5FD', fontWeight: 600 }}>GEMS (Hard Currency)</span>
            <Gem size={20} color="#60A5FA" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{data.gems_balance} 💎</div>
          <div style={{ fontSize: '0.76rem', color: '#CBD5E1', marginTop: '0.2rem' }}>
            1 Gem = {rate} Coins · For Premium & Gifts
          </div>
        </div>

        <div className="card" style={{ background: 'linear-gradient(135deg, #FFFBEB, #FEF3C7)', borderColor: '#FCD34D' }}>
          <div className="flex items-center justify-between" style={{ marginBottom: '0.35rem' }}>
            <span style={{ fontSize: '0.82rem', color: '#92400E', fontWeight: 600 }}>COINS (Study Currency)</span>
            <Coins size={20} color="#D97706" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#78350F' }}>{data.coins_balance} 🪙</div>
          <div style={{ fontSize: '0.76rem', color: '#92400E', marginTop: '0.2rem' }}>
            Earned from games & streaks · Streak Freezes: {data.streak_freezes}
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between" style={{ marginBottom: '0.35rem' }}>
            <span className="muted" style={{ fontSize: '0.82rem', fontWeight: 600 }}>SUBSCRIPTION</span>
            <Crown size={20} color={data.is_premium ? '#D97706' : '#94A3B8'} />
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--navy-900)' }}>
            {data.is_premium ? '👑 Premium Active' : 'Free Plan'}
          </div>
          <div className="muted" style={{ fontSize: '0.78rem', marginTop: '0.25rem' }}>
            {data.is_premium
              ? `Valid until ${String(data.premium_until).slice(0, 10)}`
              : `Upgrade for ${premiumPrice} Gems / 30 days`}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
        <button type="button" className={`btn btn-sm ${tab === 'topup' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('topup')}>
          <CreditCard size={14} /> Top Up (UZS → Gems)
        </button>
        <button type="button" className={`btn btn-sm ${tab === 'premium' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('premium')}>
          <Crown size={14} /> Premium Plan
        </button>
        <button type="button" className={`btn btn-sm ${tab === 'gift' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('gift')}>
          <Gift size={14} /> Gift & Convert
        </button>
        <button type="button" className={`btn btn-sm ${tab === 'shop' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('shop')}>
          <ShoppingBag size={14} /> Shop & History
        </button>
      </div>

      {/* TAB 1: TOP UP (UZS -> GEMS) */}
      {tab === 'topup' && (
        <form onSubmit={handleTopup} className="card grid" style={{ gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.25rem' }}>Buy Gems (UZS)</h2>
            <p className="muted" style={{ fontSize: '0.85rem', margin: 0 }}>
              Choose a Gem package and pay via Click, Payme, or Bank Card.
            </p>
          </div>

          <div className="grid grid-4" style={{ gap: '0.75rem' }}>
            {data.packages.map((p) => {
              const active = selectedPkg === p.code;
              return (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => setSelectedPkg(p.code)}
                  className="card"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor: active ? 'var(--blue-600)' : 'var(--slate-200)',
                    background: active ? '#EFF6FF' : 'var(--white)',
                    padding: '0.9rem',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{p.label}</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--navy-900)', margin: '0.25rem 0' }}>
                    {p.gems} 💎
                  </div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--blue-600)' }}>
                    {provider === 'stars' && p.stars ? `${p.stars} ⭐️ Stars` : `${p.uzs.toLocaleString()} UZS`}
                  </div>
                  {p.bonus && <span className="badge badge-emerald" style={{ marginTop: '0.35rem' }}>{p.bonus}</span>}
                </button>
              );
            })}
          </div>

          <div>
            <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: '0.45rem' }}>Payment Method</strong>
            <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={false}
                className={`btn btn-sm ${provider === 'stars' ? 'btn-accent' : 'btn-outline'}`}
                onClick={() => setProvider('stars')}
              >
                ⭐️ Telegram Stars
              </button>
              <button
                type="button"
                disabled={!data.payment_methods.click_enabled}
                className={`btn btn-sm ${provider === 'click' ? 'btn-accent' : 'btn-outline'}`}
                onClick={() => setProvider('click')}
              >
                Click {data.payment_methods.click_enabled ? '' : '(Soon)'}
              </button>
              <button
                type="button"
                disabled={!data.payment_methods.payme_enabled}
                className={`btn btn-sm ${provider === 'payme' ? 'btn-accent' : 'btn-outline'}`}
                onClick={() => setProvider('payme')}
              >
                Payme {data.payment_methods.payme_enabled ? '' : '(Soon)'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${provider === 'manual' ? 'btn-accent' : 'btn-outline'}`}
                onClick={() => setProvider('manual')}
              >
                Bank Card Transfer
              </button>
            </div>
          </div>

          {provider === 'manual' && (
            <div style={{ background: 'var(--slate-50)', padding: '0.85rem', borderRadius: 10, border: '1px solid var(--slate-200)', display: 'grid', gap: '0.6rem' }}>
              <div style={{ fontSize: '0.86rem' }}>
                <strong>Card Number:</strong>{' '}
                {data.payment_methods.manual_card_number || 'Contact Admin in @article chat for card details'}
                {data.payment_methods.manual_card_holder && ` (${data.payment_methods.manual_card_holder})`}
              </div>
              <input
                className="input"
                required
                placeholder="Enter payment time, sender card last 4 digits, or receipt link..."
                value={manualNote}
                onChange={(e) => setManualNote(e.target.value)}
              />
            </div>
          )}

          <div>
            <button type="submit" className="btn btn-primary" disabled={busy || isTvMode}>
              {busy ? 'Processing...' : provider === 'manual' ? 'Submit Payment Request' : provider === 'stars' ? 'Pay with Telegram Stars' : `Pay with ${provider.toUpperCase()}`}
            </button>
            <div className="muted" style={{ fontSize: '0.78rem', marginTop: '0.5rem' }}>
              By continuing, you agree to our <Link to="/terms" style={{ color: 'var(--blue-600)', textDecoration: 'underline' }}>Terms of Service & Payment Policy</Link> (do not alter payment links).
            </div>
          </div>
        </form>
      )}

      {tab === 'topup' && (
        <div className="card flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
          <strong style={{ fontSize: '0.86rem' }}>Already paid with Telegram Stars?</strong>
          <input
            className="input"
            style={{ flex: '1 1 220px' }}
            placeholder="Paste claim token from bot..."
            value={claimCode}
            onChange={(e) => setClaimCode(e.target.value)}
          />
          <button type="button" className="btn btn-sm btn-accent" disabled={busy || !claimCode.trim()} onClick={() => submitClaim(claimCode.trim())}>
            Claim Gems
          </button>
        </div>
      )}

      {/* TAB 2: PREMIUM PLAN */}
      {tab === 'premium' && (
        <div className="card grid" style={{ gap: '1rem' }}>
          <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.2rem' }}>
                <Crown size={22} color="#D97706" /> Article Premium (30 Days)
              </h2>
              <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                Support platform servers & AI while unlocking maximum learning power.
              </p>
            </div>
            <span className="badge badge-navy" style={{ fontSize: '0.95rem', padding: '0.45rem 0.85rem' }}>
              {premiumPrice} 💎 / month
            </span>
          </div>

          <div className="grid grid-2" style={{ gap: '0.65rem' }}>
            {[
              '50 AI Evaluations/day (UzFPS AI, Writing, Spin Wheel)',
              '2x Coins earned from all games & daily activities',
              'Crown badge next to your name in Chats & Leaderboard',
              'Priority access to premium IELTS study packs',
            ].map((perk) => (
              <div key={perk} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 0.75rem', borderRadius: 8, background: 'var(--slate-50)', fontSize: '0.88rem' }}>
                <CheckCircle2 size={16} color="var(--emerald-600)" />
                <span>{perk}</span>
              </div>
            ))}
          </div>

          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            {!data.is_premium && !user?.trial_used_at && (
              <button type="button" className="btn btn-primary" disabled={busy || isTvMode} onClick={handleStartTrial}>
                <Sparkles size={16} /> Try 3 Days Free
              </button>
            )}
            <button type="button" className="btn btn-accent" disabled={busy || isTvMode} onClick={handleBuyPremium}>
              <Crown size={16} /> {data.is_premium ? `Extend +30 Days (${premiumPrice} 💎)` : `Activate Premium (${premiumPrice} 💎)`}
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: GIFT & CONVERT */}
      {tab === 'gift' && (
        <div className="grid grid-2" style={{ gap: '1.25rem', alignItems: 'start' }}>
          <form onSubmit={handleGift} className="card grid" style={{ gap: '0.75rem' }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Gift size={18} color="var(--blue-600)" /> Gift to a Friend
            </h3>
            <p className="muted" style={{ fontSize: '0.84rem', margin: 0 }}>
              Send Gems or Coins to any user by @username. Recipient claims them by tapping View in Chats.
            </p>
            <div>
              <label className="text-muted" style={{ fontSize: '0.82rem' }}>Recipient @username</label>
              <input
                className="input"
                required
                placeholder="@username"
                value={giftForm.username}
                onChange={(e) => setGiftForm({ ...giftForm, username: e.target.value })}
              />
            </div>
            <div className="grid grid-2" style={{ gap: '0.6rem' }}>
              <div>
                <label className="text-muted" style={{ fontSize: '0.82rem' }}>Currency</label>
                <select
                  className="select"
                  value={giftForm.gift_type}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setGiftForm({ ...giftForm, gift_type: nextType, amount: nextType === 'coins' ? 100 : 15 });
                  }}
                >
                  <option value="gems">Gems (💎)</option>
                  <option value="coins">Coins (🪙)</option>
                </select>
              </div>
              <div>
                <label className="text-muted" style={{ fontSize: '0.82rem' }}>
                  {giftForm.gift_type === 'coins'
                    ? (isOwner && giftForm.sender_mode === 'notification' ? 'Amount (1 – 100,000 🪙)' : 'Amount (50 – 100,000 🪙)')
                    : (isOwner && giftForm.sender_mode === 'notification' ? 'Amount (1 – 5,000 💎)' : 'Amount (5 – 5,000 💎)')}
                </label>
                <input
                  className="input"
                  type="number"
                  min={giftForm.gift_type === 'coins' ? (isOwner && giftForm.sender_mode === 'notification' ? 1 : 50) : (isOwner && giftForm.sender_mode === 'notification' ? 1 : 5)}
                  max={giftForm.gift_type === 'coins' ? 100000 : 5000}
                  value={giftForm.amount}
                  onChange={(e) => setGiftForm({ ...giftForm, amount: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="text-muted" style={{ fontSize: '0.82rem' }}>Optional Greeting Note</label>
              <input
                className="input"
                maxLength={200}
                placeholder="Write a nice message for the Gift Box..."
                value={giftForm.note}
                onChange={(e) => setGiftForm({ ...giftForm, note: e.target.value })}
              />
            </div>
            {isOwner && (
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={giftForm.sender_mode === 'notification'}
                  onChange={(e) => setGiftForm({ ...giftForm, sender_mode: e.target.checked ? 'notification' : 'personal' })}
                />
                <span>Send officially as <strong>Article Notification</strong> (no balance deduction, auto-credited in chat)</span>
              </label>
            )}
            <button type="submit" className="btn btn-primary" disabled={busy || isTvMode}>
              <Gift size={15} /> {isOwner && giftForm.sender_mode === 'notification' ? 'Send Official Gift' : 'Send Gift'}
            </button>
          </form>

          <form onSubmit={handleConvert} className="card grid" style={{ gap: '0.75rem' }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <ArrowRightLeft size={18} color="#D97706" /> Convert Gems → Coins
            </h3>
            <p className="muted" style={{ fontSize: '0.84rem', margin: 0 }}>
              Exchange rate: <strong>1 Gem = {rate} Coins</strong>.
            </p>
            <div>
              <label className="text-muted" style={{ fontSize: '0.82rem' }}>Gems to Convert</label>
              <input
                className="input"
                type="number"
                min={1}
                max={10000}
                value={convertGems}
                onChange={(e) => setConvertGems(e.target.value)}
              />
            </div>
            <div style={{ padding: '0.6rem 0.75rem', borderRadius: 8, background: 'var(--amber-50)', fontSize: '0.88rem', color: '#78350F' }}>
              You will receive: <strong>{(Number(convertGems) || 0) * rate} 🪙 Coins</strong>
            </div>
            <button type="submit" className="btn btn-accent" disabled={busy || isTvMode}>
              Convert Now
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: SHOP, PROMO & HISTORY */}
      {tab === 'shop' && (
        <div className="grid" style={{ gap: '1.25rem' }}>
          <form onSubmit={handlePromo} className="card flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
            <Ticket size={18} color="var(--blue-600)" />
            <input
              className="input"
              style={{ flex: '1 1 200px' }}
              placeholder="Enter Promo Code (from @articlenews)..."
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy || isTvMode}>Redeem</button>
          </form>

          <div className="grid grid-2" style={{ gap: '0.85rem' }}>
            {data.shop_items.map((item) => {
              const owned = item.item_type !== 'consumable' && data.purchased_item_ids.includes(item.id);
              return (
                <div key={item.id} className="card flex items-center justify-between" style={{ gap: '0.75rem' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{item.title}</div>
                    <div className="muted" style={{ fontSize: '0.82rem', marginTop: '0.15rem' }}>{item.description}</div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${owned ? 'btn-outline' : 'btn-accent'}`}
                    disabled={owned || busy || isTvMode}
                    onClick={() => handleBuyShop(item.id)}
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    {owned ? 'Owned ✓' : `${item.price_coins} 🪙`}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '0.65rem' }}>Recent Transactions</h3>
            {data.transactions.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>No transactions yet.</p>
            ) : (
              <div className="grid" style={{ gap: '0.4rem' }}>
                {data.transactions.map((tx) => (
                  <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.65rem', borderRadius: 8, background: 'var(--slate-50)', fontSize: '0.86rem' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{tx.description}</div>
                      <div className="muted" style={{ fontSize: '0.74rem' }}>{tx.created_at}</div>
                    </div>
                    <strong style={{ color: tx.amount >= 0 ? 'var(--emerald-600)' : 'var(--rose-600)' }}>
                      {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} {tx.currency === 'gems' ? '💎' : '🪙'}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
