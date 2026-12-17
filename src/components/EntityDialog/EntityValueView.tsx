import React from 'react';
import { Box, Chip, IconButton, Link, Tooltip, type SxProps, type Theme } from '@mui/material';
import { CopyIcon } from './icons';
import type { EntityValue, EntityValueObject, StatusTone, ValueType } from './types';

const DASH = '—';
const tabularNums: SxProps<Theme> = { fontVariantNumeric: 'tabular-nums' };
// pre-wrap keeps line breaks and spacing, e.g. in stack traces
const mono: SxProps<Theme> = {
  fontFamily: 'monospace',
  fontSize: '0.92em',
  whiteSpace: 'pre-wrap',
};

const TONE_COLOR: Record<StatusTone, 'success' | 'info' | 'warning' | 'error' | 'default'> = {
  success: 'success',
  info: 'info',
  warning: 'warning',
  error: 'error',
  default: 'default',
};

/** ISO 8601 -> "2026-12-07 15:53:59 UTC"; anything unparseable is shown as given */
export function formatDateTime(value: string | number): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : `${date.toISOString().replace('T', ' ').slice(0, 19)} UTC`;
}

/** Seconds -> "5.8 s", "10 min", "8 h 20 min" */
export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${Number.isInteger(seconds) ? seconds : seconds.toFixed(1)} s`;
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  const parts = [h ? `${h} h` : '', m ? `${m} min` : '', s && !h ? `${s} s` : ''];
  return parts.filter(Boolean).join(' ');
}

export function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  return (
    <Tooltip title={label}>
      <IconButton
        aria-label={label}
        size="small"
        sx={{ color: 'inherit', p: 0.5 }}
        onClick={() => void navigator.clipboard?.writeText(value)}
      >
        <CopyIcon sx={{ fontSize: 15 }} />
      </IconButton>
    </Tooltip>
  );
}

function Dash() {
  return (
    <Box component="span" sx={{ color: 'text.secondary' }}>
      {DASH}
    </Box>
  );
}

/** Shows one EntityValue; `type` applies to primitive values (e.g. a column's type). */
export function EntityValueView({ value, type }: { value: EntityValue; type?: ValueType }) {
  const v: EntityValueObject =
    value !== null && typeof value === 'object'
      ? value
      : typeof value === 'boolean'
        ? { type: 'bool', value }
        : { type: type ?? 'text', value };

  switch (v.type) {
    case 'id':
      return (
        <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25 }}>
          <Box component="span" sx={tabularNums}>
            {v.display ?? v.value}
          </Box>
          <CopyButton value={v.value} label="Copy ID" />
        </Box>
      );
    case 'bool':
      return v.value ? (
        <Box component="span" aria-label="Yes" sx={{ color: 'success.main' }}>
          ✓
        </Box>
      ) : (
        <Dash />
      );
    case 'status':
      return <Chip size="small" label={v.label} color={TONE_COLOR[v.tone ?? 'default']} />;
    case 'link':
      return (
        <Link color="secondary" href={v.href} target="_blank" rel="noopener noreferrer">
          {v.text ?? v.href}
        </Link>
      );
    case 'ref':
      return (
        <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
          {v.name && <span>{v.name}</span>}
          <Box component="span" sx={{ ...tabularNums, opacity: v.name ? 0.75 : 1 }}>
            {v.id}
          </Box>
          {v.version !== undefined && v.version !== null && <span>v{v.version}</span>}
        </Box>
      );
    default:
      return <PrimitiveValue {...v} />;
  }
}

function PrimitiveValue({
  type,
  value,
  tooltip,
}: {
  type: ValueType;
  value: string | number | null | undefined;
  tooltip?: string | string[];
}) {
  if (value === null || value === undefined) {
    return <Dash />;
  }
  if (value === '') {
    return null; // deliberately empty, e.g. a value that only child rows have
  }
  let text = String(value);
  let sx: SxProps<Theme> = {};
  if (type === 'datetime') {
    text = formatDateTime(value as string | number);
  } else if (type === 'duration' && typeof value === 'number') {
    text = formatDuration(value);
    sx = tabularNums;
  } else if (type === 'int') {
    sx = tabularNums;
  } else if (type === 'code') {
    sx = mono;
  }

  const lines = tooltip === undefined ? [] : Array.isArray(tooltip) ? tooltip : [tooltip];
  if (lines.length === 0) {
    return (
      <Box component="span" sx={sx}>
        {text}
      </Box>
    );
  }
  return (
    <Tooltip
      title={
        <Box component="span" sx={{ whiteSpace: 'pre-line' }}>
          {lines.join('\n')}
        </Box>
      }
    >
      <Box
        component="span"
        tabIndex={0}
        sx={{
          ...sx,
          textDecoration: 'underline dotted',
          textUnderlineOffset: 3,
          cursor: 'help',
        }}
      >
        {text}
      </Box>
    </Tooltip>
  );
}
