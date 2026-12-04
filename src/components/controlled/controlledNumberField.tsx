import { Controller, FieldValues, FieldPathByValue, RegisterOptions } from 'react-hook-form';
import type { JSX } from 'react';
import { TextField, TextFieldProps } from '@mui/material';
import { ChangeEvent, SyntheticEvent, useState } from 'react';

// Only paths whose value is number | null are accepted, as that is what the field stores, so
// binding it to a field typed as a string (and so given a string default) is a type error
type NumberFieldPath<TFieldValues extends FieldValues> = FieldPathByValue<
  TFieldValues,
  number | null
>;

type ControlledNumberFieldProps<
  TFieldValues extends FieldValues,
  TName extends NumberFieldPath<TFieldValues>,
> = {
  name: TName;
  label?: string;
  disabled?: boolean;
  stepSize?: number;
  showArrows?: boolean;
  min?: number;
  max?: number;
  decimalPlaces?: number;
  rules?: RegisterOptions<TFieldValues, TName>;
  onChange?: (event: ChangeEvent) => void;
} & TextFieldProps;

const getDecimalDisplayValue = (
  fieldValue: unknown,
  decimalPlaces: number,
  rawInput: string | null,
): string => {
  if (rawInput !== null) return rawInput;
  if (typeof fieldValue === 'number') return fieldValue.toFixed(decimalPlaces);
  return '';
};

// How close a value must be to a step to count as on it, as a fraction of a step
const STEP_EPSILON = 1e-6;

// Tries to closely match browser's native step functionality
export const stepOnGrid = (
  value: number | null,
  stepSize: number,
  min: number,
  max: number | undefined,
  direction: 1 | -1,
): number => {
  const steps = ((value ?? 0) - min) / stepSize;
  const next =
    direction === 1 ? Math.floor(steps + STEP_EPSILON) + 1 : Math.ceil(steps - STEP_EPSILON) - 1;
  const stepped = Number((min + next * stepSize).toPrecision(15));
  return Math.min(Math.max(stepped, min), max ?? Infinity);
};

// Detect step direction or null if input is not a step
export const browserStepDirection = (
  shownText: string,
  enteredText: string,
  stepSize: number,
  min: number,
  max: number | undefined,
): 1 | -1 | null => {
  const shown = shownText === '' ? null : parseFloat(shownText);
  const entered = parseFloat(enteredText);
  if (Number.isNaN(shown) || isNaN(entered)) return null;
  for (const direction of [1, -1] as const) {
    const target = stepOnGrid(shown, stepSize, min, max, direction);
    if (target !== shown && Math.abs(entered - target) <= STEP_EPSILON * stepSize) {
      return direction;
    }
  }
  return null;
};

const parseInput = (text: string): number | null => {
  const parsed = parseFloat(text);
  return isNaN(parsed) ? null : parsed;
};

const cssHideArrows = {
  '& input[type=number]': {
    MozAppearance: 'textfield', // for Firefox
  },
  '& input[type=number]::-webkit-outer-spin-button': {
    WebkitAppearance: 'none', // for Chrome and Safari
    margin: 0,
  },
  '& input[type=number]::-webkit-inner-spin-button': {
    WebkitAppearance: 'none', // for Chrome and Safari
    margin: 0,
  },
};

export const ControlledNumberField = <
  TFieldValues extends FieldValues,
  TName extends NumberFieldPath<TFieldValues>,
>({
  name,
  label,
  sx = {},
  type = 'number',
  variant = 'standard',
  disabled = false,
  stepSize = 1,
  min = 0,
  max = undefined,
  showArrows = false,
  helperText = null,
  fullWidth = true,
  decimalPlaces = undefined,
  rules = undefined,
  onChange = undefined,
  slotProps: extraSlotProps,
  ...otherProps
}: ControlledNumberFieldProps<TFieldValues, TName>): JSX.Element => {
  const [rawInput, setRawInput] = useState<string | null>(null);
  const isDecimal = decimalPlaces !== undefined;

  return (
    <Controller
      name={name}
      rules={rules}
      render={({ field, fieldState }) => {
        // A partial entry such as "-" reads as "" in a number input, so showing the null value
        // as "" leaves what the user is typing in place
        const displayValue = isDecimal
          ? getDecimalDisplayValue(field.value, decimalPlaces, rawInput)
          : (field.value ?? '');

        const step = (direction: 1 | -1, evt: SyntheticEvent) => {
          const previous = typeof field.value === 'number' ? field.value : null;
          const next = stepOnGrid(previous, stepSize, min, max, direction);
          setRawInput(null);
          (evt.target as HTMLInputElement).value = next.toFixed(decimalPlaces);
          if (next === previous) return;
          field.onChange(next);
          onChange?.(evt as unknown as ChangeEvent);
        };

        return (
          <TextField
            sx={showArrows ? sx : { ...cssHideArrows, ...sx }}
            label={label}
            fullWidth={fullWidth}
            {...field}
            value={displayValue}
            variant={variant}
            disabled={disabled}
            type={type}
            slotProps={{
              ...extraSlotProps,
              htmlInput: {
                ...(extraSlotProps?.htmlInput as object),
                step: stepSize,
                min: min,
                max: max,
              },
            }}
            {...otherProps}
            onKeyDown={(evt) => {
              if (isDecimal && (evt.key === 'ArrowUp' || evt.key === 'ArrowDown')) {
                evt.preventDefault();
                step(evt.key === 'ArrowUp' ? 1 : -1, evt);
              }
              otherProps.onKeyDown?.(evt);
            }}
            error={!!fieldState.error}
            helperText={fieldState.error?.message || helperText}
            onChange={(evt: ChangeEvent) => {
              const input = evt.target as HTMLInputElement;
              if (!isDecimal) {
                field.onChange(input.value === '' ? null : input.valueAsNumber);
                onChange?.(evt);
                return;
              }
              // Check inputType to determine if event is an up/down step request.
              const inputType = (evt.nativeEvent as InputEvent).inputType;
              const direction = inputType
                ? null
                : browserStepDirection(displayValue, input.value, stepSize, min, max);
              if (direction && displayValue !== '') {
                step(direction, evt); // calls custom onChange internally, return after
                return;
              }
              // A step from an empty field is already on the grid, so it is shown rounded
              setRawInput(direction ? null : input.value);
              field.onChange(parseInput(input.value));
              onChange?.(evt);
            }}
            onBlur={
              isDecimal
                ? (evt) => {
                    setRawInput(null);
                    field.onChange(parseInput((evt.target as HTMLInputElement).value));
                    field.onBlur();
                  }
                : field.onBlur
            }
          />
        );
      }}
    />
  );
};
