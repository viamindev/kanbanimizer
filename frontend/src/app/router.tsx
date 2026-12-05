import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AuthPage, SiteLayout, BoardScreen, ProjectsScreen, ProjectScreen, ProjectMembersScreen, SectionsScreen, SectionScreen, SectionMembersScreen } from '@/pages/DraftSite';

export const router = createBrowserRouter([
  { element: <SiteLayout />, children: [
    { path: '/', element: <Navigate to="/projects" replace /> },
    { path: '/login', element: <AuthPage /> },
    { path: '/register', element: <AuthPage register /> },
    { path: '/auth/login', element: <Navigate to="/login" replace /> },
    { path: '/auth/register', element: <Navigate to="/register" replace /> },
    { path: '/projects', element: <ProjectsScreen /> },
    { path: '/projects/:projectId', element: <ProjectScreen /> },
    { path: '/projects/:projectId/members', element: <ProjectMembersScreen /> },
    { path: '/projects/:projectId/sections', element: <SectionsScreen /> },
    { path: '/projects/:projectId/sections/:sectionId', element: <SectionScreen /> },
    { path: '/projects/:projectId/sections/:sectionId/members', element: <SectionMembersScreen /> },
    { path: '/sections/:sectionId', element: <SectionScreen /> },
    { path: '/sections/:sectionId/members', element: <SectionMembersScreen /> },
    { path: '/boards/:boardId', element: <BoardScreen /> },
    { path: '*', element: <Navigate to="/projects" replace /> },
  ] },
]);
