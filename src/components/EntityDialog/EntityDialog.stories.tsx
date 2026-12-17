import React from 'react';
import { Box } from '@mui/material';
import EntityDialog from './EntityDialog';
import type { EntityDialogProps, EntityTab, EntityTableColumn } from './types';

// Placeholder data showing what EntityDialog can do. For real entities (SBD, EB, SBI)
// built from PDM JSON, see the OSO/* stories.

const header: EntityDialogProps['header'] = {
  kind: 'Entity type',
  title: 'Title',
  id: 'xyz-4k8q2v7rm3t9',
  chips: ['Chip'],
  relations: [
    { label: 'Relation 1', value: { type: 'ref', id: 'abc-9d2w5n1hx6pe', version: 2 } },
    { label: 'Relation 2', value: { type: 'ref', name: 'Named item', id: 'abc-3s7j0f8kq2lu' } },
  ],
  links: [{ label: 'Example link', href: '#' }],
};

const fieldsTab: EntityTab = {
  id: 'tab1',
  label: 'Example Tab 1',
  content: [
    {
      kind: 'fields',
      title: 'Section title',
      items: [
        { label: 'Text', value: 'Some text' },
        { label: 'Number', value: 42 },
        { label: 'Empty', value: null },
        { label: 'Date and time', type: 'datetime', value: '2026-01-01T12:00:00Z' },
        { label: 'Duration', type: 'duration', value: 5400 },
        { label: 'Boolean', value: { type: 'bool', value: true } },
        { label: 'With tooltip', value: { type: 'text', value: 'Hover me', tooltip: 'Tooltip' } },
        { label: 'Link', value: { type: 'link', href: '#', text: 'Link text' } },
        {
          label: 'Copyable ID',
          value: { type: 'id', value: 'f0e1d2c3b4a5968778695a4b3c2d1e0f', display: 'f0e1d2c' },
        },
        { label: 'Reference', value: { type: 'ref', id: 'abc-9d2w5n1hx6pe' } },
        { label: 'Status', value: { type: 'status', label: 'Status', tone: 'success' } },
        { label: 'Code (full width)', type: 'code', value: 'line one\nline two', span: 3 },
      ],
    },
  ],
};

const columns: EntityTableColumn[] = [
  { key: 'a', label: 'Column A', type: 'int' },
  { key: 'b', label: 'Column B' },
  { key: 'c', label: 'Column C' },
  { key: 'd', label: 'Column D', type: 'duration' },
];

const tooltipValue = {
  type: 'text' as const,
  value: 'Value with tooltip',
  tooltip: ['Tooltip line 1', 'Tooltip line 2'],
};

const tableTab: EntityTab = {
  id: 'tab2',
  label: 'Example Tab 2',
  content: {
    kind: 'table',
    title: 'Table title',
    columns,
    rows: [
      {
        defaultExpanded: true,
        cells: { a: 1, b: 'Parent row · 2 children', c: '', d: 600 },
        children: [
          { label: 'Child 1', cells: { b: 'Child value', c: 'Value' } },
          { label: 'Child 2', cells: { b: 'Child value', c: tooltipValue } },
        ],
      },
      {
        cells: { a: 2, b: 'Parent row · 1 child', c: '', d: 30000 },
        children: [{ label: 'Child 1', cells: { b: 'Child value', c: tooltipValue } }],
      },
      { cells: { a: 3, b: 'Row without children', c: 'Value', d: 90 } },
    ],
  },
};

const listTab: EntityTab = {
  id: 'tab3',
  label: 'Example Tab 3',
  content: {
    kind: 'table',
    variant: 'list',
    title: 'List title',
    orderToggle: true,
    columns: [
      { key: 'text', label: 'Text' },
      { key: 'at', label: 'Time', type: 'datetime' },
    ],
    rows: [
      { cells: { text: 'List item 1', at: '2026-01-01T12:00:00Z' } },
      { cells: { text: 'List item 2', at: '2026-01-01T12:00:05Z' } },
      { cells: { text: 'List item 3', at: '2026-01-01T12:00:10Z' } },
      { cells: { text: 'Error item', at: '2026-01-01T12:00:15Z' }, tone: 'error' },
      { cells: { text: 'Warning item', at: '2026-01-01T12:00:20Z' }, tone: 'warning' },
    ],
  },
};

const statusTab: EntityTab = {
  id: 'tab4',
  label: 'Example Tab 4',
  content: {
    kind: 'table',
    title: 'Table title',
    columns: [
      { key: 'name', label: 'Name', type: 'code' },
      { key: 'at', label: 'Time', type: 'datetime' },
      { key: 'took', label: 'Duration', type: 'duration' },
      { key: 'status', label: 'Status' },
    ],
    rows: [
      {
        cells: {
          name: 'item_one',
          at: '2026-01-01T12:00:00Z',
          took: 5.8,
          status: { type: 'status', label: 'Success', tone: 'success' },
        },
      },
      {
        cells: {
          name: 'item_two',
          at: '2026-01-01T12:00:06Z',
          took: null,
          status: { type: 'status', label: 'Info', tone: 'info' },
        },
      },
      {
        // A toned row with details: highlighted, and expands to full-width fields
        tone: 'error',
        cells: {
          name: 'item_three',
          at: '2026-01-01T12:00:10Z',
          took: 4.2,
          status: { type: 'status', label: 'Error', tone: 'error' },
        },
        details: [
          { label: 'Detail 1', value: 'Detail text', span: 3 },
          { label: 'Detail 2', type: 'code', value: 'line one\nline two', span: 3 },
        ],
      },
    ],
  },
};

const otherTab: EntityTab = {
  id: 'tab5',
  label: 'Example Tab 5',
  content: {
    kind: 'fields',
    items: [
      { label: 'Field 1', value: 'Value 1' },
      { label: 'Field 2', type: 'datetime', value: '2026-01-01T12:00:00Z' },
      { label: 'Field 3', value: 3 },
    ],
  },
};

const rawJson = { id: 'xyz-4k8q2v7rm3t9', example: true };

export default {
  title: 'Example/EntityDialog',
  component: EntityDialog,
  parameters: { layout: 'fullscreen' },
  args: { open: true, onClose: () => {}, header, rawJson },
  decorators: [
    (Story: React.ComponentType) => (
      <Box sx={{ minHeight: '100vh' }}>
        <Story />
      </Box>
    ),
  ],
};

/** Fields: a grid of labelled values of each type */
export const Fields = { args: { tabs: [fieldsTab, otherTab] } };

/** A table with expandable rows (child rows) and values with tooltip lines */
export const ExpandableTable = { args: { tabs: [tableTab, otherTab] } };

/** The list variant (with an order toggle and toned items), and a table with status values */
export const ListAndStatus = { args: { tabs: [listTab, statusTab, otherTab] } };

/** A notice and app-specific React content */
export const CustomTab = {
  args: {
    tabs: [
      fieldsTab,
      {
        id: 'custom',
        label: 'Example Tab 2',
        content: [
          { kind: 'notice', severity: 'warning', text: 'Notices can sit above other content.' },
          {
            kind: 'custom',
            node: (
              <Box sx={{ border: '1px dashed', borderColor: 'divider', borderRadius: 2, p: 3 }}>
                Any app-specific React content goes here.
              </Box>
            ),
          },
        ],
      },
    ],
    initialTab: 'custom',
  },
};
