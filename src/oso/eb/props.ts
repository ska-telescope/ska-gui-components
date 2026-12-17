import type {
  EntityDialogProps,
  EntityField,
  EntityLink,
  EntityRelation,
  EntityTab,
  EntityTableContent,
  EntityTableRow,
  EntityValue,
} from '../../components/EntityDialog/types';
import { list, metadataTab, str, telescopeChips } from '../common';
import type { ExecutionMessages, OSOExecutionBlock, RequestResponse } from '../generated/pdm';

/** What the UI adds to the EB: things that need a lookup or depend on the app. */
export interface ExecutionBlockSummaryExtras {
  /** Shown after From SBD / From SBI, e.g. Project */
  relations?: EntityRelation[];
  /** E.g. "Open in PTT" */
  links?: EntityLink[];
  /** Extra tabs, shown after Messages, Commands and Metadata */
  tabs?: EntityTab[];
}

export type ExecutionBlockSummaryContentProps = Omit<EntityDialogProps, 'open' | 'onClose'>;

// Display names for CommandType; OTHER (and anything unknown) shows the Tango command name
const COMMAND_LABEL: Record<string, string> = {
  ASSIGN_RESOURCES: 'Assign resources',
  RELEASE_RESOURCES: 'Release resources',
  CONFIGURE: 'Configure',
  SCAN: 'Scan',
  END: 'End',
  ABORT: 'Abort',
  OBSRESET: 'ObsReset',
  RESTART: 'Restart',
  TELESCOPE_ON: 'Telescope on',
  TELESCOPE_OFF: 'Telescope off',
};

/** Builds the EntityDialog props for an execution block. Never throws. */
export function executionBlockSummaryProps(
  eb: OSOExecutionBlock,
  extras: ExecutionBlockSummaryExtras = {},
): ExecutionBlockSummaryContentProps {
  const relations: EntityRelation[] = [];
  const sbdRef = str(eb?.sbd_ref);
  const sbiRef = str(eb?.sbi_ref);
  if (sbdRef) {
    const version = typeof eb.sbd_version === 'number' ? eb.sbd_version : undefined;
    relations.push({ label: 'From SBD', value: { type: 'ref', id: sbdRef, version } });
  }
  if (sbiRef) {
    relations.push({ label: 'From SBI', value: { type: 'ref', id: sbiRef } });
  }
  return {
    header: {
      kind: 'Execution block',
      id: str(eb?.eb_id),
      chips: telescopeChips(eb?.telescope),
      relations: [...relations, ...(extras.relations ?? [])],
      links: extras.links,
    },
    tabs: [
      { id: 'messages', label: 'Messages', content: safely(() => ebMessagesList(eb), 'messages') },
      { id: 'commands', label: 'Commands', content: safely(() => ebCommandsTable(eb), 'commands') },
      metadataTab(eb?.metadata, labelFields(eb)),
      ...(extras.tabs ?? []),
    ],
    rawJson: eb,
  };
}

/** The execution messages, oldest first, with ERROR messages highlighted. */
export function ebMessagesList(eb: OSOExecutionBlock): EntityTableContent {
  const messages = byTime(list<ExecutionMessages>(eb?.execution_messages), (m) => m?.timestamp);
  return {
    kind: 'table',
    variant: 'list',
    title: 'Messages',
    orderToggle: true,
    emptyText: 'No messages',
    columns: [
      { key: 'message', label: 'Message' },
      { key: 'at', label: 'Time', type: 'datetime' },
    ],
    rows: messages.map((m): EntityTableRow => ({
      cells: { message: str(m?.message) ?? null, at: str(m?.timestamp) ?? null },
      tone: m?.message_type === 'ERROR' ? 'error' : undefined,
    })),
  };
}

/** The Tango commands sent, in the order sent. Failed commands expand to the error. */
export function ebCommandsTable(eb: OSOExecutionBlock): EntityTableContent {
  const commands = byTime(list<RequestResponse>(eb?.request_responses), (r) => r?.request_sent_at);
  return {
    kind: 'table',
    title: 'Commands',
    emptyText: 'No commands sent',
    columns: [
      { key: 'command', label: 'Command' },
      { key: 'sent', label: 'Sent', type: 'datetime' },
      { key: 'took', label: 'Took', type: 'duration' },
      { key: 'response', label: 'Response' },
    ],
    rows: commands.map((r): EntityTableRow => {
      const failed = r?.status === 'ERROR';
      return {
        cells: {
          command: commandValue(r),
          sent: str(r?.request_sent_at) ?? null,
          took: secondsBetween(r?.request_sent_at, r?.response_received_at),
          response: responseValue(r),
        },
        tone: failed ? 'error' : undefined,
        details: failed ? errorFields(r) : undefined,
      };
    }),
  };
}

/** "Configure", with the full request ("<device>/<Command>") in a tooltip */
function commandValue(r: RequestResponse | null): EntityValue {
  const request = str(r?.request);
  const tangoCommand = request?.split('/').pop();
  const label = COMMAND_LABEL[String(r?.command)] ?? tangoCommand ?? str(r?.command) ?? null;
  return request ? { type: 'text', value: label, tooltip: request } : label;
}

function responseValue(r: RequestResponse | null): EntityValue {
  switch (r?.status) {
    case 'OK':
      return { type: 'status', label: 'OK', tone: 'success' };
    case 'ERROR':
      return { type: 'status', label: 'Error', tone: 'error' };
    default:
      // No status: nothing came back (e.g. the script stopped waiting)
      return r?.response_received_at
        ? { type: 'status', label: String(r.status ?? 'Unknown') }
        : { type: 'status', label: 'No response' };
  }
}

/** Shown when a failed command is expanded */
function errorFields(r: RequestResponse): EntityField[] {
  const error = r.error ?? {};
  const transition = error.transition ?? {};
  const fields: EntityField[] = [{ label: 'Error', value: str(error.detail) ?? null, span: 3 }];
  if (transition.attribute || transition.expected_state || transition.final_state) {
    fields.push({
      label: 'State',
      value: `${transition.attribute ?? 'State'}: expected ${transition.expected_state ?? '—'}, got ${transition.final_state ?? '—'}`,
      span: 3,
    });
  }
  if (str(transition.lrc_result)) {
    fields.push({ label: 'Command result', type: 'code', value: transition.lrc_result, span: 3 });
  }
  if (str(error.stacktrace)) {
    fields.push({ label: 'Stack trace', type: 'code', value: error.stacktrace, span: 3 });
  }
  return fields;
}

function labelFields(eb: OSOExecutionBlock): EntityField[] {
  const labels = eb?.labels && typeof eb.labels === 'object' ? Object.entries(eb.labels) : [];
  return labels.length
    ? [{ label: 'Labels', value: labels.map(([k, v]) => `${k}: ${String(v)}`).join(', '), span: 3 }]
    : [];
}

function secondsBetween(start: unknown, end: unknown): number | null {
  const s = typeof start === 'string' ? Date.parse(start) : NaN;
  const e = typeof end === 'string' ? Date.parse(end) : NaN;
  return Number.isFinite(s) && Number.isFinite(e) && e >= s ? (e - s) / 1000 : null;
}

/**
 * Sorted by time, keeping list order for equal or missing times. The list order
 * alone is only reliable with one writer per EB, so sort.
 */
function byTime<T>(items: T[], time: (item: T) => unknown): T[] {
  const ms = (item: T) => {
    const t = time(item);
    const parsed = typeof t === 'string' ? Date.parse(t) : NaN;
    return Number.isFinite(parsed) ? parsed : Infinity;
  };
  return items
    .map((item, index) => ({ item, index, t: ms(item) }))
    .sort((a, b) => a.t - b.t || a.index - b.index)
    .map(({ item }) => item);
}

/** One bad tab shouldn't break the dialog: show a notice instead */
function safely(build: () => EntityTableContent, what: string): EntityTab['content'] {
  try {
    return build();
  } catch (err) {
    return {
      kind: 'notice',
      severity: 'warning',
      text: `The ${what} could not be shown; see the JSON tab. ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
