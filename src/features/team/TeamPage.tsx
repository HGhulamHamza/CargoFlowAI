import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Mail, Search, UserPlus, Users } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type DataTableColumn } from '@/components/data-display/DataTable';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { InviteMemberModal } from '@/features/team/InviteMemberModal';
import { QUERY_KEYS } from '@/hooks/queryKeys';
import { ROUTES } from '@/lib/routes';
import { teamService, type TeamMemberWithMetrics } from '@/services/teamService';
import type { UserRole } from '@/types';
import { formatDateTime } from '@/utils/formatters';
import { USER_ROLE_LABELS } from '@/utils/labels';

export function TeamPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [inviteOpen, setInviteOpen] = useState(false);

  const {
    data: members = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.team,
    queryFn: teamService.list,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((member) => {
      if (roleFilter !== 'all' && member.role !== roleFilter) return false;
      if (!q) return true;
      return (
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.region.toLowerCase().includes(q)
      );
    });
  }, [members, search, roleFilter]);

  const columns: DataTableColumn<TeamMemberWithMetrics>[] = [
    {
      key: 'name',
      header: 'Team Member',
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.name} color={row.avatarColor} size="md" />
          <div>
            <p className="text-sm font-medium text-slate-900">{row.name}</p>
            <p className="flex items-center gap-1 text-xs text-slate-500">
              <Mail className="h-3 w-3 text-slate-400" />
              {row.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => (
        <span className="text-xs font-medium text-slate-800">{USER_ROLE_LABELS[row.role]}</span>
      ),
    },
    {
      key: 'region',
      header: 'Hub / Desk',
      render: (row) => <span className="text-xs text-slate-600">{row.region}</span>,
    },
    {
      key: 'assignedOpenExceptions',
      header: 'Open Exceptions',
      align: 'center',
      render: (row) => (
        <Badge tone={row.assignedOpenExceptions > 0 ? 'warning' : 'neutral'}>
          <span className="tabular-nums">{row.assignedOpenExceptions}</span>
        </Badge>
      ),
    },
    {
      key: 'assignedShipments',
      header: 'Active Shipments',
      align: 'center',
      render: (row) => (
        <span className="text-xs font-medium text-slate-700 tabular-nums">
          {row.assignedShipments}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={row.status === 'active' ? 'success' : 'info'} dot>
          {row.status === 'active' ? 'Active' : 'Invited'}
        </Badge>
      ),
    },
    {
      key: 'lastActiveAt',
      header: 'Last Activity',
      render: (row) => (
        <span className="text-xs text-slate-500 tabular-nums">
          {formatDateTime(row.lastActiveAt)}
        </span>
      ),
    },
  ];

  if (isLoading) return <LoadingState label="Loading team members..." />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Team"
        description="Manage freight operations coordinators, compliance specialists, and exception workload."
        actions={
          <Button
            variant="primary"
            leftIcon={<UserPlus className="h-4 w-4" />}
            onClick={() => setInviteOpen(true)}
          >
            Invite Team Member
          </Button>
        }
      />

      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center">
        <div className="flex-1">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search team member name, email, or hub..."
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="sm:w-56">
          <Select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All roles' },
              ...(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((role) => ({
                value: role,
                label: USER_ROLE_LABELS[role],
              })),
            ]}
          />
        </div>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={() => navigate(ROUTES.EXCEPTIONS)}
        emptyState={
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No team members found"
            description="Adjust your search or role filter, or invite a new team member."
          />
        }
      />

      <InviteMemberModal open={inviteOpen} onClose={() => setInviteOpen(false)} />
    </div>
  );
}
