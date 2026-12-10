import '@testing-library/jest-dom';
import React, { ChangeEvent } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { browserStepDirection, ControlledNumberField, stepOnGrid } from './controlledNumberField';

const Wrapper = ({
  defaultValues = {},
  children,
}: {
  defaultValues?: Record<string, unknown>;
  children: React.ReactNode;
}) => {
  const methods = useForm({ mode: 'onChange', defaultValues });
  return <FormProvider {...methods}>{children}</FormProvider>;
};

// Shows the form value and its type, so a test can check what the field stored
const StoredValue = ({ name }: { name: string }) => {
  const value = useWatch({ name });
  return <output data-testid="stored">{`${typeof value}:${String(value)}`}</output>;
};

const stored = () => screen.getByTestId('stored');

// Typing comes as an InputEvent with an inputType
const typeInto = (input: HTMLElement, value: string) =>
  fireEvent.input(input, { target: { value }, inputType: 'insertText' });

// A step by the browser's arrows comes as an input event without an inputType, with the value the
// browser stepped to
const browserStep = (input: HTMLElement, value: string) =>
  fireEvent.input(input, { target: { value } });

// A value set by a script or a test tool can also come without an inputType
const setByScript = browserStep;

describe('ControlledNumberField', () => {
  test('sets step, min and max attributes from props', () => {
    render(
      <Wrapper defaultValues={{ field: 10 }}>
        <ControlledNumberField name="field" stepSize={5} min={5} max={100} />
      </Wrapper>,
    );

    const input = screen.getByRole('spinbutton');
    expect(input).toHaveAttribute('step', '5');
    expect(input).toHaveAttribute('min', '5');
    expect(input).toHaveAttribute('max', '100');
  });

  test('step, min and max attributes are preserved when slotProps with endAdornment is also passed', () => {
    // Regression: passing slotProps.input.endAdornment used to overwrite the htmlInput
    // step/min/max attrs, causing arrows to use the browser default step of 1.
    render(
      <Wrapper defaultValues={{ field: 10 }}>
        <ControlledNumberField
          name="field"
          stepSize={5}
          min={5}
          max={100}
          slotProps={{
            input: {
              endAdornment: <span>MHz</span>,
            },
          }}
        />
      </Wrapper>,
    );

    const input = screen.getByRole('spinbutton');
    expect(input).toHaveAttribute('step', '5');
    expect(input).toHaveAttribute('min', '5');
    expect(input).toHaveAttribute('max', '100');
  });

  describe('stores a number', () => {
    test('from a number input', () => {
      render(
        <Wrapper defaultValues={{ field: 1 }}>
          <ControlledNumberField name="field" />
          <StoredValue name="field" />
        </Wrapper>,
      );

      typeInto(screen.getByRole('spinbutton'), '2.5');

      expect(stored()).toHaveTextContent('number:2.5');
    });

    test('or null when the input is cleared, shown empty', () => {
      render(
        <Wrapper defaultValues={{ field: 1 }}>
          <ControlledNumberField name="field" />
          <StoredValue name="field" />
        </Wrapper>,
      );
      const input = screen.getByRole('spinbutton');

      typeInto(input, '');

      expect(stored()).toHaveTextContent('object:null');
      expect(input).toHaveValue(null);
    });

    test('or null when a decimal input is left empty', () => {
      render(
        <Wrapper defaultValues={{ field: 1 }}>
          <ControlledNumberField name="field" decimalPlaces={2} />
          <StoredValue name="field" />
        </Wrapper>,
      );
      const input = screen.getByRole('spinbutton');

      typeInto(input, '');
      fireEvent.blur(input);

      expect(stored()).toHaveTextContent('object:null');
      expect(input).toHaveValue(null);
    });
  });

  describe('with decimal places, stepped by the browser', () => {
    const step = 0.84934656;
    const renderStepped = (
      defaultValue: number | null,
      onChange?: (event: ChangeEvent) => void,
      validate?: () => boolean,
    ) =>
      render(
        <Wrapper defaultValues={{ field: defaultValue }}>
          <ControlledNumberField
            name="field"
            decimalPlaces={3}
            stepSize={step}
            min={step}
            max={12 * step}
            showArrows
            onChange={onChange}
            rules={{ validate }}
          />
          <StoredValue name="field" />
        </Wrapper>,
      );
    const input = () => screen.getByRole('spinbutton');

    test('is a native number input showing the value rounded', () => {
      renderStepped(2 * step);

      expect(input()).toHaveAttribute('type', 'number');
      expect(input()).toHaveAttribute('step', String(step));
      expect(input()).toHaveValue(1.699);
    });

    // From the shown 1.699 the browser's arrow down gives the stored 2 steps again
    test("replaces the browser's step with one from the stored value", () => {
      renderStepped(2 * step);

      browserStep(input(), String(2 * step));

      expect(stored()).toHaveTextContent(`number:${step}`);
      expect(input()).toHaveValue(0.849);
    });

    test('steps up a full step from the stored value', () => {
      renderStepped(2 * step);

      browserStep(input(), '2.54803968');

      expect(input()).toHaveValue(2.548);
      expect(stored()).toHaveTextContent('number:2.54803968');
    });

    test('steps with the up and down keys the same way', () => {
      renderStepped(2 * step);

      fireEvent.keyDown(input(), { key: 'ArrowDown' });

      expect(stored()).toHaveTextContent(`number:${step}`);
    });

    test.each([
      ['ArrowUp', '2.548'],
      ['ArrowDown', '0.849'],
    ])('calls onChange when %s steps, with the value stepped to', (key, expected) => {
      // Reads the value while the handler runs, as a consumer's handler would
      const seen: string[] = [];
      const onChange = vi.fn((evt: ChangeEvent) =>
        seen.push((evt.target as HTMLInputElement).value),
      );
      renderStepped(2 * step, onChange);

      fireEvent.keyDown(input(), { key });

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(seen).toEqual([expected]);
    });

    // The browser steps from the shown 1.699 down to the stored 2 steps, which is replaced by a
    // step from the stored value, and onChange should see that value, once
    test("calls onChange once, with the value stepped to rather than the browser's", () => {
      const seen: string[] = [];
      const onChange = vi.fn((evt: ChangeEvent) =>
        seen.push((evt.target as HTMLInputElement).value),
      );
      renderStepped(2 * step, onChange);

      browserStep(input(), String(2 * step));

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(seen).toEqual(['0.849']);
    });

    // The form validates on every change it is given, so an unchanged validate shows it was given none
    test('does not call onChange or change the form when a step at a limit leaves the value as it was', () => {
      const onChange = vi.fn();
      const validate = vi.fn(() => true);
      renderStepped(12 * step, onChange, validate);

      fireEvent.keyDown(input(), { key: 'ArrowUp' });

      expect(onChange).not.toHaveBeenCalled();
      expect(validate).not.toHaveBeenCalled();
    });

    test('keeps what the user types', () => {
      renderStepped(step);

      typeInto(input(), '1.2');

      expect(stored()).toHaveTextContent('number:1.2');
    });

    test('steps a value typed between steps onto the next step', () => {
      renderStepped(step);
      typeInto(input(), '1.2');
      fireEvent.blur(input());

      browserStep(input(), '1.69869312');

      expect(input()).toHaveValue(1.699);
      expect(stored()).toHaveTextContent('number:1.69869312');
    });

    test('stores a step from an empty field as the browser gives it, shown rounded', () => {
      renderStepped(null);

      browserStep(input(), '0.84934656');

      expect(stored()).toHaveTextContent('number:0.84934656');
      expect(input()).toHaveDisplayValue('0.849');
    });

    describe('given a value without an inputType that is not where a step lands', () => {
      test('keeps the value instead of stepping', () => {
        renderStepped(2 * step);

        setByScript(input(), '5');

        expect(stored()).toHaveTextContent('number:5');
        expect(input()).toHaveDisplayValue('5');
      });

      test('clears the field to null', () => {
        renderStepped(2 * step);

        setByScript(input(), '');

        expect(stored()).toHaveTextContent('object:null');
      });

      // As a test tool clearing the field and then typing a character at a time may
      test('keeps a value entered a character at a time', () => {
        renderStepped(2 * step);

        for (const value of ['', '1', '1.2']) setByScript(input(), value);

        expect(stored()).toHaveTextContent('number:1.2');
        expect(input()).toHaveDisplayValue('1.2');
      });
    });

    test('stays within the limits', () => {
      renderStepped(12 * step);

      fireEvent.keyDown(input(), { key: 'ArrowUp' });

      expect(stored()).toHaveTextContent(`number:${12 * step}`);
    });

    // As the browser's arrows step an empty number input with a min above 0
    test('steps an empty field up to min', () => {
      renderStepped(null);

      fireEvent.keyDown(input(), { key: 'ArrowUp' });

      expect(stored()).toHaveTextContent(`number:${step}`);
    });
  });

  test.each([
    [2, 1, 3],
    [2, -1, 1],
    [2.4, 1, 3],
    [2.4, -1, 2],
  ])('stepOnGrid moves %s in direction %s to %s steps', (steps, direction, expected) => {
    const step = 0.5;
    expect(stepOnGrid(steps * step, step, 0, undefined, direction as 1 | -1)).toBe(expected * step);
  });

  // Where Chromium's arrow keys took a plain number input from each start value, or null where
  // the value did not change, which fires no event and so is never compared
  const s = 0.84934656;
  test.each([
    ['empty, decimal', s, s, 12 * s, null, s, s],
    ['shown rounded', s, s, 12 * s, 1.699, 3 * s, 2 * s],
    ['shown rounded below max', s, s, 12 * s, 10.192, 12 * s, 11 * s],
    ['off the grid', s, s, 12 * s, 1.2, 2 * s, s],
    ['empty, min 0', 1, 0, 10, null, 1, 0],
    ['empty, min below 0', 1, -5, 10, null, 1, -1],
    ['empty, min above 0', 1, 3, 10, null, 3, 3],
    ['empty, min off the whole numbers', 1, 0.5, 10, null, 0.5, 0.5],
    ['above max', 1, 0, 10, 20, null, 10],
    ['below min', 1, 0, 10, -3, 0, null],
    ['no max', 1, 0, undefined, 7, 8, 6],
  ])('stepOnGrid matches the browser: %s', (_, stepSize, min, max, value, up, down) => {
    if (up !== null) expect(stepOnGrid(value, stepSize, min, max, 1)).toBeCloseTo(up, 10);
    if (down !== null) expect(stepOnGrid(value, stepSize, min, max, -1)).toBeCloseTo(down, 10);
  });

  test.each([
    ['1.699', '2.54803968', 1],
    ['1.699', '1.69869312', -1],
    ['', '0.84934656', 1],
    ['1.699', '2.548', null],
    ['1.699', '5', null],
    ['1.699', '', null],
    ['-', '1', null],
  ])('browserStepDirection from %j to %j is %s', (shown, entered, expected) => {
    expect(browserStepDirection(shown, entered, s, s, 12 * s)).toBe(expected);
  });

  // A step too small for rounding to fixed decimal places, which skipped or stalled on it
  test('stepOnGrid moves one step at a time with a small step size', () => {
    const step = 0.001 / 3;
    let value = 0;
    for (let i = 1; i <= 100; i++) {
      value = stepOnGrid(value, step, 0, undefined, 1);
      expect(value / step).toBeCloseTo(i, 6);
    }
    for (let i = 99; i >= 0; i--) {
      value = stepOnGrid(value, step, 0, undefined, -1);
      expect(value / step).toBeCloseTo(i, 6);
    }
  });
});
