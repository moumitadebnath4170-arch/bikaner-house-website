import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_MASCOT_EXPRESSIONS,
  computeBlinkAndGaze,
  resolveAmbientExpression,
  resolveCartDeltaReaction,
} from './mascotExpressionLogic';
import { getHourlyMascotTask, getSmallRoamingMascotTask } from './mascotRoutineLogic';

test('ALL_MASCOT_EXPRESSIONS exposes all 9 requested character expressions', () => {
  const ids = ALL_MASCOT_EXPRESSIONS.map((e) => e.id);
  for (const expected of [
    'happy',
    'excited',
    'curious',
    'thinking',
    'sad',
    'surprised',
    'sleepy',
    'working',
    'proud',
  ]) {
    assert.ok(ids.includes(expected as (typeof ids)[number]), `missing expression: ${expected}`);
  }
  assert.equal(ids.length, 9);
});

test('resolveCartDeltaReaction transitions emotions accurately across add, multi-add, remove, and empty', () => {
  const firstAdd = resolveCartDeltaReaction(0, 1);
  assert.equal(firstAdd?.expression, 'happy');
  assert.equal(firstAdd?.triggerSpin, true);

  const secondAdd = resolveCartDeltaReaction(1, 2);
  assert.equal(secondAdd?.expression, 'proud');

  const multiAdd = resolveCartDeltaReaction(2, 3);
  assert.equal(multiAdd?.expression, 'excited');

  const partialRemove = resolveCartDeltaReaction(3, 2);
  assert.equal(partialRemove?.expression, 'curious');
  assert.equal(partialRemove?.triggerSpin, false);

  const emptied = resolveCartDeltaReaction(1, 0);
  assert.equal(emptied?.expression, 'surprised');
});

test('resolveAmbientExpression ensures mascot is not always smiling (includes working, sleepy, sad pout, thinking)', () => {
  assert.equal(
    resolveAmbientExpression({
      activityClip: 'sleep',
      cartItemCount: 0,
      elapsedSec: 2,
      speakingToCustomer: false,
    }),
    'sleepy'
  );
  assert.equal(
    resolveAmbientExpression({
      activityClip: 'desk-laptop',
      cartItemCount: 0,
      elapsedSec: 3,
      speakingToCustomer: false,
    }),
    'working'
  );
  // Empty cart idle cycles naturally through curious, gentle pout (sad), thinking, and happy
  const emptyCycle = [0, 8, 16, 24].map((t) =>
    resolveAmbientExpression({
      activityClip: null,
      cartItemCount: 0,
      elapsedSec: t,
      speakingToCustomer: false,
    })
  );
  assert.ok(emptyCycle.includes('curious'));
  assert.ok(emptyCycle.includes('sad'));
  assert.ok(emptyCycle.includes('thinking'));
});

test('computeBlinkAndGaze produces half-closed eyes + yawn when sleepy and upward gaze when thinking', () => {
  const sleepy = computeBlinkAndGaze('sleepy', 8.5, false);
  assert.ok(sleepy.eyelidClosure >= 0.5, 'sleepy eyelids should be at least half closed');
  assert.ok(sleepy.yawnWeight > 0.5, 'sleepy cycle should yawn smoothly');

  const thinking = computeBlinkAndGaze('thinking', 2.0, false);
  assert.ok(thinking.gazeY > 0.4, 'thinking gaze should look upward');
});

test('small roaming mascot runs an independent schedule separate from the large homepage mascot during daytime', () => {
  let distinctCount = 0;
  for (let h = 7; h <= 21; h++) {
    const heroTask = getHourlyMascotTask(h);
    const smallTask = getSmallRoamingMascotTask(h);
    assert.equal(smallTask.hour, h);
    if (heroTask.clip !== smallTask.clip || heroTask.title !== smallTask.title) {
      distinctCount += 1;
    }
  }
  assert.ok(distinctCount >= 12, `expected small mascot to have distinct tasks from hero (got ${distinctCount}/15)`);
});
