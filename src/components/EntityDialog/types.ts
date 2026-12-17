import type { ReactNode } from 'react';

/*
 * Props for EntityDialog: a generic dialog showing one entity (an SBD, SBI, EB, ...)
 * as a header, tabs of content blocks and an optional JSON tab. It knows nothing
 * about any data model: callers map their entity to these props.
 */

/** How a primitive value is shown. `text` is the default. */
export type ValueType = 'text' | 'int' | 'code' | 'datetime' | 'duration';

export type StatusTone = 'success' | 'info' | 'warning' | 'error' | 'default';

export type EntityValueObject =
  | {
      type: ValueType;
      /** datetime: ISO 8601 string. duration: seconds. */
      value: string | number | null | undefined;
      /** Shown on hover, one line per entry, with a dotted underline on the value */
      tooltip?: string | string[];
    }
  | {
      type: 'id';
      value: string;
      /** Shorter text to show; the full value is copied */ display?: string;
    }
  | { type: 'bool'; value: boolean }
  | { type: 'status'; label: string; tone?: StatusTone }
  | { type: 'link'; href: string; text?: string }
  | { type: 'ref'; id: string; name?: string; version?: string | number };

/** A value to show. null / undefined are shown as "—"; '' as an empty cell. */
export type EntityValue = string | number | boolean | null | undefined | EntityValueObject;

export interface EntityTableColumn {
  key: string;
  label: string;
  /** How primitive cell values in this column are shown */
  type?: ValueType;
}

export interface EntityTableRow {
  /** Stable React key; defaults to the row index */
  id?: string;
  /** Shown in the first column of a child row, e.g. "Beam 1" */
  label?: string;
  cells: Record<string, EntityValue>;
  /** Rows shown under this one when it is expanded */
  children?: EntityTableRow[];
  /** Labelled values shown full width under this row when it is expanded, e.g. error details */
  details?: EntityField[];
  /** Highlights the row, e.g. an error message; also labelled, so it isn't shown by colour alone */
  tone?: 'error' | 'warning';
  /** Start expanded */
  defaultExpanded?: boolean;
}

export interface EntityTableContent {
  kind: 'table';
  title?: string;
  columns: EntityTableColumn[];
  rows: EntityTableRow[];
  /** 'list': compact rows of the first column's value, with the second column's at the side */
  variant?: 'table' | 'list';
  /** Shown instead of an empty table */
  emptyText?: string;
  /** List variant: a toggle between oldest and newest first. Give the rows oldest first. */
  orderToggle?: boolean;
}

export interface EntityField {
  label: string;
  value: EntityValue;
  type?: ValueType;
  /** Columns of the 3-column grid to span */
  span?: 1 | 2 | 3;
}

export interface EntityFieldsContent {
  kind: 'fields';
  title?: string;
  items: EntityField[];
}

export interface EntityNoticeContent {
  kind: 'notice';
  severity?: 'info' | 'warning' | 'error';
  text: ReactNode;
}

export interface EntityCustomContent {
  kind: 'custom';
  node: ReactNode;
}

export type EntityContent =
  EntityTableContent | EntityFieldsContent | EntityNoticeContent | EntityCustomContent;

export interface EntityTab {
  id: string;
  label: string;
  /** One block, or several shown one under the other */
  content: EntityContent | EntityContent[];
}

export interface EntityRelation {
  label: string;
  value: EntityValue;
}

export interface EntityLink {
  label: string;
  href: string;
}

export interface EntityHeader {
  /** What the entity is, e.g. "Scheduling block definition" */
  kind: string;
  title?: string;
  /** The entity ID, with a copy button. Shown as the title when there's no title. */
  id?: string;
  /** Short labels, e.g. the telescope */
  chips?: string[];
  /** E.g. Project, From SBD */
  relations?: EntityRelation[];
  /** Links shown at the end of the tab bar, e.g. "Open in ODT" (open in a new tab) */
  links?: EntityLink[];
  status?: { label: string; tone?: StatusTone };
}

export interface EntityDialogProps {
  open: boolean;
  onClose: () => void;
  header: EntityHeader;
  tabs: EntityTab[];
  /** The raw entity; adds a JSON tab after the others */
  rawJson?: unknown;
  /** Tab to show first; defaults to the first tab */
  initialTab?: string;
  testId?: string;
}
