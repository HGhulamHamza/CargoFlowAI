import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, RotateCcw, Search } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { ExceptionSeverityBadge, ExceptionStatusBadge } from '@/components/common/StatusBadges';
import { DataTable, type DataTableColumn } from '@/components/data-display/DataTable';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ExceptionDetailDrawer } from '@/features/exceptions/ExceptionDetailDrawer';
import { QUERY_KEYS } from '@/hooks/queryKeys';
import { ROUTES } from '@/lib/routes';
import { exceptionsService } from '@/services/exceptionsService';
import { teamService } from '@/services/teamService';
import type { ExceptionSeverity, ExceptionStatus, ShipmentException } from '@/types';
import { formatShortDate } from '@/utils/formatters';
import {
  EXCEPTION_SEVERITY_LABELS,
  EXCEPTION_STATUS_LABELS,
  EXCEPTION_TYPE_LABELS,
} from '@/utils/labels';

const PAGE_SIZE = 8;

export function ExceptionsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<string>(
    () => searchParams.get('status') ?? 'all',
  );
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedException, setSelectedException] = useState<ShipmentException | null>(null);

  const {
    data: exceptions = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.exceptions,
    queryFn: exceptionsService.list,
  });

  const { data: teamMembers = [] } = useQuery({
    queryKey: QUERY_KEYS.team,
    queryFn: teamService.list,
  });

  const selectedFromQuery = searchParams.get('selected');
  const activeException =
    selectedException ??
    (selectedFromQuery ? (exceptions.find((e) => e.id === selectedFromQuery) ?? null) : null);

  const assignMutation = useMutation({
    mutationFn: ({ id, assigneeId }: { id: string; assigneeId: string | null }) =>
      exceptionsService.assign(id, assigneeId, user?.name ?? 'Coordinator'),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.exceptions });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.team });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard });
      showToast({
        type: 'success',
        title: `Assigned ${updated.reference}`,
      });
    },
  });

  const quickStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ExceptionStatus }) =>
      exceptionsService.updateStatus(id, status, undefined, user?.name ?? 'Coordinator'),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.exceptions });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shipments });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.team });
      showToast({
        type: 'success',
        title:
          updated.status === 'resolved'
            ? `${updated.reference} marked resolved`
            : `${updated.reference} reopened`,
      });
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exceptions.filter((exc) => {
      if (severityFilter !== 'all' && exc.severity !== severityFilter) return false;
      if (statusFilter === 'active') {
        if (exc.status === 'resolved') return false;
      } else if (statusFilter !== 'all' && exc.status !== statusFilter) {
        return false;
      }
      if (assigneeFilter === 'unassigned' && exc.assignedToId !== null) return false;
      if (
        assigneeFilter !== 'all' &&
        assigneeFilter !== 'unassigned' &&
        exc.assignedToId !== assigneeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        exc.reference.toLowerCase().includes(q) ||
        exc.shipmentReference.toLowerCase().includes(q) ||
        exc.title.toLowerCase().includes(q) ||
        exc.customer.toLowerCase().includes(q) ||
        exc.evidenceSummary.toLowerCase().includes(q)
      );
    });
  }, [exceptions, search, severityFilter, statusFilter, assigneeFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const openCount = exceptions.filter((e) => e.status !== 'resolved').length;
  const criticalCount = exceptions.filter(
    (e) => e.severity === 'critical' && e.status !== 'resolved',
  ).length;

  const resetFilters = () => {
    setSearch('');
    setSeverityFilter('all');
    setStatusFilter('all');
    setAssigneeFilter('all');
    setPage(1);
    setSearchParams({});
  };

  const handleCloseDrawer = () => {
    setSelectedException(null);
    if (searchParams.has('selected')) {
      const next = new URLSearchParams(searchParams);
      next.delete('selected');
      setSearchParams(next);
    }
  };

  const columns: DataTableColumn<ShipmentException>[] = [
    {
      key: 'reference',
      header: 'Exception',
      render: (row) => (
        <div>
          <span className="font-mono text-xs font-semibold text-slate-900">{row.reference}</span>
          <p className="text-[11px] text-slate-500">{EXCEPTION_TYPE_LABELS[row.type]}</p>
        </div>
      ),
    },
    {
      key: 'shipmentReference',
      header: 'Shipment',
      render: (row) => (
        <div>
          <Link
            to={ROUTES.shipmentDetail(row.shipmentId)}
            onClick={(e) => e.stopPropagation()}
            className="font-mono text-xs font-semibold text-teal-700 hover:underline"
          >
            {row.shipmentReference}
          </Link>
          <p className="text-[11px] text-slate-500 truncate max-w-[160px]">{row.customer}</p>
        </div>
      ),
    },
    {
      key: 'severity',
      header: 'Severity',
      render: (row) => <ExceptionSeverityBadge severity={row.severity} />,
    },
    {
      key: 'description',
      header: 'Issue & Evidence Summary',
      render: (row) => (
        <div className="max-w-md">
          <p className="text-sm font-medium text-slate-900 line-clamp-1">{row.title}</p>
          <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{row.evidenceSummary}</p>
        </div>
      ),
    },
    {
      key: 'assignedToId',
      header: 'Assigned To',
      render: (row) => {
        const member = teamMembers.find((m) => m.id === row.assignedToId);
        return (
          <div
            className="flex items-center gap-2 min-w-[165px]"
            onClick={(e) => e.stopPropagation()}
          >
            {member && <Avatar name={member.name} color={member.avatarColor} size="xs" />}
            <Select
              aria-label={`Assign ${row.reference}`}
              value={row.assignedToId ?? ''}
              onChange={(e) =>
                assignMutation.mutate({ id: row.id, assigneeId: e.target.value || null })
              }
              options={[
                { value: '', label: 'Unassigned' },
                ...teamMembers.map((m) => ({ value: m.id, label: m.name })),
              ]}
              className="h-8 text-xs"
            />
          </div>
        );
      },
    },
    {
      key: 'dates',
      header: 'Created / Due',
      render: (row) => (
        <div className="text-xs tabular-nums whitespace-nowrap">
          <p className="text-slate-600">{formatShortDate(row.createdAt)}</p>
          <p className="text-slate-400">Due {formatShortDate(row.dueDate)}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <ExceptionStatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          {row.status === 'resolved' ? (
            <Button
              variant="ghost"
              size="sm"
              title="Reopen exception"
              onClick={() => quickStatusMutation.mutate({ id: row.id, status: 'open' })}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reopen
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => quickStatusMutation.mutate({ id: row.id, status: 'resolved' })}
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
            >
              Resolve
            </Button>
          )}
        </div>
      ),
    },
  ];

  if (isLoading) return <LoadingState label="Loading exception queue..." />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Exceptions"
        description="Investigate document mismatches, missing trade files, and operational holds with supporting evidence."
        badge={
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 tabular-nums">
              {openCount} open
            </span>
            {criticalCount > 0 && (
              <span className="rounded-md border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 tabular-nums">
                {criticalCount} critical
              </span>
            )}
          </div>
        }
      />

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs lg:flex-row lg:items-center">
        <div className="flex-1">
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search exception ref, shipment ref, customer, or evidence..."
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex">
          <div className="lg:w-36">
            <Select
              value={severityFilter}
              onChange={(e) => {
                setSeverityFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All severities' },
                ...(Object.keys(EXCEPTION_SEVERITY_LABELS) as ExceptionSeverity[]).map((sev) => ({
                  value: sev,
                  label: EXCEPTION_SEVERITY_LABELS[sev],
                })),
              ]}
            />
          </div>
          <div className="lg:w-44">
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All statuses' },
                { value: 'active', label: 'All unresolved' },
                ...(Object.keys(EXCEPTION_STATUS_LABELS) as ExceptionStatus[]).map((status) => ({
                  value: status,
                  label: EXCEPTION_STATUS_LABELS[status],
                })),
              ]}
            />
          </div>
          <div className="lg:w-44">
            <Select
              value={assigneeFilter}
              onChange={(e) => {
                setAssigneeFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All assignees' },
                { value: 'unassigned', label: 'Unassigned' },
                ...teamMembers.map((m) => ({ value: m.id, label: m.name })),
              ]}
            />
          </div>
          {(search ||
            severityFilter !== 'all' ||
            statusFilter !== 'all' ||
            assigneeFilter !== 'all') && (
            <Button variant="ghost" onClick={resetFilters}>
              Clear
            </Button>
          )}
        </div>
      </div>

      <DataTable
        data={paginated}
        columns={columns}
        rowKey={(row) => row.id}
        selectedRowKey={activeException?.id}
        onRowClick={(row) => setSelectedException(row)}
        pagination={{
          page,
          pageSize: PAGE_SIZE,
          totalItems: filtered.length,
          onPageChange: setPage,
        }}
        emptyState={
          <EmptyState
            icon={<AlertTriangle className="h-5 w-5" />}
            title="No exceptions match these filters"
            description="Adjust your severity, status, or assignee filters to view other items."
            action={
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Reset filters
              </Button>
            }
          />
        }
      />

      <ExceptionDetailDrawer exceptionItem={activeException} onClose={handleCloseDrawer} />
    </div>
  );
}
