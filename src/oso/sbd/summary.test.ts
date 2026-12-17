import { describe, expect, it } from 'vitest';
import type { SBDefinition } from '../generated/pdm';
import { summariseSbd, type LowSbdSummary, type MidSbdSummary } from './summary';
import lowMultiBeamJson from './fixtures/low_multi_beam.json';
import lowSingleBeamJson from './fixtures/low_single_beam.json';
import midMultiscanJson from './fixtures/mid_multiscan.json';

// Fixtures: scripts/pdm/make_sbd_fixtures.py (SBD JSON as the services return it).
// Each test gets its own copy, so edge cases can modify it.
const midMultiscan = () => structuredClone(midMultiscanJson) as SBDefinition;
const lowSingleBeam = () => structuredClone(lowSingleBeamJson) as SBDefinition;
const lowMultiBeam = () => structuredClone(lowMultiBeamJson) as SBDefinition;

const mid = (sbd: SBDefinition) => summariseSbd(sbd) as MidSbdSummary;
const low = (sbd: SBDefinition) => summariseSbd(sbd) as LowSbdSummary;

describe('summariseSbd', () => {
  describe('Mid', () => {
    it('summarises each scan of the Mid fixture', () => {
      expect(summariseSbd(midMultiscan())).toEqual({
        telescope: 'ska_mid',
        scans: [
          {
            scanNumber: 1,
            target: 'Hercules A',
            frequency: { text: '350.0–550.0 MHz (Band 1)', spws: [] },
            duration: '30 s',
            tiedArrayBeams: null,
          },
          {
            scanNumber: 2,
            target: 'M83',
            frequency: {
              text: '2 SPWs, 300.0 MHz total (Band 2)',
              spws: [
                'SPW 1: 1200.0–1400.0 MHz (200.0 MHz)',
                'SPW 2: 1450.0–1550.0 MHz (100.0 MHz)',
              ],
            },
            duration: '10 min',
            tiedArrayBeams: null,
          },
          {
            scanNumber: 3,
            target: 'PSR J0437-4715',
            frequency: { text: '1325.0–1525.0 MHz (Band 2)', spws: [] },
            duration: '1.5 min',
            tiedArrayBeams: 'PST: 1',
          },
        ],
        // 30 s + 10 min + 1.5 min, in the largest unit
        totalDuration: '12 min',
        warnings: [],
      });
    });

    it('shows the band alone when there are no spws', () => {
      const sbd = midMultiscan();
      sbd.csp_configurations![1].midcbf!.subbands = [];
      expect(mid(sbd).scans[1].frequency).toEqual({ text: 'Band 2', spws: [] });
    });

    it('leaves out zoom spws', () => {
      const sbd = midMultiscan();
      sbd.csp_configurations![1].midcbf!.subbands![0].correlation_spws![1].zoom_factor = 1;
      expect(mid(sbd).scans[1].frequency).toEqual({ text: '1200.0–1400.0 MHz (Band 2)', spws: [] });
    });

    it('has no scans without a dish allocation', () => {
      const sbd = midMultiscan();
      delete sbd.dish_allocations;
      expect(summariseSbd(sbd)).toEqual({
        telescope: 'ska_mid',
        scans: [],
        totalDuration: null,
        warnings: [],
      });
    });
  });

  describe('Low single beam', () => {
    it('summarises each scan of the single-beam fixture', () => {
      expect(summariseSbd(lowSingleBeam())).toEqual({
        telescope: 'ska_low',
        scans: [
          {
            scanNumber: 1,
            targets: '47 Tuc',
            duration: '10 min',
            tiedArrayBeams: 'PST: 2',
            beams: [
              {
                beam: 'Beam 1',
                target: '47 Tuc',
                frequency: {
                  text: '2 SPWs, 85.9 MHz total',
                  spws: ['SPW 1: 162.5–236.7 MHz (75.0 MHz)', 'SPW 2: 250.0–260.2 MHz (10.9 MHz)'],
                },
                tiedArrayBeams: 'PST: 2',
              },
            ],
          },
          {
            scanNumber: 2,
            targets: 'Sgr A*',
            duration: '300 s',
            tiedArrayBeams: null,
            beams: [
              {
                beam: 'Beam 1',
                target: 'Sgr A*',
                frequency: { text: '112.5–186.7 MHz', spws: [] },
                tiedArrayBeams: null,
              },
            ],
          },
          {
            scanNumber: 3,
            targets: 'PKS J0408-6545',
            duration: '1 h',
            tiedArrayBeams: 'PST: 1, PSS: 1',
            beams: [
              {
                beam: 'Beam 1',
                target: 'PKS J0408-6545',
                frequency: { text: '115.6–189.8 MHz', spws: [] },
                tiedArrayBeams: 'PST: 1, PSS: 1',
              },
            ],
          },
        ],
        // 10 min + 300 s + 1 h = 1.25 h
        totalDuration: '1.3 h',
        warnings: [],
      });
    });

    it('shows PSS beams alone', () => {
      const sbd = lowSingleBeam();
      sbd.targets![2].tied_array_beams!.pst_beams = [];
      expect(low(sbd).scans[2].tiedArrayBeams).toBe('PSS: 1');
    });
  });

  describe('Low multi-beam', () => {
    it('summarises each scan and beam of the multi-beam fixture', () => {
      const sgrA = { text: '115.6–189.8 MHz', spws: [] };
      const twoSpws = {
        text: '2 SPWs, 85.9 MHz total',
        spws: ['SPW 1: 162.5–236.7 MHz (75.0 MHz)', 'SPW 2: 250.0–260.2 MHz (10.9 MHz)'],
      };
      expect(summariseSbd(lowMultiBeam())).toEqual({
        telescope: 'ska_low',
        scans: [
          {
            scanNumber: 1,
            targets: 'Sgr A*, 47 Tuc',
            duration: '10 min',
            tiedArrayBeams: 'PST: 3, PSS: 3',
            beams: [
              { beam: 'Beam 1', target: 'Sgr A*', frequency: sgrA, tiedArrayBeams: 'PST: 1' },
              {
                beam: 'Beam 2',
                target: '47 Tuc',
                frequency: twoSpws,
                tiedArrayBeams: 'PST: 2, PSS: 3',
              },
            ],
          },
          {
            scanNumber: 2,
            targets: '47 Tuc, Sgr A*',
            duration: '30 min',
            tiedArrayBeams: 'PST: 3, PSS: 3',
            beams: [
              {
                beam: 'Beam 1',
                target: '47 Tuc',
                frequency: twoSpws,
                tiedArrayBeams: 'PST: 2, PSS: 3',
              },
              { beam: 'Beam 2', target: 'Sgr A*', frequency: sgrA, tiedArrayBeams: 'PST: 1' },
            ],
          },
        ],
        totalDuration: '40 min',
        warnings: [],
      });
    });

    it('lists at most 3 targets, then "+N more"', () => {
      const sbd = lowMultiBeam();
      const [beam1, beam2] = sbd.mccs_allocation!.subarray_beams!;
      sbd.mccs_allocation!.subarray_beams = [
        beam1,
        beam2,
        { ...beam1, subarray_beam_id: 3 },
        { ...beam2, subarray_beam_id: 4 },
        { ...beam1, subarray_beam_id: 5 },
      ];
      const scan = low(sbd).scans[0];
      expect(scan.targets).toBe('Sgr A*, 47 Tuc, Sgr A* +2 more');
      expect(scan.beams.map((b) => b.beam)).toEqual([
        'Beam 1',
        'Beam 2',
        'Beam 3',
        'Beam 4',
        'Beam 5',
      ]);
      expect(scan.tiedArrayBeams).toBe('PST: 7, PSS: 6');
    });

    it('warns about beams with different numbers of scans, and shows the beams it has', () => {
      const sbd = lowMultiBeam();
      sbd.mccs_allocation!.subarray_beams![1].scan_sequence!.pop();
      const summary = low(sbd);
      expect(summary.scans[1].beams.map((b) => b.beam)).toEqual(['Beam 1']);
      expect(summary.scans[1].targets).toBe('47 Tuc');
      expect(summary.warnings).toEqual([
        'Subarray beams have different numbers of scans (Beam 1: 2, Beam 2: 1)',
      ]);
    });

    it("shows the first beam's duration and warns when beams differ", () => {
      const sbd = lowMultiBeam();
      sbd.mccs_allocation!.subarray_beams![1].scan_sequence![0].scan_duration = {
        value: 5,
        unit: 'min',
      };
      const summary = low(sbd);
      expect(summary.scans[0].duration).toBe('10 min');
      expect(summary.warnings).toEqual(['Scan 1: subarray beams have different durations']);
    });
  });

  describe('references', () => {
    it('shows nothing, with a warning, for refs that resolve to nothing', () => {
      const sbd = lowMultiBeam();
      const scan = sbd.mccs_allocation!.subarray_beams![1].scan_sequence![0];
      scan.target_ref = 'target-missing';
      scan.csp_configuration_ref = 'csp-missing';
      const summary = low(sbd);
      expect(summary.scans[0].beams[1]).toEqual({
        beam: 'Beam 2',
        target: null,
        frequency: null,
        tiedArrayBeams: null,
      });
      expect(summary.scans[0].targets).toBe('Sgr A*, —');
      expect(summary.warnings).toEqual([
        "Scan 1, Beam 2: target 'target-missing' not found",
        "Scan 1, Beam 2: CSP configuration 'csp-missing' not found",
      ]);
    });

    it('shows nothing, without a warning, for unset refs', () => {
      const sbd = midMultiscan();
      const scan = sbd.dish_allocations!.scan_sequence![0];
      delete scan.target_ref;
      scan.csp_configuration_ref = null;
      const summary = mid(sbd);
      expect(summary.scans[0]).toMatchObject({ target: null, frequency: null });
      expect(summary.warnings).toEqual([]);
    });
  });

  describe('durations', () => {
    it('shows an unknown unit as stored, leaves it out of the total and warns', () => {
      const sbd = midMultiscan();
      sbd.dish_allocations!.scan_sequence![2].scan_duration = { value: 2, unit: 'fortnight' };
      const summary = mid(sbd);
      expect(summary.scans[2].duration).toBe('2 fortnight');
      expect(summary.totalDuration).toBe('10.5 min');
      expect(summary.warnings).toEqual(["Unknown scan duration unit 'fortnight'"]);
    });

    it('has no total when no scan has a duration', () => {
      const sbd = midMultiscan();
      sbd.dish_allocations!.scan_sequence!.forEach((scan) => delete scan.scan_duration);
      expect(mid(sbd)).toMatchObject({ totalDuration: null, warnings: [] });
      expect(mid(sbd).scans[0].duration).toBeNull();
    });
  });

  describe('never throws', () => {
    it('returns null for a blank SBD or one with no telescope', () => {
      expect(summariseSbd({} as SBDefinition)).toBeNull();
      expect(summariseSbd({ ...midMultiscan(), telescope: null })).toBeNull();
      expect(summariseSbd({ telescope: 'MeerKAT' } as SBDefinition)).toBeNull();
      expect(summariseSbd(null as unknown as SBDefinition)).toBeNull();
    });

    it('returns an empty summary for an SBD with only a telescope', () => {
      expect(summariseSbd({ telescope: 'ska_low' } as SBDefinition)).toEqual({
        telescope: 'ska_low',
        scans: [],
        totalDuration: null,
        warnings: [],
      });
    });

    it('skips a bad scan with a warning and keeps the others', () => {
      const sbd = midMultiscan();
      (sbd.dish_allocations!.scan_sequence as unknown[])[1] = null;
      const summary = mid(sbd);
      expect(summary.scans.map((s) => s.scanNumber)).toEqual([1, 3]);
      expect(summary.warnings).toHaveLength(1);
      expect(summary.warnings[0]).toMatch(/^Scan 2: could not be summarised/);
    });

    it('tolerates garbage in optional fields', () => {
      const sbd = lowSingleBeam() as unknown as Record<string, unknown>;
      sbd.targets = 'not a list';
      sbd.csp_configurations = [
        null,
        { config_id: 'csp-low-1spw', lowcbf: { correlation_spws: 7 } },
      ];
      const beam = (sbd.mccs_allocation as { subarray_beams: { scan_sequence: unknown[] }[] })
        .subarray_beams[0];
      beam.scan_sequence[0] = { scan_duration: { value: 'ten', unit: 'min' } };
      const summary = low(sbd as SBDefinition);
      expect(summary.scans).toHaveLength(3);
      expect(summary.scans[0].duration).toBeNull();
      expect(summary.scans[1].beams[0].frequency).toBeNull();
    });

    it('returns a summary with only a warning when mapping fails outright', () => {
      const sbd = { telescope: 'ska_mid' } as SBDefinition;
      Object.defineProperty(sbd, 'dish_allocations', {
        get() {
          throw new Error('boom');
        },
      });
      expect(summariseSbd(sbd)).toEqual({
        telescope: 'ska_mid',
        scans: [],
        totalDuration: null,
        warnings: ['The summary could not be made: boom'],
      });
    });
  });
});
