import { TableCell, TableHead, TableRow, TableSortLabel } from '@mui/material';

export interface DataTableHeadCell<TColumnId extends string> {
  id: TColumnId;
  label: string;
  align?: 'left' | 'center' | 'right';
}

interface DataTableHeadProps<TColumnId extends string> {
  columns: DataTableHeadCell<TColumnId>[];
  orderBy: TColumnId;
  order: 'asc' | 'desc';
  onSort: (column: TColumnId) => void;
  actionLabel?: string;
}

export default function DataTableHead<TColumnId extends string>({
  columns,
  orderBy,
  order,
  onSort,
  actionLabel = 'Actions',
}: DataTableHeadProps<TColumnId>) {
  return (
    <TableHead>
      <TableRow>
        {columns.map((cell) => (
          <TableCell key={cell.id} align={cell.align || 'left'}>
            <TableSortLabel
              active={orderBy === cell.id}
              direction={orderBy === cell.id ? order : 'asc'}
              onClick={() => onSort(cell.id)}
            >
              {cell.label}
            </TableSortLabel>
          </TableCell>
        ))}
        <TableCell align="right">{actionLabel}</TableCell>
      </TableRow>
    </TableHead>
  );
}
