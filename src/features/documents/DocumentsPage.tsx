import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Eye, FileText, Search, Upload } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { DocumentProcessingBadge, DocumentReviewBadge } from '@/components/common/StatusBadges';
import { DataTable, type DataTableColumn } from '@/components/data-display/DataTable';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { DocumentPreviewDrawer } from '@/features/documents/DocumentPreviewDrawer';
import { UploadDocumentModal } from '@/features/documents/UploadDocumentModal';
import { QUERY_KEYS } from '@/hooks/queryKeys';
import { ROUTES } from '@/lib/routes';
import { documentsService } from '@/services/documentsService';
import type {
  DocumentCategory,
  DocumentProcessingStatus,
  DocumentReviewStatus,
  ShippingDocument,
} from '@/types';
import { formatDateTime, formatFileSize } from '@/utils/formatters';
import {
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_PROCESSING_LABELS,
  DOCUMENT_REVIEW_LABELS,
} from '@/utils/labels';

const PAGE_SIZE = 10;

export function DocumentsPage() {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [processingFilter, setProcessingFilter] = useState('all');
  const [reviewFilter, setReviewFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<ShippingDocument | null>(null);

  const {
    data: documents = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.documents,
    queryFn: documentsService.list,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((doc) => {
      if (categoryFilter !== 'all' && doc.category !== categoryFilter) return false;
      if (processingFilter !== 'all' && doc.processingStatus !== processingFilter) return false;
      if (reviewFilter !== 'all' && doc.reviewStatus !== reviewFilter) return false;
      if (!q) return true;
      return (
        doc.fileName.toLowerCase().includes(q) ||
        doc.shipmentReference.toLowerCase().includes(q) ||
        doc.documentNumber.toLowerCase().includes(q) ||
        doc.uploadedBy.toLowerCase().includes(q)
      );
    });
  }, [documents, search, categoryFilter, processingFilter, reviewFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('all');
    setProcessingFilter('all');
    setReviewFilter('all');
    setPage(1);
  };

  const columns: DataTableColumn<ShippingDocument>[] = [
    {
      key: 'fileName',
      header: 'Document',
      render: (row) => (
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">{row.fileName}</p>
          <p className="text-xs text-slate-400">
            <span className="font-mono">{row.documentNumber}</span> · {formatFileSize(row.fileSizeBytes)}
          </p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Document Type',
      render: (row) => (
        <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
          {DOCUMENT_CATEGORY_LABELS[row.category]}
        </span>
      ),
    },
    {
      key: 'shipmentReference',
      header: 'Shipment',
      render: (row) => (
        <Link
          to={ROUTES.shipmentDetail(row.shipmentId)}
          onClick={(e) => e.stopPropagation()}
          className="font-mono text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap"
        >
          {row.shipmentReference}
        </Link>
      ),
    },
    {
      key: 'uploadedAt',
      header: 'Upload Date',
      render: (row) => (
        <div className="text-xs whitespace-nowrap">
          <p className="text-slate-700 tabular-nums">{formatDateTime(row.uploadedAt)}</p>
          <p className="text-slate-400">{row.uploadedBy}</p>
        </div>
      ),
    },
    {
      key: 'processingStatus',
      header: 'Processing Status',
      render: (row) => <DocumentProcessingBadge status={row.processingStatus} />,
    },
    {
      key: 'reviewStatus',
      header: 'Review Status',
      render: (row) => <DocumentReviewBadge status={row.reviewStatus} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={(e) => {
            e.stopPropagation();
            setPreviewDoc(row);
          }}
        >
          Preview
        </Button>
      ),
    },
  ];

  if (isLoading) return <LoadingState label="Loading shipping documents..." />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Documents"
        description="Manage Commercial Invoices, Packing Lists, Bills of Lading, and Air Waybills across shipments."
        actions={
          <Button
            variant="primary"
            leftIcon={<Upload className="h-4 w-4" />}
            onClick={() => setUploadOpen(true)}
          >
            Upload Document
          </Button>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs lg:flex-row lg:items-center">
        <div className="flex-1">
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search file name, document number, shipment ref, or uploader..."
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex">
          <div className="lg:w-44">
            <Select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All document types' },
                ...(Object.keys(DOCUMENT_CATEGORY_LABELS) as DocumentCategory[]).map((cat) => ({
                  value: cat,
                  label: DOCUMENT_CATEGORY_LABELS[cat],
                })),
              ]}
            />
          </div>
          <div className="lg:w-40">
            <Select
              value={processingFilter}
              onChange={(e) => {
                setProcessingFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All processing' },
                ...(Object.keys(DOCUMENT_PROCESSING_LABELS) as DocumentProcessingStatus[]).map(
                  (status) => ({
                    value: status,
                    label: DOCUMENT_PROCESSING_LABELS[status],
                  }),
                ),
              ]}
            />
          </div>
          <div className="lg:w-40">
            <Select
              value={reviewFilter}
              onChange={(e) => {
                setReviewFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All review states' },
                ...(Object.keys(DOCUMENT_REVIEW_LABELS) as DocumentReviewStatus[]).map((status) => ({
                  value: status,
                  label: DOCUMENT_REVIEW_LABELS[status],
                })),
              ]}
            />
          </div>
          {(search ||
            categoryFilter !== 'all' ||
            processingFilter !== 'all' ||
            reviewFilter !== 'all') && (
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
        onRowClick={(row) => setPreviewDoc(row)}
        pagination={{
          page,
          pageSize: PAGE_SIZE,
          totalItems: filtered.length,
          onPageChange: setPage,
        }}
        emptyState={
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="No documents match your filters"
            description="Adjust your filters or upload a shipping document to get started."
            action={
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Reset filters
              </Button>
            }
          />
        }
      />

      <UploadDocumentModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
      <DocumentPreviewDrawer document={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
