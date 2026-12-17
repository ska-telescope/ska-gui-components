import React, { Fragment, useState } from 'react';
import {
  Alert,
  Box,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { EntityValueView } from './EntityValueView';
import { ChevronRightIcon } from './icons';
import type {
  EntityContent,
  EntityFieldsContent,
  EntityTableContent,
  EntityTableRow,
} from './types';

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
  const hasChildren = rows.some((row) => row.children?.length);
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
                const children = row.children ?? [];
                const open = !!expanded[key];
                return (
                  <Fragment key={key}>
                    <TableRow>
                      {columns.map((column, c) => (
                        <TableCell key={column.key}>
                          {c === 0 && hasChildren ? (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              {children.length > 0 ? (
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
                      children.map((child, j) => (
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

/** Compact list: the first column's value, with the second column's at the side. */
function EntityList({ content }: { content: EntityTableContent }) {
  const [main, side] = content.columns;
  if (content.rows.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {content.emptyText ?? 'Nothing to show'}
      </Typography>
    );
  }
  return (
    <Box
      component="ul"
      aria-label={content.title}
      sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 0.75 }}
    >
      {content.rows.map((row, i) => (
        <Box
          component="li"
          key={rowKey(row, i)}
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 2,
            px: 2,
            py: 1,
            border: 1,
            borderColor: 'divider',
            borderRadius: 2,
            fontSize: 14,
          }}
        >
          <span>{main && <EntityValueView value={row.cells[main.key]} type={main.type} />}</span>
          {side && (
            <Box component="span" sx={{ flexShrink: 0, fontSize: 13, color: 'text.secondary' }}>
              <EntityValueView value={row.cells[side.key]} type={side.type} />
            </Box>
          )}
        </Box>
      ))}
    </Box>
  );
}

function EntityFields({ content }: { content: EntityFieldsContent }) {
  return (
    <Section title={content.title}>
      <Box
        component="dl"
        sx={{
          m: 0,
          px: 1.5,
          pb: 0.5,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '16px 24px',
        }}
      >
        {content.items.map((item) => (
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
    </Section>
  );
}

function rowKey(row: EntityTableRow, index: number): string {
  return row.id ?? String(index);
}
