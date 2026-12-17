import type {
  CSPConfiguration,
  SBDefinition,
  ScanDefinition,
  SubarrayBeamConfiguration,
  Target,
} from '../generated/pdm';

/*
 * Display summary of an SBD: one row per scan, with display-ready strings.
 * The table components only render it; `null` is shown as "—".
 * The mapping never throws: problems become `warnings`, and one bad scan
 * doesn't blank the others. Field names follow the PDM version in
 * generated/pdm/version.ts; old or unexpected JSON is tolerated at the edges.
 */

export interface FrequencySummary {
  /** Cell text: "162.5–236.7 MHz" / "2 SPWs, 85.9 MHz total"; Mid adds " (Band 2)" */
  text: string;
  /** Tooltip lines when there are several spws: "SPW 1: 162.5–236.7 MHz (75.0 MHz)" */
  spws: string[];
}

interface ScanSummaryBase {
  /** 1-based */
  scanNumber: number;
  /** As stored: "30 s", "10 min", "1.5 h" */
  duration: string | null;
  /** "PST: 1" / "PSS: 2" / "PST: 1, PSS: 2"; null when there are none */
  tiedArrayBeams: string | null;
}

export interface MidScanSummary extends ScanSummaryBase {
  target: string | null;
  /** "350.0–550.0 MHz (Band 1)"; the band alone ("Band 2") if there are no spws */
  frequency: FrequencySummary | null;
}

export interface LowBeamSummary {
  /** "Beam 1" */
  beam: string;
  target: string | null;
  frequency: FrequencySummary | null;
  tiedArrayBeams: string | null;
}

export interface LowScanSummary extends ScanSummaryBase {
  /** "Sgr A*, 47 Tuc" / "A, B, C +2 more" */
  targets: string | null;
  /** Frequency is per beam, so there is none at scan level. tiedArrayBeams is summed over beams. */
  beams: LowBeamSummary[];
}

interface SbdSummaryBase {
  totalDuration: string | null;
  warnings: string[];
}

export interface MidSbdSummary extends SbdSummaryBase {
  telescope: 'ska_mid';
  scans: MidScanSummary[];
}

export interface LowSbdSummary extends SbdSummaryBase {
  telescope: 'ska_low';
  scans: LowScanSummary[];
}

export type SbdSummary = MidSbdSummary | LowSbdSummary;

// Channel widths, as in ska-oso-scripting pdm_transforms/csp.py (zoom factor 0)
const MID_CHANNEL_WIDTH_HZ = 13_440;
const LOW_CHANNEL_WIDTH_HZ = 781_250;
const MAX_LISTED_TARGETS = 3;

const DURATION_UNIT_SECONDS: Record<string, number> = { s: 1, min: 60, h: 3600 };

/** Builds the display summary of an SBD. Returns null when the telescope isn't Mid or Low. */
export function summariseSbd(sbd: SBDefinition): SbdSummary | null {
  const telescope = sbd?.telescope;
  if (telescope !== 'ska_mid' && telescope !== 'ska_low') {
    return null;
  }
  const warnings: string[] = [];
  try {
    return telescope === 'ska_mid' ? summariseMid(sbd, warnings) : summariseLow(sbd, warnings);
  } catch (err) {
    return {
      telescope,
      scans: [],
      totalDuration: null,
      warnings: [...warnings, `The summary could not be made: ${errorText(err)}`],
    } as SbdSummary;
  }
}

function summariseMid(sbd: SBDefinition, warnings: string[]): MidSbdSummary {
  const lookups = new Lookups(sbd, warnings);
  const sequence = list<ScanDefinition>(sbd.dish_allocations?.scan_sequence);
  const scans: MidScanSummary[] = [];
  sequence.forEach((scan, index) => {
    const scanNumber = index + 1;
    const where = `Scan ${scanNumber}`;
    try {
      const target = lookups.target(scan.target_ref, where);
      const csp = lookups.csp(scan.csp_configuration_ref, where);
      scans.push({
        scanNumber,
        target: target?.name ?? null,
        frequency: midFrequency(csp),
        duration: formatDuration(scan.scan_duration),
        tiedArrayBeams: formatTiedArrayBeams(countTiedArrayBeams(target)),
      });
    } catch (err) {
      warnings.push(`${where}: could not be summarised: ${errorText(err)}`);
    }
  });
  return {
    telescope: 'ska_mid',
    scans,
    totalDuration: totalDuration(sequence, warnings),
    warnings,
  };
}

function summariseLow(sbd: SBDefinition, warnings: string[]): LowSbdSummary {
  const lookups = new Lookups(sbd, warnings);
  const beams = list<SubarrayBeamConfiguration>(sbd.mccs_allocation?.subarray_beams);
  const lengths = beams.map((beam) => list(beam?.scan_sequence).length);
  const scanCount = Math.max(0, ...lengths);
  if (new Set(lengths).size > 1) {
    const counts = beams.map((beam, i) => `${beamLabel(beam, i)}: ${lengths[i]}`).join(', ');
    warnings.push(`Subarray beams have different numbers of scans (${counts})`);
  }

  // Scan N is entry N of every subarray beam's scan sequence that has one
  const scans: LowScanSummary[] = [];
  const firstBeamScans: ScanDefinition[] = [];
  for (let index = 0; index < scanCount; index++) {
    const scanNumber = index + 1;
    try {
      const entries = beams
        .map((beam, i) => ({
          label: beamLabel(beam, i),
          scan: list<ScanDefinition>(beam?.scan_sequence)[index],
        }))
        .filter((entry) => entry.scan);
      const tiedArrayTotal = { pst: 0, pss: 0 };
      const beamSummaries = entries.map(({ label, scan }) => {
        const where = `Scan ${scanNumber}, ${label}`;
        const target = lookups.target(scan.target_ref, where);
        const csp = lookups.csp(scan.csp_configuration_ref, where);
        const counts = countTiedArrayBeams(target);
        tiedArrayTotal.pst += counts.pst;
        tiedArrayTotal.pss += counts.pss;
        return {
          beam: label,
          target: target?.name ?? null,
          frequency: lowFrequency(csp),
          tiedArrayBeams: formatTiedArrayBeams(counts),
        };
      });

      // All beams in a scan should share one duration; show the first beam's
      const first = entries[0].scan;
      firstBeamScans.push(first);
      const differing = entries.some(
        ({ scan }) => durationSeconds(scan.scan_duration) !== durationSeconds(first.scan_duration),
      );
      if (differing) {
        warnings.push(`Scan ${scanNumber}: subarray beams have different durations`);
      }

      scans.push({
        scanNumber,
        targets: formatTargets(beamSummaries.map((beam) => beam.target)),
        duration: formatDuration(first.scan_duration),
        tiedArrayBeams: formatTiedArrayBeams(tiedArrayTotal),
        beams: beamSummaries,
      });
    } catch (err) {
      warnings.push(`Scan ${scanNumber}: could not be summarised: ${errorText(err)}`);
    }
  }
  return {
    telescope: 'ska_low',
    scans,
    totalDuration: totalDuration(firstBeamScans, warnings),
    warnings,
  };
}

/** Looks up targets and CSP configurations by ID, warning about refs that resolve to nothing. */
class Lookups {
  private readonly targets: Map<unknown, Target>;
  private readonly csps: Map<unknown, CSPConfiguration>;

  constructor(
    sbd: SBDefinition,
    private readonly warnings: string[],
  ) {
    this.targets = new Map(list<Target>(sbd.targets).map((t) => [t?.target_id, t]));
    this.csps = new Map(
      list<CSPConfiguration>(sbd.csp_configurations).map((c) => [c?.config_id, c]),
    );
  }

  target(ref: string | null | undefined, where: string): Target | null {
    return this.find(this.targets, ref, where, 'target');
  }

  csp(ref: string | null | undefined, where: string): CSPConfiguration | null {
    return this.find(this.csps, ref, where, 'CSP configuration');
  }

  private find<T>(map: Map<unknown, T>, ref: unknown, where: string, kind: string): T | null {
    if (ref === null || ref === undefined) {
      return null; // unset ref: nothing to show, nothing wrong
    }
    const found = map.get(ref);
    if (!found) {
      this.warnings.push(`${where}: ${kind} '${String(ref)}' not found`);
      return null;
    }
    return found;
  }
}

interface SpwRange {
  startMHz: number;
  endMHz: number;
  bandwidthMHz: number;
}

function midFrequency(csp: CSPConfiguration | null): FrequencySummary | null {
  const midcbf = csp?.midcbf;
  if (!midcbf) {
    return null;
  }
  const band = midcbf.frequency_band ? `Band ${midcbf.frequency_band}` : null;
  const ranges = list(midcbf.subbands)
    .flatMap((subband) => list(subband?.correlation_spws))
    .filter(isContinuumSpw)
    .map(({ centre_frequency: centre, number_of_channels: n }) => {
      // Channel centres, as scripting's csp.py: start = centre - (n - 1) * w / 2
      const start = centre - ((n - 1) * MID_CHANNEL_WIDTH_HZ) / 2;
      return {
        startMHz: start / 1e6,
        endMHz: (start + (n - 1) * MID_CHANNEL_WIDTH_HZ) / 1e6,
        bandwidthMHz: (n * MID_CHANNEL_WIDTH_HZ) / 1e6,
      };
    });
  const frequency = formatFrequency(ranges);
  if (!frequency) {
    return band ? { text: band, spws: [] } : null;
  }
  return band ? { ...frequency, text: `${frequency.text} (${band})` } : frequency;
}

function lowFrequency(csp: CSPConfiguration | null): FrequencySummary | null {
  const spws = list(csp?.lowcbf?.correlation_spws).filter(isContinuumSpw);
  const channelMHz = LOW_CHANNEL_WIDTH_HZ / 1e6;
  return formatFrequency(
    spws.map(({ centre_frequency: centre, number_of_channels: n }) => {
      // Same channel maths as scripting's csp.py _calculate_logical_bands
      const startChannel = Math.trunc(centre / LOW_CHANNEL_WIDTH_HZ - n / 2 + 0.5);
      return {
        startMHz: startChannel * channelMHz,
        endMHz: (startChannel + n - 1) * channelMHz,
        bandwidthMHz: n * channelMHz,
      };
    }),
  );
}

/** Zoom windows (zoom_factor > 0) are left out, as scripting does for Low. */
function isContinuumSpw(
  spw: unknown,
): spw is { centre_frequency: number; number_of_channels: number; zoom_factor: number } {
  const s = spw as Record<string, unknown> | null;
  return (
    !!s &&
    s.zoom_factor === 0 &&
    isFiniteNumber(s.centre_frequency) &&
    isFiniteNumber(s.number_of_channels) &&
    s.number_of_channels > 0
  );
}

function formatFrequency(ranges: SpwRange[]): FrequencySummary | null {
  const range = (r: SpwRange) => `${mhz(r.startMHz)}–${mhz(r.endMHz)} MHz`;
  if (ranges.length === 0) {
    return null;
  }
  if (ranges.length === 1) {
    return { text: range(ranges[0]), spws: [] };
  }
  const total = ranges.reduce((sum, r) => sum + r.bandwidthMHz, 0);
  return {
    text: `${ranges.length} SPWs, ${mhz(total)} MHz total`,
    spws: ranges.map((r, i) => `SPW ${i + 1}: ${range(r)} (${mhz(r.bandwidthMHz)} MHz)`),
  };
}

function mhz(value: number): string {
  return value.toFixed(1);
}

function countTiedArrayBeams(target: Target | null): { pst: number; pss: number } {
  const beams = target?.tied_array_beams;
  return { pst: list(beams?.pst_beams).length, pss: list(beams?.pss_beams).length };
}

function formatTiedArrayBeams({ pst, pss }: { pst: number; pss: number }): string | null {
  const parts = [pst > 0 ? `PST: ${pst}` : null, pss > 0 ? `PSS: ${pss}` : null].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

function formatTargets(names: (string | null)[]): string | null {
  const known = names.map((name) => name ?? '—');
  if (!names.some((name) => name !== null)) {
    return null;
  }
  const listed = known.slice(0, MAX_LISTED_TARGETS).join(', ');
  const more = known.length - MAX_LISTED_TARGETS;
  return more > 0 ? `${listed} +${more} more` : listed;
}

function formatDuration(duration: ScanDefinition['scan_duration']): string | null {
  if (!duration || !isFiniteNumber(duration.value)) {
    return null;
  }
  // Number() drops trailing zeros: 10.0 -> "10", 1.5 -> "1.5"
  return duration.unit ? `${Number(duration.value)} ${duration.unit}` : `${Number(duration.value)}`;
}

function durationSeconds(duration: ScanDefinition['scan_duration']): number | null {
  const factor = DURATION_UNIT_SECONDS[duration?.unit ?? ''];
  return duration && isFiniteNumber(duration.value) && factor ? duration.value * factor : null;
}

/** Sum of the scan durations, in the largest unit any scan uses, to 1 dp ("12 min", "1.3 h"). */
function totalDuration(scans: ScanDefinition[], warnings: string[]): string | null {
  let seconds = 0;
  let unit: string | null = null;
  scans.forEach((scan) => {
    const s = durationSeconds(scan?.scan_duration);
    if (s === null) {
      if (scan?.scan_duration) {
        warnings.push(`Unknown scan duration unit '${String(scan.scan_duration.unit)}'`);
      }
      return;
    }
    seconds += s;
    const scanUnit = scan.scan_duration!.unit!;
    if (!unit || DURATION_UNIT_SECONDS[scanUnit] > DURATION_UNIT_SECONDS[unit]) {
      unit = scanUnit;
    }
  });
  if (unit === null) {
    return null;
  }
  // toFixed(1), then drop a trailing ".0"
  return `${Number((seconds / DURATION_UNIT_SECONDS[unit]).toFixed(1))} ${unit}`;
}

function beamLabel(beam: SubarrayBeamConfiguration | undefined, index: number): string {
  return `Beam ${beam?.subarray_beam_id ?? index + 1}`;
}

function list<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
