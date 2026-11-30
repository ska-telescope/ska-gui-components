import React from 'react';
import { describe, expect, test } from 'vitest';
import { render } from '@testing-library/react';
import Footer from '././Footer';

describe('Footer', () => {
  // const mockAction = vi.fn();
  test('renders correctly', () => {
    render(<Footer />);
  });
});

describe('Footer layout', () => {
  test('is fixed to the bottom of the window by default', () => {
    const view = render(<Footer />);
    const footer = view.getByTestId('footer-testId');
    expect(footer).toHaveClass('MuiAppBar-positionFixed');
    expect(getComputedStyle(footer).bottom).toBe('0px');
  });

  test('can be static, so it follows the page content', () => {
    const view = render(<Footer position="static" />);
    const footer = view.getByTestId('footer-testId');
    expect(footer).toHaveClass('MuiAppBar-positionStatic');
    expect(getComputedStyle(footer).bottom).not.toBe('0px');
  });

  test('applies extra styles passed in sx', () => {
    const view = render(<Footer sx={{ zIndex: 1234 }} />);
    expect(getComputedStyle(view.getByTestId('footer-testId')).zIndex).toBe('1234');
  });
});
