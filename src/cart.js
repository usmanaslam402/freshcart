// Cart logic for a multi-store grocery marketplace: per-store delivery fees, minimums and coupons.
// Money is handled in integer cents to avoid floating-point drift.

export const FEE_CENTS = 499;
export const FREE_DELIVERY_OVER = 3500;
export const MIN_ORDER = 1500;

export const COUPONS = {
  WELCOME10: { type: 'percent', value: 10 },
  FRESH5: { type: 'fixed', value: 500, minSubtotal: 2500 },
};

export class Cart {
  constructor(catalog) {
    this.catalog = new Map(catalog.map((p) => [p.id, p]));
    this.lines = new Map();
    this.coupon = null;
  }

  add(id, qty = 1) {
    const p = this.catalog.get(id);
    if (!p) throw new Error('unknown product');
    if (!Number.isInteger(qty) || qty < 1) throw new Error('quantity must be a whole number');
    const next = (this.lines.get(id) ?? 0) + qty;
    if (next > p.stock) throw new Error(`only ${p.stock} of ${p.name} in stock`);
    this.lines.set(id, next);
  }

  setQty(id, qty) {
    if (qty === 0) { this.lines.delete(id); return; }
    this.lines.delete(id);
    this.add(id, qty);
  }

  applyCoupon(code) {
    const c = COUPONS[String(code).toUpperCase()];
    if (!c) throw new Error('invalid coupon');
    this.coupon = String(code).toUpperCase();
  }

  // Group lines by store; each store is delivered and charged separately.
  byStore() {
    const stores = new Map();
    for (const [id, qty] of this.lines) {
      const p = this.catalog.get(id);
      const s = stores.get(p.store) ?? { store: p.store, items: [], subtotal: 0 };
      s.items.push({ id, name: p.name, qty, price: p.price, total: p.price * qty });
      s.subtotal += p.price * qty;
      stores.set(p.store, s);
    }
    return [...stores.values()];
  }

  totals() {
    const stores = this.byStore().map((s) => ({
      ...s,
      meetsMinimum: s.subtotal >= MIN_ORDER,
      delivery: s.subtotal >= FREE_DELIVERY_OVER ? 0 : FEE_CENTS,
    }));
    const subtotal = stores.reduce((n, s) => n + s.subtotal, 0);
    const delivery = stores.reduce((n, s) => n + s.delivery, 0);
    let discount = 0;
    if (this.coupon) {
      const c = COUPONS[this.coupon];
      if (c.type === 'percent') discount = Math.round((subtotal * c.value) / 100);
      else if (subtotal >= (c.minSubtotal ?? 0)) discount = Math.min(c.value, subtotal);
    }
    return { stores, subtotal, delivery, discount, total: subtotal - discount + delivery };
  }

  checkout() {
    const t = this.totals();
    const short = t.stores.filter((s) => !s.meetsMinimum).map((s) => s.store);
    if (!t.stores.length) throw new Error('cart is empty');
    if (short.length) throw new Error(`minimum order not met for: ${short.join(', ')}`);
    for (const [id, qty] of this.lines) this.catalog.get(id).stock -= qty;
    this.lines.clear();
    this.coupon = null;
    return t;
  }
}

export const dollars = (cents) => `$${(cents / 100).toFixed(2)}`;
