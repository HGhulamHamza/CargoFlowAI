import { env } from '@/lib/env';
import { apiRequest } from '@/services/apiClient';
import { readMockStore, resetMockStore, simulateLatency, updateMockStore } from '@/services/mockStore';
import type { WorkspaceSettings } from '@/types';

export const settingsService = {
  async get(): Promise<WorkspaceSettings> {
    if (!env.useMockData) {
      return apiRequest<WorkspaceSettings>('/settings');
    }
    await simulateLatency(100);
    return readMockStore().settings;
  },

  async update(partial: Partial<WorkspaceSettings>): Promise<WorkspaceSettings> {
    if (!env.useMockData) {
      return apiRequest<WorkspaceSettings>('/settings', {
        method: 'PUT',
        body: partial,
      });
    }
    await simulateLatency(150);
    const updated = updateMockStore((db) => {
      db.settings = {
        ...db.settings,
        ...partial,
        company: partial.company ? { ...db.settings.company, ...partial.company } : db.settings.company,
        userProfile: partial.userProfile
          ? { ...db.settings.userProfile, ...partial.userProfile }
          : db.settings.userProfile,
        notifications: partial.notifications
          ? { ...db.settings.notifications, ...partial.notifications }
          : db.settings.notifications,
        documentProcessing: partial.documentProcessing
          ? { ...db.settings.documentProcessing, ...partial.documentProcessing }
          : db.settings.documentProcessing,
      };
      return db;
    });
    return updated.settings;
  },

  async resetDemoWorkspace(): Promise<WorkspaceSettings> {
    await simulateLatency(150);
    return resetMockStore().settings;
  },
};
