import { useFormContext, Controller } from "react-hook-form";
import type { FocusEvent } from "react";
// @mui
import TextField, { TextFieldProps } from "@mui/material/TextField";

// ----------------------------------------------------------------------

type Props = TextFieldProps & {
  name: string;
};

const ALLOWED_NUMBER_CONTROL_KEYS = [
  "Backspace",
  "Delete",
  "Tab",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
];

export default function RHFTextField({
  name,
  helperText,
  type,
  ...other
}: Props) {
  const { control } = useFormContext();
  console.log("control:", control);
  const handleBlur = (
    event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
    onBlur: () => void,
  ) => {
    onBlur();
    other.onBlur?.(event);
  };

  const handleNumberKeyDown: TextFieldProps["onKeyDown"] = (event) => {
    other.onKeyDown?.(event);

    if (event.defaultPrevented || type !== "number") {
      return;
    }

    if (
      event.ctrlKey ||
      event.metaKey ||
      ALLOWED_NUMBER_CONTROL_KEYS.includes(event.key)
    ) {
      return;
    }

    const input = event.target as HTMLInputElement;
    const step = other.inputProps?.step;
    const allowDecimal = step !== 1 && step !== "1";
    const isDigit = /^[0-9]$/.test(event.key);
    const isDecimal =
      allowDecimal &&
      event.key === "." &&
      !input.value.includes(".") &&
      input.selectionStart === input.selectionEnd;

    if (!isDigit && !isDecimal) {
      event.preventDefault();
    }
  };

  const handleNumberPaste: TextFieldProps["onPaste"] = (event) => {
    other.onPaste?.(event);

    if (event.defaultPrevented || type !== "number") {
      return;
    }

    const step = other.inputProps?.step;
    const allowDecimal = step !== 1 && step !== "1";
    const pastedValue = event.clipboardData.getData("text");
    const pattern = allowDecimal ? /^\d*\.?\d*$/ : /^\d*$/;

    if (!pattern.test(pastedValue)) {
      event.preventDefault();
    }
  };

  const handleNumberFocus: TextFieldProps["onFocus"] = (event) => {
    other.onFocus?.(event);

    if (event.defaultPrevented || type !== "number") {
      return;
    }

    const input = event.target as HTMLInputElement;

    if (Number(input.value) === 0 && input.value !== "") {
      input.select();
    }
  };

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <TextField
          {...field}
          {...other}
          fullWidth
          type={type}
          value={field.value ?? ""}
          onChange={(event) => {
            other.onChange?.(event);

            if (event.defaultPrevented) {
              return;
            }

            if (type === "number") {
              const nextValue = event.target.value;
              field.onChange(nextValue);
            } else {
              field.onChange(event.target.value);
            }
          }}
          onBlur={(event) => handleBlur(event, field.onBlur)}
          onFocus={handleNumberFocus}
          onKeyDown={handleNumberKeyDown}
          onPaste={handleNumberPaste}
          inputProps={{
            ...(other.inputProps || {}),
            ...(type === "number"
              ? {
                  pattern: "[0-9]*[.]?[0-9]*",
                  inputMode:
                    other.inputProps?.step === 1 ||
                    other.inputProps?.step === "1"
                      ? "numeric"
                      : "decimal",
                }
              : {}),
          }}
          error={!!error}
          helperText={error ? error?.message : helperText}
        />
      )}
    />
  );
}
