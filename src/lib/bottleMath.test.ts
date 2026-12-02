import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCanBodyPoints,
  buildCanBottomCapPoints,
  buildCanProfile,
  buildCanTopCapPoints,
  computeBottlePose,
  computeDomColorDelay,
  computeFooterDockOffsetY,
  computeSwitchState,
} from './bottleMath';
import {
  addPackToCart,
  computeCartSummary,
  removeCartItem,
  updateCartQuantity,
} from './cart';
import { getOppositeFlavour } from './flavours';
import { BOTTLE_BODY_RADIUS, computeFrame } from './layout';

test('can profile spans u=0..686 with cylindrical body radius 122', () => {
  const profile = buildCanProfile(2);
  assert.equal(profile[0].u, 0);
  assert.equal(profile[0].r, 99);
  assert.equal(profile[profile.length - 1].u, 686);
  const body = profile.find((p) => p.u === 320);
  assert.ok(body);
  assert.equal(body.r, BOTTLE_BODY_RADIUS);
});

test('can bottom punt, body sleeve, and top countersunk lid connect cleanly', () => {
  const profile = buildCanProfile(2);
  const bottom = buildCanBottomCapPoints(profile);
  const body = buildCanBodyPoints(profile);
  const top = buildCanTopCapPoints(profile);

  assert.equal(bottom[0].r, 0);
  assert.equal(bottom[0].u, 18);
  assert.equal(bottom[bottom.length - 1].u, 46);
  assert.equal(body[0].u, 44);
  assert.equal(body[body.length - 1].u, 602);
  assert.equal(top[0].u, 598);
  assert.equal(top[top.length - 1].r, 0);
  assert.equal(top[top.length - 1].u, 672);
});

test('scroll pose matches hero tilt, continuous roll, and last-section yaw', () => {
  const p0 = computeBottlePose(0, 900);
  assert.equal(p0.tilt, -0.087);
  assert.equal(p0.roll, 0.55);
  assert.equal(p0.yaw, 0);

  const p1 = computeBottlePose(900, 900);
  assert.equal(p1.tilt, 0);
  assert.ok(Math.abs(p1.roll - (0.55 + Math.PI)) < 1e-6);

  const p3 = computeBottlePose(2700, 900);
  assert.ok(Math.abs(p3.yaw - 0.7) < 1e-6);

  // Footer dock offset stays 0 through Section 3 and glides upward in Section 4
  assert.equal(computeFooterDockOffsetY(2700, 900), 0);
  assert.equal(computeFooterDockOffsetY(3100, 900), 400);
});

test('flavour switch timeline matches exact checkpoints', () => {
  const s0 = computeSwitchState(0, 1440, 640);
  assert.equal(s0.bottleOffsetPx, 0);
  assert.equal(s0.pw, 0);
  assert.equal(s0.swappedMaterials, false);

  const sMid = computeSwitchState(0.55, 1440, 640);
  assert.equal(sMid.bottleVisible, false);
  assert.equal(sMid.swappedMaterials, true);
  assert.ok(sMid.pw > 0 && sMid.pw < 1);

  const sEnd = computeSwitchState(1.35, 1440, 640);
  assert.equal(sEnd.finished, true);
  assert.equal(sEnd.pw, 1);
  assert.equal(sEnd.bottleOffsetPx, 0);
});

test('DOM colour delay fires right-to-left during wipe', () => {
  const rightDelay = computeDomColorDelay(1327, 1440);
  const leftDelay = computeDomColorDelay(121, 1440);
  assert.ok(rightDelay < leftDelay);
  assert.ok(rightDelay >= 0.23 && leftDelay <= 1.07);
});

test('scaling system handles desktop 1440x900, tablet 768x1024, and mobile 390x844', () => {
  const desktop = computeFrame(1440, 900);
  assert.equal(desktop.isMobile, false);
  assert.equal(desktop.scale, 1);

  const tablet = computeFrame(768, 1024);
  assert.equal(tablet.isMobile, true);
  assert.ok(Math.abs(tablet.scale - 1.21327) < 0.01);

  const mobile = computeFrame(390, 844);
  assert.equal(mobile.isMobile, true);
  assert.equal(mobile.scale, 1);
});

test('flavour switching toggles cleanly between PEACH and GUAVA', () => {
  assert.equal(getOppositeFlavour('peach'), 'guava');
  assert.equal(getOppositeFlavour('guava'), 'peach');
});

test('cart calculations handle adding packs, quantity updates, removal, and free shipping', () => {
  let cart = addPackToCart([], 'peach', 12);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].unitPrice, 28);

  cart = addPackToCart(cart, 'guava', 6);
  let summary = computeCartSummary(cart);
  assert.equal(summary.totalItems, 2);
  assert.equal(summary.subtotal, 44);
  assert.equal(summary.qualifiesFreeShipping, false);
  assert.equal(summary.amountToFreeShipping, 1);

  cart = updateCartQuantity(cart, 'guava-6', 1);
  summary = computeCartSummary(cart);
  assert.equal(summary.totalItems, 3);
  assert.equal(summary.subtotal, 60);
  assert.equal(summary.qualifiesFreeShipping, true);
  assert.equal(summary.amountToFreeShipping, 0);

  cart = removeCartItem(cart, 'peach-12');
  summary = computeCartSummary(cart);
  assert.equal(summary.totalItems, 2);
  assert.equal(summary.subtotal, 32);
});
