import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RotateCcw, Save } from 'lucide-react';
import { z } from 'zod';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { SwitchField } from '@/components/forms/SwitchField';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Tabs, type TabItem } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import { QUERY_KEYS } from '@/hooks/queryKeys';
import { settingsService } from '@/services/settingsService';
import type {
  DocumentProcessingPreferences,
  NotificationPreferences,
  User,
  WorkspaceSettings,
} from '@/types';

type SettingsTab = 'company' | 'profile' | 'notifications' | 'documents' | 'workspace';

const companySchema = z.object({
  name: z.string().min(2, 'Company name is required'),
  scacCode: z.string().min(2, 'SCAC code is required').max(6),
  iataCode: z.string().min(2, 'IATA code is required'),
  headquarters: z.string().min(4, 'Headquarters address is required'),
  defaultCurrency: z.string().min(3).max(3),
  timezone: z.string().min(2),
  primaryContactEmail: z.string().email('Enter a valid contact email'),
});

const profileSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Enter a valid email'),
  region: z.string().min(2, 'Hub/Region is required'),
  phone: z.string().min(4, 'Phone number is required'),
  emailSignature: z.string().min(4, 'Signature is required'),
});

type CompanyFormValues = z.infer<typeof companySchema>;
type ProfileFormValues = z.infer<typeof profileSchema>;

function SettingsContent({
  settings,
  user,
  onUserUpdate,
}: {
  settings: WorkspaceSettings;
  user: User | null;
  onUserUpdate: (u: User) => void;
}) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<SettingsTab>('company');
  const [notifications, setNotifications] = useState<NotificationPreferences>(
    settings.notifications,
  );
  const [docPrefs, setDocPrefs] = useState<DocumentProcessingPreferences>(
    settings.documentProcessing,
  );
  const [slaHours, setSlaHours] = useState<number>(settings.defaultExceptionSlaHours);
  const [dateFormat, setDateFormat] = useState<WorkspaceSettings['dateFormat']>(
    settings.dateFormat,
  );

  const companyForm = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: settings.company,
  });

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? settings.userProfile.name,
      email: user?.email ?? settings.userProfile.email,
      region: user?.region ?? settings.userProfile.region,
      phone: settings.userProfile.phone,
      emailSignature: settings.userProfile.emailSignature,
    },
  });

  const updateMutation = useMutation({
    mutationFn: (partial: Partial<WorkspaceSettings>) => settingsService.update(partial),
    onSuccess: (updated) => {
      queryClient.setQueryData(QUERY_KEYS.settings, updated);
      showToast({
        type: 'success',
        title: 'Settings saved',
        description: 'Workspace preferences have been updated.',
      });
    },
  });

  const resetDemoMutation = useMutation({
    mutationFn: settingsService.resetDemoWorkspace,
    onSuccess: () => {
      queryClient.invalidateQueries();
      showToast({
        type: 'info',
        title: 'Demo workspace reset',
        description: 'All sample shipments, documents, and exceptions restored to initial state.',
      });
    },
  });

  const tabs: TabItem<SettingsTab>[] = [
    { id: 'company', label: 'Company Profile' },
    { id: 'profile', label: 'User Profile' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'documents', label: 'Document Processing' },
    { id: 'workspace', label: 'Workspace' },
  ];

  const handleSaveCompany = (values: CompanyFormValues) => {
    updateMutation.mutate({
      company: {
        ...settings.company,
        ...values,
      },
    });
  };

  const handleSaveProfile = (values: ProfileFormValues) => {
    const updatedProfile = {
      ...settings.userProfile,
      ...values,
    };
    updateMutation.mutate(
      { userProfile: updatedProfile },
      {
        onSuccess: () => {
          onUserUpdate(updatedProfile);
        },
      },
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Configure company details, user profile, alert rules, and document check thresholds."
      />

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === 'company' && (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>Company Profile</CardTitle>
            <CardDescription>
              Freight forwarder registration codes and operational defaults
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={companyForm.handleSubmit(handleSaveCompany)} className="space-y-4">
              <Input
                label="Legal Company Name"
                required
                error={companyForm.formState.errors.name?.message}
                {...companyForm.register('name')}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label="SCAC Code"
                  required
                  error={companyForm.formState.errors.scacCode?.message}
                  {...companyForm.register('scacCode')}
                />
                <Input
                  label="IATA Code"
                  required
                  error={companyForm.formState.errors.iataCode?.message}
                  {...companyForm.register('iataCode')}
                />
                <Select
                  label="Default Currency"
                  options={[
                    { value: 'USD', label: 'USD — US Dollar' },
                    { value: 'EUR', label: 'EUR — Euro' },
                    { value: 'GBP', label: 'GBP — British Pound' },
                  ]}
                  {...companyForm.register('defaultCurrency')}
                />
              </div>
              <Input
                label="Headquarters Address"
                required
                error={companyForm.formState.errors.headquarters?.message}
                {...companyForm.register('headquarters')}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Primary Operations Email"
                  type="email"
                  required
                  error={companyForm.formState.errors.primaryContactEmail?.message}
                  {...companyForm.register('primaryContactEmail')}
                />
                <Select
                  label="Default Timezone"
                  options={[
                    { value: 'Europe/Amsterdam', label: 'Europe/Amsterdam (CET)' },
                    { value: 'America/Chicago', label: 'America/Chicago (CST)' },
                    { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PST)' },
                    { value: 'UTC', label: 'UTC' },
                  ]}
                  {...companyForm.register('timezone')}
                />
              </div>
              <div className="flex justify-end border-t border-slate-100 pt-4">
                <Button
                  type="submit"
                  leftIcon={<Save className="h-4 w-4" />}
                  loading={updateMutation.isPending}
                >
                  Save Company Profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === 'profile' && (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>User Profile</CardTitle>
            <CardDescription>
              Your coordinator identity and partner communication signature
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={profileForm.handleSubmit(handleSaveProfile)} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  required
                  error={profileForm.formState.errors.name?.message}
                  {...profileForm.register('name')}
                />
                <Input
                  label="Work Email"
                  type="email"
                  required
                  error={profileForm.formState.errors.email?.message}
                  {...profileForm.register('email')}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Assigned Hub / Region"
                  required
                  error={profileForm.formState.errors.region?.message}
                  {...profileForm.register('region')}
                />
                <Input
                  label="Direct Phone"
                  required
                  error={profileForm.formState.errors.phone?.message}
                  {...profileForm.register('phone')}
                />
              </div>
              <Textarea
                label="Email Signature for Partner Drafts"
                rows={4}
                error={profileForm.formState.errors.emailSignature?.message}
                {...profileForm.register('emailSignature')}
              />
              <div className="flex justify-end border-t border-slate-100 pt-4">
                <Button
                  type="submit"
                  leftIcon={<Save className="h-4 w-4" />}
                  loading={updateMutation.isPending}
                >
                  Save Profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === 'notifications' && (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>Notification Preferences</CardTitle>
            <CardDescription>
              Control operational alerts for exceptions and missing documents
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100">
            <SwitchField
              label="Critical exception alerts"
              description="Notify immediately when a critical customs or cutoff exception is raised."
              checked={notifications.criticalExceptionAlerts}
              onChange={(val) =>
                setNotifications((prev) => ({ ...prev, criticalExceptionAlerts: val }))
              }
            />
            <SwitchField
              label="Missing document reminders"
              description="Send alerts when required Commercial Invoice or B/L is missing 24h before ETD."
              checked={notifications.missingDocumentAlerts}
              onChange={(val) =>
                setNotifications((prev) => ({ ...prev, missingDocumentAlerts: val }))
              }
            />
            <SwitchField
              label="SLA due-soon escalations"
              description="Highlight exceptions approaching their due date within 4 hours."
              checked={notifications.slaDueSoonAlerts}
              onChange={(val) => setNotifications((prev) => ({ ...prev, slaDueSoonAlerts: val }))}
            />
            <SwitchField
              label="Partner reply notifications"
              description="Notify assigned owner when partner outreach receives a logged response."
              checked={notifications.partnerReplyNotifications}
              onChange={(val) =>
                setNotifications((prev) => ({ ...prev, partnerReplyNotifications: val }))
              }
            />
            <SwitchField
              label="Daily operations summary digest"
              description="Morning summary of open exceptions and arrivals at 08:00 local time."
              checked={notifications.dailyOperationsDigest}
              onChange={(val) =>
                setNotifications((prev) => ({ ...prev, dailyOperationsDigest: val }))
              }
            />

            <div className="flex justify-end pt-4">
              <Button
                leftIcon={<Save className="h-4 w-4" />}
                loading={updateMutation.isPending}
                onClick={() => updateMutation.mutate({ notifications })}
              >
                Save Notification Preferences
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'documents' && (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>Document Processing Preferences</CardTitle>
            <CardDescription>
              Configure consistency thresholds and required checklists for future document pipeline
              integration
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="divide-y divide-slate-100">
              <SwitchField
                label="Automatically run cross-document checks on upload"
                description="Flag reference, quantity, and gross weight variances when new files are attached."
                checked={docPrefs.autoCrossCheckOnUpload}
                onChange={(val) =>
                  setDocPrefs((prev) => ({ ...prev, autoCrossCheckOnUpload: val }))
                }
              />
              <SwitchField
                label="Allow minor carton quantity variance"
                description="When disabled, any carton count difference between Invoice and Packing List raises an exception."
                checked={docPrefs.quantityVarianceAllowed}
                onChange={(val) =>
                  setDocPrefs((prev) => ({ ...prev, quantityVarianceAllowed: val }))
                }
              />
              <SwitchField
                label="Require Commercial Invoice on Ocean shipments"
                description="Include Commercial Invoice as mandatory on Ocean FCL and LCL checklists."
                checked={docPrefs.requireCommercialInvoiceOcean}
                onChange={(val) =>
                  setDocPrefs((prev) => ({ ...prev, requireCommercialInvoiceOcean: val }))
                }
              />
              <SwitchField
                label="Require Packing List across all transport modes"
                description="Enforce Packing List checklist verification for Air, Ocean, and Road bookings."
                checked={docPrefs.requirePackingListAllModes}
                onChange={(val) =>
                  setDocPrefs((prev) => ({ ...prev, requirePackingListAllModes: val }))
                }
              />
            </div>

            <div className="max-w-xs border-t border-slate-100 pt-4">
              <Input
                label="Gross Weight Variance Tolerance (%)"
                type="number"
                min={0}
                max={20}
                value={docPrefs.weightTolerancePercent}
                hint="Variances exceeding this percentage raise a weight discrepancy exception."
                onChange={(e) =>
                  setDocPrefs((prev) => ({
                    ...prev,
                    weightTolerancePercent: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
              />
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <Button
                leftIcon={<Save className="h-4 w-4" />}
                loading={updateMutation.isPending}
                onClick={() => updateMutation.mutate({ documentProcessing: docPrefs })}
              >
                Save Processing Rules
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'workspace' && (
        <div className="max-w-3xl space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Workspace Defaults</CardTitle>
              <CardDescription>General SLA targets and display formatting</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Default Exception SLA (Hours)"
                  type="number"
                  min={4}
                  max={168}
                  value={slaHours}
                  onChange={(e) => setSlaHours(Math.max(4, Number(e.target.value) || 24))}
                />
                <Select
                  label="Date Display Format"
                  value={dateFormat}
                  onChange={(e) =>
                    setDateFormat(e.target.value as WorkspaceSettings['dateFormat'])
                  }
                  options={[
                    { value: 'MMM D, YYYY', label: 'Dec 6, 2026 (MMM D, YYYY)' },
                    { value: 'YYYY-MM-DD', label: '2026-12-06 (ISO)' },
                    { value: 'DD/MM/YYYY', label: '06/12/2026 (DD/MM/YYYY)' },
                  ]}
                />
              </div>
              <div className="flex justify-end border-t border-slate-100 pt-4">
                <Button
                  leftIcon={<Save className="h-4 w-4" />}
                  loading={updateMutation.isPending}
                  onClick={() =>
                    updateMutation.mutate({
                      defaultExceptionSlaHours: slaHours,
                      dateFormat,
                    })
                  }
                >
                  Save Workspace Settings
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Demo Workspace Data</CardTitle>
              <CardDescription>
                Restore the sample shipments, documents, exceptions, and team records to their
                initial state
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <p className="text-xs text-slate-600">
                Local changes are stored in browser storage during frontend demonstration.
              </p>
              <Button
                variant="outline"
                leftIcon={<RotateCcw className="h-4 w-4" />}
                loading={resetDemoMutation.isPending}
                onClick={() => resetDemoMutation.mutate()}
              >
                Reset Sample Data
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export function SettingsPage() {
  const { user, updateCurrentUser } = useAuth();
  const { data: settings, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.settings,
    queryFn: settingsService.get,
  });

  if (isLoading) {
    return <LoadingState label="Loading settings..." />;
  }

  if (isError || !settings) {
    return <ErrorState onRetry={() => refetch()} />;
  }

  return (
    <SettingsContent
      key={`${settings.company.name}-${settings.userProfile.email}`}
      settings={settings}
      user={user}
      onUserUpdate={updateCurrentUser}
    />
  );
}
