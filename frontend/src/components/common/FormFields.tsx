import { MenuItem, TextField, type TextFieldProps } from '@mui/material';
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';

type BaseProps<T extends FieldValues> = Omit<TextFieldProps, 'name' | 'defaultValue' | 'value' | 'onChange' | 'onBlur'> & {
  name: Path<T>;
  control: Control<T>;
};

/** A MUI TextField connected to React Hook Form: shows the Yup error message under the field. */
export function ControlledTextField<T extends FieldValues>({ name, control, helperText, type, slotProps, ...rest }: BaseProps<T>) {
  const needsShrink = type === 'date' || type === 'time' || type === 'datetime-local';
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...rest}
          type={type}
          name={field.name}
          inputRef={field.ref}
          value={field.value ?? ''}
          onChange={field.onChange}
          onBlur={field.onBlur}
          error={!!fieldState.error}
          helperText={fieldState.error?.message ?? helperText}
          fullWidth
          slotProps={{
            ...slotProps,
            inputLabel: needsShrink ? { shrink: true } : undefined,
          }}
        />
      )}
    />
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

type SelectProps<T extends FieldValues> = BaseProps<T> & { options: SelectOption[]; allowEmpty?: boolean };

/** A MUI select (dropdown) connected to React Hook Form. */
export function ControlledSelect<T extends FieldValues>({ name, control, options, allowEmpty = false, helperText, ...rest }: SelectProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...rest}
          select
          name={field.name}
          inputRef={field.ref}
          value={field.value ?? ''}
          onChange={field.onChange}
          onBlur={field.onBlur}
          error={!!fieldState.error}
          helperText={fieldState.error?.message ?? helperText}
          fullWidth
        >
          {allowEmpty && (
            <MenuItem value="">
              <em>None</em>
            </MenuItem>
          )}
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  );
}
