import { createBrowserRouter, Navigate } from 'react-router-dom';
import { PublicOnly, RequireAuth } from './shell';
import { AuthPage } from '@/pages/AuthPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { ProjectPage } from '@/pages/ProjectPage';
import { SectionPage } from '@/pages/SectionPage';
import { BoardPage } from '@/pages/BoardPage';

export const router = createBrowserRouter([
  {
    element: <PublicOnly />,
    children: [
      { path: '/login', element: <AuthPage key="login" mode="login" /> },
      { path: '/register', element: <AuthPage key="register" mode="register" /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      { path: '/projects', element: <ProjectsPage /> },
      { path: '/projects/:projectId', element: <ProjectPage /> },
      { path: '/sections/:sectionId', element: <SectionPage /> },
      { path: '/boards/:boardId', element: <BoardPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/projects" replace /> },
]);
