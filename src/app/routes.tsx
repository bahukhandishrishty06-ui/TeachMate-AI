import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PlaceholderPage } from '@/components/layout/PlaceholderPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      {
        path: 'create',
        element: (
          <PlaceholderPage
            title="AI Paper Generator"
            phase="Coming in Phase 3"
            description="Choose a class (Nursery to Class 5), subject, topic, language (English, Hindi, or Bilingual), and document type to generate a ready-to-edit worksheet, exam paper, or quiz."
            plannedItems={[
              'Secure /api/generate serverless function using Gemini API',
              'Structured JSON output validated with Zod',
              'Deterministic section and total marks calculation',
              'Live preview with Answer Key & Marking Scheme',
            ]}
          />
        ),
      },
      {
        path: 'library',
        element: (
          <PlaceholderPage
            title="Saved Papers Library"
            phase="Coming in Phase 2–3"
            description="All your saved worksheets, examination papers, quizzes, and Set A/B/C variants will appear here for easy editing and re-printing."
            plannedItems={[
              'Supabase Postgres schema with teacher_id & RLS enabled',
              '/api/documents CRUD endpoints (no sign-in required)',
              'Filter by class, subject, language, and paper type',
            ]}
          />
        ),
      },
      {
        path: 'question-bank',
        element: (
          <PlaceholderPage
            title="Question Bank"
            phase="Coming in Phase 4"
            description="Save your favourite questions once and reuse them across future worksheets, quizzes, and exam papers."
            plannedItems={[
              'One-click save from any generated paper',
              'Search by class, subject, topic, and difficulty',
              'Insert saved questions directly into an open paper',
            ]}
          />
        ),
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
        element: (
          <PlaceholderPage
            title="Workspace Settings"
            phase="Coming in Phase 2"
            description="Save your school name, default language, and preferred classes so every generated paper header is pre-filled automatically."
            plannedItems={[
              'Default school header name & teacher name',
              'Default language preference (English, Hindi, Bilingual)',
              'Curriculum disclaimer visibility toggle',
            ]}
          />
        ),
      },
    ],
  },
]);
