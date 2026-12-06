# CargoFlow AI

**CargoFlow AI** is an AI-powered shipment exception and operations coordination platform built for small and medium-sized freight forwarding teams.

It gives operations coordinators, customs specialists, and documentation teams a focused workspace to track active shipments, verify required trade documents, investigate discrepancies with supporting evidence, assign exception owners, and prepare customer or partner communication drafts.

---

## Key Capabilities (Frontend Stage)

- **Authentication (Mocked & Isolated)**: Sign-in screen with React Hook Form + Zod validation, Remember Me session persistence, password visibility toggle, and password reset modal.
- **Operations Dashboard**: Real-time KPI summary (active shipments, attention required, open exceptions, missing documents, resolved exceptions), shipment activity & exception trend charts, severity distribution, priority exception queue, and quick actions.
- **Shipments Workspace & Detail View**: Searchable, filterable, sortable, paginated shipment table; Create Shipment modal; Shipment Detail page with Overview, Documents, Exceptions, and Activity tabs plus document checklists and transit milestones.
- **Documents Vault**: Categorized shipping documents (`Commercial Invoice`, `Packing List`, `Bill of Lading`, `Air Waybill`, `Other`), upload modal with simulated processing status, and preview/review drawer (`Verified`, `Mismatch Flagged`, `Rejected`).
- **Exceptions Management Workspace**: Filterable exception queue with severity/status/assignee controls, detail slide-over with side-by-side supporting evidence comparisons, resolve/reopen workflow, editable customer & partner communication drafts, and audit history.
- **Team & Workload**: Coordinator directory showing roles, hub assignments, live open exception counts, and an Invite Team Member modal.
- **Settings**: Company profile, user profile, notification toggles, document processing tolerance rules, and workspace defaults (including demo data reset).

---

## Tech Stack

- **Framework**: React 19 + TypeScript + Vite
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Routing**: React Router v7
- **Server-State Readiness**: TanStack Query v5
- **Forms & Validation**: React Hook Form + Zod
- **Charts**: Recharts
- **Icons**: Lucide React

---

## Project Structure

```text
src/
  app/
    layouts/          # AppShellLayout (sidebar, topbar, user menu)
    providers/        # AppProviders, AuthProvider, ToastProvider
    router/           # Centralized AppRouter and ProtectedRoute
  assets/
  components/
    common/           # BrandLogo, PageHeader, EmptyState, LoadingState, ErrorState, StatusBadges
    data-display/     # DataTable, StatCard
    forms/            # SwitchField
    ui/               # Button, Badge, Card, Input, Select, Textarea, Modal, SlideOver, Tabs, Avatar
  features/
    auth/             # LoginPage
    dashboard/        # DashboardPage
    documents/        # DocumentsPage, UploadDocumentModal, DocumentPreviewDrawer
    exceptions/       # ExceptionsPage, ExceptionDetailDrawer
    settings/         # SettingsPage
    shipments/        # ShipmentsPage, ShipmentDetailPage, CreateShipmentModal
    team/             # TeamPage, InviteMemberModal
  hooks/              # Query keys and shared hooks
  lib/                # env configuration, routes, queryClient
  mocks/              # Deterministic sample dataset
  services/           # Typed API service abstractions + local mock store
  styles/             # Global Tailwind stylesheet and design tokens
  types/              # Domain TypeScript models
  utils/              # Formatters, className helpers, label maps
public/
docs/
```

---

## Getting Started

### Prerequisites

- Node.js 20+ (tested on Node v24.14.1)
- npm 10+

### Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` if you want to customize public configuration:

   ```bash
   cp .env.example .env.local
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Sign in using the pre-filled demo coordinator account (or click **Use demo** on the login screen):
   - **Email**: `elena.vance@meridianfreight.example`
   - **Password**: `CargoFlowDemo2026!`

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check (`tsc -b`) and build production bundle |
| `npm run lint` | Run ESLint across the codebase |
| `npm run preview` | Preview the production build locally |

---

## Environment Variables

All public environment variables use Vite's `VITE_` prefix and are safe for client bundles. Never store private keys or secrets in frontend `.env` files.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_APP_NAME` | `CargoFlow AI` | Application display name |
| `VITE_APP_ENV` | `development` | Environment label |
| `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | Target REST API base URL when backend is connected |
| `VITE_USE_MOCK_DATA` | `true` | Toggles local mock store vs. HTTP API client |

---

## Architecture & Backend Readiness

All UI components interact exclusively through typed service modules in `src/services/` (`shipmentsService`, `documentsService`, `exceptionsService`, `teamService`, `settingsService`, `dashboardService`, `authService`) and TanStack Query keys in `src/hooks/queryKeys.ts`. See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for details on swapping in live backend endpoints.
