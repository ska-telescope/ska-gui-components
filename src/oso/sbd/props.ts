import type {
  EntityContent,
  EntityDialogProps,
  EntityRelation,
  EntityTab,
  EntityTableColumn,
  EntityTableContent,
  EntityTableRow,
  EntityValue,
} from '../../components/EntityDialog/types';
import {
  links,
  metadataTab,
  odtLink,
  pttLink,
  str,
  telescopeChips,
  type OsoAppUrls,
} from '../common';
import type { SBDefinition } from '../generated/pdm';
import { summariseSbd, type FrequencySummary, type SbdSummary } from './summary';

export interface SBDefinitionSummaryExtras extends OsoAppUrls {
  /** Extra tabs, shown after Summary and Metadata */
  tabs?: EntityTab[];
}

export type SBDefinitionSummaryContentProps = Omit<EntityDialogProps, 'open' | 'onClose'>;

/** Builds the EntityDialog props for an SBD. Never throws. */
export function sbDefinitionSummaryProps(
  sbd: SBDefinition,
  extras: SBDefinitionSummaryExtras = {},
): SBDefinitionSummaryContentProps {
  const summary = summariseSbd(sbd);
  const sbdId = str(sbd?.sbd_id);
  const prjRef = str(sbd?.prj_ref);
  // Just the project ID: looking up its name for every SBD isn't worth it
  const relations: EntityRelation[] = prjRef
    ? [{ label: 'Project', value: { type: 'ref', id: prjRef } }]
    : [];
  return {
    header: {
      kind: 'Scheduling block definition',
      title: str(sbd?.name),
      id: sbdId,
      chips: telescopeChips(sbd?.telescope),
      relations,
      links: links(
        odtLink(extras.odtUrl, prjRef, str(sbd?.ob_ref), sbdId),
        pttLink(extras.pttUrl, 'sbd_id', sbdId),
      ),
    },
    tabs: [
      { id: 'summary', label: 'Summary', content: summaryContent(summary) },
      metadataTab(sbd?.metadata),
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
