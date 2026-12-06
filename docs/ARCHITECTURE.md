# CargoFlow AI — Frontend Architecture Notes

## Design Principles

1. **Feature-Oriented Separation**: Domain screens live under `src/features/<domain>/`, while shared primitives live in `src/components/`.
2. **Data-Access Isolation**: Components never import `src/mocks/data.ts` directly. All reads and mutations flow through `src/services/*` wrapped in TanStack Query (`useQuery`, `useMutation`).
3. **Mock Mode Persistence**: During the frontend-only stage (`VITE_USE_MOCK_DATA=true`), `src/services/mockStore.ts` seeds deterministic sample data into `localStorage` under `cargoflow_ai_workspace_v1`. Users can reset state at any time via **Settings → Workspace → Reset Sample Data**.
4. **Strict TypeScript**: Configured with `strict: true`, `verbatimModuleSyntax: true`, `erasableSyntaxOnly: true`, `noUnusedLocals: true`, and `noUnusedParameters: true`.

## Backend Integration Path

When the CargoFlow AI backend API is ready:

1. Set `VITE_USE_MOCK_DATA=false` and `VITE_API_BASE_URL` to the deployed API URL.
2. Add auth token attachment (e.g., HttpOnly cookies or bearer token interceptor) inside `src/services/apiClient.ts`.
3. Connect multipart file upload in `src/services/documentsService.ts` to signed object-storage URLs and real document extraction jobs.
