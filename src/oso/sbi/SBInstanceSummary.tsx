import React, { useMemo } from 'react';
import { EntityDialog } from '../../components/EntityDialog/EntityDialog';
import type { SBInstance } from '../generated/pdm';
import { sbInstanceSummaryProps, type SBInstanceSummaryExtras } from './props';

export interface SBInstanceSummaryProps extends SBInstanceSummaryExtras {
  open: boolean;
  onClose: () => void;
  /** The SB instance JSON, as the services return it */
  sbi: SBInstance;
  initialTab?: string;
  testId?: string;
}

/** EntityDialog for an SB instance: Summary (execution), Metadata and JSON tabs. */
export function SBInstanceSummary({
  open,
  onClose,
  sbi,
  relations,
  links,
  tabs,
  initialTab,
  testId = 'sbInstanceSummary',
}: SBInstanceSummaryProps) {
  const props = useMemo(
    () => sbInstanceSummaryProps(sbi, { relations, links, tabs }),
    [sbi, relations, links, tabs],
  );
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
