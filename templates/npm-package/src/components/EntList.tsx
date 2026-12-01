import * as React from 'react';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import Typography from '@mui/material/Typography';
import { stateLayer } from '../internal/stateLayer';
import { EntIcon } from './EntIcon';

/** Built on MUI List / ListItem / ListItemButton / ListItemText. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * List — a continuous vertical collection (DESIGN.md §3.12). Rows are uniform height; virtualize beyond 100 items.
 * Use a table instead when column alignment is needed.

 */
export interface EntListProps extends React.HTMLAttributes<HTMLUListElement> {
  /** The kit's list density ladder: 0 / -2 / -4. Each step removes 4 dp of row height. */
  density?: 0 | -2 | -4;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

/** Sticky-capable group heading — title-small, on-surface-variant, 56 dp row. */

/** One list row. Passing onClick makes the row a button; don't also put controls inside it. */
export interface EntListItemProps extends React.HTMLAttributes<HTMLLIElement> {
  /** The most identifying information, first. body-large. */
  headline: React.ReactNode;
  supportingText?: React.ReactNode;
  /** label-small, on-surface-variant, tabular numerals. */
  trailingText?: React.ReactNode;
  leadingIcon?: string;
  /** Monogram text for the 40 dp avatar slot. */
  leadingAvatar?: string;
  /** 56 dp leading image. */
  leadingImage?: { src: string; alt?: string };
  /** Arbitrary leading control — checkbox, radio or switch. */
  leading?: React.ReactNode;
  /** One trailing action per row, or a row overflow menu. */
  trailing?: React.ReactNode;
  lines?: 1 | 2 | 3;
  selected?: boolean;
  density?: 0 | -2 | -4;
  onClick?: React.MouseEventHandler;
}

/** A group heading inside a list. Sentence case, never a sentence — see the writing rules in readme.md. */
export interface EntListSubheaderProps extends React.HTMLAttributes<HTMLLIElement> {
  children?: React.ReactNode;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.12 — MUI List / ListItem / ListItemButton. 56 / 72 / 88 dp by line count; density 0 / -2 / -4.
export function EntList({ density = 0, children, sx, ...rest }: EntListProps) {
  return <List data-density={density} sx={{ paddingBlock: 0, bgcolor: 'm3.surface', ...sx }} {...rest}>{children}</List>;
}

export function EntListSubheader({ children, sx, ...rest }: EntListSubheaderProps) {
  return <ListSubheader sx={{ paddingInline: 4, ...sx }} {...rest}>{children}</ListSubheader>;
}

export function EntListItem({
  headline, supportingText, trailingText, leadingIcon, leadingAvatar, leadingImage, leading, trailing,
  lines = 1, selected = false, disabled = false, density = 0, onClick, sx, ...rest
}: EntListItemProps) {
  const height = (lines >= 3 ? 88 : lines === 2 ? 72 : 56) + density * 4;
  const top = lines >= 3;

  const inner = (
    <>
      {leading ? <Box sx={{ marginInlineEnd: 4, flex: '0 0 auto' }}>{leading}</Box> : null}
      {leadingIcon ? <ListItemIcon sx={{ minWidth: 0, marginInlineEnd: 4, color: selected ? 'inherit' : 'm3.onSurfaceVariant' }}><EntIcon name={leadingIcon} size={24} /></ListItemIcon> : null}
      {leadingAvatar ? <ListItemAvatar sx={{ minWidth: 0, marginInlineEnd: 4 }}><Avatar sx={{ width: 40, height: 40, bgcolor: 'primary.container', color: 'primary.onContainer', typography: 'titleMedium' }}>{leadingAvatar}</Avatar></ListItemAvatar> : null}
      {leadingImage ? <Box component="img" src={leadingImage.src} alt={leadingImage.alt || ''} sx={{ width: 56, height: 56, flex: '0 0 auto', marginInlineEnd: 4, objectFit: 'cover', borderRadius: 'var(--md-sys-shape-corner-extra-small)' }} /> : null}
      <ListItemText
        primary={headline} secondary={supportingText}
        primaryTypographyProps={{ sx: { typography: 'bodyLarge' }, className: 'md-truncate' }}
        secondaryTypographyProps={{ sx: { typography: 'bodyMedium', color: selected ? 'inherit' : 'm3.onSurfaceVariant' }, className: top ? 'md-clamp-2' : 'md-truncate' }}
        sx={{ margin: 0, minWidth: 0 }} />
      {trailingText ? <Typography className="md-tabular" sx={{ flex: '0 0 auto', marginInlineStart: 4, typography: 'labelSmall', color: selected ? 'inherit' : 'm3.onSurfaceVariant' }}>{trailingText}</Typography> : null}
      {trailing ? <Box sx={{ flex: '0 0 auto', marginInlineStart: 2 }}>{trailing}</Box> : null}
    </>
  );

  const rowSx = {
    minHeight: height, paddingInline: 4, paddingBlock: lines >= 3 ? 1.5 : 1,
    alignItems: top ? 'flex-start' : 'center',
    bgcolor: selected ? 'secondary.container' : 'transparent',
    color: selected ? 'secondary.onContainer' : 'm3.onSurface',
    ...stateLayer({ bgcolor: selected ? 'secondary.container' : 'transparent',
      color: selected ? 'secondary.onContainer' : 'm3.onSurface' }),
    ...sx,
  };

  return (
    <ListItem disablePadding sx={{ display: 'block' }} {...rest}>
      {onClick
        ? <ListItemButton onClick={onClick} disabled={disabled} selected={selected} sx={rowSx}>{inner}</ListItemButton>
        : <Box sx={{ display: 'flex', ...rowSx }}>{inner}</Box>}
    </ListItem>
  );
}
