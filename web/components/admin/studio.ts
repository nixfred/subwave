import { createContext } from 'react';

export const StudioMode = createContext(false);

export const studioLabels: Record<string, string> = {
  dash: 'Live', stats: 'Audience and stats', personas: 'DJ personalities', skills: 'DJ skills',
  imaging: 'Station sounds', connect: 'Connections', debug: 'Diagnostics', settings: 'Station settings',
};

export function workspaceFor(id: string) {
  if (['dash', 'doctor', 'stats'].includes(id)) return 'Live';
  if (['library', 'playlists', 'moods', 'discovery', 'observatory'].includes(id)) return 'Music';
  if (['shows', 'personas', 'skills', 'imaging'].includes(id)) return 'Shows';
  return 'System';
}

export const LIVE_TOOLS = [
  { id: 'direction', label: 'Guide the DJ', aliases: 'steer music mood prompt playlist AI direction' },
  { id: 'voice', label: 'Announcement', aliases: 'manual voice DJ speak say message' },
  { id: 'controls', label: 'DJ controls', aliases: 'segments station ID time check track link skip never play auto pick auto link broadcast playlist' },
  { id: 'takeover', label: 'Takeover', aliases: 'change show now override' },
  { id: 'health', label: 'Station health', aliases: 'stream status latency generation voice fallback weather' },
  { id: 'audience', label: 'Listeners', aliases: 'audience connections countries' },
  { id: 'log', label: 'Booth log', aliases: 'why did song play session history' },
  { id: 'requests', label: 'Requests', aliases: 'listener requests queue up next recently played' },
].map(tool => ({ ...tool, href: '/admin/dash?view=' + tool.id }));

export function liveHref(id: string) {
  return LIVE_TOOLS.find(tool => tool.id === id)?.href ?? '/admin/dash';
}

export function isProtected(album: string | undefined, albums?: readonly string[]) {
  const key = album?.trim().toLowerCase();
  return !!key && !!albums?.some(a => a.trim().toLowerCase() === key);
}

export function streamLabel(online?: boolean, idle?: boolean, starved?: boolean, stale?: boolean) {
  if (stale) return 'Check stream';
  if (starved) return 'Emergency audio';
  if (idle) return 'Idle';
  if (online == null) return 'Checking';
  return online ? 'On air' : 'Offline';
}

export function generationLabel(status?: string, pickerBusy?: boolean) {
  if (status === 'fail') return 'Check AI';
  if (pickerBusy) return 'Picking';
  if (status === 'ok') return 'Generating';
  if (status === 'idle') return 'Idle';
  return 'Unknown';
}
