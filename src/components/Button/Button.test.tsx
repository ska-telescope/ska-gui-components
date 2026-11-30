import React from 'react';
import { describe, expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import Button, { ButtonColorTypes, ButtonIcons } from '././Button';

describe('Button', () => {
  // const mockAction = vi.fn();
  test('renders correctly', () => {
    render(
      <Button
        ariaDescription="aria Description"
        color={ButtonColorTypes.Success}
        icon={ButtonIcons.Add}
        label="OurButton label"
        testId="ButtonTestId"
        toolTip="Tool tip"
      />,
    );
    expect(screen.getByTestId('ButtonTestId')).toHaveTextContent('OurButton label');
    screen.getByTestId('ButtonTestId').click();
    // expect(mockAction).toBeCalled();
  });
});

describe('Button sizing', () => {
  test('applies extra styles passed in sx', () => {
    render(<Button label="Save" testId="saveButton" sx={{ zIndex: 1234 }} />);
    expect(getComputedStyle(screen.getByTestId('saveButton')).zIndex).toBe('1234');
  });

  test('fullWidth stretches the button and its tooltip wrapper', () => {
    render(<Button label="Save" testId="saveButton" fullWidth />);
    const button = screen.getByTestId('saveButton');
    expect(button).toHaveClass('MuiButton-fullWidth');
    expect(button.parentElement).toHaveStyle({ display: 'block', width: '100%' });
  });

  test('is not full width by default', () => {
    render(<Button label="Save" testId="saveButton" />);
    expect(screen.getByTestId('saveButton')).not.toHaveClass('MuiButton-fullWidth');
  });
});
