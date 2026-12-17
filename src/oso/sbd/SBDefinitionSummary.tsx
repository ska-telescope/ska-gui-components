import React, { useMemo } from 'react';
import { EntityDialog } from '../../components/EntityDialog/EntityDialog';
import type { SBDefinition } from '../generated/pdm';
import { sbDefinitionSummaryProps, type SBDefinitionSummaryExtras } from './props';

export interface SBDefinitionSummaryProps extends SBDefinitionSummaryExtras {
  open: boolean;
  onClose: () => void;
  sbd: SBDefinition;
  initialTab?: string;
  testId?: string;
}

export function SBDefinitionSummary({
  open,
  onClose,
  sbd,
  relations,
  links,
  tabs,
  initialTab,
  testId = 'sbDefinitionSummary',
}: SBDefinitionSummaryProps) {
  const props = useMemo(
    () => sbDefinitionSummaryProps(sbd, { relations, links, tabs }),
    [sbd, relations, links, tabs],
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

export default SBDefinitionSummary;
