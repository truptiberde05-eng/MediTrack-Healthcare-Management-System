import { yupResolver } from '@hookform/resolvers/yup';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Switch } from '@mui/material';
import { useEffect } from 'react';
import { Controller, useForm, type Path } from 'react-hook-form';
import { ControlledSelect, ControlledTextField } from '../../components/common/FormFields';
import { createUserRequest, updateUserRequest } from '../../features/users/usersSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import type { Role, User } from '../../types';
import { humanize } from '../../utils/format';
import { ROLES, userCreateSchema, userEditSchema, type UserCreateFormValues, type UserEditFormValues } from '../../validation/schemas';

interface Props {
  open: boolean;
  user: User | null; // null = create
  currentUserId?: number;
  onClose: () => void;
}

const roleOptions = ROLES.map((r) => ({ value: r, label: humanize(r) }));

function CreateForm({ open, onClose }: Pick<Props, 'open' | 'onClose'>) {
  const dispatch = useAppDispatch();
  const { saveStatus, saveError, fieldErrors } = useAppSelector((state) => state.users);
  const saving = saveStatus === 'saving';
  const { control, handleSubmit, reset, setError } = useForm<UserCreateFormValues>({
    resolver: yupResolver(userCreateSchema),
    defaultValues: { fullName: '', email: '', password: '', role: 'RECEPTIONIST' },
    mode: 'onTouched',
  });

  useEffect(() => {
    if (open) reset({ fullName: '', email: '', password: '', role: 'RECEPTIONIST' });
  }, [open, reset]);
  useEffect(() => {
    if (fieldErrors) Object.entries(fieldErrors).forEach(([f, message]) => setError(f as Path<UserCreateFormValues>, { type: 'server', message }));
  }, [fieldErrors, setError]);
  useEffect(() => {
    if (open && saveStatus === 'succeeded') onClose();
  }, [open, saveStatus, onClose]);

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit((v) => dispatch(createUserRequest({ fullName: v.fullName.trim(), email: v.email.trim(), password: v.password, role: v.role as Role })))}
    >
      <DialogContent dividers>
        {saveError && <Alert severity="error" sx={{ mb: 2 }} role="alert">{fieldErrors ? 'Please correct the highlighted fields.' : saveError}</Alert>}
        <Box sx={{ display: 'grid', gap: 2 }}>
          <ControlledTextField<UserCreateFormValues> name="fullName" control={control} label="Full name" required autoFocus />
          <ControlledTextField<UserCreateFormValues> name="email" control={control} label="Email (used to log in)" type="email" required />
          <ControlledTextField<UserCreateFormValues> name="password" control={control} label="Temporary password" type="password" required autoComplete="new-password" helperText="At least 8 characters with upper and lower case, a number and a special character" />
          <ControlledSelect<UserCreateFormValues> name="role" control={control} label="Role" required options={roleOptions} />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={saving}>{saving ? 'Saving...' : 'Create user'}</Button>
      </DialogActions>
    </Box>
  );
}

function EditForm({ open, user, currentUserId, onClose }: { open: boolean; user: User; currentUserId?: number; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const { saveStatus, saveError, fieldErrors } = useAppSelector((state) => state.users);
  const saving = saveStatus === 'saving';
  const isSelf = user.id === currentUserId;
  const values = (): UserEditFormValues => ({ fullName: user.fullName, role: user.role, enabled: user.enabled });
  const { control, handleSubmit, reset, setError } = useForm<UserEditFormValues>({ resolver: yupResolver(userEditSchema), defaultValues: values(), mode: 'onTouched' });

  useEffect(() => {
    if (open) reset(values());
  }, [open, user, reset]);
  useEffect(() => {
    if (fieldErrors) Object.entries(fieldErrors).forEach(([f, message]) => setError(f as Path<UserEditFormValues>, { type: 'server', message }));
  }, [fieldErrors, setError]);
  useEffect(() => {
    if (open && saveStatus === 'succeeded') onClose();
  }, [open, saveStatus, onClose]);

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit((v) => dispatch(updateUserRequest({ id: user.id, data: { fullName: v.fullName.trim(), role: v.role as Role, enabled: v.enabled } })))}
    >
      <DialogContent dividers>
        {saveError && <Alert severity="error" sx={{ mb: 2 }} role="alert">{fieldErrors ? 'Please correct the highlighted fields.' : saveError}</Alert>}
        <Box sx={{ display: 'grid', gap: 2 }}>
          <ControlledTextField<UserEditFormValues> name="fullName" control={control} label="Full name" required autoFocus />
          <ControlledSelect<UserEditFormValues> name="role" control={control} label="Role" required disabled={isSelf} options={roleOptions} helperText={isSelf ? 'You cannot change your own role' : undefined} />
          <Controller
            name="enabled"
            control={control}
            render={({ field }) => (
              <FormControlLabel
                control={<Switch checked={!!field.value} onChange={(e) => field.onChange(e.target.checked)} disabled={isSelf} />}
                label={field.value ? 'Account enabled' : 'Account disabled (cannot log in)'}
              />
            )}
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</Button>
      </DialogActions>
    </Box>
  );
}

export default function UserFormDialog({ open, user, currentUserId, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{user ? `Edit user - ${user.email}` : 'Create user'}</DialogTitle>
      {user ? <EditForm open={open} user={user} currentUserId={currentUserId} onClose={onClose} /> : <CreateForm open={open} onClose={onClose} />}
    </Dialog>
  );
}
