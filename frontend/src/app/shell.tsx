import { Navigate, Outlet } from 'react-router-dom';
import { hasSession } from '@/shared/api/client';
import { SidebarInset, SidebarProvider } from '@/shared/ui/sidebar';
import { AppSidebar } from './sidebar';

export function RequireAuth() {
  if (!hasSession()) return <Navigate to="/login" replace />;
  return <SidebarProvider className="h-svh min-h-0">
    <AppSidebar />
    <SidebarInset className="min-w-0 overflow-hidden"><Outlet /></SidebarInset>
  </SidebarProvider>;
}

export function PublicOnly() {
  return hasSession() ? <Navigate to="/projects" replace /> : <Outlet />;
}
