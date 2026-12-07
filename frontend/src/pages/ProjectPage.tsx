import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CircleCheck, Layers, Lock, Plus, SquareKanban, Users } from 'lucide-react';
import { ProjectMembersDialog } from '@/features/members/MembersDialog';
import { CreateBoard, CreateSection } from '@/features/workspace/create';
import { ProjectMenu, SectionMenu } from '@/features/workspace/menus';
import { useAccess, useBoards, useProject, useSections } from '@/shared/api/queries';
import type { Section } from '@/shared/api/types';
import { Button } from '@/shared/ui/button';
import { Empty, ErrorAlert, PageBar, PageBody, PageError } from '@/shared/ui/page';
import { Skeleton } from '@/shared/ui/skeleton';

export function ProjectPage() {
  const { projectId = '' } = useParams();
  const project = useProject(projectId);
  const sections = useSections(projectId);
  const access = useAccess(project.data);
  const [membersOpen, setMembersOpen] = useState(false);

  if (project.error) return <PageError error={project.error} retry={() => void project.refetch()} />;

  return <>
    <PageBar title={project.data?.name ?? ''} crumbs={[{ label: 'Проекты', to: '/projects' }]} actions={<>
      {access.canCreateBoard && <Button variant="outline" size="sm" onClick={() => setMembersOpen(true)}>
        <Users /><span className="max-sm:sr-only">Участники</span>
      </Button>}
      {access.isOwner && <CreateSection projectId={projectId}>
        {(open) => <Button size="sm" onClick={open}><Plus /><span className="max-sm:sr-only">Секция</span></Button>}
      </CreateSection>}
      {access.isOwner && project.data && <ProjectMenu project={project.data} />}
    </>} />
    <ProjectMembersDialog projectId={projectId} canManage={access.isOwner} open={membersOpen} onOpenChange={setMembersOpen} />

    <PageBody>
      {project.data?.description && <p className="max-w-prose wrap-anywhere whitespace-pre-line text-muted-foreground">{project.data.description}</p>}
      <ErrorAlert error={sections.error} />
      {sections.isPending && <div className="grid gap-4"><Skeleton className="h-6 w-40" /><Skeleton className="h-24" /></div>}
      {sections.data?.length === 0 && <Empty icon={<Layers />} title="Секций пока нет"
        action={access.isOwner && <CreateSection projectId={projectId}>
          {(open) => <Button onClick={open}><Plus /> Создать секцию</Button>}
        </CreateSection>}>
        {access.isOwner ? 'Добавь первую секцию, чтобы создавать в ней доски.' : 'Их создаёт владелец проекта.'}
      </Empty>}
      {sections.data?.map((section) => <SectionBlock key={section.id} section={section} access={access} />)}
    </PageBody>
  </>;
}

function SectionBlock({ section, access }: { section: Section; access: ReturnType<typeof useAccess> }) {
  const boards = useBoards(section.id);
  return <section aria-labelledby={`section-${section.id}`} className="grid gap-3">
    <div className="flex min-h-9 items-center gap-2">
      <h2 id={`section-${section.id}`} className="min-w-0 truncate text-lg font-semibold tracking-tight">
        <Link className="hover:underline" to={`/sections/${section.id}`}>{section.name}</Link>
      </h2>
      {section.accessScope === 'restricted' && <Lock className="size-4 shrink-0 text-muted-foreground" aria-label="Закрытая секция" />}
      <div className="ml-auto">
        {access.canEdit(section) && <SectionMenu section={section} canManageAccess={access.isOwner} />}
      </div>
    </div>
    <ErrorAlert error={boards.error} />
    {boards.isPending && <Skeleton className="h-24" />}
    {boards.data?.length === 0 && !access.canCreateBoard && <p className="text-sm text-muted-foreground">Досок пока нет.</p>}
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {boards.data?.map((board) => <li key={board.id}>
        <Link to={`/boards/${board.id}`}
          className="flex h-full min-h-16 sm:min-h-24 flex-col gap-1 rounded-lg border bg-card p-4 transition-colors outline-none hover:border-foreground/40 focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <span className="flex items-start gap-2 font-medium">
            {board.isCompleted
              ? <CircleCheck className="mt-0.5 size-4.5 shrink-0 text-success" aria-label="Завершена" />
              : <SquareKanban className="mt-0.5 size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
            <span className="line-clamp-2 wrap-anywhere">{board.name}</span>
          </span>
          {board.description && <span className="line-clamp-2 pl-6.5 text-sm wrap-anywhere text-muted-foreground">{board.description}</span>}
        </Link>
      </li>)}
      {boards.data && access.canCreateBoard && <li>
        <CreateBoard sectionId={section.id}>
          {(open) => <button onClick={open}
            className="flex h-full min-h-16 sm:min-h-24 w-full items-center justify-center gap-2 rounded-lg border border-dashed text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
            <Plus className="size-4" /> Новая доска
          </button>}
        </CreateBoard>
      </li>}
    </ul>
  </section>;
}
