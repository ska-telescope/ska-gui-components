import React, { useMemo } from 'react';
import { EntityDialog } from '../../components/EntityDialog/EntityDialog';
import type { OSOExecutionBlock } from '../generated/pdm';
import { executionBlockSummaryProps, type ExecutionBlockSummaryExtras } from './props';

export interface ExecutionBlockSummaryProps extends ExecutionBlockSummaryExtras {
  open: boolean;
  onClose: () => void;
  eb: OSOExecutionBlock;
  initialTab?: string;
  testId?: string;
}

export function ExecutionBlockSummary({
  open,
  onClose,
  eb,
  pttUrl,
  tabs,
  initialTab,
  testId = 'executionBlockSummary',
}: ExecutionBlockSummaryProps) {
  const props = useMemo(() => executionBlockSummaryProps(eb, { pttUrl, tabs }), [eb, pttUrl, tabs]);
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

export default ExecutionBlockSummary;
