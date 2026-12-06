import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileWarning,
  Package,
  Plus,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { ExceptionSeverityBadge, ExceptionStatusBadge } from '@/components/common/StatusBadges';
import { StatCard } from '@/components/data-display/StatCard';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { CreateShipmentModal } from '@/features/shipments/CreateShipmentModal';
import { UploadDocumentModal } from '@/features/documents/UploadDocumentModal';
import { QUERY_KEYS } from '@/hooks/queryKeys';
import { ROUTES } from '@/lib/routes';
import { dashboardService } from '@/services/dashboardService';
import { formatDateTime } from '@/utils/formatters';

export function DashboardPage() {
  const navigate = useNavigate();
  const [createShipmentOpen, setCreateShipmentOpen] = useState(false);
  const [uploadDocOpen, setUploadDocOpen] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.dashboard,
    queryFn: dashboardService.getSummary,
  });

  if (isLoading) {
    return <LoadingState label="Loading operations overview..." />;
  }

  if (isError || !data) {
    return <ErrorState onRetry={() => refetch()} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Overview"
        description="Monitor active shipments, missing documentation, and exception resolution across your team."
        actions={
          <>
            <Button
              variant="outline"
              size="md"
              leftIcon={<Upload className="h-4 w-4" />}
              onClick={() => setUploadDocOpen(true)}
            >
              Upload Document
            </Button>
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setCreateShipmentOpen(true)}
            >
              Create Shipment
            </Button>
          </>
        }
      />

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Total Active Shipments"
          value={data.totalActiveShipments}
          sublabel="In transit, booked & port"
          tone="teal"
          icon={<Package className="h-4 w-4" />}
          onClick={() => navigate(ROUTES.SHIPMENTS)}
        />
        <StatCard
          label="Requiring Attention"
          value={data.shipmentsRequiringAttention}
          sublabel="Holds & flagged bookings"
          tone="warning"
          icon={<ShieldAlert className="h-4 w-4" />}
          onClick={() => navigate(`${ROUTES.SHIPMENTS}?status=attention_required`)}
        />
        <StatCard
          label="Open Exceptions"
          value={data.openExceptions}
          sublabel="Unresolved ops issues"
          tone="danger"
          icon={<AlertTriangle className="h-4 w-4" />}
          onClick={() => navigate(ROUTES.EXCEPTIONS)}
        />
        <StatCard
          label="Missing Documents"
          value={data.missingDocuments}
          sublabel="Required checklist items"
          tone="warning"
          icon={<FileWarning className="h-4 w-4" />}
          onClick={() => navigate(ROUTES.DOCUMENTS)}
        />
        <StatCard
          label="Resolved Exceptions"
          value={data.resolvedExceptions}
          sublabel="Closed in current cycle"
          tone="success"
          icon={<CheckCircle2 className="h-4 w-4" />}
          onClick={() => navigate(`${ROUTES.EXCEPTIONS}?status=resolved`)}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            action={
              <Link
                to={ROUTES.SHIPMENTS}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                View shipments <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            <CardTitle>Shipment Activity Overview</CardTitle>
            <CardDescription>Active shipment volume vs. exceptions opened and resolved</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.activitySeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="activeShipmentsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d9488" stopOpacity={0.16} />
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="activeShipments"
                    name="Active Shipments"
                    stroke="#0d9488"
                    strokeWidth={2}
                    fill="url(#activeShipmentsFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="exceptionsOpened"
                    name="Exceptions Opened"
                    stroke="#dc2626"
                    strokeWidth={1.75}
                    fill="transparent"
                  />
                  <Area
                    type="monotone"
                    dataKey="exceptionsResolved"
                    name="Exceptions Resolved"
                    stroke="#0284c7"
                    strokeWidth={1.75}
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            action={
              <Link
                to={ROUTES.EXCEPTIONS}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                Triage queue <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            <CardTitle>Open Exception Severity</CardTitle>
            <CardDescription>Distribution of unresolved shipment exceptions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.severityBreakdown}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={64}
                    tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Open Exceptions" radius={[0, 4, 4, 0]} barSize={20}>
                    {data.severityBreakdown.map((entry) => (
                      <Cell key={entry.severity} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
              {data.severityBreakdown.map((item) => (
                <div key={item.severity} className="flex items-center justify-between rounded-md bg-slate-50 px-2.5 py-1.5 text-xs">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.fill }} />
                    {item.label}
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">{item.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Operational Feeds + Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Open Exceptions */}
        <Card className="lg:col-span-2">
          <CardHeader
            action={
              <Link
                to={ROUTES.EXCEPTIONS}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                All exceptions <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            <CardTitle>Priority Open Exceptions</CardTitle>
            <CardDescription>Issues requiring coordinator verification or partner outreach</CardDescription>
          </CardHeader>
          <div className="divide-y divide-slate-100">
            {data.recentExceptions.map((exc) => (
              <button
                key={exc.id}
                type="button"
                onClick={() => navigate(`${ROUTES.EXCEPTIONS}?selected=${exc.id}`)}
                className="flex w-full items-start justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-slate-50 cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900">
                      {exc.reference}
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="font-mono text-xs font-medium text-teal-700">
                      {exc.shipmentReference}
                    </span>
                    <ExceptionSeverityBadge severity={exc.severity} />
                    <ExceptionStatusBadge status={exc.status} />
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-900 truncate">{exc.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{exc.evidenceSummary}</p>
                </div>
                <div className="hidden text-right text-xs text-slate-500 sm:block shrink-0">
                  <p className="font-medium text-slate-700">{exc.customer}</p>
                  <p className="mt-0.5">{formatDateTime(exc.createdAt)}</p>
                </div>
              </button>
            ))}
          </div>
        </Card>

        {/* Recent Activity & Quick Actions */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common coordinator workflows</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 p-4">
              <Button
                variant="outline"
                className="w-full justify-between"
                onClick={() => setCreateShipmentOpen(true)}
              >
                <span className="flex items-center gap-2">
                  <Plus className="h-4 w-4 text-teal-600" />
                  Create new shipment
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </Button>
              <Button
                variant="outline"
                className="w-full justify-between"
                onClick={() => setUploadDocOpen(true)}
              >
                <span className="flex items-center gap-2">
                  <Upload className="h-4 w-4 text-teal-600" />
                  Upload shipping document
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </Button>
              <Button
                variant="outline"
                className="w-full justify-between"
                onClick={() => navigate(ROUTES.EXCEPTIONS)}
              >
                <span className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Review open exceptions ({data.openExceptions})
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Shipment Activity</CardTitle>
              <CardDescription>Latest operational updates</CardDescription>
            </CardHeader>
            <div className="divide-y divide-slate-100">
              {data.recentActivity.map((event) => (
                <Link
                  key={event.id}
                  to={ROUTES.shipmentDetail(event.shipmentId)}
                  className="block px-5 py-3 transition-colors hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-teal-700">
                      {event.shipmentReference}
                    </span>
                    <span className="text-slate-400">{formatDateTime(event.timestamp)}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-700 leading-relaxed">{event.message}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">By {event.actor}</p>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <CreateShipmentModal open={createShipmentOpen} onClose={() => setCreateShipmentOpen(false)} />
      <UploadDocumentModal open={uploadDocOpen} onClose={() => setUploadDocOpen(false)} />
    </div>
  );
}
