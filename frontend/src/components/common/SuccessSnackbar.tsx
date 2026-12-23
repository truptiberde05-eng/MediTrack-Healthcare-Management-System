import { Alert, Snackbar } from '@mui/material';
import type { SyntheticEvent } from 'react';
import { hideNotification } from '../../features/ui/uiSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';

/**
 * The one global notification bar. Sagas dispatch showNotification({ message, severity }) and this
 * component shows it (green for success, red for error, ...). Mounted once in App.tsx.
 */
export default function SuccessSnackbar() {
  const dispatch = useAppDispatch();
  const { open, message, severity, key } = useAppSelector((state) => state.ui.notification);

  const handleClose = (_event?: SyntheticEvent | Event, reason?: string) => {
    if (reason === 'clickaway') return;
    dispatch(hideNotification());
  };

  return (
    <Snackbar
      key={key}
      open={open}
      autoHideDuration={severity === 'error' ? 7000 : 4000}
      onClose={handleClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    >
      <Alert onClose={handleClose} severity={severity} variant="filled" sx={{ width: '100%' }}>
        {message}
      </Alert>
    </Snackbar>
  );
}
