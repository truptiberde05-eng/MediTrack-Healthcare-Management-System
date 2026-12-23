import { Autocomplete, CircularProgress, TextField } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { useDebounce } from '../../hooks/useDebounce';
import { doctorService } from '../../services/doctorService';
import { patientService } from '../../services/patientService';

export interface EntityOption {
  id: number;
  label: string;
}

interface BaseProps {
  label: string;
  value: number | '' | undefined | null;
  onChange: (id: number | undefined) => void;
  /** Lets the field show a name for an id that is already chosen (editing an existing record). */
  initialOption?: EntityOption | null;
  error?: boolean;
  helperText?: string;
  disabled?: boolean;
  size?: 'small' | 'medium';
  required?: boolean;
  fetchOptions: (query: string) => Promise<EntityOption[]>;
}

/**
 * A search-as-you-type dropdown that asks the backend for matching records.
 * It is used to pick a patient or a doctor without loading every record at once.
 */
export function EntityAutocomplete({
  label,
  value,
  onChange,
  initialOption,
  error,
  helperText,
  disabled,
  size,
  required,
  fetchOptions,
}: BaseProps) {
  const [selected, setSelected] = useState<EntityOption | null>(initialOption ?? null);
  const [inputValue, setInputValue] = useState(initialOption?.label ?? '');
  const [options, setOptions] = useState<EntityOption[]>(initialOption ? [initialOption] : []);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const debounced = useDebounce(inputValue, 300);

  // Clear the visible selection when the parent resets the value (e.g. "Clear filters").
  useEffect(() => {
    if ((value === '' || value === undefined || value === null) && selected) {
      setSelected(null);
      setInputValue('');
    }
  }, [value, selected]);

  const searchText = selected && debounced === selected.label ? '' : debounced;
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchOptions(searchText)
      .then((result) => {
        if (!cancelled) {
          setOptions(result);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [searchText]);

  const merged = useMemo(() => {
    if (selected && !options.some((o) => o.id === selected.id)) return [selected, ...options];
    return options;
  }, [options, selected]);

  return (
    <Autocomplete
      options={merged}
      value={selected}
      inputValue={inputValue}
      loading={loading}
      disabled={disabled}
      size={size}
      filterOptions={(x) => x} // the backend already filtered the list
      getOptionLabel={(option) => option.label}
      isOptionEqualToValue={(option, val) => option.id === val.id}
      noOptionsText={failed ? 'Could not load options' : 'No matches found'}
      onInputChange={(_event, text) => setInputValue(text)}
      onChange={(_event, option) => {
        setSelected(option);
        onChange(option?.id);
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          required={required}
          error={error}
          helperText={helperText}
          slotProps={{
            input: {
              ...params.InputProps,
              endAdornment: (
                <>
                  {loading ? <CircularProgress color="inherit" size={18} /> : null}
                  {params.InputProps.endAdornment}
                </>
              ),
            },
          }}
        />
      )}
    />
  );
}

type Specific = Omit<BaseProps, 'fetchOptions' | 'label'> & { label?: string };

export function PatientAutocomplete({ label = 'Patient', ...props }: Specific) {
  return (
    <EntityAutocomplete
      {...props}
      label={label}
      fetchOptions={async (q) => {
        const page = await patientService.list({ page: 0, size: 20, sort: 'firstName,asc', q, status: 'ACTIVE' });
        return page.content.map((p) => ({ id: p.id, label: `${p.fullName} (${p.patientCode})` }));
      }}
    />
  );
}

export function DoctorAutocomplete({ label = 'Doctor', ...props }: Specific) {
  return (
    <EntityAutocomplete
      {...props}
      label={label}
      fetchOptions={async (q) => {
        const page = await doctorService.list({ page: 0, size: 20, sort: 'fullName,asc', q, status: 'ACTIVE' });
        return page.content.map((d) => ({ id: d.id, label: `${d.fullName} - ${d.specialization}` }));
      }}
    />
  );
}
