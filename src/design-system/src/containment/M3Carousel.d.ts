import * as React from 'react';

export type M3CarouselLayout =
  | 'hero'
  | 'center-aligned hero'
  | 'multi-browse'
  | 'uncontained'
  | 'multi-aspect ratio';

export type M3CarouselContext = 'mobile' | 'tablet';

/** Where a rhythm's numbers came from — printed by the proof board per layout. */
export type M3RhythmSource = 'measured' | 'reconstructed' | 'computed';

export interface M3CarouselItemData {
  label: string;
  supportingText?: string;
}

export interface M3CarouselProps {
  layout?: M3CarouselLayout;
  context?: M3CarouselContext;
  /** Content, not variants — any length. Extra items repeat the last size slot. */
  items?: M3CarouselItemData[];
  /** The kit's scrim + label overlay on each item. */
  showText?: boolean;
  /** Names the collection for assistive technology ("Featured places"). */
  label?: string;
  /** Media bitmap; omitted leaves the token-coloured placeholder surface. */
  itemSrc?: string;
  style?: React.CSSProperties;
}

export interface M3CarouselItemProps {
  item: M3CarouselItemData;
  width?: number | null;
  grow?: boolean;
  showText?: boolean;
  src?: string;
  style?: React.CSSProperties;
}

export declare const M3Carousel: React.FC<M3CarouselProps>;
export declare const M3CarouselItem: React.FC<M3CarouselItemProps>;
export declare const CAROUSEL_LAYOUTS: M3CarouselLayout[];
export declare const CAROUSEL_RHYTHM: Record<string, { source: M3RhythmSource; note: string; widths: (number | null)[] }>;
export declare const CAROUSEL_MEASURED: {
  itemHeight: number; itemWidth: number; sliver: number;
  multiBrowseMobile: number; multiBrowseTablet: number;
  frameMobile: number; frameTablet: number; fullScreenHeight: number;
  /** #145 — 16:9 · 4:3 · 1:1 · 3:4 · 9:16; width = ratio × itemHeight. */
  aspectLadder: number[]; aspectNames: string[];
};
export default M3Carousel;
