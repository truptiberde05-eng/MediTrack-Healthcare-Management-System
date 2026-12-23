import { Box, CircularProgress, Typography } from '@mui/material';

interface Props {
  label?: string;
  fullPage?: boolean;
}

export default function LoadingSpinner({ label = 'Loading...', fullPage = false }: Props) {
  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1.5,
        py: fullPage ? 0 : 6,
        minHeight: fullPage ? '100vh' : undefined,
      }}
    >
      <CircularProgress size={36} />
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}
