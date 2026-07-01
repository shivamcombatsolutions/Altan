import { useFormContext, Controller } from 'react-hook-form';
// @mui
import { Checkbox, CheckboxProps, FormControlLabel, FormHelperText } from '@mui/material';

// ----------------------------------------------------------------------

interface RHFCheckboxProps extends Omit<CheckboxProps, 'name'> {
  name: string;
  label?: React.ReactNode;
  helperText?: string;
}

export default function RHFCheckbox({ 
  name, 
  label, 
  helperText, 
  ...other 
}: RHFCheckboxProps) {
  const { control } = useFormContext();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <div>
          <FormControlLabel
            control={
              <Checkbox
                {...field}
                checked={field.value}
                {...other}
              />
            }
            label={label}
          />
          {(error || helperText) && (
            <FormHelperText error={!!error}>
              {error ? error.message : helperText}
            </FormHelperText>
          )}
        </div>
      )}
    />
  );
}