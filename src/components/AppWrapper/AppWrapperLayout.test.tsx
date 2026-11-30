import React from 'react';
import { describe, expect, test } from 'vitest';
import { render } from '@testing-library/react';
import { AppWrapper, AppWrapperProperties } from './AppWrapper';

const requiredProps: AppWrapperProperties = {
  iconDocsURL: '',
  iconFeedbackURL: '',
  storageSetButtonVariant: () => {},
  storageFlatten: false,
  storageSetFlatten: () => {},
  storageThemeMode: 'light',
  storageToggleTheme: () => {},
  mainChildren: <p>Main content</p>,
};

describe('AppWrapper layout', () => {
  test('fixes the header and footer to the window by default', () => {
    const view = render(<AppWrapper {...requiredProps} />);
    expect(view.getByTestId('skaHeader')).toHaveClass('MuiAppBar-positionFixed');
    expect(view.getByTestId('footerId')).toHaveClass('MuiAppBar-positionFixed');
  });

  test('flex layout puts the header, content and footer in one column', () => {
    const view = render(<AppWrapper {...requiredProps} layout="flex" />);
    const header = view.getByTestId('skaHeader');
    const main = view.getByRole('main');
    const footer = view.getByTestId('footerId');

    expect(header).toHaveClass('MuiAppBar-positionSticky');
    expect(footer).toHaveClass('MuiAppBar-positionStatic');
    expect(main).toHaveTextContent('Main content');
    expect(getComputedStyle(main).flexGrow).toBe('1');
    expect(header.nextElementSibling).toBe(main);
    expect(main.nextElementSibling).toBe(footer);
  });
});
