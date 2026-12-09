import { useQuery } from '@tanstack/react-query';
import { api, currentUser } from './client';
import { keys } from './keys';
import type { Board, BoardContent, Member, Project, Section } from './types';

export const useProjects = () =>
  useQuery({ queryKey: keys.projects, queryFn: () => api<Project[]>('/projects') });

export const useProject = (id = '') =>
  useQuery({ queryKey: keys.project(id), queryFn: () => api<Project>(`/projects/${id}`), enabled: id !== '' });

export const useSections = (projectId = '') =>
  useQuery({
    queryKey: keys.projectSections(projectId),
    queryFn: () => api<Section[]>(`/projects/${projectId}/sections`),
    enabled: projectId !== '',
  });

export const useSection = (id = '') =>
  useQuery({ queryKey: keys.section(id), queryFn: () => api<Section>(`/sections/${id}`), enabled: id !== '' });

export const useBoards = (sectionId = '') =>
  useQuery({
    queryKey: keys.sectionBoards(sectionId),
    queryFn: () => api<Board[]>(`/sections/${sectionId}/boards`),
    enabled: sectionId !== '',
  });

export const useBoardContent = (id = '') =>
  useQuery({
    queryKey: keys.boardContent(id),
    queryFn: () => api<BoardContent>(`/boards/${id}/content`),
    enabled: id !== '',
  });

/**
 * Права текущего пользователя — повторяют backend/src/utils/permissions.ts.
 * Наблюдателю список участников закрыт (403), поэтому «роль неизвестна» = наблюдатель.
 */
export function useAccess(project: Project | undefined) {
  const me = currentUser()?.id;
  const isOwner = project !== undefined && project.ownerUserId === me;
  const projectId = project?.id ?? '';
  const members = useQuery({
    queryKey: keys.projectMembers(projectId),
    queryFn: () => api<Member[]>(`/projects/${projectId}/members`),
    enabled: projectId !== '' && !isOwner,
    retry: false,
  });
  const isMember = members.data?.some((member) => member.id === me && member.role === 'member') ?? false;

  return {
    isOwner,
    isPending: project === undefined || (!isOwner && members.isPending),
    canCreateBoard: isOwner || isMember,
    /** Карточки на любой доске создают, двигают и удаляют владелец и участники. */
    canEditCards: isOwner || isMember,
    /** Секцию или доску меняет владелец проекта либо её автор. */
    canEdit: (item: { createdByUserId: string } | undefined) =>
      isOwner || (isMember && item !== undefined && item.createdByUserId === me),
  };
}
