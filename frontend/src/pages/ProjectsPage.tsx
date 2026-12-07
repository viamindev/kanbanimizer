import { Link } from 'react-router-dom';
import { FolderKanban, Plus } from 'lucide-react';
import { CreateProject } from '@/features/workspace/create';
import { currentUser } from '@/shared/api/client';
import { useProjects } from '@/shared/api/queries';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Empty, ErrorAlert, PageBar, PageBody } from '@/shared/ui/page';
import { Skeleton } from '@/shared/ui/skeleton';

export function ProjectsPage() {
  const projects = useProjects();
  const me = currentUser()?.id;
  return <>
    <PageBar title="Проекты" actions={<CreateProject>
      {(open) => <Button size="sm" onClick={open}><Plus /> Проект</Button>}
    </CreateProject>} />
    <PageBody>
      <ErrorAlert error={projects.error} />
      {projects.isPending && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-36" /><Skeleton className="h-36" /><Skeleton className="h-36" />
      </div>}
      {projects.data?.length === 0 && <Empty icon={<FolderKanban />} title="Начни с проекта"
        action={<CreateProject>{(open) => <Button onClick={open}><Plus /> Создать проект</Button>}</CreateProject>}>
        Внутри проекта будут секции, в секциях — доски с карточками.
      </Empty>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.data?.map((project) => <li key={project.id}>
          <Link to={`/projects/${project.id}`}
            className="flex h-full min-h-36 flex-col gap-3 rounded-xl border bg-card p-4 transition-colors outline-none hover:border-foreground/40 focus-visible:ring-[3px] focus-visible:ring-ring/50">
            <span className="flex items-center justify-between">
              <span aria-hidden="true" className="grid size-9 place-items-center rounded-lg bg-brand font-semibold text-brand-foreground">
                {project.name.slice(0, 1).toUpperCase()}
              </span>
              {project.ownerUserId !== me && <Badge variant="secondary">Участвую</Badge>}
            </span>
            <span className="grid gap-1">
              <span className="line-clamp-2 font-medium wrap-anywhere">{project.name}</span>
              {project.description && <span className="line-clamp-2 text-sm wrap-anywhere text-muted-foreground">{project.description}</span>}
            </span>
          </Link>
        </li>)}
      </ul>
    </PageBody>
  </>;
}
