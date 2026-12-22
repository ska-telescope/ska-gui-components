import type {
  EntityContent,
  EntityDialogProps,
  EntityField,
  EntityLink,
  EntityRelation,
  EntityTab,
  EntityValue,
} from '../../components/EntityDialog/types';
import { list, metadataTab, str, telescopeChips } from '../common';
import type { ActivityCall, FunctionArgs, SBInstance } from '../generated/pdm';

/** What the UI adds to the SBI: things that need a lookup or depend on the app. */
export interface SBInstanceSummaryExtras {
  /** Shown after From SBD, e.g. the SBD's name or the Project */
  relations?: EntityRelation[];
  /** E.g. "Open in PTT" */
  links?: EntityLink[];
  /** Extra tabs, shown after Summary and Metadata */
  tabs?: EntityTab[];
}

export type SBInstanceSummaryContentProps = Omit<EntityDialogProps, 'open' | 'onClose'>;

const SHORT_COMMIT = 7;

/** Builds the EntityDialog props for an SB instance. Never throws. */
export function sbInstanceSummaryProps(
  sbi: SBInstance,
  extras: SBInstanceSummaryExtras = {},
): SBInstanceSummaryContentProps {
  const relations: EntityRelation[] = [];
  // No eb_ref: it is never populated and is being removed from the PDM. The EB links to
  // its SBI (sbi_ref) instead.
  const sbdRef = str(sbi?.sbd_ref);
  if (sbdRef) {
    const version = typeof sbi.sbd_version === 'number' ? sbi.sbd_version : undefined;
    relations.push({ label: 'From SBD', value: { type: 'ref', id: sbdRef, version } });
  }
  return {
    header: {
      kind: 'Scheduling block instance',
      id: str(sbi?.sbi_id),
      chips: telescopeChips(sbi?.telescope),
      relations: [...relations, ...(extras.relations ?? [])],
      links: extras.links,
    },
    tabs: [
      { id: 'summary', label: 'Summary', content: sbiSummary(sbi) },
      metadataTab(sbi?.metadata),
      ...(extras.tabs ?? []),
    ],
    rawJson: sbi,
  };
}

/** One "Execution" block per activity run (usually one) */
export function sbiSummary(sbi: SBInstance): EntityContent[] {
  try {
    const activities = list<ActivityCall>(sbi?.activities);
    if (activities.length === 0) {
      return [
        {
          kind: 'notice',
          severity: 'info',
          text: 'No activities have been run for this SB instance.',
        },
      ];
    }
    const subarray = typeof sbi.subarray_id === 'number' ? String(sbi.subarray_id) : null;
    return activities.map((activity) => ({
      kind: 'fields',
      title:
        activities.length > 1 && str(activity?.activity_ref)
          ? `Execution: ${activity.activity_ref}`
          : 'Execution',
      items: executionFields(activity, subarray),
    }));
  } catch (err) {
    return [
      {
        kind: 'notice',
        severity: 'warning',
        text: `The summary could not be shown; see the JSON tab. ${err instanceof Error ? err.message : String(err)}`,
      },
    ];
  }
}

function executionFields(activity: ActivityCall, subarray: string | null): EntityField[] {
  const env = activity?.execution_env ?? undefined;
  const commit = str(env?.commit);
  return [
    { label: 'Executed', type: 'datetime', value: str(activity?.executed_at) ?? null },
    { label: 'Subarray', value: subarray },
    { label: 'Activity', value: str(activity?.activity_ref) ?? null },
    { label: 'OET version', value: str(env?.oet_version) ?? null },
    { label: 'Repository', value: repositoryValue(env?.repo) },
    {
      label: 'Commit',
      value: commit ? { type: 'id', value: commit, display: commit.slice(0, SHORT_COMMIT) } : null,
    },
    {
      label: 'Environment',
      value:
        typeof env?.created_env === 'boolean'
          ? env.created_env
            ? 'Created for this run'
            : 'Existing environment'
          : null,
    },
    { label: 'Script', type: 'code', value: str(env?.path) ?? null, span: 3 },
    {
      label: 'Runtime arguments',
      type: 'code',
      value: formatCalls(list<FunctionArgs>(activity?.runtime_args)),
      span: 3,
    },
  ];
}

/** A web URL as a link named after the repository ("ska-oso-scripting"); anything else as text */
function repositoryValue(repo: unknown): EntityValue {
  const url = str(repo);
  if (!url) {
    return null;
  }
  if (!/^https?:\/\//.test(url)) {
    return url;
  }
  const name = url
    .replace(/\/+$/, '')
    .split('/')
    .pop()
    ?.replace(/\.git$/, '');
  return { type: 'link', href: url.replace(/\.git$/, ''), text: name || url };
}

/** One call per line, in Python syntax as the script receives them, e.g. main(dry_run=False) */
export function formatCalls(calls: FunctionArgs[]): string | null {
  const text = calls
    .filter((c) => str(c?.function_name))
    .map((c) => {
      const args = list(c.function_args?.args).map(pythonValue);
      const kwargs = c.function_args?.kwargs;
      const named =
        kwargs && typeof kwargs === 'object'
          ? Object.entries(kwargs).map(([k, v]) => `${k}=${pythonValue(v)}`)
          : [];
      return `${c.function_name}(${[...args, ...named].join(', ')})`;
    })
    .join('\n');
  return text || null;
}

function pythonValue(value: unknown): string {
  if (value === null || value === undefined) return 'None';
  if (value === true) return 'True';
  if (value === false) return 'False';
  if (typeof value === 'string') return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  if (Array.isArray(value)) return `[${value.map(pythonValue).join(', ')}]`;
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    return `{${entries.map(([k, v]) => `${pythonValue(k)}: ${pythonValue(v)}`).join(', ')}}`;
  }
  return String(value);
}
