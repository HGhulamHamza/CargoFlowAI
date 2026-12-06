import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Plus, Search, Ship } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { ShipmentStatusBadge, TransportModeBadge } from '@/components/common/StatusBadges';
import {
  DataTable,
  type DataTableColumn,
  type SortState,
} from '@/components/data-display/DataTable';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { CreateShipmentModal } from '@/features/shipments/CreateShipmentModal';
import { QUERY_KEYS } from '@/hooks/queryKeys';
import { ROUTES } from '@/lib/routes';
import { exceptionsService } from '@/services/exceptionsService';
import { shipmentsService } from '@/services/shipmentsService';
import type { Shipment, ShipmentStatus, TransportMode } from '@/types';
import { formatDateTime, formatShortDate } from '@/utils/formatters';
import { SHIPMENT_STATUS_LABELS, TRANSPORT_MODE_LABELS } from '@/utils/labels';

const PAGE_SIZE = 8;

export function ShipmentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(() => searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<string>(
    () => searchParams.get('status') ?? 'all',
  );
  const [modeFilter, setModeFilter] = useState<string>('all');
  const [sort, setSort] = useState<SortState>({ key: 'lastUpdated', direction: 'desc' });
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  const {
    data: shipments = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.shipments,
    queryFn: shipmentsService.list,
  });

  const { data: exceptions = [] } = useQuery({
    queryKey: QUERY_KEYS.exceptions,
    queryFn: exceptionsService.list,
  });

  const openExceptionsByShipment = useMemo(() => {
    const map = new Map<string, number>();
    for (const exc of exceptions) {
      if (exc.status !== 'resolved') {
        map.set(exc.shipmentId, (map.get(exc.shipmentId) ?? 0) + 1);
      }
    }
    return map;
  }, [exceptions]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = shipments.filter((shp) => {
      if (statusFilter !== 'all' && shp.status !== statusFilter) return false;
      if (modeFilter !== 'all' && shp.transportMode !== modeFilter) return false;
      if (!q) return true;
      return (
        shp.reference.toLowerCase().includes(q) ||
        shp.customer.toLowerCase().includes(q) ||
        shp.origin.toLowerCase().includes(q) ||
        shp.originCode.toLowerCase().includes(q) ||
        shp.destination.toLowerCase().includes(q) ||
        shp.destinationCode.toLowerCase().includes(q) ||
        shp.carrier.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      const dir = sort.direction === 'asc' ? 1 : -1;
      switch (sort.key) {
        case 'reference':
          return a.reference.localeCompare(b.reference) * dir;
        case 'customer':
          return a.customer.localeCompare(b.customer) * dir;
        case 'etd':
          return (new Date(a.etd).getTime() - new Date(b.etd).getTime()) * dir;
        case 'openExceptions': {
          const countA = openExceptionsByShipment.get(a.id) ?? 0;
          const countB = openExceptionsByShipment.get(b.id) ?? 0;
          return (countA - countB) * dir;
        }
        case 'lastUpdated':
        default:
          return (new Date(a.lastUpdated).getTime() - new Date(b.lastUpdated).getTime()) * dir;
      }
    });
  }, [shipments, search, statusFilter, modeFilter, sort, openExceptionsByShipment]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredAndSorted.slice(start, start + PAGE_SIZE);
  }, [filteredAndSorted, page]);

  const handleSortChange = (key: string) => {
    setPage(1);
    setSort((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' },
    );
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setModeFilter('all');
    setPage(1);
    setSearchParams({});
  };

  const columns: DataTableColumn<Shipment>[] = [
    {
      key: 'reference',
      header: 'Shipment Ref',
      sortable: true,
      render: (row) => (
        <div>
          <span className="font-mono text-xs font-semibold text-teal-700">{row.reference}</span>
          <p className="text-[11px] text-slate-400 font-mono">{row.houseBillNumber}</p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      sortable: true,
      render: (row) => (
        <div>
          <p className="text-sm font-medium text-slate-900">{row.customer}</p>
          <p className="text-xs text-slate-500">{row.carrier}</p>
        </div>
      ),
    },
    {
      key: 'origin',
      header: 'Origin',
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-slate-800">{row.origin}</p>
          <p className="font-mono text-[11px] text-slate-400">{row.originCode}</p>
        </div>
      ),
    },
    {
      key: 'destination',
      header: 'Destination',
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-slate-800">{row.destination}</p>
          <p className="font-mono text-[11px] text-slate-400">{row.destinationCode}</p>
        </div>
      ),
    },
    {
      key: 'transportMode',
      header: 'Mode',
      render: (row) => <TransportModeBadge mode={row.transportMode} />,
    },
    {
      key: 'etd',
      header: 'ETD / ETA',
      sortable: true,
      render: (row) => (
        <div className="text-xs tabular-nums whitespace-nowrap">
          <p className="text-slate-800">
            <span className="text-slate-400">ETD</span> {formatShortDate(row.etd)}
          </p>
          <p className="text-slate-500">
            <span className="text-slate-400">ETA</span> {formatShortDate(row.eta)}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <ShipmentStatusBadge status={row.status} />,
    },
    {
      key: 'openExceptions',
      header: 'Open Exceptions',
      sortable: true,
      align: 'center',
      render: (row) => {
        const count = openExceptionsByShipment.get(row.id) ?? 0;
        if (count === 0) {
          return <span className="text-xs text-slate-400 tabular-nums">0</span>;
        }
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 border border-red-200 tabular-nums">
            <AlertTriangle className="h-3 w-3" />
            {count}
          </span>
        );
      },
    },
    {
      key: 'lastUpdated',
      header: 'Last Updated',
      sortable: true,
      render: (row) => (
        <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
          {formatDateTime(row.lastUpdated)}
        </span>
      ),
    },
  ];

  if (isLoading) return <LoadingState label="Loading shipments..." />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Shipments"
        description="Track active bookings, document readiness, ETAs, and open exception flags."
        actions={
          <Button
            variant="primary"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          >
            Create Shipment
          </Button>
        }
      />

      {/* Filter toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center">
        <div className="flex-1">
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search reference, customer, carrier, origin or destination..."
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:w-auto">
          <div className="sm:w-44">
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All statuses' },
                ...(Object.keys(SHIPMENT_STATUS_LABELS) as ShipmentStatus[]).map((status) => ({
                  value: status,
                  label: SHIPMENT_STATUS_LABELS[status],
                })),
              ]}
            />
          </div>
          <div className="sm:w-40">
            <Select
              value={modeFilter}
              onChange={(e) => {
                setModeFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All modes' },
                ...(Object.keys(TRANSPORT_MODE_LABELS) as TransportMode[]).map((mode) => ({
                  value: mode,
                  label: TRANSPORT_MODE_LABELS[mode],
                })),
              ]}
            />
          </div>
          {(search || statusFilter !== 'all' || modeFilter !== 'all') && (
            <Button variant="ghost" size="md" onClick={handleResetFilters}>
              Clear
            </Button>
          )}
        </div>
      </div>

      <DataTable
        data={paginated}
        columns={columns}
        rowKey={(row) => row.id}
        sort={sort}
        onSortChange={handleSortChange}
        onRowClick={(row) => navigate(ROUTES.shipmentDetail(row.id))}
        pagination={{
          page,
          pageSize: PAGE_SIZE,
          totalItems: filteredAndSorted.length,
          onPageChange: setPage,
        }}
        emptyState={
          <EmptyState
            icon={<Ship className="h-5 w-5" />}
            title="No matching shipments"
            description="Adjust your search query or status filters, or create a new shipment."
            action={
              <Button variant="outline" size="sm" onClick={handleResetFilters}>
                Reset filters
              </Button>
            }
          />
        }
      />

      <CreateShipmentModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
