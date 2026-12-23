import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { Box, Button, Chip, IconButton, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';
import { fetchUsersRequest, resetUserSave } from '../../features/users/usersSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { User } from '../../types';
import { formatDate, humanize } from '../../utils/format';
import UserFormDialog from './UserFormDialog';

export default function UsersPage() {
  const dispatch = useAppDispatch();
  const me = useAppSelector((state) => state.auth.user);
  const { items, loading, loaded, error } = useAppSelector((state) => state.users);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);

  useEffect(() => {
    dispatch(fetchUsersRequest());
  }, [dispatch]);

  const closeForm = useCallback(() => setFormOpen(false), []);
  const openForm = (user: User | null) => {
    dispatch(resetUserSave());
    setEditing(user);
    setFormOpen(true);
  };

  return (
    <>
      <PageHeader
        title="Users & Roles"
        subtitle="Manage who can log in and what they are allowed to do."
        actions={<Button variant="contained" startIcon={<AddIcon />} onClick={() => openForm(null)}>Create user</Button>}
      />
      {error && items.length === 0 ? (
        <ErrorMessage message={error} onRetry={() => dispatch(fetchUsersRequest())} title="Could not load users" />
      ) : !loaded && loading ? (
        <LoadingSpinner label="Loading users..." />
      ) : items.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Users">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Status</TableCell>
                <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Created</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((u) => (
                <TableRow key={u.id} hover>
                  <TableCell>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{u.fullName}{u.id === me?.id ? ' (you)' : ''}</Typography>
                      <Typography variant="caption" color="text.secondary">{u.email}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell><Chip size="small" variant="outlined" color="primary" label={humanize(u.role)} /></TableCell>
                  <TableCell><Chip size="small" variant="outlined" color={u.enabled ? 'success' : 'default'} label={u.enabled ? 'Enabled' : 'Disabled'} /></TableCell>
                  <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>{formatDate(u.createdAt)}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="Edit user">
                      <IconButton aria-label={`Edit ${u.fullName}`} size="small" onClick={() => openForm(u)}>
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {formOpen && <UserFormDialog open={formOpen} user={editing} currentUserId={me?.id} onClose={closeForm} />}
    </>
  );
}
