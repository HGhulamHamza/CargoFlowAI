import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileText, Flag, Info, XCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { DocumentProcessingBadge, DocumentReviewBadge } from '@/components/common/StatusBadges';
import { Button } from '@/components/ui/Button';
import { SlideOver } from '@/components/ui/SlideOver';
import { QUERY_KEYS } from '@/hooks/queryKeys';
import { ROUTES } from '@/lib/routes';
import { documentsService } from '@/services/documentsService';
import type { DocumentReviewStatus, ShippingDocument } from '@/types';
import { formatDateTime, formatFileSize } from '@/utils/formatters';
import { DOCUMENT_CATEGORY_LABELS } from '@/utils/labels';

export interface DocumentPreviewDrawerProps {
  document: ShippingDocument | null;
  onClose: () => void;
}

export function DocumentPreviewDrawer({ document, onClose }: DocumentPreviewDrawerProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const reviewMutation = useMutation({
    mutationFn: ({ docId, reviewStatus }: { docId: string; reviewStatus: DocumentReviewStatus }) =>
      documentsService.updateStatus(docId, reviewStatus, undefined, user?.name ?? 'Coordinator'),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.documents });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shipments });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shipmentDetail(updated.shipmentId) });
      showToast({
        type: 'success',
        title: 'Document review updated',
        description: `${updated.fileName} updated.`,
      });
      onClose();
    },
  });

  if (!document) return null;

  return (
    <SlideOver
      open={Boolean(document)}
      onClose={onClose}
      title={document.fileName}
      subtitle={`${DOCUMENT_CATEGORY_LABELS[document.category]} · ${document.documentNumber}`}
      headerBadge={<DocumentReviewBadge status={document.reviewStatus} />}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to={ROUTES.shipmentDetail(document.shipmentId)}
            onClick={onClose}
            className="text-xs font-medium text-teal-700 hover:text-teal-800"
          >
            Open shipment {document.shipmentReference} →
          </Link>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Flag className="h-3.5 w-3.5 text-amber-600" />}
              loading={reviewMutation.isPending}
              onClick={() =>
                reviewMutation.mutate({
                  docId: document.id,
                  reviewStatus: 'mismatch_flagged',
                })
              }
            >
              Flag Mismatch
            </Button>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<XCircle className="h-3.5 w-3.5 text-red-600" />}
              loading={reviewMutation.isPending}
              onClick={() =>
                reviewMutation.mutate({
                  docId: document.id,
                  reviewStatus: 'rejected',
                })
              }
            >
              Reject
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
              loading={reviewMutation.isPending}
              onClick={() =>
                reviewMutation.mutate({
                  docId: document.id,
                  reviewStatus: 'verified',
                })
              }
            >
              Mark Verified
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Document Metadata */}
        <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs">
          <div>
            <p className="text-slate-500">Associated Shipment</p>
            <Link
              to={ROUTES.shipmentDetail(document.shipmentId)}
              onClick={onClose}
              className="mt-0.5 inline-block font-mono font-semibold text-teal-700 hover:underline"
            >
              {document.shipmentReference}
            </Link>
          </div>
          <div>
            <p className="text-slate-500">Document Number</p>
            <p className="mt-0.5 font-mono font-medium text-slate-900">{document.documentNumber}</p>
          </div>
          <div>
            <p className="text-slate-500">Uploaded By</p>
            <p className="mt-0.5 font-medium text-slate-900">{document.uploadedBy}</p>
          </div>
          <div>
            <p className="text-slate-500">Upload Date</p>
            <p className="mt-0.5 text-slate-800">{formatDateTime(document.uploadedAt)}</p>
          </div>
          <div>
            <p className="text-slate-500">Processing Status</p>
            <div className="mt-1">
              <DocumentProcessingBadge status={document.processingStatus} />
            </div>
          </div>
          <div>
            <p className="text-slate-500">File Size &amp; Format</p>
            <p className="mt-0.5 text-slate-800">
              {formatFileSize(document.fileSizeBytes)} · {document.mimeType}
            </p>
          </div>
        </div>

        {/* Summary Note */}
        <div className="rounded-lg border border-slate-200 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Coordinator &amp; Check Summary
          </h4>
          <p className="mt-1.5 text-sm text-slate-800">{document.summaryNote}</p>
        </div>

        {/* Document Preview Placeholder */}
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-6">
          <div className="mx-auto max-w-md rounded-md border border-slate-200 bg-white p-6 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-500">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    {DOCUMENT_CATEGORY_LABELS[document.category]}
                  </p>
                  <p className="font-mono text-[11px] text-slate-400">{document.documentNumber}</p>
                </div>
              </div>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                PREVIEW PLACEHOLDER
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              <div className="h-3 w-3/4 rounded bg-slate-100" />
              <div className="h-3 w-1/2 rounded bg-slate-100" />
              <div className="my-4 grid grid-cols-3 gap-2 rounded border border-slate-100 p-3">
                <div className="h-2.5 rounded bg-slate-100" />
                <div className="h-2.5 rounded bg-slate-100" />
                <div className="h-2.5 rounded bg-slate-100" />
                <div className="h-2.5 rounded bg-slate-50" />
                <div className="h-2.5 rounded bg-slate-50" />
                <div className="h-2.5 rounded bg-slate-50" />
              </div>
              <div className="h-3 w-5/6 rounded bg-slate-100" />
              <div className="h-3 w-2/3 rounded bg-slate-100" />
            </div>

            <div className="mt-5 flex items-start gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
              <span>
                PDF/image rendering and live OCR field extraction will connect here once backend
                storage and document parsing services are integrated.
              </span>
            </div>
          </div>
        </div>
      </div>
    </SlideOver>
  );
}
