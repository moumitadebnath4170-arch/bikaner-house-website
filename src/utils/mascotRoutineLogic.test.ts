import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAILY_MASCOT_SCHEDULE,
  getHourlyMascotTask,
  getKolkataClock,
  stepHourlyTransition,
} from './mascotRoutineLogic';

test('DAILY_MASCOT_SCHEDULE covers every hour from 0 to 23 without gaps', () => {
  assert.equal(DAILY_MASCOT_SCHEDULE.length, 24);
  for (let h = 0; h < 24; h++) {
    const task = getHourlyMascotTask(h);
    assert.equal(task.hour, h);
    assert.ok(task.title.length > 3);
    assert.ok(task.clip.length > 2);
  }
});

test('getKolkataClock converts UTC timestamps accurately to Asia/Kolkata (+05:30)', () => {
  // 2026-12-08T03:30:00Z -> 09:00 AM IST (Checking stock on laptop)
  const nineAmIst = new Date('2026-12-08T03:30:00Z');
  const clock9 = getKolkataClock(nineAmIst);
  assert.equal(clock9.hour, 9);
  assert.equal(clock9.minute, 0);
  assert.equal(clock9.formattedTime, '9:00 AM IST');
  assert.equal(getHourlyMascotTask(clock9.hour).clip, 'desk-laptop');

  // 2026-12-08T10:30:00Z -> 4:00 PM IST (Drinking evening tea)
  const fourPmIst = new Date('2026-12-08T10:30:00Z');
  const clock16 = getKolkataClock(fourPmIst);
  assert.equal(clock16.hour, 16);
  assert.equal(getHourlyMascotTask(clock16.hour).clip, 'drink-tea');

  // 2026-12-08T18:00:00Z -> 11:30 PM IST (Sleeping)
  const elevenThirtyPmIst = new Date('2026-12-08T18:00:00Z');
  const clock23 = getKolkataClock(elevenThirtyPmIst);
  assert.equal(clock23.hour, 23);
  assert.equal(clock23.minute, 30);
  assert.equal(getHourlyMascotTask(clock23.hour).clip, 'sleep');
});

test('stepHourlyTransition waits for active animation cycle to complete before switching hour', () => {
  const initial = {
    activeTask: getHourlyMascotTask(15),
    pendingTask: null,
    cycleElapsedSec: 1.0,
    minCycleDurationSec: 4.0,
  };

  // Clock switches to 16:00 while only 1.5s elapsed -> queues pendingTask cleanly
  const midCycle = stepHourlyTransition(initial, 16, 0.5);
  assert.equal(midCycle.activeTask.hour, 15);
  assert.equal(midCycle.pendingTask?.hour, 16);

  // Once cycle reaches minCycleDurationSec -> smoothly transitions to 16:00 (drink-tea)
  const completed = stepHourlyTransition(midCycle, 16, 2.6);
  assert.equal(completed.activeTask.hour, 16);
  assert.equal(completed.activeTask.clip, 'drink-tea');
  assert.equal(completed.pendingTask, null);
  assert.equal(completed.cycleElapsedSec, 0);
});
