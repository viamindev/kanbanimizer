import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, CircleAlert } from 'lucide-react';
import { describeError } from '@/shared/lib/errors';
import { Alert, AlertDescription } from './alert';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList } from './breadcrumb';
import { Button } from './button';
import { Separator } from './separator';
import { SidebarTrigger } from './sidebar';

type Crumb = { label: string; to: string };

/** Верхняя панель: путь к странице и заголовок. На телефоне путь сворачивается в «назад». */
export function PageBar({ title, crumbs = [], actions }: { title: string; crumbs?: Crumb[]; actions?: ReactNode }) {
  const parent = crumbs.at(-1);
  return <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:px-4">
    <SidebarTrigger className="size-9" />
    <Separator orientation="vertical" className="mr-1 h-5!" />
    {parent && <Button asChild variant="ghost" size="icon" className="-ml-2 md:hidden">
      <Link to={parent.to} aria-label={`Назад: ${parent.label}`}><ChevronLeft /></Link>
    </Button>}
    {crumbs.length > 0 && <Breadcrumb className="hidden shrink-0 md:block" aria-label="Путь">
      <BreadcrumbList className="flex-nowrap">
        {crumbs.map((crumb) => <BreadcrumbItem key={crumb.to}>
          <BreadcrumbLink asChild><Link className="max-w-40 truncate" to={crumb.to}>{crumb.label}</Link></BreadcrumbLink>
          <span aria-hidden="true">/</span>
        </BreadcrumbItem>)}
      </BreadcrumbList>
    </Breadcrumb>}
    <h1 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h1>
    <div className="flex shrink-0 items-center gap-2">{actions}</div>
  </header>;
}

export function PageBody({ children }: { children: ReactNode }) {
  return <div className="flex-1 overflow-y-auto">
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8">{children}</div>
  </div>;
}

export function ErrorAlert({ error, raw = false }: { error: unknown; raw?: boolean }) {
  if (!error) return null;
  return <Alert variant="destructive">
    <CircleAlert /><AlertDescription>{describeError(error, raw)}</AlertDescription>
  </Alert>;
}

/** Страница, которую не удалось загрузить. */
export function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  return <>
    <PageBar title="Не удалось открыть" crumbs={[{ label: 'Проекты', to: '/projects' }]} />
    <PageBody>
      <ErrorAlert error={error} />
      <div className="flex gap-2">
        <Button onClick={retry}>Повторить</Button>
        <Button asChild variant="outline"><Link to="/projects">К проектам</Link></Button>
      </div>
    </PageBody>
  </>;
}

export function Empty({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-14 text-center">
    <div className="grid size-11 place-items-center rounded-lg bg-brand text-brand-foreground [&_svg]:size-5">{icon}</div>
    <div>
      <p className="font-medium">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-balance text-muted-foreground">{children}</p>}
    </div>
    {action}
  </div>;
}
