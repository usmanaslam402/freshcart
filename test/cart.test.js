import test from 'node:test';
import assert from 'node:assert/strict';
import { Cart, FEE_CENTS } from '../src/cart.js';
import { products } from '../src/products.js';

const fresh = () => new Cart(structuredClone(products));

test('adding items accumulates quantity and respects stock', () => {
  const c = fresh();
  c.add('p4', 5);
  c.add('p4', 3);
  assert.equal(c.lines.get('p4'), 8);
  assert.throws(() => c.add('p4'), /only 8/);
});

test('rejects unknown products and bad quantities', () => {
  const c = fresh();
  assert.throws(() => c.add('zzz'), /unknown/);
  assert.throws(() => c.add('p1', 0), /whole number/);
  assert.throws(() => c.add('p1', 1.5), /whole number/);
});

test('items are grouped by store with separate subtotals', () => {
  const c = fresh();
  c.add('p1', 2); c.add('p2'); c.add('p4');
  const stores = c.byStore();
  assert.equal(stores.length, 2);
  assert.equal(stores.find((s) => s.store === 'Green Row Farm Stand').subtotal, 499 * 2 + 349);
});

test('each store pays its own delivery fee unless over the free threshold', () => {
  const c = fresh();
  c.add('p1', 4);   // 1996, under 3500
  c.add('p4', 2);   // 3798, free delivery
  const t = c.totals();
  assert.equal(t.delivery, FEE_CENTS);
  assert.equal(t.stores.find((s) => s.store === 'Hartwell Butcher').delivery, 0);
});

test('percent coupon rounds to whole cents', () => {
  const c = fresh();
  c.add('p4', 2);
  c.applyCoupon('welcome10');
  const t = c.totals();
  assert.equal(t.discount, Math.round(3798 * 0.1));
  assert.equal(t.total, 3798 - t.discount + t.delivery);
});

test('fixed coupon needs its minimum subtotal', () => {
  const c = fresh();
  c.add('p1', 3);        // 1497
  c.applyCoupon('FRESH5');
  assert.equal(c.totals().discount, 0);
  c.add('p4');           // pushes over 2500
  assert.equal(c.totals().discount, 500);
  assert.throws(() => c.applyCoupon('NOPE'), /invalid/);
});

test('checkout enforces per-store minimums and an empty cart', () => {
  const c = fresh();
  assert.throws(() => c.checkout(), /empty/);
  c.add('p2');           // 349, under the 1500 minimum
  assert.throws(() => c.checkout(), /minimum order not met for: Green Row/);
});

test('checkout reduces stock and clears the cart', () => {
  const c = fresh();
  c.add('p4', 2);
  c.checkout();
  assert.equal(c.catalog.get('p4').stock, 6);
  assert.equal(c.lines.size, 0);
});

test('setQty replaces the quantity and zero removes the line', () => {
  const c = fresh();
  c.add('p1', 3);
  c.setQty('p1', 1);
  assert.equal(c.lines.get('p1'), 1);
  c.setQty('p1', 0);
  assert.equal(c.lines.has('p1'), false);
});
