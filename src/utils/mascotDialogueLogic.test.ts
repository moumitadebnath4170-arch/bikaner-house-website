import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIALOGUE_COOLDOWN_MS,
  MASCOT_DIALOGUE_LIBRARY,
  pruneExpiredDialogueHistory,
  selectNextDialogueMessage,
  type DialogueHistoryMap,
} from './mascotDialogueLogic';

test('selectNextDialogueMessage never repeats the same message within 60 minutes', () => {
  const baseTime = 1_765_000_000_000;
  let history: DialogueHistoryMap = {};
  const seenIds = new Set<string>();

  const homepageCount = MASCOT_DIALOGUE_LIBRARY.filter((m) => m.context === 'homepage').length;
  assert.ok(homepageCount >= 6, 'Homepage should have plenty of unique greetings');

  // Simulate repeated visits / page refreshes within 15 minutes
  for (let i = 0; i < homepageCount; i++) {
    const res = selectNextDialogueMessage('homepage', history, baseTime + i * 60_000, {
      seedOffset: 0,
    });
    assert.ok(res.entry, `Expected a fresh homepage message on refresh #${i + 1}`);
    assert.equal(res.entry.context, 'homepage');
    assert.equal(seenIds.has(res.entry.id), false, `Repeated message ${res.entry.id} within 1 hour!`);
    seenIds.add(res.entry.id);
    history = res.nextHistory;
  }
});

test('messages become eligible again only after the full 60-minute cooldown elapses', () => {
  const baseTime = 1_765_000_000_000;
  let history: DialogueHistoryMap = {};

  // Exhaust all checkout messages (checkout has no fallback pool)
  const checkoutMsgs = MASCOT_DIALOGUE_LIBRARY.filter((m) => m.context === 'checkout');
  for (let i = 0; i < checkoutMsgs.length; i++) {
    const res = selectNextDialogueMessage('checkout', history, baseTime + i * 1000);
    assert.ok(res.entry);
    history = res.nextHistory;
  }

  // 59 minutes later -> still blocked (returns null, zero repetition!)
  const blocked = selectNextDialogueMessage(
    'checkout',
    history,
    baseTime + DIALOGUE_COOLDOWN_MS - 60_000
  );
  assert.equal(blocked.entry, null);

  // 61 minutes later -> cooldown expired, message is eligible again!
  const allowed = selectNextDialogueMessage(
    'checkout',
    history,
    baseTime + DIALOGUE_COOLDOWN_MS + 60_000
  );
  assert.ok(allowed.entry);
  assert.equal(allowed.entry.context, 'checkout');
});

test('pruneExpiredDialogueHistory drops entries older than 1 hour and preserves recent ones', () => {
  const now = 1_765_000_000_000;
  const history: DialogueHistoryMap = {
    'home-1': now - DIALOGUE_COOLDOWN_MS - 5000, // expired
    'home-2': now - 30 * 60 * 1000, // 30 mins ago -> keep
  };

  const pruned = pruneExpiredDialogueHistory(history, now);
  assert.equal('home-1' in pruned, false);
  assert.equal('home-2' in pruned, true);
});
