import React, { Fragment, useState } from 'react';
import {
  Alert,
  alpha,
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  type Theme,
} from '@mui/material';
import { EntityValueView } from './EntityValueView';
import { ChevronRightIcon } from './icons';
import type {
  EntityContent,
  EntityField,
  EntityFieldsContent,
  EntityTableContent,
  EntityTableRow,
} from './types';

const TONE_LABEL = { error: 'Error', warning: 'Warning' } as const;

/** Renders one content block of a tab. */
export function EntityContentView({ content }: { content: EntityContent }) {
  switch (content.kind) {
    case 'table':
      return content.variant === 'list' ? (
        <EntityList content={content} />
      ) : (
        <EntityTable content={content} />
      );
    case 'fields':
      return <EntityFields content={content} />;
    case 'notice':
      return <Alert severity={content.severity ?? 'info'}>{content.text}</Alert>;
    case 'custom':
      return <>{content.node}</>;
    default:
      return null;
  }
}

function Section({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <Paper
      component="section"
      variant="outlined"
      sx={{ borderRadius: 3, px: 1.5, pt: 2, pb: 1.5, bgcolor: 'action.hover' }}
    >
      {title && (
        <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 600, px: 0.5, pb: 1.5 }}>
          {title}
        </Typography>
      )}
      {children}
    </Paper>
  );
}

export function EntityTable({ content }: { content: EntityTableContent }) {
  const { columns, rows, title, emptyText = 'Nothing to show' } = content;
  const expandable = (row: EntityTableRow) => !!(row.children?.length || row.details?.length);
  const anyExpandable = rows.some(expandable);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(rows.map((row, i) => [rowKey(row, i), !!row.defaultExpanded])),
  );

  return (
    <Section title={title}>
      {rows.length === 0 ? (
        <Typography variant="body2" sx={{ color: 'text.secondary', px: 0.5, pb: 0.5 }}>
          {emptyText}
        </Typography>
      ) : (
        <TableContainer
          component={Paper}
          variant="outlined"
          sx={{ borderRadius: 2, bgcolor: 'background.paper' }}
        >
          <Table size="small" aria-label={title}>
            <TableHead>
              <TableRow>
                {columns.map((column) => (
                  <TableCell key={column.key} sx={{ fontWeight: 600 }}>
                    {column.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row, i) => {
                const key = rowKey(row, i);
                const open = !!expanded[key];
                return (
                  <Fragment key={key}>
                    <TableRow sx={toneRowSx(row.tone)}>
                      {columns.map((column, c) => (
                        <TableCell key={column.key}>
                          {c === 0 && anyExpandable ? (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              {expandable(row) ? (
                                <IconButton
                                  size="small"
                                  aria-expanded={open}
                                  aria-label={open ? 'Collapse row' : 'Expand row'}
                                  onClick={() => setExpanded({ ...expanded, [key]: !open })}
                                  sx={{ p: 0.25 }}
                                >
                                  <ChevronRightIcon
                                    sx={{
                                      fontSize: 18,
                                      transition: 'transform 120ms',
                                      transform: open ? 'rotate(90deg)' : 'none',
                                    }}
                                  />
                                </IconButton>
                              ) : (
                                // Keeps first-column values aligned with expandable rows
                                <Box sx={{ width: 26, flexShrink: 0 }} />
                              )}
                              <EntityValueView value={row.cells[column.key]} type={column.type} />
                            </Box>
                          ) : (
                            <EntityValueView value={row.cells[column.key]} type={column.type} />
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                    {open &&
                      (row.children ?? []).map((child, j) => (
                        <TableRow key={rowKey(child, j)} sx={{ bgcolor: 'action.hover' }}>
                          {columns.map((column, c) => (
                            <TableCell key={column.key} sx={c === 0 ? { pl: 6 } : undefined}>
                              {c === 0 ? (
                                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                  {child.label ?? ''}
                                </Typography>
                              ) : column.key in child.cells ? (
                                <EntityValueView
                                  value={child.cells[column.key]}
                                  type={column.type}
                                />
                              ) : null}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    {open && row.details?.length ? (
                      <TableRow sx={{ bgcolor: 'action.hover' }}>
                        <TableCell colSpan={columns.length} sx={{ pl: 6, py: 1.5 }}>
                          <FieldGrid items={row.details} />
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Section>
  );
}

function toneRowSx(tone: EntityTableRow['tone']) {
  return tone ? { bgcolor: (theme: Theme) => alpha(theme.palette[tone].main, 0.06) } : undefined;
}

/** Compact list: the first column's value, with the second column's at the side. */
function EntityList({ content }: { content: EntityTableContent }) {
  const [main, side] = content.columns;
  const [newestFirst, setNewestFirst] = useState(false);
  if (content.rows.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {content.emptyText ?? 'Nothing to show'}
      </Typography>
    );
  }
  const rows = content.rows.map((row, i) => ({ row, key: rowKey(row, i) }));
  if (newestFirst) {
    rows.reverse();
  }
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {content.orderToggle && (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            size="small"
            color="secondary"
            onClick={() => setNewestFirst(!newestFirst)}
            aria-label={
              newestFirst
                ? 'Newest first. Switch to oldest first'
                : 'Oldest first. Switch to newest first'
            }
            endIcon={
              <ChevronRightIcon
                sx={{ transform: newestFirst ? 'rotate(-90deg)' : 'rotate(90deg)' }}
              />
            }
          >
            {newestFirst ? 'Newest first' : 'Oldest first'}
          </Button>
        </Box>
      )}
      <Box
        component="ul"
        aria-label={content.title}
        sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 0.75 }}
      >
        {rows.map(({ row, key }) => (
          <Box
            component="li"
            key={key}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2,
              px: 2,
              py: 1,
              border: 1,
              borderColor: row.tone ? `${row.tone}.main` : 'divider',
              borderRadius: 2,
              fontSize: 14,
              ...(row.tone && { color: `${row.tone}.main` }),
            }}
          >
            <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
              {row.tone && <Chip size="small" color={row.tone} label={TONE_LABEL[row.tone]} />}
              {main && <EntityValueView value={row.cells[main.key]} type={main.type} />}
            </Box>
            {side && (
              <Box component="span" sx={{ flexShrink: 0, fontSize: 13, color: 'text.secondary' }}>
                <EntityValueView value={row.cells[side.key]} type={side.type} />
              </Box>
            )}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

function EntityFields({ content }: { content: EntityFieldsContent }) {
  return (
    <Section title={content.title}>
      <Box sx={{ px: 1.5, pb: 0.5 }}>
        <FieldGrid items={content.items} />
      </Box>
    </Section>
  );
}

/** Labelled values in a 3-column grid */
function FieldGrid({ items }: { items: EntityField[] }) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        gap: '16px 24px',
      }}
    >
      {items.map((item) => (
        <Box key={item.label} sx={{ gridColumn: `span ${item.span ?? 1}` }}>
          <Typography
            component="dt"
            variant="caption"
            sx={{ fontWeight: 500, color: 'text.secondary' }}
          >
            {item.label}
          </Typography>
          <Typography
            component="dd"
            variant="body2"
            sx={{ m: 0, mt: 0.5, overflowWrap: 'anywhere' }}
          >
            <EntityValueView value={item.value} type={item.type} />
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

function rowKey(row: EntityTableRow, index: number): string {
  return row.id ?? String(index);
}
