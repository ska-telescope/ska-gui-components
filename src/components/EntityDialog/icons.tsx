import React from 'react';
import { SvgIcon, type SvgIconProps } from '@mui/material';

// Stroke icons used by EntityDialog (the library doesn't depend on @mui/icons-material)
function StrokeIcon({ children, ...props }: SvgIconProps) {
  return (
    <SvgIcon
      {...props}
      viewBox="0 0 24 24"
      sx={{ fill: 'none', stroke: 'currentColor', strokeWidth: 2, ...props.sx }}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </SvgIcon>
  );
}

export function CopyIcon(props: SvgIconProps) {
  return (
    <StrokeIcon {...props}>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </StrokeIcon>
  );
}

export function ChevronRightIcon(props: SvgIconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M9 6l6 6-6 6" />
    </StrokeIcon>
  );
}

export function OpenInNewIcon(props: SvgIconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M14 4h6v6" />
      <path d="M20 4l-9 9" />
      <path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
    </StrokeIcon>
  );
}
