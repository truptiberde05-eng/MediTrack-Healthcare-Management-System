import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';
import { IconButton, InputAdornment, TextField } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { useDebounce } from '../../hooks/useDebounce';

interface Props {
  value: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  label?: string;
  delayMs?: number;
}

/** A search box that waits until the user stops typing before it calls onSearch. */
export default function SearchField({ value, onSearch, placeholder = 'Search...', label = 'Search', delayMs = 400 }: Props) {
  const [text, setText] = useState(value);
  const debounced = useDebounce(text, delayMs);
  const lastSent = useRef(value);

  // Keep in sync when the parent resets the value (for example a "Clear filters" button).
  useEffect(() => {
    setText(value);
    lastSent.current = value;
  }, [value]);

  useEffect(() => {
    if (debounced !== lastSent.current) {
      lastSent.current = debounced;
      onSearch(debounced.trim());
    }
  }, [debounced, onSearch]);

  return (
    <TextField
      size="small"
      label={label}
      placeholder={placeholder}
      value={text}
      onChange={(event) => setText(event.target.value)}
      sx={{ minWidth: { xs: '100%', sm: 280 }, flexGrow: 1 }}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: text ? (
            <InputAdornment position="end">
              <IconButton aria-label="Clear search" size="small" onClick={() => setText('')}>
                <ClearIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ) : undefined,
        },
      }}
    />
  );
}
