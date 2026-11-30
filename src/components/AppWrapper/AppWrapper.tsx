import React, { JSX } from 'react';
import { Box, Paper } from '@mui/material';
import { Spacer, SPACER_VERTICAL } from '../Spacer/Spacer';
import CopyrightModal from '../CopyrightModal/CopyrightModal';
import Footer from '../Footer/Footer';
import Header from '../Header/Header';
import { SKABrandColor } from '../../services/theme/createSKATheme';

/** @deprecated Use layout="flex", which needs no spacers. */
export const SPACER_HEADER = 70;
/** @deprecated Use layout="flex", which needs no spacers. */
export const SPACER_FOOTER = 0;

/** 'flex' (recommended) stacks a sticky header, the content and the footer in a column, with no spacers. */
export type AppWrapperLayout = 'fixed' | 'flex';

export type Children = JSX.Element | JSX.Element[] | null;

export type Help = {
  content: object;
  component: object;
  showHelp: boolean;
};

export type Telescope = {
  code: string;
  name: string;
  location: string;
  position: {
    lat: number;
    lon: number;
  };
  image: string;
};

export type Storage = {
  accessibility?: number;
  accessibilityUpdate?: (value: number) => void;
  help?: Help;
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

export type AppWrapperProperties = {
  accessibility?: boolean;
  accessibilityColor?: string[];
  application?: string;
  footerChildren?: Children;
  footerChildrenMiddle?: Children;
  headerChildren?: Children;
  iconDocsLabel?: string;
  iconDocsToolTip?: string;
  iconDocsURL: string;
  iconFeedbackLabel?: string;
  iconFeedbackToolTip?: string;
  iconFeedbackURL: string;
  iconSensCalcLabel?: string;
  iconSensCalcToolTip?: string;
  iconSensCalcURL?: string;
  iconSKAOToolTip?: string;
  iconThemeToolTip?: string;
  loginComponent?: JSX.Element | null;
  mainChildren?: Children;
  selectTelescope?: boolean;
  storageAccessibility?: number;
  storageAccessibilityUpdate?: (value: number) => void;
  storageColorLabel?: string;
  storageHelp?: Help;
  storageHelpLabel?: string;
  storageHelpToggle?: () => void;
  storageTelescope?: Telescope;
  storageThemeMode: string;
  storageToggleTheme: () => void;
  storageUpdateTelescope?: (telescope: Telescope) => void;
  storageButtonVariant?: SKABrandColor;
  storageSetButtonVariant: (value: SKABrandColor) => void;
  storageFlatten: boolean;
  storageSetFlatten: (value: boolean) => void;
  version?: string;
  versionTooltip?: string;
  layout?: AppWrapperLayout;
};

function TheHeader(properties: AppWrapperProperties): React.JSX.Element {
  return (
    <Header
      accessibility={properties.accessibility ? properties.accessibility : false}
      accessibilityColor={properties.accessibilityColor ? properties.accessibilityColor : []}
      docs={{
        label: properties.iconDocsLabel ? properties.iconDocsLabel : '',
        tooltip: properties.iconDocsToolTip
          ? properties.iconDocsToolTip
          : 'Click here for SKAO documentation',
        url: properties.iconDocsURL,
      }}
      feedback={{
        label: properties.iconFeedbackLabel ? properties.iconFeedbackLabel : '',
        tooltip: properties.iconFeedbackToolTip
          ? properties.iconFeedbackToolTip
          : 'Click here to provide SKAO with feedback',
        url: properties.iconFeedbackURL,
      }}
      sensCalc={{
        label: properties.iconSensCalcLabel ? properties.iconSensCalcLabel : '',
        tooltip: properties.iconSensCalcToolTip
          ? properties.iconSensCalcToolTip
          : 'Click here to open the SKA Sensitivity Calculator',
        url: properties.iconSensCalcURL ?? '',
      }}
      loginComponent={properties.loginComponent}
      selectTelescope={properties.selectTelescope}
      title={properties.application ? properties.application : 'SKA APPLICATION'}
      testId="skaHeader"
      position={properties.layout === 'flex' ? 'sticky' : 'fixed'}
      toolTip={{
        skao: properties.iconSKAOToolTip ? properties.iconSKAOToolTip : 'SKAO WebSite',
        mode: properties.iconThemeToolTip ? properties.iconThemeToolTip : 'Colour Mode Toggle',
      }}
      storage={{
        accessibility: properties.storageAccessibility,
        accessibilityUpdate: properties.storageAccessibilityUpdate,
        colorLabel: properties.storageColorLabel ? properties.storageColorLabel : '',
        help: properties.storageHelp,
        helpLabel: properties.storageHelpLabel ? properties.storageHelpLabel : '',
        helpToggle: properties.storageHelpToggle,
        telescope: properties.storageTelescope,
        themeMode: properties.storageThemeMode,
        toggleTheme: properties.storageToggleTheme,
        updateTelescope: properties.storageUpdateTelescope,
        buttonVariant: properties.storageButtonVariant,
        setButtonVariant: properties.storageSetButtonVariant,
        flatten: properties.storageFlatten,
        setFlatten: properties.storageSetFlatten,
      }}
      useBrowserStorage={false}
    >
      {properties.headerChildren}
    </Header>
  );
}

export function TheFooter(properties: AppWrapperProperties): React.JSX.Element {
  const [showCopyright, setShowCopyright] = React.useState(false);

  return (
    <>
      <CopyrightModal copyrightFunc={setShowCopyright} show={showCopyright} />
      <Footer
        copyrightFunc={setShowCopyright}
        testId="footerId"
        position={properties.layout === 'flex' ? 'static' : 'fixed'}
        version={properties.version}
        versionTooltip={properties.versionTooltip}
        children={properties.footerChildren}
        childrenMiddle={properties.footerChildrenMiddle}
      />
    </>
  );
}

export function AppWrapper(properties: AppWrapperProperties) {
  if (properties.layout === 'flex') {
    // minWidth: 0 lets wide tables scroll inside themselves instead of the page scrolling sideways
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100dvh',
          backgroundColor: 'secondary.contrastText',
        }}
      >
        {TheHeader(properties)}
        <Box component="main" sx={{ flex: 1, minWidth: 0 }}>
          {properties.mainChildren}
        </Box>
        {TheFooter(properties)}
      </Box>
    );
  }

  return (
    <Paper elevation={0} sx={{ height: '100%', backgroundColor: 'secondary.contrastText' }}>
      {TheHeader(properties)}
      <Paper
        elevation={0}
        sx={{
          backgroundColor: 'secondary.contrastText',
          minHeight: '100vh',
        }}
      >
        <div>
          <Spacer size={SPACER_HEADER} axis={SPACER_VERTICAL} />
          <main>{properties.mainChildren}</main>
          <Spacer size={SPACER_FOOTER} axis={SPACER_VERTICAL} />
        </div>
      </Paper>
      {TheFooter(properties)}
    </Paper>
  );
}

export default AppWrapper;
