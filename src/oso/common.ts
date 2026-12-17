import type { EntityField, EntityLink, EntityTab } from '../components/EntityDialog/types';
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

/** Where the OSO apps are deployed, e.g. "https://host/ska-oso-odt-ui". Each link needs its base URL. */
export interface OsoAppUrls {
  /** The ODT; SBDs link to their editor page */
  odtUrl?: string;
  /** The PTT; entities link to their row via a query parameter */
  pttUrl?: string;
}

function trimSlashes(url: string): string {
  return url.replace(/\/+$/, '');
}

/** "Open in ODT" for an SBD. The ODT uses a hash router and needs the project and OB too. */
export function odtLink(
  odtUrl: string | undefined,
  prjId: string | undefined,
  obId: string | undefined,
  sbdId: string | undefined,
): EntityLink | undefined {
  if (!odtUrl || !prjId || !obId || !sbdId) {
    return undefined;
  }
  const path = [prjId, obId, sbdId].map(encodeURIComponent).join('/');
  return { label: 'Open in ODT', href: `${trimSlashes(odtUrl)}/#/${path}/metadata` };
}

/**
 * "Open in PTT", e.g. <pttUrl>?sbd_id=sbd-123.
 * TODO: provisional; the PTT doesn't read these query parameters yet.
 */
export function pttLink(
  pttUrl: string | undefined,
  param: 'sbd_id' | 'sbi_id' | 'eb_id',
  id: string | undefined,
): EntityLink | undefined {
  if (!pttUrl || !id) {
    return undefined;
  }
  const query = new URLSearchParams({ [param]: id }).toString();
  return { label: 'Open in PTT', href: `${pttUrl}${pttUrl.includes('?') ? '&' : '?'}${query}` };
}

/** Drops the links that couldn't be built; undefined when none could */
export function links(...items: (EntityLink | undefined)[]): EntityLink[] | undefined {
  const built = items.filter((item): item is EntityLink => !!item);
  return built.length ? built : undefined;
}
