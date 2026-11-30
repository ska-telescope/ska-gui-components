import React from 'react';
import { describe, expect, test } from 'vitest';
import { render } from '@testing-library/react';
import Header from '././Header';
import { Help } from '../HelpModal/HelpModal';

const help: Help = {
  content: {},
  component: {},
  showHelp: true,
};
describe('Header', () => {
  // const mockAction = vi.fn();
  test('renders correctly', () => {
    render(
      <Header
        storage={{
          help: help,
          helpToggle: () => {},
          telescope: {
            code: '',
            name: '',
            location: '',
            position: {
              lat: 0,
              lon: 0,
            },
            image: '',
          },
          themeMode: 'dark',
          toggleTheme: () => {},
        }}
      />,
    );
  });
});

describe('Header layout', () => {
  const storage = { themeMode: 'light', toggleTheme: () => {} };

  test('is fixed to the window by default', () => {
    const view = render(<Header storage={storage} title="Test" />);
    expect(view.getByTestId('header-testId')).toHaveClass('MuiAppBar-positionFixed');
  });

  test('can be sticky, so it stays in the page flow', () => {
    const view = render(<Header storage={storage} title="Test" position="sticky" />);
    expect(view.getByTestId('header-testId')).toHaveClass('MuiAppBar-positionSticky');
  });

  test('grows to fit its contents rather than having a fixed height', () => {
    const view = render(<Header storage={storage} title="Test" />);
    const style = getComputedStyle(view.getByTestId('header-testId'));
    expect(style.minHeight).toBe('64px');
    expect(style.height).not.toBe('64px');
  });

  test('applies extra styles passed in sx', () => {
    const view = render(<Header storage={storage} title="Test" sx={{ zIndex: 1234 }} />);
    expect(getComputedStyle(view.getByTestId('header-testId')).zIndex).toBe('1234');
  });

  test('shows the whole title as a tooltip, as it may be cut off', () => {
    const view = render(<Header storage={storage} title="A long application title" />);
    expect(view.getByTestId('headerTitleId')).toHaveAttribute('title', 'A long application title');
  });
});

describe('Header colour settings drawer', () => {
  test('sits below the header rather than a fixed offset', () => {
    render(
      <Header storage={{ themeMode: 'light', toggleTheme: () => {} }} title="Test" accessibility />,
    );
    const drawerPaper = document.querySelector('.MuiDrawer-paper') as HTMLElement;
    const style = getComputedStyle(drawerPaper);
    expect(style.top).toBe('64px');
    expect(style.bottom).toBe('0px');
    expect(style.height).not.toMatch(/calc/);
  });
});
