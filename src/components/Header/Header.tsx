import {
  AppBar,
  Box,
  Drawer,
  Grid,
  Paper,
  SxProps,
  Theme,
  Typography,
  useTheme,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { Logo } from '../Logo/Logo';
import { Symbol } from '../Symbol/Symbol';
import { TELESCOPE_LOW, TELESCOPE_MID } from '../../utils/telescopes';
import { THEME_DARK, THEME_LIGHT } from '../../services/theme/themeModes';
import { JSX, ReactNode, useEffect, useRef, useState } from 'react';
import { SKABrandColor } from '../../services/theme/createSKATheme';
import Children from '../../utils/types/types';
import ColorSchemeContent from '../ColorSchemeContent/ColorSchemeContent';
import { Help } from '../HelpModal/HelpModal';
import { OurIconButton } from '../IconButton/IconButton';
import HelpIcon from '../Icons/circle/HelpIcon';
import DarkModeIcon from '../Icons/classic/DarkModeIcon';
import DocumentIcon from '../Icons/classic/DocumentIcon';
import FeedbackIcon from '../Icons/classic/FeedbackIcon';
import LightModeIcon from '../Icons/classic/LightModeIcon';
import CalculatorIcon from '../Icons/classic/CalculatorIcon';
import NotificationIcon from '../Icons/classic/NotificationIcon';
import PaletteIcon from '../Icons/classic/PaletteIcon';
import { Telescope, TelescopeSelector } from '../TelescopeSelector/TelescopeSelector';

const Item = styled(Paper)(({ theme }) => ({
  backgroundColor: '#fff',
  ...theme.typography.body2,
  padding: theme.spacing(1),
  textAlign: 'center',
  color: theme.palette.text.secondary,
  ...theme.applyStyles('dark', {
    backgroundColor: '#1A2027',
  }),
}));

export type Storage = {
  accessibility?: number;
  accessibilityUpdate?: (value: number) => void;
  colorLabel?: string;
  help?: Help;
  helpLabel?: string;
  helpToggle?: () => void;
  telescope?: Telescope;
  themeMode: string;
  toggleTheme: () => void;
  updateTelescope?: (telescope: Telescope) => void;
  buttonVariant?: SKABrandColor;
  setButtonVariant?: (value: SKABrandColor) => void;
  flatten?: boolean;
  setFlatten?: (value: boolean) => void;
};

const LOGO_HEIGHT = 30;
const SKAO_URL = 'https://www.skao.int/';
const APP_BAR_HEIGHT = 64;

/** 'sticky' (recommended) keeps the header in the page flow, so the app needs no spacer for it. */
export type HeaderPosition = 'fixed' | 'sticky';

function openLink(link: string) {
  window.open(link, '_blank');
}

export interface HeaderProps {
  ariaDescription?: string;
  ariaTitle?: string;
  docs?: { label: string; tooltip: string; url: string };
  feedback?: { label: string; tooltip: string; url: string };
  help?: { label: string; tooltip: string };
  loginComponent?: JSX.Element | null;
  notification?: { label: string; tooltip: string; onClick: () => void; count?: number };
  selectTelescope?: boolean;
  sensCalc?: { label: string; tooltip: string; url: string };
  showHelp?: boolean;
  storage: Storage;
  testId?: string;
  title?: string;
  toolTip?: { skao: string; mode: string };
  toolTipPlacement?: string;
  useBrowserStorage?: boolean;
  useSymbol?: boolean;
  children?: Children;
  accessibility?: boolean;
  accessibilityColor?: string[];
  position?: HeaderPosition;
  /** Extra styles for the header bar, merged over the defaults. */
  sx?: SxProps<Theme>;
}

export function Header({
  ariaDescription = 'Sticky Panel at the top of the page',
  ariaTitle = 'SKAOHeader',
  docs = { label: '', tooltip: '', url: '' },
  feedback = { label: '', tooltip: '', url: '' },
  loginComponent = null,
  notification,
  selectTelescope = true,
  sensCalc = { label: '', tooltip: '', url: '' },
  storage,
  showHelp = false,
  testId = 'header-testId',
  title = '',
  toolTip = { skao: 'SKAO', mode: '' },
  useBrowserStorage = false,
  useSymbol = false,
  children,
  accessibility = false,
  accessibilityColor = [],
  position = 'fixed',
  sx,
}: HeaderProps): JSX.Element {
  const theme = useTheme();
  const setThemeMode = () =>
    localStorage.setItem(
      'skao_theme_mode',
      getThemeMode() === THEME_DARK ? THEME_LIGHT : THEME_DARK,
    );
  const getThemeMode = () =>
    useBrowserStorage ? localStorage.getItem('skao_theme_mode') : storage.themeMode;
  const themeToggle = () => (useBrowserStorage ? setThemeMode() : storage.toggleTheme());

  const setHelpMode = () =>
    localStorage.setItem(
      'skao_show_help',
      localStorage.getItem('skao_show_help') === 'true' ? 'false' : 'true',
    );
  const helpToggle = () =>
    useBrowserStorage ? setHelpMode() : storage.helpToggle ? storage.helpToggle() : null;

  const getHelpBrowser = () => sessionStorage.getItem('skao_help_content');
  const getHelp = () => (showHelp ? (useBrowserStorage ? getHelpBrowser() : '') : '');

  const getFlatten = () => (storage?.flatten ? storage.flatten : false);

  const getTelescopeStorage = () => (storage?.telescope ? storage.telescope : TELESCOPE_LOW);
  const setTelescopeStorage = () => {
    const currentTelescope = getTelescopeStorage();
    if (storage.updateTelescope) {
      const newTelescope = currentTelescope === TELESCOPE_LOW ? TELESCOPE_MID : TELESCOPE_LOW;
      storage.updateTelescope(newTelescope);
    }
  };

  const isDarkTheme = getThemeMode() === THEME_DARK;
  const updateTel = () => {
    setTelescopeStorage();
  };

  // Drawer state for accessibility panel
  const [openDrawer, setOpenDrawer] = useState(false);
  const toggleDrawer = () => setOpenDrawer(!openDrawer);

  // The drawer sits just below the header, which can grow taller than APP_BAR_HEIGHT
  const appBarRef = useRef<HTMLElement>(null);
  const [appBarHeight, setAppBarHeight] = useState(APP_BAR_HEIGHT);
  useEffect(() => {
    const appBar = appBarRef.current;
    if (!accessibility || !appBar || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setAppBarHeight(appBar.offsetHeight));
    observer.observe(appBar);
    return () => observer.disconnect();
  }, [accessibility]);

  return (
    <>
      <AppBar
        ref={appBarRef}
        aria-label={ariaTitle}
        aria-describedby={ariaDescription}
        aria-hidden={false}
        data-testid={testId}
        color="primary"
        position={position}
        enableColorOnDark
        elevation={0}
        // minHeight, not height, so the bar grows rather than its contents spilling over the page
        sx={[
          {
            borderBottom: '1px solid darkgrey',
            minHeight: APP_BAR_HEIGHT,
            justifyContent: 'center',
          },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      >
        <Grid
          container
          alignItems="center"
          direction="row"
          justifyContent="space-between"
          wrap="nowrap"
        >
          <Item sx={{ backgroundColor: 'transparent', boxShadow: 0, minWidth: 0 }}>
            <Box display="flex" justifyContent="flex-start" alignItems="center" minWidth={0}>
              <OurIconButton
                ariaTitle="skaWebsite"
                onClick={() => openLink(SKAO_URL)}
                icon={
                  useSymbol ? (
                    <Symbol dark={isDarkTheme} flatten={getFlatten()} height={LOGO_HEIGHT} />
                  ) : (
                    <Logo dark={isDarkTheme} flatten={getFlatten()} height={LOGO_HEIGHT} />
                  )
                }
                testId={'skaWebsite'}
                toolTip={toolTip?.skao}
              ></OurIconButton>
              {title && (
                <Typography data-testid="headerTitleId" variant="h5" noWrap title={title}>
                  | {title.toUpperCase()}
                </Typography>
              )}
            </Box>
          </Item>
          {children && (
            <Item sx={{ backgroundColor: 'transparent', boxShadow: 0, flexShrink: 0 }}>
              {children}
            </Item>
          )}
          <Item sx={{ backgroundColor: 'transparent', boxShadow: 0, flexShrink: 0 }}>
            <Box mr={1} display="flex" justifyContent="flex-end" alignItems="center">
              <Box mr={1} display="flex" justifyContent="flex-end" alignItems="center">
                {loginComponent}
              </Box>

              {selectTelescope && getTelescopeStorage() && (
                <Box mr={1} display="flex" justifyContent="flex-end" alignItems="center">
                  <TelescopeSelector
                    telescope={getTelescopeStorage()}
                    updateTelescope={updateTel}
                  />
                </Box>
              )}
              {notification && (
                <OurIconButton
                  ariaTitle="notification icon"
                  onClick={notification.onClick}
                  count={notification?.count}
                  icon={<NotificationIcon colorFG={theme.palette.primary.contrastText} />}
                  label={notification?.label}
                  toolTip={notification?.tooltip}
                />
              )}
              {feedback?.url && (
                <OurIconButton
                  ariaTitle="feedback icon"
                  onClick={() => openLink(feedback.url)}
                  icon={<FeedbackIcon colorFG={theme.palette.primary.contrastText} />}
                  label={feedback?.label}
                  toolTip={feedback?.tooltip}
                />
              )}
              {sensCalc?.url && (
                <OurIconButton
                  ariaTitle="calculator icon"
                  onClick={() => openLink(sensCalc.url)}
                  icon={<CalculatorIcon colorFG={theme.palette.primary.contrastText} />}
                  label={sensCalc?.label}
                  toolTip={sensCalc?.tooltip}
                />
              )}
              {docs?.url && (
                <OurIconButton
                  ariaTitle="document icon"
                  onClick={() => openLink(docs.url)}
                  icon={<DocumentIcon colorFG={theme.palette.primary.contrastText} />}
                  label={docs?.label}
                  toolTip={docs?.tooltip}
                />
              )}
              {getHelp() && (
                <OurIconButton
                  ariaTitle="help icon"
                  onClick={() => helpToggle()}
                  icon={<HelpIcon colorFG={theme.palette.primary.contrastText} />}
                  label={storage.helpLabel}
                  toolTip={getHelp() as ReactNode}
                />
              )}
              {accessibility ? (
                <OurIconButton
                  ariaTitle="color settings"
                  onClick={toggleDrawer}
                  icon={<PaletteIcon colorFG={theme.palette.primary.contrastText} />}
                  label={storage.colorLabel}
                  toolTip={toolTip.mode}
                />
              ) : (
                <OurIconButton
                  ariaTitle="light/dark mode"
                  onClick={() => themeToggle()}
                  icon={
                    isDarkTheme ? (
                      <DarkModeIcon colorFG={theme.palette.primary.contrastText} />
                    ) : (
                      <LightModeIcon colorFG={theme.palette.primary.contrastText} />
                    )
                  }
                  label={storage.colorLabel}
                  toolTip={toolTip.mode}
                />
              )}
            </Box>
          </Item>
        </Grid>
      </AppBar>

      {accessibility && (
        <Drawer
          variant="persistent"
          anchor="right"
          open={openDrawer}
          onClose={toggleDrawer}
          PaperProps={{
            sx: {
              minWidth: 300,
              maxWidth: '100vw',
              top: appBarHeight,
              height: 'auto',
              bottom: 0,
            },
          }}
        >
          <ColorSchemeContent
            colors={accessibilityColor}
            storage={storage}
            toolTip={toolTip}
            useBrowserStorage={useBrowserStorage}
          />
        </Drawer>
      )}
    </>
  );
}

export default Header;
