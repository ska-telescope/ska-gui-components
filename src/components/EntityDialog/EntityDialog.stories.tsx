import React from 'react';
import { Box } from '@mui/material';
import EntityDialog from './EntityDialog';
import type { EntityDialogProps, EntityTab, EntityTableColumn } from './types';

// The same props as the design canvas's EntityDialog stories (dummy data).
// For SBDs built from real PDM JSON, see the OSO/SbdDialog stories.

const metadataTab = (m: {
  by: string;
  modified: string;
  created: string;
  version: number;
  pdm: string;
}): EntityTab => ({
  id: 'metadata',
  label: 'Metadata',
  content: {
    kind: 'fields',
    items: [
      { label: 'Last modified by', value: m.by },
      { label: 'Last modified', type: 'datetime', value: m.modified },
      { label: 'Created', type: 'datetime', value: m.created },
      { label: 'Version', value: m.version },
      { label: 'PDM version', value: m.pdm },
    ],
  },
});

const lowColumns: EntityTableColumn[] = [
  { key: 'scan', label: 'Scan', type: 'int' },
  { key: 'targets', label: 'Targets' },
  { key: 'frequency', label: 'Frequency' },
  { key: 'duration', label: 'Duration', type: 'duration' },
  { key: 'tabs', label: 'Tied-Array Beams' },
];

const twoSpws = {
  type: 'text' as const,
  value: '2 SPWs, 85.9 MHz total',
  tooltip: ['SPW 1: 162.5–236.7 MHz (75.0 MHz)', 'SPW 2: 250.0–260.2 MHz (10.9 MHz)'],
};

const project = {
  label: 'Project',
  value: { type: 'ref' as const, name: 'Cluster Survey', id: 'prj-1jmh0k3vw2ds' },
};
const lowMetadata = metadataTab({
  by: 'Alex Mock',
  modified: '2026-12-07T15:53:59Z',
  created: '2026-12-07T14:03:16Z',
  version: 8,
  pdm: '30.0.0',
});

const sbiProps: Omit<EntityDialogProps, 'open' | 'onClose'> = {
  header: {
    kind: 'Scheduling block instance',
    id: 'sbi-t0001-20261208-00001',
    chips: ['Mid'],
    relations: [
      {
        label: 'From SBD',
        value: { type: 'ref', name: 'Mid example', id: 'sbd-t0001-20261201-00042', version: 3 },
      },
    ],
    links: [{ label: 'Open in PTT', href: '#' }],
  },
  tabs: [
    {
      id: 'summary',
      label: 'Summary',
      content: [
        {
          kind: 'fields',
          title: 'Execution',
          items: [
            { label: 'Executed', type: 'datetime', value: '2026-12-08T10:15:02Z' },
            { label: 'Subarray', value: '1' },
            { label: 'OET version', value: '10.22.0' },
            {
              label: 'Repository',
              value: {
                type: 'link',
                text: 'ska-oso-scripting',
                href: 'https://gitlab.com/ska-telescope/oso/ska-oso-scripting',
              },
            },
            {
              label: 'Commit',
              value: {
                type: 'id',
                value: '3f9c2a7e1b4d58c06e2f91a7d3b8c4e5f6a70912',
                display: '3f9c2a7',
              },
            },
            { label: 'Environment', value: 'Created for this run' },
            { label: 'Script', type: 'code', value: 'scripts/allocate_and_observe_sb.py', span: 3 },
            {
              label: 'Runtime arguments',
              type: 'code',
              value: 'init()   main(dry_run=False)',
              span: 3,
            },
          ],
        },
      ],
    },
    metadataTab({
      by: 'oet',
      modified: '2026-12-08T11:02:44Z',
      created: '2026-12-08T10:15:02Z',
      version: 3,
      pdm: '30.0.0',
    }),
  ],
  rawJson: { sbi_id: 'sbi-t0001-20261208-00001', telescope: 'ska_mid' },
};

export default {
  title: 'Example/EntityDialog',
  component: EntityDialog,
  parameters: { layout: 'fullscreen' },
  args: { open: true, onClose: () => {} },
  decorators: [
    (Story: React.ComponentType) => (
      <Box sx={{ minHeight: '100vh' }}>
        <Story />
      </Box>
    ),
  ],
};

/** A table with expandable rows (child rows) and a value with tooltip lines */
export const ExpandableTable = {
  args: {
    header: {
      kind: 'Scheduling block definition',
      title: 'Expandable table example',
      id: 'sbd-1nv208b5gnr7',
      chips: ['Low'],
      relations: [project],
      links: [{ label: 'Open in ODT', href: '#' }],
    },
    tabs: [
      {
        id: 'summary',
        label: 'Summary',
        content: {
          kind: 'table',
          title: 'Scans',
          columns: lowColumns,
          rows: [
            {
              defaultExpanded: true,
              cells: {
                scan: 1,
                targets: 'Sgr A*, 47 Tuc · 2 beams',
                frequency: '',
                duration: 600,
                tabs: 'PST: 3, PSS: 3',
              },
              children: [
                {
                  label: 'Beam 1',
                  cells: { targets: 'Sgr A*', frequency: '115.6–189.8 MHz', tabs: 'PST: 1' },
                },
                {
                  label: 'Beam 2',
                  cells: { targets: '47 Tuc', frequency: twoSpws, tabs: 'PST: 2, PSS: 3' },
                },
              ],
            },
            {
              cells: {
                scan: 2,
                targets: '47 Tuc, Sgr A* · 2 beams',
                frequency: '',
                duration: 30000,
                tabs: 'PST: 3, PSS: 3',
              },
              children: [
                {
                  label: 'Beam 1',
                  cells: { targets: '47 Tuc', frequency: twoSpws, tabs: 'PST: 2, PSS: 3' },
                },
                {
                  label: 'Beam 2',
                  cells: { targets: 'Sgr A*', frequency: '115.6–189.8 MHz', tabs: 'PST: 1' },
                },
              ],
            },
          ],
        },
      },
      lowMetadata,
    ],
    rawJson: { sbd_id: 'sbd-1nv208b5gnr7', telescope: 'ska_low' },
  },
};

const events: [string, string][] = [
  ['15:19:22', 'Initializing script user_module for Subarray 1'],
  ['15:19:22', 'Created Execution Block eb-1jsfkqt5ypd3'],
  ['15:19:28', 'Starting observing sbd-1jmh0n7d5cfv. Total scans=3'],
  ['15:19:32', 'Starting scan 1/3 with duration 10.0 s'],
  ['15:19:45', 'Scan 1/3 complete'],
];

const commands: [string, string, number | null, string, 'success' | 'info'][] = [
  ['assign_resources_from_cdm', '15:19:22', 5.8, 'OK', 'success'],
  ['configure_from_cdm', '15:19:28', 3.9, 'OK', 'success'],
  ['scan', '15:19:32', 13.1, 'OK', 'success'],
  ['scan', '15:19:48', null, 'Pending', 'info'],
];

/** The list variant, and a table with status values */
export const ListAndStatus = {
  args: {
    header: {
      kind: 'Execution block',
      id: 'eb-1jsfkqt5ypd3',
      chips: ['Low'],
      relations: [{ label: 'From SBI', value: { type: 'ref', id: 'sbi-1jmh0p2x8kq4' } }],
      links: [{ label: 'Open in PTT', href: '#' }],
    },
    tabs: [
      {
        id: 'events',
        label: 'Messages',
        content: {
          kind: 'table',
          variant: 'list',
          title: 'Messages',
          columns: [
            { key: 'message', label: 'Event' },
            { key: 'at', label: 'Time', type: 'datetime' },
          ],
          rows: events.map(([time, message]) => ({
            cells: { message, at: `2026-11-18T${time}Z` },
          })),
        },
      },
      {
        id: 'commands',
        label: 'Commands',
        content: {
          kind: 'table',
          title: 'Commands',
          columns: [
            { key: 'command', label: 'Command', type: 'code' },
            { key: 'sent', label: 'Sent', type: 'datetime' },
            { key: 'took', label: 'Took', type: 'duration' },
            { key: 'response', label: 'Response' },
          ],
          rows: commands.map(([command, sent, took, label, tone]) => ({
            cells: {
              command,
              sent: `2026-11-18T${sent}Z`,
              took,
              response: { type: 'status', label, tone },
            },
          })),
        },
      },
      metadataTab({
        by: 'Alex Mock',
        modified: '2026-11-18T15:20:07Z',
        created: '2026-11-18T15:19:22Z',
        version: 14,
        pdm: '30.0.0',
      }),
    ],
    rawJson: { eb_id: 'eb-1jsfkqt5ypd3', telescope: 'ska_low' },
  },
};

/** Fields: a grid of labelled values, with links, IDs and refs */
export const Fields = { args: sbiProps };

/** A notice and app-specific React content */
export const CustomTab = {
  args: {
    ...sbiProps,
    tabs: [
      ...sbiProps.tabs,
      {
        id: 'custom',
        label: 'Custom',
        content: [
          { kind: 'notice', severity: 'warning', text: 'Notices can sit above other content.' },
          {
            kind: 'custom',
            node: (
              <Box sx={{ border: '1px dashed', borderColor: 'divider', borderRadius: 2, p: 3 }}>
                Any app-specific React content goes here, for example a sky plot of the targets.
              </Box>
            ),
          },
        ],
      },
    ],
    initialTab: 'custom',
  },
};
