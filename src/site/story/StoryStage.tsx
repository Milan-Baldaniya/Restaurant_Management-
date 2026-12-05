'use client';

import * as React from 'react';
import type { ArtMap } from './data';
import { LiveStage } from './LiveStage';
import { StaticStory } from './StaticStory';

// The tier switch of the story. The tier is `<html data-motion>` (src/site/shell/motionMode.ts: `static` = the visitor's "Halka mode" switch, the phone's
// prefers-reduced-motion setting, or `full`), written before first paint by the layout's inline script; without the script the attribute is absent. This
// component only READS it: it re-renders when anybody writes it (the switch, a test, another tab), and it never writes it, so it can never claim a tier the
// page has not chosen. An explicit `full` beats the phone's setting (a visitor may choose motion back on); with no attribute at all the phone's setting decides.
//
// The server markup and the first client render are the LIVE stage in its plain flowing form (nothing pinned, nothing hidden: what a visitor without the
// script keeps); once mounted, a static tier swaps in the static sequence, a full tier pins the stage. `?dev=1` in the URL adds the dev overlay.

const REDUCED = '(prefers-reduced-motion: reduce)';

function subscribeTier(notify: () => void): () => void {
  const html = document.documentElement;
  const attribute = new MutationObserver(notify);
  attribute.observe(html, { attributes: true, attributeFilter: ['data-motion'] });
  const query = window.matchMedia(REDUCED);
  query.addEventListener('change', notify);
  return () => {
    attribute.disconnect();
    query.removeEventListener('change', notify);
  };
}

function readStaticTier(): boolean {
  const tier = document.documentElement.dataset.motion;
  if (tier === 'static') return true;
  if (tier === 'full') return false;
  return window.matchMedia(REDUCED).matches;
}

const noSubscription = () => () => {};
const readDev = () => new URLSearchParams(window.location.search).get('dev') === '1';
const never = () => false;

export function StoryStage({ art }: { art: ArtMap }) {
  const staticTier = React.useSyncExternalStore(subscribeTier, readStaticTier, never);
  const dev = React.useSyncExternalStore(noSubscription, readDev, never);
  return staticTier ? <StaticStory art={art} /> : <LiveStage art={art} dev={dev} />;
}
