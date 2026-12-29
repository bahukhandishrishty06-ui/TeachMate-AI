import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PlaceholderPage } from '@/components/layout/PlaceholderPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { CreatePage } from '@/features/generator/CreatePage';
import { LibraryPage } from '@/features/library/LibraryPage';
import { QuestionBankPage } from '@/features/question-bank/QuestionBankPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      {
        path: 'create',
        element: <CreatePage />,
      },
      {
        path: 'library',
        element: <LibraryPage />,
      },
      {
        path: 'question-bank',
        element: <QuestionBankPage />,
      },
      {
        path: 'materials',
        element: (
          <PlaceholderPage
            title="Study Materials"
            phase="Coming in Phase 7"
            description="Upload chapter PDFs, notes, or lesson text so TeachMate AI builds questions directly from what you taught in class."
            plannedItems={[
              'Private Supabase Storage upload with size/type validation',
              'Server-side PDF & text extraction (/api/parse-material)',
              'Link reference materials directly inside the generator wizard',
            ]}
          />
        ),
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
    ],
  },
]);
