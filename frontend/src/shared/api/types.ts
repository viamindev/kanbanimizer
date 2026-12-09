export type Project = {
  id: string;
  ownerUserId: string;
  name: string;
  description: string | null;
};

export type Role = 'owner' | 'member' | 'viewer';

export type AccessScope = 'project' | 'restricted';

export type Section = {
  id: string;
  createdByUserId: string;
  projectId: string;
  name: string;
  description: string | null;
  accessScope: AccessScope;
};

export type Board = {
  id: string;
  createdByUserId: string;
  sectionId: string;
  name: string;
  description: string | null;
  isCompleted: boolean;
  position: number;
};

export type Assignee = { id: string; username: string };

export type Card = {
  id: string;
  columnId: string;
  name: string;
  description: string | null;
  position: number;
  backgroundColor: string;
  textColor: string;
  assignees: Assignee[];
};

export type Column = {
  id: string;
  boardId: string;
  name: string;
  color: string;
  position: number;
};

export type ColumnWithCards = Column & { cards: Card[] };

export type BoardContent = {
  board: Board;
  columns: ColumnWithCards[];
};

export type Member = {
  id: string;
  username: string;
  email: string;
  role: Role;
};
