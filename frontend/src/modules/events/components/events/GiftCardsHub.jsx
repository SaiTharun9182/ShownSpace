import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Gift,
  Sparkles,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Clock,
  ArrowRight,
  Send,
  Zap,
  Tag,
  Search,
  Check,
  Film
} from 'lucide-react';
import { couponGiftCardService } from '../../services/couponGiftCardService';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';

export function GiftCardsHub() {
  const { addToast } = useAppStore();
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);

  // Purchase State
  const [selectedDenomination, setSelectedDenomination] = useState(1000);
  const [customAmount, setCustomAmount] = useState('');
  const [selectedTheme, setSelectedTheme] = useState('neon_vip');
  const [senderName, setSenderName] = useState('Veera Reddy');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [personalMessage, setPersonalMessage] = useState('Enjoy this unforgettable experience with Tendy & Trendy Tickets!');
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [purchasedCard, setPurchasedCard] = useState(null);

  // Balance Check State
  const [checkCode, setCheckCode] = useState('');
  const [checkPin, setCheckPin] = useState('1234');
  const [balanceResult, setBalanceResult] = useState(null);
  const [isCheckingBalance, setIsCheckingBalance] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function loadCatalog() {
      const data = await couponGiftCardService.getGiftCardCatalog();
      if (mounted) {
        setCatalog(data);
        setLoading(false);
      }
    }
    loadCatalog();
    return () => {
      mounted = false;
    };
  }, []);

  const themes = [
    {
      id: 'neon_vip',
      name: 'Neon Horizon Arena',
      bgClass: 'from-cyan-950 via-slate-900 to-fuchsia-950 border-cyan-500/30 text-cyan-300',
      accent: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
      badge: 'Arena & DJ Fests'
    },
    {
      id: 'cinema_deluxe',
      name: 'Cinema Premiere Gold',
      bgClass: 'from-amber-950 via-neutral-900 to-yellow-950 border-amber-500/30 text-amber-300',
      accent: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      badge: 'Movie Deluxe'
    },
    {
      id: 'music_fest',
      name: 'Sunset Festival Royale',
      bgClass: 'from-rose-950 via-purple-950 to-orange-950 border-rose-500/30 text-rose-300',
      accent: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      badge: 'Live Concerts'
    },
    {
      id: 'birthday_star',
      name: 'Celebration VIP Star',
      bgClass: 'from-emerald-950 via-slate-900 to-teal-950 border-emerald-500/30 text-emerald-300',
      accent: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      badge: 'Special Occasion'
    }
  ];

  const currentThemeObj = themes.find((t) => t.id === selectedTheme) || themes[0];
  const activeAmount = customAmount ? parseFloat(customAmount) || 0 : selectedDenomination;

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    addToast({
      title: 'Code Copied! 📋',
      message: `${code} copied to clipboard`,
      type: 'success'
    });
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCheckBalance = async (e) => {
    e.preventDefault();
    if (!checkCode.trim()) return;
    setIsCheckingBalance(true);
    const res = await couponGiftCardService.checkBalance(checkCode, checkPin);
    setBalanceResult(res);
    setIsCheckingBalance(false);
  };

  const handlePurchase = async (e) => {
    e.preventDefault();
    if (!recipientName.trim() || !recipientEmail.trim() || activeAmount < 100) {
      addToast({
        title: 'Form Validation',
        message: 'Please provide recipient name, valid email, and minimum ₹100.',
        type: 'error'
      });
      return;
    }

    setIsPurchasing(true);
    try {
      const card = await couponGiftCardService.purchaseGiftCard({
        senderName: senderName.trim(),
        recipientName: recipientName.trim(),
        recipientEmail: recipientEmail.trim(),
        message: personalMessage.trim(),
        theme: selectedTheme,
        amount: activeAmount
      });

      setPurchasedCard(card);
      setIsPurchasing(false);
      addToast({
        title: 'Gift Card Created! 🎁',
        message: `Digital card ${card.code} issued for ${recipientName}`,
        type: 'success',
        duration: 6000
      });
    } catch (err) {
      setIsPurchasing(false);
      addToast({
        title: 'Purchase Error',
        message: err.message || 'Failed to generate gift card',
        type: 'error'
      });
    }
  };

  return (
    <div className="space-y-10 pb-12">
      {/* 1. Hero Header */}
      <div className="relative rounded-3xl bg-gradient-to-br from-gray-900 via-neutral-900 to-primary-950 p-6 sm:p-10 text-white overflow-hidden shadow-xl border border-white/10">
        <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
        <div className="absolute right-10 bottom-0 opacity-10 pointer-events-none">
          <Gift className="w-64 h-64 text-white" />
        </div>

        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-primary-300 text-xs font-bold border border-white/10">
            <Sparkles className="w-3.5 h-3.5 text-primary-400" />
            <span>Tendy & Trendy Digital Gift Experiences</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
            Give the Gift of Live Shows, Music & Movies
          </h1>
          <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
            Send instant digital gift cards redeemable across all events, concert arenas, indie showcases, and movie passes. Zero expiry stress with instant SMS & email voucher delivery.
          </p>
        </div>
      </div>

      {/* 2. Interactive Gift Card Generator & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Cols: Customizer Form */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-border/80 shadow-card p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Gift className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-bold text-brandText">Customize Your Gift Card</h3>
          </div>

          <form onSubmit={handlePurchase} className="space-y-6">
            {/* Step 1: Denomination */}
            <div>
              <label className="block text-xs font-bold text-brandText uppercase tracking-wider mb-2">
                1. Select Amount
              </label>
              <div className="grid grid-cols-4 gap-2.5">
                {[500, 1000, 2500, 5000].map((amt) => {
                  const isSel = selectedDenomination === amt && !customAmount;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedDenomination(amt);
                        setCustomAmount('');
                      }}
                      className={`py-3 rounded-2xl font-black text-xs sm:text-sm transition-all border ${
                        isSel
                          ? 'bg-primary text-white border-primary shadow-sm'
                          : 'bg-gray-50 text-brandText hover:bg-gray-100 border-border/80'
                      }`}
                    >
                      {formatCurrency(amt)}
                    </button>
                  );
                })}
              </div>

              {/* Custom input */}
              <div className="mt-3">
                <input
                  type="number"
                  placeholder="Or enter custom amount (e.g. ₹1500)"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-border/80 text-xs text-brandText bg-white focus:outline-none focus:ring-4 focus:ring-primary/10"
                />
              </div>
            </div>

            {/* Step 2: Theme Selector */}
            <div>
              <label className="block text-xs font-bold text-brandText uppercase tracking-wider mb-2">
                2. Choose Card Design Theme
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {themes.map((th) => {
                  const isSel = selectedTheme === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => setSelectedTheme(th.id)}
                      className={`p-3 rounded-2xl text-left border transition-all ${
                        isSel
                          ? 'border-primary ring-2 ring-primary/20 bg-primary-50/10'
                          : 'border-border/80 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <span className="block text-xs font-bold text-brandText truncate">
                        {th.name.split(' ')[0]}
                      </span>
                      <span className="text-[10px] text-brandText-secondary block mt-0.5">
                        {th.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Recipient & Sender Info */}
            <div className="space-y-4 pt-2 border-t border-border/60">
              <label className="block text-xs font-bold text-brandText uppercase tracking-wider">
                3. Recipient Details
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] font-semibold text-brandText-secondary block mb-1">
                    Recipient Full Name
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/80 text-xs text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10"
                  />
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-brandText-secondary block mb-1">
                    Recipient Email Address
                  </span>
                  <input
                    type="email"
                    required
                    placeholder="rahul@example.com"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/80 text-xs text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] font-semibold text-brandText-secondary block mb-1">
                    Your Name (Sender)
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="Your Name"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/80 text-xs text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10"
                  />
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-brandText-secondary block mb-1">
                    Personalized Message
                  </span>
                  <input
                    type="text"
                    placeholder="Have an amazing experience!"
                    value={personalMessage}
                    onChange={(e) => setPersonalMessage(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border/80 text-xs text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPurchasing}
              className="w-full py-4 rounded-2xl bg-primary text-white font-black text-sm hover:bg-primary-hover shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2"
            >
              {isPurchasing ? (
                <span>Generating Digital Gift Card...</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Send Gift Card • {formatCurrency(activeAmount)}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right 5 Cols: Live Card Render & Balance Check */}
        <div className="lg:col-span-5 space-y-6">
          {/* Live Card Preview Box */}
          <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-brandText-muted block">
              Live Digital Pass Preview
            </span>

            {/* 3D-styled Card */}
            <div
              className={`rounded-3xl p-6 bg-gradient-to-br ${currentThemeObj.bgClass} border shadow-2xl relative overflow-hidden transition-all duration-300 min-h-[220px] flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                    <Gift className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-extrabold text-white/70 block">
                      Tendy & Trendy Gift Pass
                    </span>
                    <span className="text-xs font-black text-white">
                      {currentThemeObj.name}
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-white/20 text-white backdrop-blur-md border border-white/20">
                  {formatCurrency(activeAmount)}
                </span>
              </div>

              {/* Message */}
              <div className="my-4 py-2 border-y border-white/10 text-white/90 text-xs italic">
                "{personalMessage || 'Enjoy the show!'}"
              </div>

              {/* Bottom footer on card */}
              <div className="flex items-end justify-between text-white/80">
                <div>
                  <span className="text-[9px] uppercase tracking-wider text-white/50 block">
                    For
                  </span>
                  <span className="text-xs font-bold text-white">
                    {recipientName || 'Recipient Name'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[9px] uppercase tracking-wider text-white/50 block">
                    Security PIN
                  </span>
                  <span className="text-xs font-mono font-bold text-white">1234</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-brandText-muted">
              <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Redeemable on all 13+ curated events & movie passes. Valid for 1 year.</span>
            </div>
          </div>

          {/* Quick Balance Check Card */}
          <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-primary" />
              <h4 className="text-sm font-bold text-brandText">Check Existing Gift Card Balance</h4>
            </div>

            {/* Quick Demo Fill Pills */}
            <div className="space-y-1.5">
              <span className="text-[10px] text-brandText-muted font-bold uppercase tracking-wider">
                Quick Test Codes:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { code: 'GIFT-ZINI-500', bal: '₹500' },
                  { code: 'GIFT-CINE-1000', bal: '₹1,000' },
                  { code: 'GIFT-VIP-2500', bal: '₹2,500' }
                ].map((demo) => (
                  <button
                    key={demo.code}
                    type="button"
                    onClick={() => {
                      setCheckCode(demo.code);
                      setCheckPin('1234');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-primary-50 text-[11px] font-mono font-semibold text-brandText transition-colors flex items-center gap-1 border border-border/60"
                  >
                    <span>{demo.code}</span>
                    <span className="text-primary font-bold">({demo.bal})</span>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCheckBalance} className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Card Code"
                  value={checkCode}
                  onChange={(e) => setCheckCode(e.target.value)}
                  className="col-span-2 px-3 py-2 rounded-xl border border-border/80 text-xs font-mono uppercase text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10"
                />
                <input
                  type="text"
                  placeholder="PIN"
                  value={checkPin}
                  onChange={(e) => setCheckPin(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border/80 text-xs font-mono text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10"
                />
              </div>

              <button
                type="submit"
                disabled={isCheckingBalance || !checkCode.trim()}
                className="w-full py-2.5 rounded-xl bg-gray-900 text-white font-bold text-xs hover:bg-black transition-colors flex items-center justify-center gap-1.5"
              >
                {isCheckingBalance ? 'Checking...' : 'Check Available Balance'}
              </button>
            </form>

            {/* Balance Result Display */}
            {balanceResult && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-3.5 rounded-2xl text-xs border ${
                  balanceResult.valid
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-rose-50 border-rose-200 text-rose-950'
                }`}
              >
                {balanceResult.valid ? (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm text-emerald-800">
                        {formatCurrency(balanceResult.currentBalance)}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-200/60 text-[10px] font-bold text-emerald-900">
                        {balanceResult.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-700">
                      Card: <span className="font-mono font-bold">{balanceResult.code}</span>
                    </p>
                    <p className="text-[10px] text-emerald-600">
                      Recipient: {balanceResult.recipientName || 'Gift Recipient'}
                    </p>
                  </div>
                ) : (
                  <p className="font-medium text-rose-700">{balanceResult.message}</p>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Successful Purchase Modal / Voucher Display */}
      {purchasedCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-border"
          >
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black text-brandText">Digital Gift Card Issued!</h3>
              <p className="text-xs text-brandText-secondary">
                Sent to <strong>{purchasedCard.recipientEmail}</strong> for {purchasedCard.recipientName}
              </p>
            </div>

            {/* Issued voucher box */}
            <div className="p-4 rounded-2xl bg-gray-50 border border-border space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-brandText-muted uppercase tracking-wider font-bold">
                  Card Voucher Code
                </span>
                <span className="text-sm font-black text-primary">
                  {formatCurrency(purchasedCard.currentBalance)}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-border font-mono font-bold text-sm text-brandText">
                <span>{purchasedCard.code}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(purchasedCard.code)}
                  className="p-1 rounded text-primary hover:bg-primary-50 transition-colors"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex items-center justify-between text-xs text-brandText-secondary">
                <span>PIN: <strong>{purchasedCard.pin || '1234'}</strong></span>
                <span>Valid: <strong>1 Year</strong></span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPurchasedCard(null)}
              className="w-full py-3 rounded-2xl bg-primary text-white font-bold text-xs hover:bg-primary-hover transition-colors"
            >
              Done & Return to Events
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}

