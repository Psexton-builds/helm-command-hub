import type { HelmWorkspaceData } from '../types';

/**
 * Optional Cloud Sync adapter stub (disabled by default).
 *
 * Helm v0.4.0 runs 100% locally via `localStorage` (`helm_workspace_v2`).
 * When you are ready to sync across phone and PC via Firebase Auth + Firestore:
 *   1. Install `firebase` in your local project.
 *   2. Follow `DEPLOY.md` to create a Firebase project on the free Spark tier.
 *   3. Rename this file to `cloudSync.ts` and wire your user-scoped Firestore paths.
 *
 * IMPORTANT: Never commit real Firebase secrets or service-account JSON keys to Git.
 */

export interface CloudSyncAdapter {
  isEnabled(): boolean;
  getIdToken(): Promise<string | null>;
  pullWorkspace(uid: string): Promise<HelmWorkspaceData | null>;
  pushWorkspace(uid: string, data: HelmWorkspaceData): Promise<void>;
}

export const disabledCloudSyncAdapter: CloudSyncAdapter = {
  isEnabled: () => false,
  getIdToken: async () => null,
  pullWorkspace: async () => null,
  pushWorkspace: async () => {
    // No-op while cloud sync is disabled.
  },
};
