import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { SBDefinition } from '../generated/pdm';
import { sbDefinitionSummaryProps, sbdSummaryTable } from './props';
import { SBDefinitionSummary } from './SBDefinitionSummary';
import { summariseSbd } from './summary';
import * as storiesModule from './SBDefinitionSummary.stories';
import lowMultiBeamJson from './fixtures/low_multi_beam.json';
import lowSingleBeamJson from './fixtures/low_single_beam.json';
import midMultiscanJson from './fixtures/mid_multiscan.json';

const midMultiscan = () => structuredClone(midMultiscanJson) as SBDefinition;
const lowSingleBeam = () => structuredClone(lowSingleBeamJson) as SBDefinition;
const lowMultiBeam = () => structuredClone(lowMultiBeamJson) as SBDefinition;

describe('sbdSummaryTable', () => {
  it('has one row per Mid scan, with the spws in a tooltip', () => {
    const table = sbdSummaryTable(summariseSbd(midMultiscan()));
    expect(table.title).toBe('Scans · 12 min total');
    expect(table.columns.map((c) => c.label)).toEqual([
      'Scan',
      'Target',
      'Frequency',
      'Duration',
      'Tied-Array Beams',
    ]);
    expect(table.rows.map((r) => r.cells)).toEqual([
      {
        scan: 1,
        target: 'Hercules A',
        frequency: '350.0–550.0 MHz (Band 1)',
        duration: '30 s',
        tiedArrayBeams: null,
      },
      {
        scan: 2,
        target: 'M83',
        frequency: {
          type: 'text',
          value: '2 SPWs, 300.0 MHz total (Band 2)',
          tooltip: ['SPW 1: 1200.0–1400.0 MHz (200.0 MHz)', 'SPW 2: 1450.0–1550.0 MHz (100.0 MHz)'],
        },
        duration: '10 min',
        tiedArrayBeams: null,
      },
      {
        scan: 3,
        target: 'PSR J0437-4715',
        frequency: '1325.0–1525.0 MHz (Band 2)',
        duration: '1.5 min',
        tiedArrayBeams: 'PST: 1',
      },
    ]);
  });

  it('keeps single-beam Low scans flat', () => {
    const table = sbdSummaryTable(summariseSbd(lowSingleBeam()));
    expect(table.columns[1].label).toBe('Target');
    expect(table.rows.every((r) => r.children === undefined)).toBe(true);
    expect(table.rows[1].cells).toEqual({
      scan: 2,
      target: 'Sgr A*',
      frequency: '112.5–186.7 MHz',
      duration: '300 s',
      tiedArrayBeams: null,
    });
  });

  it('expands multi-beam Low scans to beam rows', () => {
    const table = sbdSummaryTable(summariseSbd(lowMultiBeam()));
    expect(table.columns[1].label).toBe('Targets');
    expect(table.rows[0]).toEqual({
      id: '1',
      cells: {
        scan: 1,
        target: 'Sgr A*, 47 Tuc · 2 beams',
        frequency: '',
        duration: '10 min',
        tiedArrayBeams: 'PST: 3, PSS: 3',
      },
      children: [
        {
          id: 'Beam 1',
          label: 'Beam 1',
          cells: { target: 'Sgr A*', frequency: '115.6–189.8 MHz', tiedArrayBeams: 'PST: 1' },
        },
        {
          id: 'Beam 2',
          label: 'Beam 2',
          cells: {
            target: '47 Tuc',
            frequency: {
              type: 'text',
              value: '2 SPWs, 85.9 MHz total',
              tooltip: ['SPW 1: 162.5–236.7 MHz (75.0 MHz)', 'SPW 2: 250.0–260.2 MHz (10.9 MHz)'],
            },
            tiedArrayBeams: 'PST: 2, PSS: 3',
          },
        },
      ],
    });
  });

  it('shows "No scans defined" without a summary or scans', () => {
    expect(sbdSummaryTable(null)).toMatchObject({ rows: [], emptyText: 'No scans defined' });
    const empty = sbdSummaryTable(summariseSbd({ telescope: 'ska_mid' } as SBDefinition));
    expect(empty).toMatchObject({ title: 'Scans', rows: [], emptyText: 'No scans defined' });
  });
});

describe('sbDefinitionSummaryProps', () => {
  it('builds the header, Summary, Metadata and JSON from the SBD and the extras', () => {
    const sbd = midMultiscan();
    const props = sbDefinitionSummaryProps(sbd, { odtUrl: '/odt/', pttUrl: '/ptt' });
    expect(props.header).toEqual({
      kind: 'Scheduling block definition',
      title: 'Mid multiscan',
      id: 'sbd-1qd1tmmatdep',
      chips: ['Mid'],
      relations: [{ label: 'Project', value: { type: 'ref', id: 'prj-1jmh0k3vw2ds' } }],
      links: [
        {
          label: 'Open in ODT',
          href: '/odt/#/prj-1jmh0k3vw2ds/ob-1jmh0k3vw2dt/sbd-1qd1tmmatdep/metadata',
        },
        { label: 'Open in PTT', href: '/ptt?sbd_id=sbd-1qd1tmmatdep' },
      ],
    });
    expect(props.tabs.map((t) => t.id)).toEqual(['summary', 'metadata']);
    expect(props.tabs[1].content).toMatchObject({
      kind: 'fields',
      items: [
        { label: 'Last modified by', value: 'Alex Mock' },
        { label: 'Last modified', value: '2026-12-07T15:53:59Z' },
        { label: 'Created by', value: 'Alex Mock' },
        { label: 'Created', value: '2026-12-07T14:03:16Z' },
        { label: 'Version', value: 3 },
        { label: 'PDM version', value: '30.0.0' },
      ],
    });
    expect(props.rawJson).toBe(sbd);
  });

  it('puts the warnings in a notice above the table', () => {
    const sbd = lowMultiBeam();
    sbd.mccs_allocation!.subarray_beams![1].scan_sequence![0].target_ref = 'target-missing';
    const [notice, table] = sbDefinitionSummaryProps(sbd).tabs[0].content as {
      kind: string;
      text?: string;
    }[];
    expect(notice).toEqual({
      kind: 'notice',
      severity: 'warning',
      text: "Some details could not be shown; see the JSON tab. Scan 1, Beam 2: target 'target-missing' not found.",
    });
    expect(table.kind).toBe('table');
  });

  it('never throws, whatever it is given', () => {
    for (const sbd of [{}, null, { telescope: 'ska_low', metadata: 'x', name: 7 }]) {
      const props = sbDefinitionSummaryProps(sbd as unknown as SBDefinition);
      expect(props.header.kind).toBe('Scheduling block definition');
      expect(props.tabs[0].content).toEqual([
        expect.objectContaining({ kind: 'table', rows: [], emptyText: 'No scans defined' }),
      ]);
    }
  });
});

describe('SBDefinitionSummary', () => {
  it('shows the Low multi-beam SBD with expandable beam rows', async () => {
    const user = userEvent.setup();
    render(<SBDefinitionSummary open onClose={vi.fn()} sbd={lowMultiBeam()} />);
    expect(screen.getByRole('dialog', { name: 'Low multi-beam' })).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Scans · 40 min total' });
    await user.click(within(table).getAllByRole('button', { name: 'Expand row' })[0]);
    expect(within(table).getByText('Beam 2')).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Summary',
      'Metadata',
      'JSON',
    ]);
  });
});

describe('stories', () => {
  const { default: meta, ...stories } = storiesModule;
  it.each(Object.entries(stories))('%s renders', (_, story) => {
    const args = { ...meta.args, ...(story as { args: { sbd: SBDefinition } }).args };
    render(<SBDefinitionSummary {...args} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('WithWarnings shows the notice', () => {
    render(<SBDefinitionSummary {...meta.args} {...storiesModule.WithWarnings.args} />);
    expect(screen.getByRole('alert')).toHaveTextContent("target 'target-sgr-a' not found");
  });
});
