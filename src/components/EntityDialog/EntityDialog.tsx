import React, { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  Link,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { EntityContentView } from './EntityContentView';
import { CopyButton, EntityValueView } from './EntityValueView';
import { OpenInNewIcon } from './icons';
import type { EntityDialogProps, EntityHeader, EntityTab } from './types';

const JSON_TAB_ID = '__json';

/**
 * A dialog showing one entity: a header (kind, title, ID, chips, relations),
 * tabs of content blocks (tables, fields, notices, custom content) and, when
 * `rawJson` is given, a JSON tab. Generic: callers map their entity to the props.
 */
export function EntityDialog({
  open,
  onClose,
  header,
  tabs,
  rawJson,
  initialTab,
  testId = 'entityDialog',
}: EntityDialogProps) {
  const allTabs = useMemo<EntityTab[]>(
    () =>
      rawJson === undefined ? tabs : [...tabs, { id: JSON_TAB_ID, label: 'JSON', content: [] }],
    [tabs, rawJson],
  );
  const [selected, setSelected] = useState(initialTab ?? allTabs[0]?.id);
  // Fall back to the first tab if the selected one goes away
  const current = allTabs.find((tab) => tab.id === selected) ?? allTabs[0];
  const titleId = `${testId}-title`;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      aria-labelledby={titleId}
      data-testid={testId}
      slotProps={{ paper: { sx: { height: 'min(820px, 90vh)', borderRadius: 3 } } }}
    >
      <DialogHeader header={header} titleId={titleId} />

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          borderBottom: 1,
          borderColor: 'divider',
          px: 1.5,
        }}
      >
        <Tabs
          value={current?.id ?? false}
          onChange={(_, id: string) => setSelected(id)}
          // The SKA theme's accent is secondary (primary is near white in light mode)
          textColor="secondary"
          indicatorColor="secondary"
          aria-label="Entity details"
          sx={{ flex: 1 }}
        >
          {allTabs.map((tab) => (
            <Tab key={tab.id} value={tab.id} label={tab.label} />
          ))}
        </Tabs>
        {header.links?.map((link) => (
          <Link
            color="secondary"
            key={link.href}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, ml: 2, fontWeight: 500 }}
          >
            {link.label}
            <OpenInNewIcon sx={{ fontSize: 16 }} />
          </Link>
        ))}
      </Box>

      <Box role="tabpanel" sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
        {current?.id === JSON_TAB_ID ? (
          <JsonView value={rawJson} />
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {current &&
              (Array.isArray(current.content) ? current.content : [current.content]).map(
                (content, i) => <EntityContentView key={i} content={content} />,
              )}
          </Box>
        )}
      </Box>

      <DialogActions sx={{ borderTop: 1, borderColor: 'divider', px: 3 }}>
        <Button variant="outlined" color="secondary" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function DialogHeader({ header, titleId }: { header: EntityHeader; titleId: string }) {
  const { kind, title, id, chips = [], relations = [], status } = header;
  return (
    <Box
      sx={{
        bgcolor: 'secondary.main',
        color: 'secondary.contrastText',
        px: 3,
        pt: 2.5,
        pb: 1.75,
        display: 'flex',
        alignItems: 'center',
        gap: 3,
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <Typography
          variant="overline"
          sx={{ lineHeight: 1.5, fontWeight: 600, letterSpacing: '0.06em', opacity: 0.85 }}
        >
          {kind}
        </Typography>
        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', minHeight: 40 }}
        >
          <Typography id={titleId} component="h2" variant="h5" sx={{ fontWeight: 600 }}>
            {title ?? id}
          </Typography>
          {id && (
            <Box
              component="span"
              sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25, opacity: 0.85 }}
            >
              {title && (
                <Box component="span" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {id}
                </Box>
              )}
              <CopyButton value={id} label="Copy ID" />
            </Box>
          )}
          {chips.map((chip) => (
            <Chip
              key={chip}
              label={chip}
              size="small"
              sx={{ bgcolor: 'rgba(255, 255, 255, 0.16)', color: 'inherit', fontWeight: 500 }}
            />
          ))}
        </Box>
        {relations.length > 0 && (
          <Box
            sx={{ display: 'flex', alignItems: 'center', gap: 2.5, flexWrap: 'wrap', fontSize: 14 }}
          >
            {relations.map((relation) => (
              <Box
                key={relation.label}
                component="span"
                sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}
              >
                <Box component="span" sx={{ opacity: 0.85 }}>
                  {relation.label}
                </Box>
                <EntityValueView value={relation.value} />
              </Box>
            ))}
          </Box>
        )}
      </Box>
      {status && (
        <Chip
          label={status.label}
          color={status.tone && status.tone !== 'default' ? status.tone : 'default'}
        />
      )}
    </Box>
  );
}

function JsonView({ value }: { value: unknown }) {
  const text = useMemo(() => JSON.stringify(value, null, 2) ?? String(value), [value]);
  return (
    <Box sx={{ position: 'relative' }}>
      <Box sx={{ position: 'absolute', top: 0, right: 0 }}>
        <CopyButton value={text} label="Copy JSON" />
      </Box>
      <Box
        component="pre"
        sx={{ m: 0, pr: 5, fontFamily: 'monospace', fontSize: 13, whiteSpace: 'pre-wrap' }}
      >
        {text}
      </Box>
    </Box>
  );
}

export default EntityDialog;
