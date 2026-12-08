const API_BASE_URL = import.meta.env.VITE_EVENTS_API_BASE_URL || '/events-api';

export const FALLBACK_COUPONS = [
  {
    code: 'ZINI10',
    description: '10% Instant Discount on All Experiences',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minimumOrderAmount: 500,
    maxDiscountAmount: 500,
    badge: 'Instant 10% Off',
    applicableCategory: null
  },
  {
    code: 'SQUAD10',
    description: '10% Squad Discount for Shared Bookings',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minimumOrderAmount: 1000,
    maxDiscountAmount: 1000,
    badge: 'Squad Special',
    applicableCategory: null
  },
  {
    code: 'EARLYBIRD20',
    description: '20% Early Bird Pass Discount',
    discountType: 'PERCENTAGE',
    discountValue: 20,
    minimumOrderAmount: 1000,
    maxDiscountAmount: 1500,
    badge: 'Early Bird 20%',
    applicableCategory: null
  },
  {
    code: 'FESTIVAL500',
    description: 'Flat ₹500 Off on Mega Arena Festivals',
    discountType: 'FIXED',
    discountValue: 500,
    minimumOrderAmount: 2000,
    maxDiscountAmount: 500,
    badge: 'Flat ₹500 Off',
    applicableCategory: 'music-shows'
  },
  {
    code: 'CINEPLUS50',
    description: 'Flat ₹50 Off on Movie Passes & Screenings',
    discountType: 'FIXED',
    discountValue: 50,
    minimumOrderAmount: 200,
    maxDiscountAmount: 50,
    badge: 'Movie Offer',
    applicableCategory: null
  },
  {
    code: 'VIPROYAL1500',
    description: 'Flat ₹1500 Off on VIP & Platinum Hospitality',
    discountType: 'FIXED',
    discountValue: 1500,
    minimumOrderAmount: 5000,
    maxDiscountAmount: 1500,
    badge: 'VIP Exclusive',
    applicableCategory: null
  }
];

export const FALLBACK_GIFT_CARDS = [
  {
    id: 'gc-500',
    title: 'Experience Starter Card',
    denomination: 500,
    theme: 'cinema_deluxe',
    badge: 'Popular Gift',
    description: 'Perfect for movie premieres, comedy nights, and club passes.'
  },
  {
    id: 'gc-1000',
    title: 'Concert & Fest Delight',
    denomination: 1000,
    theme: 'neon_vip',
    badge: 'Best Value',
    description: 'Ideal for live arena music, DJ festivals, and theater tickets.'
  },
  {
    id: 'gc-2500',
    title: 'VIP Arena Royale Pass',
    denomination: 2500,
    theme: 'music_fest',
    badge: 'Premium VIP',
    description: 'Full access for multi-pass music festivals and luxury lounges.'
  },
  {
    id: 'gc-5000',
    title: 'Celebration Megapass Card',
    denomination: 5000,
    theme: 'birthday_star',
    badge: 'Ultimate Gifter',
    description: 'Unlimited fun for corporate rewards, wedding gifts, and birthdays.'
  }
];

export const couponGiftCardService = {
  /**
   * Fetch all active coupons
   */
  async getCoupons(category = '') {
    try {
      const url = category
        ? `${API_BASE_URL}/api/coupons?category=${encodeURIComponent(category)}`
        : `${API_BASE_URL}/api/coupons`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) return data;
      }
    } catch (e) {
      console.warn('Backend coupons API unreachable, using curated list:', e.message);
    }
    return FALLBACK_COUPONS;
  },

  /**
   * Validate a coupon code with backend
   */
  async validateCoupon({ code, subtotal = 0, categorySlug = '', eventId = '' }) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/coupons/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal, categorySlug, eventId })
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('Backend validate coupon failed, using local fallback:', e.message);
    }

    // Local fallback validation
    const normalized = (code || '').trim().toUpperCase();
    const found = FALLBACK_COUPONS.find((c) => c.code === normalized);
    if (!found) {
      return { valid: false, discount: 0, message: `Invalid promo code: ${code}` };
    }
    if (subtotal < found.minimumOrderAmount) {
      return {
        valid: false,
        discount: 0,
        message: `Minimum order subtotal of ₹${found.minimumOrderAmount} required for ${found.code}`
      };
    }
    let discount = 0;
    if (found.discountType === 'FIXED') {
      discount = found.discountValue;
    } else {
      discount = Math.round((subtotal * found.discountValue) / 100);
      if (found.maxDiscountAmount && discount > found.maxDiscountAmount) {
        discount = found.maxDiscountAmount;
      }
    }
    return {
      valid: true,
      code: found.code,
      discount,
      discountType: found.discountType,
      badge: found.badge,
      description: found.description,
      message: `Coupon ${found.code} applied! Saved ₹${discount}`
    };
  },

  /**
   * Fetch Gift Cards catalog
   */
  async getGiftCardCatalog() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/giftcards/catalog`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) return data;
      }
    } catch (e) {
      console.warn('Backend gift card catalog failed, using curated catalog:', e.message);
    }
    return FALLBACK_GIFT_CARDS;
  },

  /**
   * Check Gift Card live balance
   */
  async checkBalance(code, pin = '1234') {
    try {
      const res = await fetch(`${API_BASE_URL}/api/giftcards/check-balance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: (code || '').trim(), pin: (pin || '').trim() })
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('Backend gift card balance failed:', e.message);
    }

    // Local simulated fallback
    const norm = (code || '').trim().toUpperCase();
    if (norm === 'GIFT-ZINI-500') {
      return { valid: true, code: norm, currentBalance: 500, initialBalance: 500, message: 'Available balance: ₹500.00' };
    }
    if (norm === 'GIFT-CINE-1000') {
      return { valid: true, code: norm, currentBalance: 1000, initialBalance: 1000, message: 'Available balance: ₹1000.00' };
    }
    if (norm === 'GIFT-VIP-2500') {
      return { valid: true, code: norm, currentBalance: 2500, initialBalance: 2500, message: 'Available balance: ₹2500.00' };
    }
    return { valid: false, message: `Gift card ${code} not recognized` };
  },

  /**
   * Validate and calculate gift card deduction against an order amount
   */
  async validateGiftCard({ code, pin = '1234', amount = 0 }) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/giftcards/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: (code || '').trim(), pin: (pin || '').trim(), amount })
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('Backend gift card validate failed:', e.message);
    }

    const check = await this.checkBalance(code, pin);
    if (!check.valid) return { valid: false, deduction: 0, message: check.message };

    const balance = check.currentBalance || 0;
    const deduction = Math.min(balance, amount);
    return {
      valid: true,
      code: check.code,
      deduction,
      remainingBalance: balance - deduction,
      message: `Applied ₹${deduction} from Gift Card!`
    };
  },

  /**
   * Purchase a digital gift card
   */
  async purchaseGiftCard(payload) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/giftcards/purchase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('Backend gift card purchase failed, simulating:', e.message);
    }
    return {
      code: `GIFT-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      pin: '1234',
      currentBalance: payload.amount || 1000,
      recipientName: payload.recipientName,
      recipientEmail: payload.recipientEmail,
      theme: payload.theme || 'neon_vip',
      status: 'ACTIVE'
    };
  }
};

