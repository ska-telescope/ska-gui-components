import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { OSOExecutionBlock } from '../generated/pdm';
import { ebCommandsTable, executionBlockSummaryProps, ebMessagesList } from './props';
import { ExecutionBlockSummary } from './ExecutionBlockSummary';
import * as storiesModule from './ExecutionBlockSummary.stories';
import ebLowCompleteJson from './fixtures/eb_low_complete.json';
import ebMidFailedJson from './fixtures/eb_mid_failed.json';

// Fixtures: scripts/pdm/make_fixtures.py (EB JSON as the services return it)
const ebLowComplete = () => structuredClone(ebLowCompleteJson) as OSOExecutionBlock;
const ebMidFailed = () => structuredClone(ebMidFailedJson) as OSOExecutionBlock;

describe('executionBlockSummaryProps', () => {
  it('builds the header and tabs from the EB and the extras', () => {
    const eb = ebLowComplete();
    const props = executionBlockSummaryProps(eb, {
      relations: [{ label: 'Project', value: 'Cluster Survey' }],
      links: [{ label: 'Open in PTT', href: '/ptt' }],
    });
    expect(props.header).toEqual({
      kind: 'Execution block',
      id: 'eb-1qda0q0mtc3j',
      chips: ['Low'],
      relations: [
        { label: 'From SBD', value: { type: 'ref', id: 'sbd-1qd1tmmatcxy', version: 3 } },
        { label: 'From SBI', value: { type: 'ref', id: 'sbi-1qda0q0ptd46' } },
        { label: 'Project', value: 'Cluster Survey' },
      ],
      links: [{ label: 'Open in PTT', href: '/ptt' }],
    });
    expect(props.tabs.map((t) => t.label)).toEqual(['Messages', 'Commands', 'Metadata']);
    expect(props.tabs[2].content).toMatchObject({
      kind: 'fields',
      items: expect.arrayContaining([
        { label: 'Version', value: 14 },
        { label: 'Labels', value: 'campaign: AA0.5 commissioning', span: 3 },
      ]),
    });
    expect(props.rawJson).toBe(eb);
  });

  it('never throws, whatever it is given', () => {
    for (const eb of [{}, null, { telescope: 'ska_mid', execution_messages: 'x', labels: 3 }]) {
      const props = executionBlockSummaryProps(eb as unknown as OSOExecutionBlock);
      expect(props.header.kind).toBe('Execution block');
      expect(props.tabs[0].content).toMatchObject({ rows: [], emptyText: 'No messages' });
      expect(props.tabs[1].content).toMatchObject({ rows: [], emptyText: 'No commands sent' });
    }
  });
});

describe('ebMessagesList', () => {
  it('lists the messages oldest first, with an order toggle', () => {
    const content = ebMessagesList(ebLowComplete());
    expect(content).toMatchObject({ variant: 'list', orderToggle: true });
    expect(content.rows[0]).toEqual({
      cells: { message: 'Created execution block eb-1qda0q0mtc3j', at: '2026-12-08T10:00:01Z' },
      tone: undefined,
    });
    expect(content.rows).toHaveLength(8);
  });

  it('highlights ERROR messages', () => {
    const tones = ebMessagesList(ebMidFailed()).rows.map((r) => r.tone);
    expect(tones).toEqual([undefined, undefined, undefined, 'error', 'error']);
  });

  it('sorts by time, keeping list order for equal times', () => {
    const eb = ebLowComplete();
    eb.execution_messages!.reverse();
    const messages = ebMessagesList(eb).rows.map((r) => r.cells.message);
    expect(messages.slice(0, 2)).toEqual([
      'Created execution block eb-1qda0q0mtc3j',
      'Assigning resources to subarray 1',
    ]);
    expect(messages.at(-1)).toBe('Observation complete');
  });
});

describe('ebCommandsTable', () => {
  it('shows each command with its request, timing and response', () => {
    const rows = ebCommandsTable(ebLowComplete()).rows;
    expect(rows[0].cells).toEqual({
      command: {
        type: 'text',
        value: 'Assign resources',
        tooltip: 'ska_low/tm_subarray_node/1/AssignResources',
      },
      sent: '2026-12-08T10:00:02Z',
      took: 5.8,
      response: { type: 'status', label: 'OK', tone: 'success' },
    });
    expect(rows.map((r) => (r.cells.command as { value: string }).value)).toEqual([
      'Assign resources',
      'ConfigureMonitor', // OTHER: the Tango command name
      'Configure',
      'Scan',
      'Configure',
      'Scan',
      'End',
      'Release resources',
    ]);
    expect(rows.every((r) => r.details === undefined && r.tone === undefined)).toBe(true);
  });

  it('expands a failed command to its error and state transition', () => {
    const [, configure, abort] = ebCommandsTable(ebMidFailed()).rows;
    expect(configure.tone).toBe('error');
    expect(configure.cells.response).toEqual({ type: 'status', label: 'Error', tone: 'error' });
    expect(configure.details).toEqual([
      {
        label: 'Error',
        value: 'obsState of ska_mid/tm_subarray_node/1 is FAULT, expected READY',
        span: 3,
      },
      { label: 'State', value: 'obsState: expected READY, got FAULT', span: 3 },
      {
        label: 'Command result',
        type: 'code',
        value: '[3, "Configure failed on CSP subarray: FSP 3 unavailable"]',
        span: 3,
      },
      {
        label: 'Stack trace',
        type: 'code',
        value: expect.stringContaining('ValueTransitionError'),
        span: 3,
      },
    ]);
    expect(abort.cells).toMatchObject({
      took: null,
      response: { type: 'status', label: 'No response' },
    });
  });

  it('shows an error without a transition', () => {
    const eb = ebMidFailed();
    delete eb.request_responses![1].error!.transition;
    delete eb.request_responses![1].error!.stacktrace;
    expect(ebCommandsTable(eb).rows[1].details).toEqual([
      {
        label: 'Error',
        value: 'obsState of ska_mid/tm_subarray_node/1 is FAULT, expected READY',
        span: 3,
      },
    ]);
  });

  it('falls back to the command type, then nothing, without a request', () => {
    const eb = ebLowComplete();
    delete eb.request_responses![0].request;
    eb.request_responses![1] = { command: undefined } as never;
    const rows = ebCommandsTable(eb).rows;
    expect(rows.find((r) => r.cells.command === 'Assign resources')).toBeDefined();
    expect(rows.find((r) => r.cells.command === null)).toBeDefined();
  });
});

describe('ExecutionBlockSummary', () => {
  // A whole-dialog test: queries are scoped to keep it fast, but it can still be
  // slow when the full suite runs in parallel
  it('shows the failed Mid EB, with expandable error details', { timeout: 15_000 }, async () => {
    const user = userEvent.setup();
    render(<ExecutionBlockSummary open onClose={vi.fn()} eb={ebMidFailed()} />);
    const dialog = screen.getByRole('dialog', { name: 'eb-1qda0q0ptdt9' });
    const messages = () => within(dialog).getByRole('list', { name: 'Messages' });
    expect(within(messages()).getAllByRole('listitem')[3]).toHaveTextContent(
      'ErrorScan 1/3: configure failed: obsState is FAULT, expected READY',
    );

    await user.click(within(dialog).getByText('Oldest first'));
    expect(within(messages()).getAllByRole('listitem')[0]).toHaveTextContent(
      'Subarray 1 was left in FAULT',
    );

    await user.click(within(dialog).getByText('Commands'));
    const table = within(dialog).getByRole('table', { name: 'Commands' });
    await user.click(within(table).getByLabelText('Expand row'));
    expect(within(table).getByText('obsState: expected READY, got FAULT')).toBeInTheDocument();
    expect(within(table).getByText('No response')).toBeInTheDocument();
  });
});

describe('stories', () => {
  const { default: meta, ...stories } = storiesModule;
  it.each(Object.entries(stories))('%s renders', (_, story) => {
    const args = { ...meta.args, ...(story as { args: { eb: OSOExecutionBlock } }).args };
    render(<ExecutionBlockSummary {...args} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
