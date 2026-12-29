import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { CreatePage } from '@/features/generator/CreatePage';
import { LibraryPage } from '@/features/library/LibraryPage';
import { MaterialsPage } from '@/features/materials/MaterialsPage';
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
        element: <MaterialsPage />,
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
    ],
  },
]);
