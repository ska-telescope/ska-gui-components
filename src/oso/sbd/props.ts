import type {
  EntityContent,
  EntityDialogProps,
  EntityLink,
  EntityRelation,
  EntityTab,
  EntityTableColumn,
  EntityTableContent,
  EntityTableRow,
  EntityValue,
} from '../../components/EntityDialog/types';
import type { SBDefinition } from '../generated/pdm';
import { summariseSbd, type FrequencySummary, type SbdSummary } from './summary';

/** What the UI adds to the SBD: things that need a lookup or depend on the app. */
export interface SBDefinitionSummaryExtras {
  /** E.g. Project (its name needs a lookup) */
  relations?: EntityRelation[];
  /** E.g. "Open in ODT" */
  links?: EntityLink[];
  /** Extra tabs, shown after Summary and Metadata */
  tabs?: EntityTab[];
}

export type SBDefinitionSummaryContentProps = Omit<EntityDialogProps, 'open' | 'onClose'>;

const TELESCOPE_LABEL: Record<string, string> = { ska_mid: 'Mid', ska_low: 'Low' };

/** Builds the EntityDialog props for an SBD. Never throws. */
export function sbDefinitionSummaryProps(
  sbd: SBDefinition,
  extras: SBDefinitionSummaryExtras = {},
): SBDefinitionSummaryContentProps {
  const summary = summariseSbd(sbd);
  const telescope = TELESCOPE_LABEL[String(sbd?.telescope)];
  return {
    header: {
      kind: 'Scheduling block definition',
      title: typeof sbd?.name === 'string' && sbd.name ? sbd.name : undefined,
      id: typeof sbd?.sbd_id === 'string' ? sbd.sbd_id : undefined,
      chips: telescope ? [telescope] : [],
      relations: extras.relations,
      links: extras.links,
    },
    tabs: [
      { id: 'summary', label: 'Summary', content: summaryContent(summary) },
      metadataTab(sbd),
      ...(extras.tabs ?? []),
    ],
    rawJson: sbd,
  };
}

function summaryContent(summary: SbdSummary | null): EntityContent[] {
  const content: EntityContent[] = [];
  if (summary?.warnings.length) {
    content.push({
      kind: 'notice',
      severity: 'warning',
      text: `Some details could not be shown; see the JSON tab. ${summary.warnings.join('. ')}.`,
    });
  }
  content.push(sbdSummaryTable(summary));
  return content;
}

/** The Scans table for an SBD summary: Mid and Low columns as in the design. */
export function sbdSummaryTable(summary: SbdSummary | null): EntityTableContent {
  const title = summary?.totalDuration ? `Scans · ${summary.totalDuration} total` : 'Scans';
  const emptyText = 'No scans defined';
  if (!summary) {
    return { kind: 'table', title: 'Scans', columns: [], rows: [], emptyText };
  }
  if (summary.telescope === 'ska_mid') {
    return {
      kind: 'table',
      title,
      emptyText,
      columns: columns('Target'),
      rows: summary.scans.map((scan) => ({
        id: String(scan.scanNumber),
        cells: {
          scan: scan.scanNumber,
          target: scan.target,
          frequency: frequencyValue(scan.frequency),
          duration: scan.duration,
          tiedArrayBeams: scan.tiedArrayBeams,
        },
      })),
    };
  }

  // Low: a scan with several subarray beams expands to one row per beam;
  // a single-beam scan stays one row, with that beam's frequency
  const multiBeam = summary.scans.some((scan) => scan.beams.length > 1);
  return {
    kind: 'table',
    title,
    emptyText,
    columns: columns(multiBeam ? 'Targets' : 'Target'),
    rows: summary.scans.map((scan): EntityTableRow => {
      const single = scan.beams.length === 1;
      return {
        id: String(scan.scanNumber),
        cells: {
          scan: scan.scanNumber,
          target:
            single || !scan.targets ? scan.targets : `${scan.targets} · ${scan.beams.length} beams`,
          // Frequencies can differ per beam, so a multi-beam scan only shows them on beam rows
          frequency: single ? frequencyValue(scan.beams[0].frequency) : '',
          duration: scan.duration,
          tiedArrayBeams: scan.tiedArrayBeams,
        },
        children: single
          ? undefined
          : scan.beams.map((beam) => ({
              id: beam.beam,
              label: beam.beam,
              cells: {
                target: beam.target,
                frequency: frequencyValue(beam.frequency),
                tiedArrayBeams: beam.tiedArrayBeams,
              },
            })),
      };
    }),
  };
}

function columns(targetLabel: string): EntityTableColumn[] {
  return [
    { key: 'scan', label: 'Scan', type: 'int' },
    { key: 'target', label: targetLabel },
    { key: 'frequency', label: 'Frequency' },
    // Durations are already display strings, in the unit they were stored in
    { key: 'duration', label: 'Duration' },
    { key: 'tiedArrayBeams', label: 'Tied-Array Beams' },
  ];
}

function frequencyValue(frequency: FrequencySummary | null): EntityValue {
  if (!frequency) {
    return null;
  }
  return frequency.spws.length
    ? { type: 'text', value: frequency.text, tooltip: frequency.spws }
    : frequency.text;
}

function metadataTab(sbd: SBDefinition): EntityTab {
  const metadata = sbd?.metadata && typeof sbd.metadata === 'object' ? sbd.metadata : {};
  return {
    id: 'metadata',
    label: 'Metadata',
    content: {
      kind: 'fields',
      items: [
        { label: 'Last modified by', value: metadata.last_modified_by },
        { label: 'Last modified', type: 'datetime', value: metadata.last_modified_on },
        { label: 'Created by', value: metadata.created_by },
        { label: 'Created', type: 'datetime', value: metadata.created_on },
        { label: 'Version', value: metadata.version },
        { label: 'PDM version', value: metadata.pdm_version },
      ],
    },
  };
}
