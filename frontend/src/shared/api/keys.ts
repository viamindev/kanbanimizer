export const keys = {
  projects: ['projects'] as const,
  project: (id: string) => ['project', id] as const,
  projectSections: (id: string) => ['project', id, 'sections'] as const,
  projectMembers: (id: string) => ['project', id, 'members'] as const,
  section: (id: string) => ['section', id] as const,
  sectionBoards: (id: string) => ['section', id, 'boards'] as const,
  sectionMembers: (id: string) => ['section', id, 'members'] as const,
  boardContent: (id: string) => ['board', id, 'content'] as const,
};
