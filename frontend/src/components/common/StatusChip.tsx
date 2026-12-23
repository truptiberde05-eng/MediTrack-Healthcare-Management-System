import { Chip, type ChipProps } from '@mui/material';
import { humanize } from '../../utils/format';

const COLORS: Record<string, ChipProps['color']> = {
  // people
  ACTIVE: 'success',
  INACTIVE: 'default',
  ON_LEAVE: 'warning',
  // appointments
  SCHEDULED: 'info',
  CONFIRMED: 'secondary',
  COMPLETED: 'success',
  CANCELLED: 'error',
  NO_SHOW: 'warning',
  // billing
  PAID: 'success',
  PENDING: 'warning',
  PARTIALLY_PAID: 'info',
};

export default function StatusChip({ status, size = 'small' }: { status: string; size?: ChipProps['size'] }) {
  return <Chip label={humanize(status)} color={COLORS[status] ?? 'default'} size={size} variant="outlined" />;
}
