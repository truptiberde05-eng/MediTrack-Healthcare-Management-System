import SearchOffIcon from '@mui/icons-material/SearchOff';
import { Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';

export default function NotFoundPage() {
  return (
    <EmptyState
      icon={<SearchOffIcon />}
      title="Page not found"
      description="The page you are looking for does not exist or has moved."
      action={
        <Button component={RouterLink} to="/dashboard" variant="contained">
          Go to dashboard
        </Button>
      }
    />
  );
}
