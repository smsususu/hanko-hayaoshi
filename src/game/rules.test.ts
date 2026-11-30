import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_PERFECT_SCORE,
  GAME_DURATION_SEC,
  LOW_INK_THRESHOLD,
  MAX_DEMERITS,
  PROMOTION_RANKS,
  URGENT_BONUS_MULTIPLIER,
  URGENT_COMBO_GAIN,
  buildXShareText,
  buildXShareUrl,
  calculateAccuracy,
  checkEndCondition,
  createNextDocument,
  evaluateTiming,
  getComboMultiplier,
  getDifficultyProfile,
  getPromotionRank,
  resolveDocumentTap,
  resolveDocumentTimeout,
} from './rules';
import { getAllCommentaryLines, pickCommentary } from './commentary';

test('commentary pool contains at least 30 distinct lines', () => {
  const all = getAllCommentaryLines();
  const unique = new Set(all);
  assert.ok(unique.size >= 30, `Expected >= 30 unique commentary lines, got ${unique.size}`);
  const picked = pickCommentary('perfect', undefined, () => 0.25);
  assert.ok(picked.length > 0);
});

test('timing evaluation detects early, perfect, and late windows accurately', () => {
  assert.equal(evaluateTiming(0.2, 0.4, 0.7), 'early');
  assert.equal(evaluateTiming(0.4, 0.4, 0.7), 'perfect');
  assert.equal(evaluateTiming(0.55, 0.4, 0.7), 'perfect');
  assert.equal(evaluateTiming(0.7, 0.4, 0.7), 'perfect');
  assert.equal(evaluateTiming(0.85, 0.4, 0.7), 'late');
});

test('perfect stamp awards 100 * combo multiplier and increments combo', () => {
  const first = resolveDocumentTap({
    docKind: 'normal',
    cycleProgress: 0.5,
    glowStart: 0.4,
    glowEnd: 0.7,
    currentCombo: 0,
    ink: 100,
  });
  assert.equal(first.outcome, 'perfect');
  assert.equal(first.nextCombo, 1);
  assert.equal(first.points, BASE_PERFECT_SCORE * getComboMultiplier(1));
  assert.equal(first.demeritAdded, 0);

  const fifth = resolveDocumentTap({
    docKind: 'normal',
    cycleProgress: 0.5,
    glowStart: 0.4,
    glowEnd: 0.7,
    currentCombo: 4,
    ink: 80,
  });
  assert.equal(fifth.nextCombo, 5);
  assert.equal(fifth.points, Math.round(BASE_PERFECT_SCORE * getComboMultiplier(5)));
});

test('urgent document gives bonus points and +3 combo', () => {
  const res = resolveDocumentTap({
    docKind: 'urgent',
    cycleProgress: 0.5,
    glowStart: 0.4,
    glowEnd: 0.7,
    currentCombo: 2,
    ink: 100,
  });
  assert.equal(res.outcome, 'perfect_urgent');
  assert.equal(res.nextCombo, 2 + URGENT_COMBO_GAIN);
  const expected = Math.round(
    BASE_PERFECT_SCORE * URGENT_BONUS_MULTIPLIER * getComboMultiplier(5)
  );
  assert.equal(res.points, expected);
});

test('low ink halves score on perfect stamps', () => {
  const normalRes = resolveDocumentTap({
    docKind: 'normal',
    cycleProgress: 0.5,
    glowStart: 0.4,
    glowEnd: 0.7,
    currentCombo: 4,
    ink: 100,
  });
  const lowInkRes = resolveDocumentTap({
    docKind: 'normal',
    cycleProgress: 0.5,
    glowStart: 0.4,
    glowEnd: 0.7,
    currentCombo: 4,
    ink: LOW_INK_THRESHOLD,
  });
  assert.equal(lowInkRes.wasLowInk, true);
  assert.equal(lowInkRes.points, Math.floor(normalRes.points / 2));
});

test('early or late tap produces crooked stamp: breaks combo but does not add demerit', () => {
  const early = resolveDocumentTap({
    docKind: 'normal',
    cycleProgress: 0.1,
    glowStart: 0.4,
    glowEnd: 0.7,
    currentCombo: 6,
    ink: 90,
  });
  assert.equal(early.outcome, 'crooked_early');
  assert.equal(early.nextCombo, 0);
  assert.equal(early.demeritAdded, 0);
  assert.equal(early.points, 0);

  const late = resolveDocumentTap({
    docKind: 'normal',
    cycleProgress: 0.9,
    glowStart: 0.4,
    glowEnd: 0.7,
    currentCombo: 6,
    ink: 90,
  });
  assert.equal(late.outcome, 'crooked_late');
  assert.equal(late.nextCombo, 0);
  assert.equal(late.demeritAdded, 0);
});

test('reverse document adds 1 demerit when tapped, and is safe when ignored until timeout', () => {
  const tapped = resolveDocumentTap({
    docKind: 'reverse',
    cycleProgress: 0.5,
    glowStart: 0.4,
    glowEnd: 0.7,
    currentCombo: 5,
    ink: 80,
  });
  assert.equal(tapped.outcome, 'reverse_mistake');
  assert.equal(tapped.demeritAdded, 1);
  assert.equal(tapped.nextCombo, 0);

  const ignored = resolveDocumentTimeout('reverse', 5);
  assert.equal(ignored.outcome, 'reverse_safe');
  assert.equal(ignored.demeritAdded, 0);
  assert.equal(ignored.nextCombo, 5);
});

test('normal and urgent document timeout triggers remand (resets combo, no demerit)', () => {
  const normalTimeout = resolveDocumentTimeout('normal', 7);
  assert.equal(normalTimeout.outcome, 'timeout_remand');
  assert.equal(normalTimeout.nextCombo, 0);
  assert.equal(normalTimeout.demeritAdded, 0);

  const urgentTimeout = resolveDocumentTimeout('urgent', 7);
  assert.equal(urgentTimeout.outcome, 'timeout_remand');
  assert.equal(urgentTimeout.nextCombo, 0);
  assert.equal(urgentTimeout.demeritAdded, 0);
});

test('end condition triggers at 3 demerits or 0 seconds remaining', () => {
  assert.equal(checkEndCondition(45, 2), null);
  assert.equal(checkEndCondition(45, MAX_DEMERITS), 'demotion');
  assert.equal(checkEndCondition(0, 0), 'timeup');
  assert.equal(checkEndCondition(0, MAX_DEMERITS), 'demotion');
});

test('difficulty ramps up speed and disruption rates over 90 seconds', () => {
  const start = getDifficultyProfile(0);
  const mid = getDifficultyProfile(45);
  const late = getDifficultyProfile(GAME_DURATION_SEC);

  assert.ok(start.normalDuration > mid.normalDuration);
  assert.ok(mid.normalDuration > late.normalDuration);
  assert.ok(late.cycleSpeed > start.cycleSpeed);
  assert.ok(late.managerHandChance > start.managerHandChance);
  assert.ok(late.reverseChance > start.reverseChance);
});

test('document generator produces valid documents with positive durations and glow bounds', () => {
  const doc = createNextDocument(1, 30, () => 0.5);
  assert.ok(doc.duration > 0);
  assert.ok(doc.glowStart > 0 && doc.glowEnd < 1 && doc.glowEnd > doc.glowStart);
});

test('all 7 promotion ranks map cleanly from 平社員 to 伝説の押印王', () => {
  assert.equal(PROMOTION_RANKS.length, 7);
  assert.equal(getPromotionRank(0).title, '平社員');
  assert.equal(getPromotionRank(1500).title, '主任');
  assert.equal(getPromotionRank(3500).title, '係長');
  assert.equal(getPromotionRank(6500).title, '課長');
  assert.equal(getPromotionRank(11000).title, '部長');
  assert.equal(getPromotionRank(17000).title, '役員');
  assert.equal(getPromotionRank(25000).title, '伝説の押印王');
});

test('accuracy calculation handles zero and normal counts', () => {
  assert.equal(calculateAccuracy(0, 0), 0);
  assert.equal(calculateAccuracy(7, 10), 70);
  assert.equal(calculateAccuracy(3, 3), 100);
});

test('X share text includes score and rank and never exceeds 100 characters', () => {
  const text1 = buildXShareText({
    score: 12450,
    rankTitle: '部長',
    maxCombo: 18,
    endReason: 'timeup',
  });
  assert.ok(text1.length <= 100, `Expected <= 100 chars, got ${text1.length}: ${text1}`);
  assert.ok(text1.includes('12,450'));
  assert.ok(text1.includes('部長'));

  const text2 = buildXShareText({
    score: 999999,
    rankTitle: '伝説の押印王',
    maxCombo: 99,
    endReason: 'demotion',
  });
  assert.ok(text2.length <= 100, `Expected <= 100 chars, got ${text2.length}: ${text2}`);
  assert.ok(text2.includes('伝説の押印王'));

  const url = buildXShareUrl({
    score: 4200,
    rankTitle: '係長',
    maxCombo: 9,
    endReason: 'timeup',
  });
  assert.ok(url.startsWith('https://twitter.com/intent/tweet?text='));
});
