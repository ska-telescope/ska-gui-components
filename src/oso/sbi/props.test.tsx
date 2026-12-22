import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { EntityFieldsContent } from '../../components/EntityDialog/types';
import type { SBInstance } from '../generated/pdm';
import { formatCalls, sbInstanceSummaryProps, sbiSummary } from './props';
import { SBInstanceSummary } from './SBInstanceSummary';
import * as storiesModule from './SBInstanceSummary.stories';
import sbiLowFilesystemJson from './fixtures/sbi_low_filesystem.json';
import sbiMidGitJson from './fixtures/sbi_mid_git.json';

// Fixtures: scripts/pdm/make_fixtures.py (SBI JSON as the services return it)
const sbiMidGit = () => structuredClone(sbiMidGitJson) as SBInstance;
const sbiLowFilesystem = () => structuredClone(sbiLowFilesystemJson) as SBInstance;

describe('sbInstanceSummaryProps', () => {
  it('builds the header and tabs from the SBI and the extras', () => {
    const sbi = sbiMidGit();
    const props = sbInstanceSummaryProps(sbi, {
      relations: [{ label: 'Project', value: 'Cluster Survey' }],
      links: [{ label: 'Open in PTT', href: '/ptt' }],
    });
    expect(props.header).toEqual({
      kind: 'Scheduling block instance',
      id: 'sbi-1qda0q0ptdzj',
      chips: ['Mid'],
      relations: [
        { label: 'From SBD', value: { type: 'ref', id: 'sbd-1qd1tmmatdep', version: 3 } },
        { label: 'Project', value: 'Cluster Survey' },
      ],
      links: [{ label: 'Open in PTT', href: '/ptt' }],
    });
    expect(props.tabs.map((t) => t.label)).toEqual(['Summary', 'Metadata']);
    expect(props.rawJson).toBe(sbi);
  });

  it('never throws, whatever it is given', () => {
    for (const sbi of [{}, null, { telescope: 'ska_low', activities: 'x', subarray_id: 'one' }]) {
      const props = sbInstanceSummaryProps(sbi as unknown as SBInstance);
      expect(props.header.kind).toBe('Scheduling block instance');
      expect(props.tabs[0].content).toEqual([
        expect.objectContaining({ kind: 'notice', severity: 'info' }),
      ]);
    }
  });
});

describe('sbiSummary', () => {
  it('shows a git run: repository link, short commit, created environment and arguments', () => {
    expect(sbiSummary(sbiMidGit())).toEqual([
      {
        kind: 'fields',
        title: 'Execution',
        items: [
          { label: 'Executed', type: 'datetime', value: '2026-12-08T11:29:58Z' },
          { label: 'Subarray', value: '1' },
          { label: 'Activity', value: 'observe' },
          { label: 'OET version', value: '10.22.0' },
          {
            label: 'Repository',
            value: {
              type: 'link',
              href: 'https://gitlab.com/ska-telescope/oso/ska-oso-scripting',
              text: 'ska-oso-scripting',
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
          {
            label: 'Script',
            type: 'code',
            value: 'scripts/allocate_and_observe_sb.py',
            span: 3,
          },
          {
            label: 'Runtime arguments',
            type: 'code',
            value: 'init(subarray_id=1)\nmain(dry_run=False)',
            span: 3,
          },
        ],
      },
    ]);
  });

  it('shows a filesystem run without repository or commit', () => {
    const block = sbiSummary(sbiLowFilesystem())[0] as EntityFieldsContent;
    expect(block.items).toEqual(
      expect.arrayContaining([
        { label: 'Repository', value: null },
        { label: 'Commit', value: null },
        { label: 'Environment', value: 'Existing environment' },
        {
          label: 'Script',
          type: 'code',
          value: 'file:///scripts/allocate_and_observe_sb.py',
          span: 3,
        },
        {
          label: 'Runtime arguments',
          type: 'code',
          value: "init(1)\nmain('sbd-1qd1tmmatcxy', scans=[1, 2], mode=None)",
          span: 3,
        },
      ]),
    );
  });

  it('titles each block with its activity when there are several', () => {
    const sbi = sbiMidGit();
    sbi.activities = [sbi.activities![0], { ...sbi.activities![0], activity_ref: 'calibrate' }];
    expect(sbiSummary(sbi).map((b) => (b as { title: string }).title)).toEqual([
      'Execution: observe',
      'Execution: calibrate',
    ]);
  });

  it('shows a repository that is not a web URL as text', () => {
    const sbi = sbiMidGit();
    sbi.activities![0].execution_env!.repo =
      'git@gitlab.com:ska-telescope/oso/ska-oso-scripting.git';
    const block = sbiSummary(sbi)[0] as EntityFieldsContent;
    expect(block.items.find((i) => i.label === 'Repository')!.value).toBe(
      'git@gitlab.com:ska-telescope/oso/ska-oso-scripting.git',
    );
  });
});

describe('formatCalls', () => {
  it('writes the calls in Python syntax', () => {
    expect(
      formatCalls([
        { function_name: 'main', function_args: { args: ["it's", { a: true }], kwargs: {} } },
        { function_name: 'done' },
        { function_name: null },
      ]),
    ).toBe("main('it\\'s', {'a': True})\ndone()");
    expect(formatCalls([])).toBeNull();
  });
});

describe('SBInstanceSummary', () => {
  it('shows the execution summary', () => {
    render(<SBInstanceSummary open onClose={vi.fn()} sbi={sbiMidGit()} />);
    expect(screen.getByRole('dialog', { name: 'sbi-1qda0q0ptdzj' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'ska-oso-scripting' })).toBeInTheDocument();
    expect(screen.getByText(/init\(subarray_id=1\)\s+main\(dry_run=False\)/)).toBeInTheDocument();
  });
});

describe('stories', () => {
  const { default: meta, ...stories } = storiesModule;
  it.each(Object.entries(stories))('%s renders', (_, story) => {
    const args = { ...meta.args, ...(story as { args: { sbi: SBInstance } }).args };
    render(<SBInstanceSummary {...args} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
