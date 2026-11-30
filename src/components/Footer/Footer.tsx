/* eslint-disable @typescript-eslint/no-unused-expressions */
/* eslint-disable @typescript-eslint/no-unsafe-function-type */
import React from 'react';
import {
  AppBar,
  Grid,
  Paper,
  PopperPlacementType,
  Stack,
  SxProps,
  Theme,
  Typography,
  useTheme,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import CopyrightIcon from '../Icons/circle/CopyrightIcon';
import Button, { ButtonColorTypes, ButtonVariantTypes } from '../Button/Button';
import { GUI_COMPONENTS_VERSION } from '../version';
import { Tooltip } from '@mui/material';
import Children from '../../utils/types/types';

export interface FooterProps {
  ariaDescription?: string;
  ariaTitle?: string;

  childrenMiddle?: Children;
  children?: Children;
  copyrightFunc?: Function;
  toolTipPlacement?: string;
  testId?: string;
  version?: string;
  versionTooltip?: string;
  position?: FooterPosition;
  /** Extra styles for the footer bar, merged over the defaults. */
  sx?: SxProps<Theme>;
}

/** 'static' (recommended) puts the footer in the page flow, so it never covers content. */
export type FooterPosition = 'fixed' | 'static';

const Item = styled(Paper)(({ theme }) => ({
  backgroundColor: 'transparent',
  ...theme.typography.body2,
  padding: theme.spacing(1),
  textAlign: 'center',
  color: theme.palette.text.secondary,
}));

export function Footer({
  ariaDescription = 'Sticky Panel at the bottom of the page',
  ariaTitle = 'SKAOFooter',
  childrenMiddle,
  children,
  copyrightFunc,
  testId = 'footer-testId',
  toolTipPlacement = 'top',
  version = GUI_COMPONENTS_VERSION,
  versionTooltip,
  position = 'fixed',
  sx,
}: FooterProps) {
  const fullYear = new Date().getFullYear();

  function openCopyright() {
    copyrightFunc ? copyrightFunc(true) : null;
  }

  return (
    <AppBar
      aria-label={ariaTitle}
      aria-describedby={ariaDescription}
      aria-hidden={false}
      data-testid={testId}
      color="primary"
      position={position}
      enableColorOnDark
      elevation={0}
      sx={[
        { borderTop: '1px solid darkgrey' },
        position === 'fixed' && { bottom: 0, top: 'auto' },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Grid pr={1} container direction="row" justifyContent="space-between" alignItems="center">
        <Item sx={{ backgroundColor: 'transparent', boxShadow: 0 }}>
          <Stack direction="row" alignItems="center" gap={1}>
            <Button
              ariaDescription="copyright link"
              color={ButtonColorTypes.Inherit}
              onClick={() => openCopyright()}
              icon={<CopyrightIcon colorFG={useTheme().palette.secondary.contrastText} />}
              label={'SKAO ' + fullYear}
              testId="copyrightLinkTestId"
              variant={ButtonVariantTypes.Text}
            />
            <Typography>|</Typography>
            <Tooltip placement={toolTipPlacement as PopperPlacementType} title={versionTooltip}>
              <Typography>{version}</Typography>
            </Tooltip>
          </Stack>
        </Item>

        {childrenMiddle && (
          <Item sx={{ backgroundColor: 'transparent', boxShadow: 0 }}>
            {/* Wrap to avoid list children → key warnings */}
            <div>{childrenMiddle}</div>
          </Item>
        )}

        {children && (
          <Item sx={{ backgroundColor: 'transparent', boxShadow: 0 }}>
            {/* Wrap to avoid list children → key warnings */}
            <div>{children}</div>
          </Item>
        )}
      </Grid>
    </AppBar>
  );
}

export default Footer;
