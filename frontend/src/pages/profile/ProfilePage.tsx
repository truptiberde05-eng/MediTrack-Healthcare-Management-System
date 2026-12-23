import { yupResolver } from '@hookform/resolvers/yup';
import { Alert, Box, Button, Card, CardContent, Chip, Typography } from '@mui/material';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { ControlledTextField } from '../../components/common/FormFields';
import PageHeader from '../../components/common/PageHeader';
import { changePasswordRequest, resetPasswordStatus } from '../../features/auth/authSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { formatDate, humanize } from '../../utils/format';
import { changePasswordSchema, type ChangePasswordFormValues } from '../../validation/schemas';

const EMPTY: ChangePasswordFormValues = { currentPassword: '', newPassword: '', confirmPassword: '' };

export default function ProfilePage() {
  const dispatch = useAppDispatch();
  const { user, passwordStatus, passwordError } = useAppSelector((state) => state.auth);
  const saving = passwordStatus === 'saving';

  const { control, handleSubmit, reset } = useForm<ChangePasswordFormValues>({
    resolver: yupResolver(changePasswordSchema),
    defaultValues: EMPTY,
    mode: 'onTouched',
  });

  useEffect(() => {
    dispatch(resetPasswordStatus());
  }, [dispatch]);

  useEffect(() => {
    if (passwordStatus === 'succeeded') {
      reset(EMPTY);
      dispatch(resetPasswordStatus());
    }
  }, [passwordStatus, reset, dispatch]);

  if (!user) return null;

  return (
    <>
      <PageHeader title="My Profile" subtitle="Your account details and password." />
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, alignItems: 'start' }}>
        <Card>
          <CardContent sx={{ display: 'grid', gap: 2 }}>
            <Typography variant="subtitle1">Account</Typography>
            <Box><Typography variant="caption" color="text.secondary">Name</Typography><Typography>{user.fullName}</Typography></Box>
            <Box><Typography variant="caption" color="text.secondary">Email</Typography><Typography>{user.email}</Typography></Box>
            <Box><Typography variant="caption" color="text.secondary">Role</Typography><Box><Chip size="small" color="primary" variant="outlined" label={humanize(user.role)} /></Box></Box>
            <Box><Typography variant="caption" color="text.secondary">Member since</Typography><Typography>{formatDate(user.createdAt)}</Typography></Box>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="subtitle1" sx={{ mb: 2 }}>Update password</Typography>
            {passwordError && <Alert severity="error" sx={{ mb: 2 }} role="alert">{passwordError}</Alert>}
            <Box component="form" noValidate onSubmit={handleSubmit((v) => dispatch(changePasswordRequest({ currentPassword: v.currentPassword, newPassword: v.newPassword })))} sx={{ display: 'grid', gap: 2 }}>
              <ControlledTextField<ChangePasswordFormValues> name="currentPassword" control={control} label="Current password" type="password" autoComplete="current-password" />
              <ControlledTextField<ChangePasswordFormValues> name="newPassword" control={control} label="New password" type="password" autoComplete="new-password" helperText="At least 8 characters with upper and lower case, a number and a special character" />
              <ControlledTextField<ChangePasswordFormValues> name="confirmPassword" control={control} label="Confirm new password" type="password" autoComplete="new-password" />
              <Box><Button type="submit" variant="contained" disabled={saving}>{saving ? 'Updating...' : 'Update password'}</Button></Box>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </>
  );
}
