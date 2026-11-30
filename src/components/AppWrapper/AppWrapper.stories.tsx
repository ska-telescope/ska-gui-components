import { AppWrapper } from '../AppWrapper/AppWrapper';

export default {
  title: 'Example/AppWrapper',
  component: AppWrapper,
  parameters: {
    layout: 'centered',
  },
};

export const Default = {
  args: {
    accessibility: true,
    mainChildren: 'MAIN CHILD',
    footerChildren: 'FOOTER CHILD',
    application: 'Application',
    headerChildren: 'HEADER CHILD',
    loginComponent: 'LOGIN COMPONENT',
    docsIconToolTip: 'DOCS ICON TOOLTIP',
    docsURL: 'DOCS URL',
    skaoLogoToolTip: 'SKAO LOGO TOOLTIP',
    themeModeToolTip: 'THEME MODE TOOLTIP',
    selectTelescope: true,

    storageColorLabel: 'Color',
    storageHelpLabel: 'Help',
    storageThemeMode: 'light',
    storageToggleTheme: null,
    storageFlatten: false,
    version: '1.2.3',
    versionTooltip: '6.6.6',
  },
};

export const Dark = {
  args: {
    mainChildren: 'MAIN CHILD',
    footerChildren: 'FOOTER CHILD',
    application: 'Application',
    headerChildren: 'HEADER CHILD',
    loginComponent: 'LOGIN COMPONENT',
    docsIconToolTip: 'DOCS ICON TOOLTIP',
    docsURL: 'DOCS URL',
    skaoLogoToolTip: 'SKAO LOGO TOOLTIP',
    themeModeToolTip: 'THEME MODE TOOLTIP',
    selectTelescope: true,
    storageColorLabel: 'Color',
    storageThemeMode: 'dark',
    storageToggleTheme: null,
    storageFlatten: false,
    version: '1.2.3',
    versionTooltip: '6.6.6',
  },
};

export const light = {
  args: {
    mainChildren: 'MAIN CHILD',
    footerChildren: 'FOOTER CHILD',
    application: 'Application',
    headerChildren: 'HEADER CHILD',
    loginComponent: 'LOGIN COMPONENT',
    docsIconLabel: 'Docs',
    docsIconToolTip: 'DOCS ICON TOOLTIP',
    docsURL: 'DOCS URL',
    skaoLogoToolTip: 'SKAO LOGO TOOLTIP',
    themeModeToolTip: 'THEME MODE TOOLTIP',
    selectTelescope: true,
    storageColorLabel: 'Color',
    storageThemeMode: 'light',
    storageToggleTheme: null,
    storageFlatten: false,
    version: '1.2.3',
    versionTooltip: '6.6.6',
  },
};

export const FlexLayout = {
  parameters: { layout: 'fullscreen' },
  args: {
    ...Default.args,
    layout: 'flex',
    application: 'A long application name to check the header at narrow widths',
    mainChildren: (
      <div style={{ padding: 16 }}>
        {Array.from({ length: 40 }, (_, i) => (
          <p key={i}>Line {i + 1}: the last line should sit above the footer</p>
        ))}
      </div>
    ),
  },
};
