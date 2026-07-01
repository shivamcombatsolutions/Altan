import PropTypes from "prop-types";
import type { ReactNode } from "react";
import { Controller, useFormContext } from "react-hook-form";
import {
  DatePicker,
  type DatePickerProps,
} from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";

type RHFDatePickerProps = Omit<
  DatePickerProps,
  "value" | "onChange" | "slotProps"
> & {
  name: string;
  helperText?: ReactNode;
  slotProps?: DatePickerProps["slotProps"];
};

function isValidDate(value: Date) {
  return !Number.isNaN(value.getTime());
}

function toApiDate(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseDateValue(value: unknown) {
  if (value instanceof Date) {
    return isValidDate(value) ? value : null;
  }

  if (typeof value !== "string" || !value) {
    return null;
  }

  const apiDateMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (apiDateMatch) {
    const [, year, month, day] = apiDateMatch;
    const date = new Date(Number(year), Number(month) - 1, Number(day));

    return isValidDate(date) ? date : null;
  }

  const date = new Date(value);

  return isValidDate(date) ? date : null;
}

export default function RHFDatePicker({
  name,
  helperText,
  format = "dd/MM/yyyy",
  slotProps,
  ...other
}: RHFDatePickerProps) {
  const { control } = useFormContext();

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Controller
        name={name}
        control={control}
        render={({ field, fieldState: { error } }) => (
          <DatePicker
            {...other}
            format={format}
            value={parseDateValue(field.value)}
            onChange={(newValue) => {
              field.onChange(newValue ? toApiDate(newValue) : "");
            }}
            slotProps={{
              ...slotProps,
              textField: {
                ...slotProps?.textField,
                inputRef: field.ref,
                fullWidth: true,
                size: "small",
                error: !!error,
                helperText: error?.message || helperText,
                onBlur: field.onBlur,
              },
            }}
          />
        )}
      />
    </LocalizationProvider>
  );
}

RHFDatePicker.propTypes = {
  name: PropTypes.string.isRequired,
  helperText: PropTypes.node,
};
