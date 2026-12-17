'use client';

import { useState, useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { Activity, ArrowLeft, Mic, SlidersHorizontal, Users, WandSparkles } from 'lucide-react';
import { defaultStationClient } from '@/lib/stationClient';
import { fmtTime } from '@/lib/format';
import type { NowPlayingTrack } from '@/lib/types';
import { LIVE_TOOLS, liveHref, isProtected, generationLabel, streamLabel } from '../studio';
import type { DashStatus, HealthStats } from './types';

type Panel = 'queue' | 'requests' | 'log' | 'direction' | 'voice' | 'controls' | 'takeover' | 'audience' | 'health';
interface Props {
  panels: Record<Panel, ReactNode>;
  status: DashStatus | null;
  stats: HealthStats | null;
  protectedAlbums?: string[];
  aiHost?: string;
  stale: boolean;
  busy: boolean;
  onSkip: () => void;
  showName: string;
  djName: string;
  fileFormat: string | null;
}

// Show the operator a short machine name only, never a configured URL or credentials.
function providerName(provider?: string, host?: string) {
  if (provider === 'ollama' && host) {
    try {
      const name = new URL(host).hostname.split('.')[0] ?? '';
      if (/^[a-z][a-z0-9-]{1,20}$/.test(name) && !['localhost','host'].includes(name)) {
        return name.charAt(0).toUpperCase() + name.slice(1);
      }
    } catch { /* Use the provider if the controller has no usable hostname. */ }
  }
  return provider || 'DJ';
}

function Sleeve({ id }: { id?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="admin-sleeve" aria-hidden>
      <svg viewBox="0 0 150 150" fill="none">
        {Array.from({ length: 23 }, (_, i) => (
          <ellipse key={i} cx={106 - i * 1.65} cy={98 + i * .42} rx={32 + i * 3.35} ry={32 + i * 2.1}
            transform="rotate(-29 106 98)" stroke="currentColor" strokeWidth={1.5} />
        ))}
        <circle cx="106" cy="98" r="29" fill="var(--bg)" />
        <circle cx="106" cy="98" r="4" fill="currentColor" />
      </svg>
      {id && !failed && <Image alt="" width={192} height={192} unoptimized
        src={defaultStationClient.coverUrl(id)} onError={() => setFailed(true)}
        onLoad={e => { if (e.currentTarget.naturalWidth <= 1) setFailed(true); }} />}
    </div>
  );
}

function TrackTime({ track }: { track?: NowPlayingTrack | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (!track?.timestamp || !track.duration || track.duration <= 0) return null;
  // Operator timing is the mixer clock. Listener buffer compensation belongs to the player.
  const elapsed = Math.min(track.duration, Math.max(0, now / 1000 - track.timestamp));
  return (
    <div className="admin-track-time">
      {fmtTime(elapsed)}
      <progress aria-label="Track elapsed" max={track.duration} value={elapsed} />
      {fmtTime(track.duration)}
    </div>
  );
}

export default function LiveStudio({ status, stats, stale, djName, showName, fileFormat, panels,
  aiHost, onSkip, busy, protectedAlbums }: Props) {
  const query = useSearchParams();
  const view = LIVE_TOOLS.find(t => t.id === query.get('view'));
  const detail = view && view.id !== 'requests' && view.id !== 'log' ? view : null;
  const log = view?.id === 'log';
  const song = status?.nowPlaying;
  const q = status?.queue;
  const stream = streamLabel(status?.streamOnline, q?.streamIdle, q?.musicStarved, stale);
  const llm = stats?.llm;
  const model = providerName(llm?.provider, aiHost);
  const generation = generationLabel(llm?.generation?.status, q?.pickerBusy);
  const count = typeof status?.listeners === 'number' ? status.listeners : status?.listeners?.current;
  const hasIntro = isProtected(song?.album, protectedAlbums);
  const nextIntro = isProtected(q?.upcoming?.[0]?.album, protectedAlbums);
  return (
    <div className="admin-live">
      <div className="admin-signal">
        <span className="admin-tally" data-on={stream === 'On air'}>{stream}</span>
        <Link href="/admin/shows/schedule">{showName} {djName !== '—' && <>with <b>{djName}</b></>}</Link>
        <Link className="admin-stream" href={liveHref('health')}>Stream <b>{status?.streamBitrate && stream === 'On air' ? status.streamBitrate + ' kbps' : stream}</b></Link>
        <Link href={liveHref('health')} title={llm?.activeModel}>{model} <b data-alert={generation === 'Check AI'}>{llm?.routedToBackup ? 'Backup' : generation}</b></Link>
      </div>
      {detail ? (
        <section key={detail.id} className="admin-detail" data-tool={detail.id} aria-label={detail.label}>
          <div className="admin-detail-head">
            <Link href="/admin/dash"><ArrowLeft size={16} /> Live</Link>
            <h1>{detail.label}</h1>
            {detail.id === 'controls' && <button type="button" className="admin-skip" onClick={onSkip} disabled={!song || busy || stale}>Skip track</button>}
          </div>
          {detail.id === 'health' && (
            <div className="admin-jumps">
              <Link href="/admin/doctor">Run station checks</Link>
              <Link href="/admin/stats">View statistics</Link>
              <Link href="/admin/debug">Diagnostics</Link>
              <Link href="/admin/settings?section=llm">{llm?.activeModel || 'AI provider'}</Link>
            </div>
          )}
          {detail.id === 'direction' && (
            <div className="admin-jumps">
              <span>{model} uses your direction to pick music. Preview the picks before starting.</span>
              <Link href="/admin/shows">Draft a show</Link>
              <Link href="/admin/shows/schedule">Schedule</Link>
            </div>
          )}
          {detail.id === 'controls' && (
            <div className="admin-jumps">
              <Link href={liveHref('direction')}>Guide the DJ</Link>
              <Link href={liveHref('takeover')}>Take over a show</Link>
              <Link href={liveHref('voice')}>Announcement</Link>
              <Link href="/admin/imaging">Station sounds</Link>
              <Link href="/admin/skills">DJ skills</Link>
            </div>
          )}
          {detail.id === 'audience' && <div className="admin-jumps"><Link href="/admin/stats">Audience history and statistics</Link></div>}
          {(detail.id === 'voice' || detail.id === 'controls') && (hasIntro || nextIntro) && (
            <p className="admin-warning">{hasIntro && 'Current track has a recorded intro. '}{nextIntro && 'Next track has a recorded intro. '}Manual speech can play over it.</p>
          )}
          <div className={detail.id === 'controls' ? 'admin-control-grid' : 'admin-tool'}>
            {panels[detail.id as Panel]}
          </div>
        </section>
      ) : (
        <>
          <section className="admin-playing" aria-label="Now playing">
            <Sleeve key={song?.subsonic_id} id={song?.subsonic_id} />
            <div className="admin-title">
              <h1>{song?.title || (status ? 'Waiting for the next track' : 'Connecting…')}</h1>
              <p>{[song?.artist, song?.album].filter(Boolean).join(' · ')}
                {fileFormat && <small>{fileFormat}</small>}
                {hasIntro && <span className="admin-intro">Recorded intro</span>}
              </p>
              <TrackTime track={song} />
            </div>
            <div className="admin-live-tools">
              <Link href={liveHref('direction')}><WandSparkles />Guide the DJ</Link>
              <Link href={liveHref('voice')}><Mic />Announcement</Link>
              <Link href={liveHref('controls')}><SlidersHorizontal />DJ controls</Link>
            </div>
          </section>
          <div className="admin-stream-lists">
            <section aria-label="Queue">{panels.queue}</section>
            <section aria-label="Activity">
              <nav aria-label="Studio activity">
                <Link href={liveHref('requests')} aria-current={!log ? 'page' : undefined}>Requests</Link>
                <Link href={liveHref('log')} aria-current={log ? 'page' : undefined}>Booth log</Link>
              </nav>
              {log ? panels.log : panels.requests}
            </section>
          </div>
          <footer className="admin-foot">
            <Link href={liveHref('health')}><Activity /> Station health</Link>
            <Link href={liveHref('audience')}><Users /> Audience {count ?? ''}</Link>
            <Link href="/admin/library">Queue music</Link>
            <Link href="/admin/doctor">DJ Doc</Link>
          </footer>
        </>
      )}
    </div>
  );
}
