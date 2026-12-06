import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  FileWarning,
  MapPin,
  Package,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import {
  DocumentProcessingBadge,
  DocumentReviewBadge,
  ExceptionSeverityBadge,
  ExceptionStatusBadge,
  ShipmentStatusBadge,
  TransportModeBadge,
} from '@/components/common/StatusBadges';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Tabs, type TabItem } from '@/components/ui/Tabs';
import { DocumentPreviewDrawer } from '@/features/documents/DocumentPreviewDrawer';
import { UploadDocumentModal } from '@/features/documents/UploadDocumentModal';
import { ExceptionDetailDrawer } from '@/features/exceptions/ExceptionDetailDrawer';
import { QUERY_KEYS } from '@/hooks/queryKeys';
import { ROUTES } from '@/lib/routes';
import { shipmentsService } from '@/services/shipmentsService';
import { teamService } from '@/services/teamService';
import type { ShipmentException, ShipmentStatus, ShippingDocument } from '@/types';
import {
  formatDate,
  formatDateTime,
  formatFileSize,
  formatVolumeCbm,
  formatWeightKg,
} from '@/utils/formatters';
import { DOCUMENT_CATEGORY_LABELS, SHIPMENT_STATUS_LABELS } from '@/utils/labels';

type DetailTab = 'overview' | 'documents' | 'exceptions' | 'activity';

export function ShipmentDetailPage() {
  const { shipmentId = '' } = useParams<{ shipmentId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<ShippingDocument | null>(null);
  const [selectedException, setSelectedException] = useState<ShipmentException | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.shipmentDetail(shipmentId),
    queryFn: () => shipmentsService.getById(shipmentId),
    enabled: Boolean(shipmentId),
  });

  const { data: teamMembers = [] } = useQuery({
    queryKey: QUERY_KEYS.team,
    queryFn: teamService.list,
  });

  const statusMutation = useMutation({
    mutationFn: (status: ShipmentStatus) =>
      shipmentsService.updateStatus(data!.shipment.id, status, user?.name ?? 'Coordinator'),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shipmentDetail(shipmentId) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shipments });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard });
      showToast({
        type: 'success',
        title: 'Status updated',
        description: `${updated.reference} marked as ${SHIPMENT_STATUS_LABELS[updated.status]}.`,
      });
    },
  });

  if (isLoading) return <LoadingState label="Loading shipment workspace..." />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  if (!data) {
    return (
      <EmptyState
        icon={<Package className="h-5 w-5" />}
        title="Shipment not found"
        description="The requested shipment reference does not exist in this workspace."
        action={
          <Button variant="outline" onClick={() => navigate(ROUTES.SHIPMENTS)}>
            Back to shipments
          </Button>
        }
      />
    );
  }

  const { shipment, documents, exceptions, activity } = data;
  const openExceptions = exceptions.filter((e) => e.status !== 'resolved');
  const coordinator = teamMembers.find((m) => m.id === shipment.assignedCoordinatorId);
  const missingDocsCount = shipment.documentChecklist.filter((c) => c.status === 'missing').length;

  const tabs: TabItem<DetailTab>[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'documents', label: 'Documents', count: documents.length },
    { id: 'exceptions', label: 'Exceptions', count: exceptions.length },
    { id: 'activity', label: 'Activity', count: activity.length },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        backTo={{ label: 'Back to Shipments', to: ROUTES.SHIPMENTS }}
        title={shipment.reference}
        badge={
          <div className="flex items-center gap-2">
            <ShipmentStatusBadge status={shipment.status} />
            <TransportModeBadge mode={shipment.transportMode} />
          </div>
        }
        description={`${shipment.customer} · ${shipment.origin} (${shipment.originCode}) → ${shipment.destination} (${shipment.destinationCode})`}
        actions={
          <div className="flex items-center gap-2.5">
            <div className="w-44">
              <Select
                aria-label="Update shipment status"
                value={shipment.status}
                onChange={(e) => statusMutation.mutate(e.target.value as ShipmentStatus)}
                options={(Object.keys(SHIPMENT_STATUS_LABELS) as ShipmentStatus[]).map((status) => ({
                  value: status,
                  label: SHIPMENT_STATUS_LABELS[status],
                }))}
              />
            </div>
            <Button
              variant="primary"
              leftIcon={<Upload className="h-4 w-4" />}
              onClick={() => setUploadOpen(true)}
            >
              Upload Document
            </Button>
          </div>
        }
      />

      {/* Quick Summary Strip */}
      <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-2xs sm:grid-cols-5">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Carrier</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{shipment.carrier}</p>
          <p className="text-xs text-slate-500 truncate">{shipment.vesselOrFlight}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">ETD / ETA</p>
          <p className="mt-1 text-sm font-medium text-slate-900 tabular-nums">
            {formatDate(shipment.etd)}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">ETA {formatDate(shipment.eta)}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Cargo Specs</p>
          <p className="mt-1 text-sm font-medium text-slate-900 tabular-nums">
            {formatWeightKg(shipment.grossWeightKg)}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {formatVolumeCbm(shipment.volumeCbm)} · {shipment.packageCount} pkgs
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Documents</p>
          <p className="mt-1 text-sm font-medium text-slate-900 tabular-nums">
            {documents.length} uploaded
          </p>
          <p className="text-xs text-slate-500">
            {missingDocsCount > 0 ? (
              <span className="font-medium text-amber-700">{missingDocsCount} missing</span>
            ) : (
              'Checklist complete'
            )}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Coordinator</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{coordinator?.name ?? 'Unassigned'}</p>
          <p className="text-xs text-slate-500">
            {openExceptions.length > 0 ? (
              <span className="font-medium text-red-600">{openExceptions.length} open exceptions</span>
            ) : (
              'No open exceptions'
            )}
          </p>
        </div>
      </div>

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Parties & Route */}
            <Card>
              <CardHeader>
                <CardTitle>Shipment &amp; Party Details</CardTitle>
                <CardDescription>Commercial parties, routing, and house bill reference</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Customer / Consignee</p>
                  <p className="mt-0.5 font-medium text-slate-900">{shipment.customer}</p>
                  <p className="text-xs text-slate-600">
                    {shipment.customerContact} · {shipment.customerEmail}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Shipper</p>
                  <p className="mt-0.5 font-medium text-slate-900">{shipment.shipper}</p>
                  <p className="text-xs text-slate-600">Incoterms: {shipment.incoterms}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Origin Port / Airport</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {shipment.origin}{' '}
                    <span className="font-mono text-xs text-slate-500">({shipment.originCode})</span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Destination Port / Airport</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {shipment.destination}{' '}
                    <span className="font-mono text-xs text-slate-500">
                      ({shipment.destinationCode})
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">House B/L / HAWB Ref</p>
                  <p className="mt-0.5 font-mono text-xs font-medium text-slate-900">
                    {shipment.houseBillNumber}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Last Updated</p>
                  <p className="mt-0.5 text-xs text-slate-700">
                    {formatDateTime(shipment.lastUpdated)}
                  </p>
                </div>
              </CardContent>
              {shipment.notes && (
                <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                  <p className="text-xs font-medium text-slate-700">Coordinator Notes</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{shipment.notes}</p>
                </div>
              )}
            </Card>

            {/* Detected Issues Summary */}
            <Card>
              <CardHeader
                action={
                  exceptions.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={() => setActiveTab('exceptions')}>
                      View all ({exceptions.length})
                    </Button>
                  )
                }
              >
                <CardTitle>Detected Issues &amp; Exceptions</CardTitle>
                <CardDescription>AI-assisted document and milestone findings</CardDescription>
              </CardHeader>
              <CardContent>
                {exceptions.length === 0 ? (
                  <div className="flex items-center gap-3 rounded-md border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    No exceptions detected on this shipment.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {exceptions.map((exc) => (
                      <button
                        key={exc.id}
                        type="button"
                        onClick={() => setSelectedException(exc)}
                        className="flex w-full items-start justify-between gap-3 rounded-lg border border-slate-200 p-3.5 text-left transition-colors hover:bg-slate-50 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-900">
                              {exc.reference}
                            </span>
                            <ExceptionSeverityBadge severity={exc.severity} />
                            <ExceptionStatusBadge status={exc.status} />
                          </div>
                          <p className="mt-1 text-sm font-medium text-slate-900">{exc.title}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{exc.evidenceSummary}</p>
                        </div>
                        <span className="text-xs font-medium text-teal-700 shrink-0">Inspect</span>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Document Checklist + Milestones */}
          <div className="space-y-6">
            <Card>
              <CardHeader
                action={
                  <Button variant="ghost" size="sm" onClick={() => setUploadOpen(true)}>
                    + Upload
                  </Button>
                }
              >
                <CardTitle>Document Checklist</CardTitle>
                <CardDescription>Required trade &amp; carrier documents</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {shipment.documentChecklist.map((item) => (
                  <div
                    key={`${item.category}-${item.label}`}
                    className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      {item.status === 'uploaded' ? (
                        <FileCheck2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      ) : item.status === 'flagged' ? (
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                      ) : (
                        <FileWarning className="h-4 w-4 text-red-500 shrink-0" />
                      )}
                      <div>
                        <p className="text-xs font-medium text-slate-900">{item.label}</p>
                        <p className="text-[11px] text-slate-400">
                          {item.required ? 'Required' : 'Optional'}
                        </p>
                      </div>
                    </div>
                    <Badge
                      tone={
                        item.status === 'uploaded'
                          ? 'success'
                          : item.status === 'flagged'
                            ? 'warning'
                            : 'danger'
                      }
                    >
                      {item.status === 'uploaded'
                        ? 'Uploaded'
                        : item.status === 'flagged'
                          ? 'Flagged'
                          : 'Missing'}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Key Milestones</CardTitle>
                <CardDescription>Operational transit checkpoints</CardDescription>
              </CardHeader>
              <CardContent>
                {shipment.milestones.length === 0 ? (
                  <p className="text-xs text-slate-500">No milestones recorded yet.</p>
                ) : (
                  <ol className="space-y-3">
                    {shipment.milestones.map((ms) => (
                      <li key={ms.id} className="flex items-start gap-2.5">
                        <span
                          className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                            ms.completed ? 'bg-teal-600' : 'border-2 border-slate-300 bg-white'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-slate-900">{ms.title}</p>
                          <p className="flex items-center gap-1 text-[11px] text-slate-500">
                            <MapPin className="h-3 w-3" />
                            {ms.location} · {formatDateTime(ms.timestamp)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Tab 2: Documents */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-600">
              {documents.length} document{documents.length === 1 ? '' : 's'} associated with{' '}
              <span className="font-mono font-medium text-slate-900">{shipment.reference}</span>
            </p>
            <Button
              size="sm"
              leftIcon={<Upload className="h-3.5 w-3.5" />}
              onClick={() => setUploadOpen(true)}
            >
              Upload Document
            </Button>
          </div>

          {documents.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No documents uploaded yet"
              description="Upload a Commercial Invoice, Packing List, or transport document for this shipment."
              action={
                <Button size="sm" onClick={() => setUploadOpen(true)}>
                  Upload first document
                </Button>
              }
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-2.5">File Name</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Doc Number</th>
                    <th className="px-4 py-2.5">Uploaded</th>
                    <th className="px-4 py-2.5">Processing</th>
                    <th className="px-4 py-2.5">Review</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{doc.fileName}</p>
                        <p className="text-xs text-slate-400">{formatFileSize(doc.fileSizeBytes)}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {DOCUMENT_CATEGORY_LABELS[doc.category]}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        {doc.documentNumber}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(doc.uploadedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <DocumentProcessingBadge status={doc.processingStatus} />
                      </td>
                      <td className="px-4 py-3">
                        <DocumentReviewBadge status={doc.reviewStatus} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="sm" onClick={() => setPreviewDoc(doc)}>
                          Preview
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Exceptions */}
      {activeTab === 'exceptions' && (
        <div className="space-y-3">
          {exceptions.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
              title="No exceptions on this shipment"
              description="All document checks and shipment milestones are currently clear."
            />
          ) : (
            exceptions.map((exc) => {
              const owner = teamMembers.find((m) => m.id === exc.assignedToId);
              return (
                <Card key={exc.id}>
                  <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-900">
                          {exc.reference}
                        </span>
                        <ExceptionSeverityBadge severity={exc.severity} />
                        <ExceptionStatusBadge status={exc.status} />
                        <span className="text-xs text-slate-400">
                          Due {formatDate(exc.dueDate)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{exc.title}</p>
                      <p className="text-xs text-slate-600">{exc.evidenceSummary}</p>
                      <p className="text-xs text-slate-400">
                        Assigned to: <strong className="text-slate-600">{owner?.name ?? 'Unassigned'}</strong>
                      </p>
                    </div>
                    <div className="shrink-0">
                      <Button variant="outline" size="sm" onClick={() => setSelectedException(exc)}>
                        Open Exception
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Tab 4: Activity */}
      {activeTab === 'activity' && (
        <Card>
          <CardHeader>
            <CardTitle>Shipment Activity Timeline</CardTitle>
            <CardDescription>Audit log of document uploads, checks, and exception updates</CardDescription>
          </CardHeader>
          <CardContent>
            {activity.length === 0 ? (
              <p className="text-xs text-slate-500">No activity events recorded yet.</p>
            ) : (
              <div className="space-y-4">
                {activity.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 border-b border-slate-100 pb-3.5 last:border-0 last:pb-0">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-800">{item.message}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {item.actor} · {formatDateTime(item.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <UploadDocumentModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        defaultShipmentId={shipment.id}
      />
      <DocumentPreviewDrawer document={previewDoc} onClose={() => setPreviewDoc(null)} />
      <ExceptionDetailDrawer
        exceptionItem={selectedException}
        onClose={() => setSelectedException(null)}
      />
    </div>
  );
}
