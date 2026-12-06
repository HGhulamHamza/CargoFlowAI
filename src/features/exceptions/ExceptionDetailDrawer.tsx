import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  Copy,
  FileSearch,
  Mail,
  RotateCcw,
  Send,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { ExceptionSeverityBadge, ExceptionStatusBadge } from '@/components/common/StatusBadges';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { SlideOver } from '@/components/ui/SlideOver';
import { Textarea } from '@/components/ui/Textarea';
import { QUERY_KEYS } from '@/hooks/queryKeys';
import { ROUTES } from '@/lib/routes';
import { exceptionsService } from '@/services/exceptionsService';
import { teamService, type TeamMemberWithMetrics } from '@/services/teamService';
import type { ExceptionStatus, ShipmentException } from '@/types';
import { formatDate, formatDateTime } from '@/utils/formatters';
import { EXCEPTION_STATUS_LABELS, EXCEPTION_TYPE_LABELS } from '@/utils/labels';

export interface ExceptionDetailDrawerProps {
  exceptionItem: ShipmentException | null;
  onClose: () => void;
}

function ExceptionDetailBody({
  liveException,
  teamMembers,
  onClose,
}: {
  liveException: ShipmentException;
  teamMembers: TeamMemberWithMetrics[];
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [resolutionNote, setResolutionNote] = useState(liveException.resolutionNote ?? '');
  const [draftRecipientEmail, setDraftRecipientEmail] = useState(
    liveException.communicationDraft.recipientEmail,
  );
  const [draftSubject, setDraftSubject] = useState(liveException.communicationDraft.subject);
  const [draftBody, setDraftBody] = useState(liveException.communicationDraft.body);

  const invalidateRelated = (shipmentId: string) => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.exceptions });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shipments });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shipmentDetail(shipmentId) });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.team });
  };

  const assignMutation = useMutation({
    mutationFn: (assigneeId: string | null) =>
      exceptionsService.assign(liveException.id, assigneeId, user?.name ?? 'Coordinator'),
    onSuccess: (updated) => {
      invalidateRelated(updated.shipmentId);
      const assigneeName =
        teamMembers.find((m) => m.id === updated.assignedToId)?.name ?? 'Unassigned';
      showToast({
        type: 'success',
        title: `Assignment updated (${updated.reference})`,
        description: `Assigned to ${assigneeName}.`,
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ status, note }: { status: ExceptionStatus; note?: string }) =>
      exceptionsService.updateStatus(
        liveException.id,
        status,
        note,
        user?.name ?? 'Coordinator',
      ),
    onSuccess: (updated) => {
      invalidateRelated(updated.shipmentId);
      showToast({
        type: 'success',
        title:
          updated.status === 'resolved'
            ? `Exception ${updated.reference} resolved`
            : `Exception ${updated.reference} updated`,
        description: `Status is now ${EXCEPTION_STATUS_LABELS[updated.status]}.`,
      });
    },
  });

  const draftMutation = useMutation({
    mutationFn: ({ markAsSent }: { markAsSent: boolean }) =>
      exceptionsService.saveCommunicationDraft(
        liveException.id,
        {
          ...liveException.communicationDraft,
          recipientEmail: draftRecipientEmail,
          subject: draftSubject,
          body: draftBody,
        },
        markAsSent,
        user?.name ?? 'Coordinator',
      ),
    onSuccess: (updated, variables) => {
      invalidateRelated(updated.shipmentId);
      showToast({
        type: 'success',
        title: variables.markAsSent ? 'Communication logged' : 'Draft saved',
        description: variables.markAsSent
          ? `Outreach to ${updated.communicationDraft.recipientEmail} recorded in history.`
          : 'Partner communication draft updated.',
      });
    },
  });

  const handleCopyDraft = async () => {
    try {
      await navigator.clipboard.writeText(`Subject: ${draftSubject}\n\n${draftBody}`);
      showToast({
        type: 'info',
        title: 'Copied to clipboard',
        description: 'Email subject and body copied for sending.',
      });
    } catch {
      showToast({
        type: 'warning',
        title: 'Copy unavailable',
        description: 'Select and copy the text manually from the editor.',
      });
    }
  };

  const isResolved = liveException.status === 'resolved';

  return (
    <SlideOver
      open
      onClose={onClose}
      title={`${liveException.reference} — ${liveException.title}`}
      subtitle={`${EXCEPTION_TYPE_LABELS[liveException.type]} · ${liveException.customer}`}
      headerBadge={
        <div className="flex items-center gap-1.5">
          <ExceptionSeverityBadge severity={liveException.severity} />
          <ExceptionStatusBadge status={liveException.status} />
        </div>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <Link
            to={ROUTES.shipmentDetail(liveException.shipmentId)}
            onClick={onClose}
            className="text-xs font-medium text-teal-700 hover:text-teal-800"
          >
            View shipment {liveException.shipmentReference} →
          </Link>
          <div className="flex items-center gap-2">
            {isResolved ? (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                loading={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    status: 'open',
                    note: 'Reopened for follow-up verification.',
                  })
                }
              >
                Reopen Exception
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                loading={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    status: 'resolved',
                    note: resolutionNote || 'Verified and resolved by coordinator.',
                  })
                }
              >
                Resolve Exception
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3">
          <Select
            label="Assigned Owner"
            value={liveException.assignedToId ?? ''}
            onChange={(e) => assignMutation.mutate(e.target.value || null)}
            options={[
              { value: '', label: 'Unassigned' },
              ...teamMembers.map((m) => ({ value: m.id, label: m.name })),
            ]}
          />
          <Select
            label="Workflow Status"
            value={liveException.status}
            onChange={(e) =>
              statusMutation.mutate({ status: e.target.value as ExceptionStatus })
            }
            options={(Object.keys(EXCEPTION_STATUS_LABELS) as ExceptionStatus[]).map((status) => ({
              value: status,
              label: EXCEPTION_STATUS_LABELS[status],
            }))}
          />
          <div className="text-xs">
            <p className="mb-1.5 font-medium text-slate-700">SLA Due Date</p>
            <div className="flex h-9 items-center rounded-md border border-slate-200 bg-white px-3 text-slate-800 tabular-nums">
              {formatDate(liveException.dueDate)}
            </div>
          </div>
        </div>

        <section className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Issue Description
          </h4>
          <p className="text-sm leading-relaxed text-slate-800">{liveException.description}</p>
          <div className="rounded-md border border-teal-200 bg-teal-50/60 px-3.5 py-2.5 text-xs text-teal-900">
            <span className="font-semibold">AI Check Summary:</span> {liveException.aiConfidenceNote}
          </div>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center gap-1.5">
            <FileSearch className="h-4 w-4 text-slate-500" />
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Supporting Evidence
            </h4>
          </div>
          {liveException.evidenceItems.length === 0 ? (
            <p className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
              {liveException.evidenceSummary}
            </p>
          ) : (
            <div className="space-y-2.5">
              {liveException.evidenceItems.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs"
                >
                  <p className="font-semibold text-slate-900">{ev.fieldLabel}</p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2">
                      <p className="text-[11px] text-slate-500">{ev.sourceALabel}</p>
                      <p className="mt-0.5 font-mono font-medium text-slate-900">
                        {ev.sourceAValue}
                      </p>
                    </div>
                    <div className="rounded border border-amber-200 bg-amber-50/60 px-3 py-2">
                      <p className="text-[11px] text-amber-800">{ev.sourceBLabel}</p>
                      <p className="mt-0.5 font-mono font-medium text-slate-900">
                        {ev.sourceBValue}
                      </p>
                    </div>
                  </div>
                  {ev.note && <p className="mt-2 text-slate-500">{ev.note}</p>}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-2">
          <Textarea
            label="Resolution / Verification Note"
            rows={2}
            value={resolutionNote}
            onChange={(e) => setResolutionNote(e.target.value)}
            placeholder="Record corrective action taken or document reference received..."
          />
        </section>

        <section className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-teal-600" />
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Customer &amp; Partner Communication Draft
              </h4>
            </div>
            {liveException.communicationDraft.sentAt && (
              <span className="text-[11px] font-medium text-emerald-700">
                Logged {formatDateTime(liveException.communicationDraft.sentAt)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Recipient Email"
              value={draftRecipientEmail}
              onChange={(e) => setDraftRecipientEmail(e.target.value)}
            />
            <Input
              label="Subject"
              value={draftSubject}
              onChange={(e) => setDraftSubject(e.target.value)}
            />
          </div>
          <Textarea
            label="Message Draft"
            rows={6}
            value={draftBody}
            onChange={(e) => setDraftBody(e.target.value)}
          />
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Copy className="h-3.5 w-3.5" />}
              onClick={handleCopyDraft}
            >
              Copy Draft
            </Button>
            <Button
              variant="outline"
              size="sm"
              loading={draftMutation.isPending}
              onClick={() => draftMutation.mutate({ markAsSent: false })}
            >
              Save Draft
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Send className="h-3.5 w-3.5" />}
              loading={draftMutation.isPending}
              onClick={() => draftMutation.mutate({ markAsSent: true })}
            >
              Log Outreach as Sent
            </Button>
          </div>
        </section>

        <section className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Activity History
          </h4>
          <div className="space-y-3 border-l-2 border-slate-200 pl-4">
            {liveException.activityHistory.map((item) => (
              <div key={item.id} className="relative text-xs">
                <span className="absolute -left-[21px] top-1 flex h-2.5 w-2.5 rounded-full bg-slate-300 ring-2 ring-white" />
                <p className="font-medium text-slate-900">{item.action}</p>
                {item.detail && <p className="mt-0.5 text-slate-600">{item.detail}</p>}
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                  <Clock className="h-3 w-3" />
                  {item.actor} · {formatDateTime(item.timestamp)}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </SlideOver>
  );
}

export function ExceptionDetailDrawer({ exceptionItem, onClose }: ExceptionDetailDrawerProps) {
  const { data: teamMembers = [] } = useQuery({
    queryKey: QUERY_KEYS.team,
    queryFn: teamService.list,
    enabled: Boolean(exceptionItem),
  });

  const { data: allExceptions = [] } = useQuery({
    queryKey: QUERY_KEYS.exceptions,
    queryFn: exceptionsService.list,
    enabled: Boolean(exceptionItem),
  });

  const liveException =
    (exceptionItem && allExceptions.find((item) => item.id === exceptionItem.id)) || exceptionItem;

  if (!liveException) return null;

  return (
    <ExceptionDetailBody
      key={liveException.id}
      liveException={liveException}
      teamMembers={teamMembers}
      onClose={onClose}
    />
  );
}
