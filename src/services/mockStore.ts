import {
  INITIAL_ACTIVITY_EVENTS,
  INITIAL_DOCUMENTS,
  INITIAL_EXCEPTIONS,
  INITIAL_SHIPMENTS,
  INITIAL_TEAM_MEMBERS,
  INITIAL_WORKSPACE_SETTINGS,
} from '@/mocks/data';
import type {
  ActivityEvent,
  Shipment,
  ShipmentException,
  ShippingDocument,
  TeamMember,
  WorkspaceSettings,
} from '@/types';

const STORAGE_KEY = 'cargoflow_ai_workspace_v1';

export interface MockDatabase {
  shipments: Shipment[];
  documents: ShippingDocument[];
  exceptions: ShipmentException[];
  teamMembers: TeamMember[];
  activityEvents: ActivityEvent[];
  settings: WorkspaceSettings;
}

function cloneSeed(): MockDatabase {
  return structuredClone({
    shipments: INITIAL_SHIPMENTS,
    documents: INITIAL_DOCUMENTS,
    exceptions: INITIAL_EXCEPTIONS,
    teamMembers: INITIAL_TEAM_MEMBERS,
    activityEvents: INITIAL_ACTIVITY_EVENTS,
    settings: INITIAL_WORKSPACE_SETTINGS,
  });
}

let memoryStore: MockDatabase | null = null;

export function readMockStore(): MockDatabase {
  if (memoryStore) return memoryStore;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockDatabase;
      if (parsed && Array.isArray(parsed.shipments) && Array.isArray(parsed.exceptions)) {
        memoryStore = parsed;
        return memoryStore;
      }
    }
  } catch {
    // Fallback to in-memory seed if storage is unavailable
  }
  memoryStore = cloneSeed();
  persistMockStore(memoryStore);
  return memoryStore;
}

export function persistMockStore(db: MockDatabase): void {
  memoryStore = db;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export function updateMockStore(updater: (db: MockDatabase) => MockDatabase): MockDatabase {
  const current = readMockStore();
  const next = updater(structuredClone(current));
  persistMockStore(next);
  return next;
}

export function resetMockStore(): MockDatabase {
  const seed = cloneSeed();
  persistMockStore(seed);
  return seed;
}

export async function simulateLatency(ms = 120): Promise<void> {
  await new Promise((resolve) => window.setTimeout(resolve, ms));
}
