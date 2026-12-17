import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generationLabel, isProtected, LIVE_TOOLS, liveHref, streamLabel, workspaceFor } from './studio';

test('live links round trip, and arbitrary values never become links', () => {
  assert.equal(new Set(LIVE_TOOLS.map(t => t.id)).size, LIVE_TOOLS.length);
  for (const tool of LIVE_TOOLS) {
    const url = new URL(liveHref(tool.id), 'https://studio.example');
    assert.equal(url.pathname, '/admin/dash');
    assert.equal(url.searchParams.get('view'), tool.id);
  }
  assert.equal(liveHref('//other.example'), '/admin/dash');
});

test('library sources and content have separate homes', () => {
  assert.equal(workspaceFor('library'), 'Music');
  assert.equal(workspaceFor('music'), 'System');
  assert.equal(workspaceFor('stats'), 'Live');
  assert.equal(workspaceFor('imaging'), 'Shows');
});

test('an album hint requires a complete configured name', () => {
  const names = ['Live sessions'];
  assert.equal(isProtected(' LIVE sessions  ', names), true);
  assert.equal(isProtected('Live', names), false);
  assert.equal(isProtected(undefined, names), false);
  assert.equal(isProtected('Live sessions'), false);
});

test('AI generation and stream health are independent, including idle and failure', () => {
  assert.equal(streamLabel(true, false, false), 'On air');
  assert.equal(streamLabel(true, false, true), 'Emergency audio');
  assert.equal(streamLabel(true, true), 'Idle');
  assert.equal(streamLabel(false), 'Offline');
  assert.equal(streamLabel(undefined), 'Checking');
  assert.equal(streamLabel(true, false, false, true), 'Check stream');
  assert.equal(generationLabel('fail', true), 'Check AI');
  assert.equal(generationLabel('idle', true), 'Picking');
  assert.equal(generationLabel('idle'), 'Idle');
  assert.equal(generationLabel(undefined), 'Unknown');
});
