import type { EntityField, EntityTab } from '../components/EntityDialog/types';
import type { Metadata } from './generated/pdm';

/** Helpers shared by the entity dialogs (SBD, EB, ...). All tolerate unexpected JSON. */

const TELESCOPE_LABEL: Record<string, string> = { ska_mid: 'Mid', ska_low: 'Low' };

/** The telescope as a header chip ("Mid" / "Low"); none for anything else */
export function telescopeChips(telescope: unknown): string[] {
  const label = TELESCOPE_LABEL[String(telescope)];
  return label ? [label] : [];
}

/** The Metadata tab, from the entity's `metadata`, plus any entity-specific fields */
export function metadataTab(
  metadata: Metadata | null | undefined,
  extra: EntityField[] = [],
): EntityTab {
  const m: Metadata = metadata && typeof metadata === 'object' ? metadata : {};
  return {
    id: 'metadata',
    label: 'Metadata',
    content: {
      kind: 'fields',
      items: [
        { label: 'Last modified by', value: m.last_modified_by },
        { label: 'Last modified', type: 'datetime', value: m.last_modified_on },
        { label: 'Created by', value: m.created_by },
        { label: 'Created', type: 'datetime', value: m.created_on },
        { label: 'Version', value: m.version },
        { label: 'PDM version', value: m.pdm_version },
        ...extra,
      ],
    },
  };
}

/** A string field of unknown JSON, or undefined */
export function str(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}

export function list<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}
