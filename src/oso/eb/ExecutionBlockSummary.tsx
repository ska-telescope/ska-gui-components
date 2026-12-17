import React, { useMemo } from 'react';
import { EntityDialog } from '../../components/EntityDialog/EntityDialog';
import type { OSOExecutionBlock } from '../generated/pdm';
import { executionBlockSummaryProps, type ExecutionBlockSummaryExtras } from './props';

export interface ExecutionBlockSummaryProps extends ExecutionBlockSummaryExtras {
  open: boolean;
  onClose: () => void;
  /** The execution block JSON, as the services return it */
  eb: OSOExecutionBlock;
  initialTab?: string;
  testId?: string;
}

/** EntityDialog for an execution block: Messages, Commands, Metadata and JSON tabs. */
export function ExecutionBlockSummary({
  open,
  onClose,
  eb,
  relations,
  links,
  tabs,
  initialTab,
  testId = 'executionBlockSummary',
}: ExecutionBlockSummaryProps) {
  const props = useMemo(
    () => executionBlockSummaryProps(eb, { relations, links, tabs }),
    [eb, relations, links, tabs],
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

export default ExecutionBlockSummary;
