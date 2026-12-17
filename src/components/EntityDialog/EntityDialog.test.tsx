import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EntityDialog from './EntityDialog';
import { formatDateTime, formatDuration } from './EntityValueView';
import type { EntityDialogProps, EntityTableContent } from './types';
import * as storiesModule from './EntityDialog.stories';

const scans: EntityTableContent = {
  kind: 'table',
  title: 'Scans',
  columns: [
    { key: 'scan', label: 'Scan', type: 'int' },
    { key: 'targets', label: 'Targets' },
    { key: 'frequency', label: 'Frequency' },
    { key: 'duration', label: 'Duration', type: 'duration' },
  ],
  rows: [
    {
      cells: { scan: 1, targets: 'Sgr A*, 47 Tuc', frequency: '', duration: 600 },
      children: [
        { label: 'Beam 1', cells: { targets: 'Sgr A*', frequency: '115.6–189.8 MHz' } },
        {
          label: 'Beam 2',
          cells: {
            targets: '47 Tuc',
            frequency: {
              type: 'text',
              value: '2 SPWs, 85.9 MHz total',
              tooltip: ['SPW 1', 'SPW 2'],
            },
          },
        },
      ],
    },
    { cells: { scan: 2, targets: 'M83', frequency: null, duration: 30000 } },
  ],
};

function renderDialog(props: Partial<EntityDialogProps> = {}) {
  const onClose = vi.fn();
  render(
    <EntityDialog
      open
      onClose={onClose}
      header={{
        kind: 'Scheduling block definition',
        title: 'My SBD',
        id: 'sbd-123',
        chips: ['Low'],
        relations: [
          { label: 'Project', value: { type: 'ref', name: 'Cluster Survey', id: 'prj-1' } },
        ],
        links: [{ label: 'Open in ODT', href: 'https://example.org/odt' }],
        status: { label: 'Ready', tone: 'success' },
      }}
      tabs={[
        { id: 'summary', label: 'Summary', content: scans },
        {
          id: 'metadata',
          label: 'Metadata',
          content: {
            kind: 'fields',
            items: [
              { label: 'Created', type: 'datetime', value: '2026-12-07T14:03:16Z' },
              { label: 'Version', value: 8 },
              { label: 'Validated', value: true },
              { label: 'Notes', value: null },
            ],
          },
        },
      ]}
      {...props}
    />,
  );
  return { onClose, user: userEvent.setup() };
}

describe('EntityDialog', () => {
  it('shows the header', () => {
    renderDialog();
    const dialog = screen.getByRole('dialog', { name: 'My SBD' });
    expect(within(dialog).getByText('Scheduling block definition')).toBeInTheDocument();
    expect(within(dialog).getByText('sbd-123')).toBeInTheDocument();
    expect(within(dialog).getByText('Low')).toBeInTheDocument();
    expect(within(dialog).getByText('Cluster Survey')).toBeInTheDocument();
    expect(within(dialog).getByText('Ready')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open in ODT/ })).toHaveAttribute(
      'href',
      'https://example.org/odt',
    );
  });

  it('uses the ID as the title when there is no title', () => {
    renderDialog({ header: { kind: 'Execution block', id: 'eb-1' } });
    expect(screen.getByRole('dialog', { name: 'eb-1' })).toBeInTheDocument();
  });

  it('copies the ID', async () => {
    // userEvent.setup() stubs the clipboard, so read back from its stub
    const { user } = renderDialog();
    await user.click(screen.getByRole('button', { name: 'Copy ID' }));
    expect(await navigator.clipboard.readText()).toBe('sbd-123');
  });

  it('shows the first tab, switches tabs and adds a JSON tab for raw data', async () => {
    const { user } = renderDialog({ rawJson: { sbd_id: 'sbd-123' } });
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Summary',
      'Metadata',
      'JSON',
    ]);
    expect(screen.getByRole('table', { name: 'Scans' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Metadata' }));
    expect(screen.getByText('2026-12-07 14:03:16 UTC')).toBeInTheDocument();
    expect(screen.getByLabelText('Yes')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'JSON' }));
    expect(screen.getByText(/"sbd_id": "sbd-123"/)).toBeInTheDocument();
  });

  it('has no JSON tab without raw data, and can open on another tab', () => {
    renderDialog({ initialTab: 'metadata' });
    expect(screen.queryByRole('tab', { name: 'JSON' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Metadata' })).toHaveAttribute('aria-selected', 'true');
  });

  it('closes', async () => {
    const { onClose, user } = renderDialog();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });

  describe('table', () => {
    it('shows cells by column type, null as a dash and empty strings as nothing', () => {
      renderDialog();
      const rows = within(screen.getByRole('table', { name: 'Scans' })).getAllByRole('row');
      const cells = (i: number) =>
        within(rows[i])
          .getAllByRole('cell')
          .map((c) => c.textContent);
      expect(cells(1)).toEqual(['1', 'Sgr A*, 47 Tuc', '', '10 min']);
      expect(cells(2)).toEqual(['2', 'M83', '—', '8 h 20 min']);
    });

    it('expands and collapses child rows', async () => {
      const { user } = renderDialog();
      const table = screen.getByRole('table', { name: 'Scans' });
      expect(within(table).queryByText('Beam 1')).not.toBeInTheDocument();

      await user.click(within(table).getByRole('button', { name: 'Expand row' }));
      const beamRow = within(table).getByText('Beam 2').closest('tr')!;
      expect(
        within(beamRow)
          .getAllByRole('cell')
          .map((c) => c.textContent),
      ).toEqual(['Beam 2', '47 Tuc', '2 SPWs, 85.9 MHz total', '']);

      await user.click(within(table).getByRole('button', { name: 'Collapse row' }));
      expect(within(table).queryByText('Beam 1')).not.toBeInTheDocument();
    });

    it('starts expanded when asked', () => {
      renderDialog({
        tabs: [
          {
            id: 'summary',
            label: 'Summary',
            content: { ...scans, rows: [{ ...scans.rows[0], defaultExpanded: true }] },
          },
        ],
      });
      expect(screen.getByText('Beam 1')).toBeInTheDocument();
    });

    it('shows tooltip lines on hover', async () => {
      const { user } = renderDialog();
      await user.click(screen.getByRole('button', { name: 'Expand row' }));
      await user.hover(screen.getByText('2 SPWs, 85.9 MHz total'));
      expect(await screen.findByRole('tooltip')).toHaveTextContent('SPW 1 SPW 2');
    });

    it('shows a message instead of an empty table', () => {
      renderDialog({
        tabs: [
          {
            id: 'summary',
            label: 'Summary',
            content: { ...scans, rows: [], emptyText: 'No scans defined' },
          },
        ],
      });
      expect(screen.getByText('No scans defined')).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it('shows the list variant as a list', () => {
      renderDialog({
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
              rows: [{ cells: { message: 'Scan 1/3 complete', at: '2026-11-18T15:19:45Z' } }],
            },
          },
        ],
      });
      const item = within(screen.getByRole('list', { name: 'Messages' })).getByRole('listitem');
      expect(item).toHaveTextContent('Scan 1/3 complete2026-11-18 15:19:45 UTC');
    });
  });

  it('shows notices, custom content and several blocks in one tab', () => {
    renderDialog({
      tabs: [
        {
          id: 'summary',
          label: 'Summary',
          content: [
            { kind: 'notice', severity: 'warning', text: 'Some scans could not be summarised' },
            { kind: 'custom', node: <p>A sky plot</p> },
          ],
        },
      ],
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Some scans could not be summarised');
    expect(screen.getByText('A sky plot')).toBeInTheDocument();
  });

  it('shows status, link, id and ref values', () => {
    renderDialog({
      tabs: [
        {
          id: 'x',
          label: 'X',
          content: {
            kind: 'fields',
            items: [
              { label: 'Response', value: { type: 'status', label: 'OK', tone: 'success' } },
              { label: 'Repo', value: { type: 'link', text: 'scripting', href: 'https://x.org' } },
              { label: 'Commit', value: { type: 'id', value: '3f9c2a7e1b4d', display: '3f9c2a7' } },
              { label: 'From SBD', value: { type: 'ref', id: 'sbd-1', name: 'Mid', version: 3 } },
            ],
          },
        },
      ],
    });
    expect(screen.getByText('OK')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'scripting' })).toHaveAttribute(
      'href',
      'https://x.org',
    );
    expect(screen.getByText('3f9c2a7')).toBeInTheDocument();
    expect(screen.getByText('v3')).toBeInTheDocument();
  });
});

describe('value formatting', () => {
  it('formats durations in seconds', () => {
    expect(formatDuration(5.8)).toBe('5.8 s');
    expect(formatDuration(30)).toBe('30 s');
    expect(formatDuration(600)).toBe('10 min');
    expect(formatDuration(90)).toBe('1 min 30 s');
    expect(formatDuration(30000)).toBe('8 h 20 min');
  });

  it('formats date-times as UTC, and leaves unparseable ones as given', () => {
    expect(formatDateTime('2026-12-07T15:53:59Z')).toBe('2026-12-07 15:53:59 UTC');
    expect(formatDateTime('yesterday')).toBe('yesterday');
  });
});

describe('stories', () => {
  // Every story renders: catches stories that no longer match the props
  const { default: meta, ...stories } = storiesModule;
  it.each(Object.entries(stories))('%s renders', (_, story) => {
    const args = { ...meta.args, ...(story as { args: EntityDialogProps }).args };
    render(<EntityDialog {...args} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('row tone, details and order', () => {
  const list: EntityTableContent = {
    kind: 'table',
    variant: 'list',
    title: 'Messages',
    orderToggle: true,
    columns: [
      { key: 'message', label: 'Message' },
      { key: 'at', label: 'Time', type: 'datetime' },
    ],
    rows: [
      { cells: { message: 'First', at: '2026-11-18T15:19:22Z' } },
      { cells: { message: 'Failed', at: '2026-11-18T15:19:45Z' }, tone: 'error' },
    ],
  };

  it('labels toned list rows, so they are not shown by colour alone', () => {
    renderDialog({ tabs: [{ id: 'm', label: 'Messages', content: list }] });
    const items = within(screen.getByRole('list', { name: 'Messages' })).getAllByRole('listitem');
    expect(items[1]).toHaveTextContent('ErrorFailed');
    expect(items[0]).not.toHaveTextContent('Error');
  });

  it('toggles between oldest and newest first', async () => {
    const { user } = renderDialog({ tabs: [{ id: 'm', label: 'Messages', content: list }] });
    const first = () =>
      within(screen.getByRole('list', { name: 'Messages' })).getAllByRole('listitem')[0];
    expect(first()).toHaveTextContent('First');
    await user.click(screen.getByRole('button', { name: 'Oldest first. Switch to newest first' }));
    expect(first()).toHaveTextContent('Failed');
    expect(screen.getByRole('button', { name: /^Newest first/ })).toBeInTheDocument();
  });

  it('has no order toggle unless asked', () => {
    renderDialog({
      tabs: [{ id: 'm', label: 'Messages', content: { ...list, orderToggle: false } }],
    });
    expect(screen.queryByRole('button', { name: /first/ })).not.toBeInTheDocument();
  });

  it('expands a row to full-width details', async () => {
    const { user } = renderDialog({
      tabs: [
        {
          id: 'c',
          label: 'Commands',
          content: {
            kind: 'table',
            title: 'Commands',
            columns: [
              { key: 'command', label: 'Command' },
              { key: 'response', label: 'Response' },
            ],
            rows: [
              { cells: { command: 'Assign', response: 'OK' } },
              {
                cells: { command: 'Configure', response: 'Error' },
                tone: 'error',
                details: [{ label: 'Error', value: 'obsState is FAULT', span: 3 }],
              },
            ],
          },
        },
      ],
    });
    const table = screen.getByRole('table', { name: 'Commands' });
    // Only the row with details can expand
    expect(within(table).getAllByRole('button', { name: 'Expand row' })).toHaveLength(1);
    await user.click(within(table).getByRole('button', { name: 'Expand row' }));
    const detailsCell = within(table).getByText('obsState is FAULT').closest('td')!;
    expect(detailsCell).toHaveAttribute('colspan', '2');
  });
});
