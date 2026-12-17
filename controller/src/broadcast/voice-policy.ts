// Check the live voice switch before generation. Picks, requests, and jingles continue; manual
// segments bypass the switch.

import * as settings from '../settings.js';

// Absent/non-boolean reads as ON, so an upgrade changes nothing.
export function voiceEnabled(): boolean {
  return settings.get()?.tts?.enabled !== false;
}

// May an AUTONOMOUS talk moment start? Manual runners must NOT call this.
export function autoVoiceAllowed(): boolean {
  return voiceEnabled();
}

// A pre-hosted recording opens with its own announcer. An actual bed start
// and explicit operator commands have no reason to wait for the next song.
export function protectedOpening(album: unknown): boolean {
  if (typeof album !== 'string' || !album.trim()) return false;
  const key = album.trim().toLowerCase();
  return settings.get()?.djBehaviour?.protectedIntroAlbums?.some(
    (name: string) => name.toLowerCase() === key,
  ) ?? false;
}

// May a track's own line (its link or request intro) air? The station switch
// decides, except for a line the operator asked for by hand (a steer's
// "Introduce on air", QueueItem.introByOperator): a manual trigger is exempt.
// The one reading for every queue backstop that renders, holds for or airs it.
export function trackLineVoiceAllowed(item: { introByOperator?: boolean } | null | undefined): boolean {
  return autoVoiceAllowed() || !!item?.introByOperator;
}

export function voiceStatus() {
  return { enabled: voiceEnabled() };
}
