import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { Alert, AlertTitle, Button } from '@mui/material';

interface Props {
  message: string;
  title?: string;
  onRetry?: () => void;
}

export default function ErrorMessage({ message, title = 'Something went wrong', onRetry }: Props) {
  return (
    <Alert
      severity="error"
      icon={<ErrorOutlineIcon />}
      action={
        onRetry ? (
          <Button color="inherit" size="small" onClick={onRetry}>
            Retry
          </Button>
        ) : undefined
      }
      sx={{ alignItems: 'center' }}
    >
      <AlertTitle>{title}</AlertTitle>
      {message}
    </Alert>
  );
}
