import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';

export default function ForbiddenPage() {
  return (
    <EmptyState
      icon={<LockOutlinedIcon />}
      title="You do not have access to this page"
      description="Your role is not allowed to open this section. If you think this is a mistake, ask an administrator."
      action={
        <Button component={RouterLink} to="/dashboard" variant="contained">
          Back to dashboard
        </Button>
      }
    />
  );
}
