import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircleOutline';
import EventIcon from '@mui/icons-material/EventOutlined';
import HourglassTopIcon from '@mui/icons-material/HourglassTopOutlined';
import MedicalServicesIcon from '@mui/icons-material/MedicalServicesOutlined';
import PeopleIcon from '@mui/icons-material/PeopleAltOutlined';
import { Box, Card, CardContent, List, ListItem, ListItemText, Typography, useTheme } from '@mui/material';
import { useEffect, type ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Link as RouterLink } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';
import StatusChip from '../../components/common/StatusChip';
import { fetchDashboardRequest } from '../../features/dashboard/dashboardSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { formatCurrency, formatDate, formatTime, humanize } from '../../utils/format';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  color: string;
  hint?: string;
}

function StatCard({ label, value, icon, color, hint }: StatCardProps) {
  return (
    <Card>
      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ width: 48, height: 48, borderRadius: 2.5, display: 'grid', placeItems: 'center', color, bgcolor: `${color}1A` }}>{icon}</Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary">
            {label}
          </Typography>
          <Typography variant="h5" component="p" sx={{ fontWeight: 800, lineHeight: 1.2 }} data-testid={`stat-${label}`}>
            {value}
          </Typography>
          {hint && (
            <Typography variant="caption" color="text.secondary">
              {hint}
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}

function ChartCard({ title, children, label }: { title: string; children: ReactNode; label: string }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle1" sx={{ mb: 2 }}>
          {title}
        </Typography>
        <Box role="img" aria-label={label} sx={{ height: 260 }}>
          {children}
        </Box>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const dispatch = useAppDispatch();
  const theme = useTheme();
  const user = useAppSelector((state) => state.auth.user);
  const { stats, loading, error } = useAppSelector((state) => state.dashboard);

  useEffect(() => {
    dispatch(fetchDashboardRequest());
  }, [dispatch]);

  if (loading && !stats) return <LoadingSpinner label="Loading dashboard..." />;
  if (error && !stats) return <ErrorMessage message={error} onRetry={() => dispatch(fetchDashboardRequest())} title="Could not load the dashboard" />;
  if (!stats) return null;

  const isDoctor = stats.role === 'DOCTOR';
  const statusColors: Record<string, string> = {
    SCHEDULED: theme.palette.info.main,
    CONFIRMED: theme.palette.secondary.main,
    COMPLETED: theme.palette.success.main,
    CANCELLED: theme.palette.error.main,
    NO_SHOW: theme.palette.warning.main,
    PAID: theme.palette.success.main,
    PENDING: theme.palette.warning.main,
    PARTIALLY_PAID: theme.palette.info.main,
  };
  const byStatus = Object.entries(stats.appointmentsByStatus).map(([status, count]) => ({ status, name: humanize(status), count }));
  const hasStatusData = byStatus.some((entry) => entry.count > 0);
  const weekData = stats.appointmentsLast7Days.map((d) => ({ ...d, label: formatDate(d.date).slice(0, 6) }));
  const invoiceData = stats.invoicesByStatus
    ? Object.entries(stats.invoicesByStatus).map(([status, count]) => ({ status, name: humanize(status), count }))
    : null;

  const greeting = user ? `Welcome back, ${user.fullName}` : 'Dashboard';
  const subtitle = isDoctor
    ? 'Your patients, appointments and billing at a glance.'
    : stats.role === 'RECEPTIONIST'
      ? "Today's front-desk activity."
      : 'Clinic-wide overview.';

  return (
    <>
      <PageHeader title={greeting} subtitle={subtitle} />

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)', xl: 'repeat(6, 1fr)' }, mb: 3 }}>
        {stats.totalPatients !== null && (
          <StatCard label={isDoctor ? 'My patients' : 'Total patients'} value={stats.totalPatients} icon={<PeopleIcon />} color={theme.palette.primary.main} />
        )}
        {stats.totalDoctors !== null && (
          <StatCard label="Total doctors" value={stats.totalDoctors} icon={<MedicalServicesIcon />} color={theme.palette.secondary.main} />
        )}
        <StatCard label="Today's appointments" value={stats.todaysAppointments} icon={<EventIcon />} color={theme.palette.info.main} />
        <StatCard label="Completed today" value={stats.completedAppointments} icon={<CheckCircleIcon />} color={theme.palette.success.main} />
        <StatCard label="Pending appointments" value={stats.pendingAppointments} icon={<HourglassTopIcon />} color={theme.palette.warning.main} hint="Scheduled or confirmed, today onwards" />
        {stats.outstandingBillsCount !== null && stats.outstandingBillsAmount !== null && (
          <StatCard
            label="Outstanding bills"
            value={formatCurrency(stats.outstandingBillsAmount)}
            icon={<AccountBalanceWalletIcon />}
            color={theme.palette.error.main}
            hint={`${stats.outstandingBillsCount} unpaid or partly paid invoice(s)`}
          />
        )}
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', lg: '3fr 2fr' }, mb: 3 }}>
        <ChartCard title="Appointments - last 7 days" label="Bar chart of appointments per day for the last seven days">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.palette.divider} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
              <Tooltip cursor={{ fill: theme.palette.action.hover }} />
              <Bar dataKey="count" name="Appointments" fill={theme.palette.primary.main} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Appointments by status" label="Donut chart of appointments grouped by status">
          {hasStatusData ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byStatus.filter((e) => e.count > 0)} dataKey="count" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {byStatus
                    .filter((e) => e.count > 0)
                    .map((entry) => (
                      <Cell key={entry.status} fill={statusColors[entry.status]} />
                    ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No appointments yet" />
          )}
        </ChartCard>
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', lg: invoiceData ? '1fr 1fr' : '1fr' } }}>
        <Card>
          <CardContent>
            <Typography variant="subtitle1">Upcoming appointments</Typography>
            {stats.upcomingAppointments.length === 0 ? (
              <EmptyState title="Nothing scheduled" description="There are no upcoming scheduled or confirmed appointments." />
            ) : (
              <List disablePadding>
                {stats.upcomingAppointments.map((a) => (
                  <ListItem key={a.id} divider disableGutters secondaryAction={<StatusChip status={a.status} />}>
                    <ListItemText
                      primary={
                        <Typography component={RouterLink} to={`/patients/${a.patientId}`} sx={{ color: 'text.primary', fontWeight: 600, textDecoration: 'none' }}>
                          {a.patientName}
                        </Typography>
                      }
                      secondary={`${formatDate(a.appointmentDate)}, ${formatTime(a.appointmentTime)} - ${isDoctor ? a.reason : a.doctorName}`}
                      sx={{ pr: 12 }}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </CardContent>
        </Card>

        {invoiceData && (
          <ChartCard title="Invoices by payment status" label="Bar chart of invoices grouped by payment status">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={invoiceData} layout="vertical" margin={{ top: 8, right: 16, left: 24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={theme.palette.divider} />
                <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} fontSize={12} width={100} />
                <Tooltip cursor={{ fill: theme.palette.action.hover }} />
                <Bar dataKey="count" name="Invoices" radius={[0, 6, 6, 0]}>
                  {invoiceData.map((entry) => (
                    <Cell key={entry.status} fill={statusColors[entry.status] ?? theme.palette.primary.main} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </Box>
    </>
  );
}
