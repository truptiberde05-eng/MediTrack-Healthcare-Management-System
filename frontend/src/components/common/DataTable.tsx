import {
  Box,
  LinearProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
} from '@mui/material';
import type { ReactNode } from 'react';
import EmptyState from './EmptyState';
import ErrorMessage from './ErrorMessage';
import LoadingSpinner from './LoadingSpinner';

export interface Column<T> {
  id: string;
  label: string;
  /** Backend property to sort by. Leave out when the column cannot be sorted. */
  sortField?: string;
  render: (row: T) => ReactNode;
  align?: 'left' | 'right' | 'center';
  hideOnMobile?: boolean;
}

interface Props<T> {
  columns: Column<T>[];
  rows: T[];
  getRowId: (row: T) => number | string;
  loading: boolean;
  loaded: boolean;
  error: string | null;
  page: number; // starts at 0
  rowsPerPage: number;
  totalElements: number;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (size: number) => void;
  sort?: string | string[];
  onSortChange?: (field: string, direction: 'asc' | 'desc') => void;
  onRetry?: () => void;
  onRowClick?: (row: T) => void;
  emptyTitle: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  ariaLabel: string;
}

/**
 * Reusable paged, sortable table with loading / error / empty states.
 * Pages own the data (it lives in Redux); this component only draws it.
 */
export default function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading,
  loaded,
  error,
  page,
  rowsPerPage,
  totalElements,
  onPageChange,
  onRowsPerPageChange,
  sort,
  onSortChange,
  onRetry,
  onRowClick,
  emptyTitle,
  emptyDescription,
  emptyAction,
  ariaLabel,
}: Props<T>) {
  const firstSort = Array.isArray(sort) ? sort[0] : sort;
  const [sortField, sortDirection] = firstSort ? firstSort.split(',') : ['', 'asc'];

  if (error && rows.length === 0) {
    return <ErrorMessage message={error} onRetry={onRetry} title="Could not load data" />;
  }
  if (!loaded) {
    return <LoadingSpinner label="Loading..." />;
  }

  return (
    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
      {loading && <LinearProgress aria-label="Refreshing data" />}
      {error && (
        <Box sx={{ p: 2 }}>
          <ErrorMessage message={error} onRetry={onRetry} title="Could not refresh data" />
        </Box>
      )}
      {rows.length === 0 && !loading ? (
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
      ) : (
        <>
          <TableContainer>
            <Table aria-label={ariaLabel} size="medium">
              <TableHead>
                <TableRow>
                  {columns.map((column) => (
                    <TableCell
                      key={column.id}
                      align={column.align}
                      sortDirection={column.sortField && sortField === column.sortField ? (sortDirection as 'asc' | 'desc') : false}
                      sx={column.hideOnMobile ? { display: { xs: 'none', md: 'table-cell' } } : undefined}
                    >
                      {column.sortField && onSortChange ? (
                        <TableSortLabel
                          active={sortField === column.sortField}
                          direction={sortField === column.sortField ? (sortDirection as 'asc' | 'desc') : 'asc'}
                          onClick={() =>
                            onSortChange(
                              column.sortField as string,
                              sortField === column.sortField && sortDirection === 'asc' ? 'desc' : 'asc',
                            )
                          }
                        >
                          {column.label}
                        </TableSortLabel>
                      ) : (
                        column.label
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow
                    key={getRowId(row)}
                    hover
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    sx={onRowClick ? { cursor: 'pointer' } : undefined}
                  >
                    {columns.map((column) => (
                      <TableCell
                        key={column.id}
                        align={column.align}
                        sx={column.hideOnMobile ? { display: { xs: 'none', md: 'table-cell' } } : undefined}
                      >
                        {column.render(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div"
            count={totalElements}
            page={page}
            rowsPerPage={rowsPerPage}
            rowsPerPageOptions={[5, 10, 25, 50]}
            onPageChange={(_event, newPage) => onPageChange(newPage)}
            onRowsPerPageChange={(event) => onRowsPerPageChange(Number(event.target.value))}
          />
        </>
      )}
    </Paper>
  );
}
