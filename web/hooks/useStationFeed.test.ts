// The feed's copy of /state (#2072). `streamIdleWindow` is published as ages,
// so two polls of a quiet station differ only there. The feed compares each
// poll with the last by JSON and keeps the old object when nothing changed,
// which is what stops a quiet poll re-rendering every feed consumer.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { StationState } from '@/lib/types';
import { feedState, readStationFeed, trackClock } from './useStationFeed';

test('a failed feed leaves independent responses available and invalid data out', async () => {
  const signal = new AbortController().signal;
  const now = { nowPlaying: { title: 'Still playing' }, context: null };
  const state = { upcoming: [], history: [] };
  const fail = async () => { throw new SyntaxError('truncated JSON'); };
  assert.deepEqual(await readStationFeed({
    nowPlaying: async () => now, state: async () => state, session: fail,
  }, signal), { npRes: now, stRes: state, seRes: null });
  const session = { session: null, messages: [] };
  assert.deepEqual(await readStationFeed({
    nowPlaying: fail, state: async () => ({} as StationState), session: async () => session,
  }, signal), { npRes: null, stRes: null, seRes: session });
  const silent = await readStationFeed({
    nowPlaying: async () => ({ nowPlaying: null, context: null }), state: fail, session: fail,
  }, signal);
  assert.equal(silent.npRes?.nowPlaying, null, 'explicit silence differs from a missing response');
});

test('same titles and repeat spins retain distinct mixer clocks across partial polls', () => {
  const np = { title: 'Same', artist: 'A', subsonic_id: 'one', timestamp: 100 };
  const state = { current: { ...np, startedAt: new Date(100_500).toISOString() }, history: [], upcoming: [] };
  const clock = trackClock(np, state, 400_000);
  assert.equal(clock.serverStart, 100_500);
  assert.equal(trackClock(np, null, 400_000).trackKey, clock.trackKey);
  const other = trackClock({ ...np, subsonic_id: 'two' }, state, 400_000);
  assert.notEqual(other.trackKey, clock.trackKey);
  assert.equal(other.serverStart, 100_000);
  const replay = trackClock({ ...np, timestamp: 350 }, state, 400_000);
  assert.notEqual(replay.trackKey, clock.trackKey);
  assert.equal(replay.serverStart, 350_000);
  assert.ok(Number.isNaN(trackClock(np, null, 99_000).serverStart));
});

const poll = (startedMsAgo: number, endedMsAgo: number | null): StationState => ({
  current: { title: 'Song', startedAt: '2026-10-29T10:00:00.000Z' },
  upcoming: [],
  history: [],
  streamIdle: endedMsAgo === null,
  streamIdleWindow: { startedMsAgo, endedMsAgo },
  timezone: 'Europe/London',
} as StationState);

test('two polls of a quiet station compare equal once the ages are dropped', () => {
  // A live station paused once, five seconds between polls.
  assert.notEqual(JSON.stringify(poll(905_000, 300_000)), JSON.stringify(poll(910_000, 305_000)));
  assert.equal(JSON.stringify(feedState(poll(905_000, 300_000))), JSON.stringify(feedState(poll(910_000, 305_000))));
  // And during a pause.
  assert.equal(JSON.stringify(feedState(poll(60_000, null))), JSON.stringify(feedState(poll(65_000, null))));
});

test('everything else in the payload is kept', () => {
  const st = feedState(poll(905_000, 300_000)) as StationState & { current?: unknown };
  assert.equal('streamIdleWindow' in st, false);
  assert.deepEqual(st.current, { title: 'Song', startedAt: '2026-10-29T10:00:00.000Z' });
  assert.equal(st.streamIdle, false);
  assert.equal(st.timezone, 'Europe/London');
  // An older controller's payload passes through unchanged.
  assert.deepEqual(feedState({ upcoming: [], history: [] }), { upcoming: [], history: [] });
});
