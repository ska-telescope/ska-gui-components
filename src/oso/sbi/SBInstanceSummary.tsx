import React, { useMemo } from 'react';
import { EntityDialog } from '../../components/EntityDialog/EntityDialog';
import type { SBInstance } from '../generated/pdm';
import { sbInstanceSummaryProps, type SBInstanceSummaryExtras } from './props';

export interface SBInstanceSummaryProps extends SBInstanceSummaryExtras {
  open: boolean;
  onClose: () => void;
  sbi: SBInstance;
  initialTab?: string;
  testId?: string;
}

export function SBInstanceSummary({
  open,
  onClose,
  sbi,
  pttUrl,
  tabs,
  initialTab,
  testId = 'sbInstanceSummary',
}: SBInstanceSummaryProps) {
  const props = useMemo(() => sbInstanceSummaryProps(sbi, { pttUrl, tabs }), [sbi, pttUrl, tabs]);
  return (
    <EntityDialog
      {...props}
      open={open}
      onClose={onClose}
      initialTab={initialTab}
      testId={testId}
    />
  );
}

export default SBInstanceSummary;
