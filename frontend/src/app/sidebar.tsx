import { useEffect } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Check, ChevronsUpDown, CircleCheck, FolderKanban, LayoutGrid, Lock, LogOut, SquareKanban, SunMoon } from 'lucide-react';
import { currentUser, signOut } from '@/shared/api/client';
import { useBoardContent, useBoards, useProject, useProjects, useSection, useSections } from '@/shared/api/queries';
import type { Project, Section } from '@/shared/api/types';
import { toggleTheme } from '@/shared/lib/theme';
import { Avatar, AvatarFallback } from '@/shared/ui/avatar';
import { Logo } from '@/shared/ui/logo';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarMenuSkeleton, useSidebar,
} from '@/shared/ui/sidebar';

export function AppSidebar() {
  const { projectId, sectionId, boardId } = useParams();
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();

  const content = useBoardContent(boardId);
  const section = useSection(sectionId ?? content.data?.board.sectionId);
  const project = useProject(projectId ?? section.data?.projectId);

  // На телефоне меню — выезжающая панель: закрываем её после перехода.
  useEffect(() => setOpenMobile(false), [pathname, setOpenMobile]);

  return <Sidebar>
    <SidebarHeader className="gap-3 pt-3">
      <Link to="/projects" className="flex w-fit items-center gap-2 rounded-md px-2 font-semibold tracking-tight text-foreground">
        <Logo /> Canbanimizer
      </Link>
      {project.data && <ProjectSwitcher project={project.data} />}
    </SidebarHeader>
    <SidebarContent>
      <nav aria-label="Проекты и доски">
        {project.data ? <ProjectTree project={project.data} /> : <ProjectList />}
      </nav>
    </SidebarContent>
    <SidebarFooter><UserMenu /></SidebarFooter>
  </Sidebar>;
}

function ProjectSwitcher({ project }: { project: Project }) {
  const projects = useProjects();
  return <SidebarMenu><SidebarMenuItem>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton size="lg" className="border bg-background" aria-label={`Проект ${project.name}, сменить`}>
          <Initial name={project.name} />
          <span className="truncate font-medium">{project.name}</span>
          <ChevronsUpDown className="ml-auto" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 w-(--radix-dropdown-menu-trigger-width) min-w-56">
        <DropdownMenuLabel>Перейти в проект</DropdownMenuLabel>
        {projects.data?.map((entry) => <DropdownMenuItem key={entry.id} asChild>
          <Link to={`/projects/${entry.id}`}>
            <span className="truncate">{entry.name}</span>
            {entry.id === project.id && <Check className="ml-auto" />}
          </Link>
        </DropdownMenuItem>)}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link to="/projects"><FolderKanban /> Все проекты</Link></DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </SidebarMenuItem></SidebarMenu>;
}

function ProjectList() {
  const { pathname } = useLocation();
  const projects = useProjects();
  return <SidebarGroup>
    <SidebarGroupLabel>Проекты</SidebarGroupLabel>
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton asChild isActive={pathname === '/projects'}>
          <Link to="/projects"><LayoutGrid /> Все проекты</Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
      {projects.data?.map((project) => <SidebarMenuItem key={project.id}>
        <SidebarMenuButton asChild>
          <Link to={`/projects/${project.id}`}><FolderKanban /><span>{project.name}</span></Link>
        </SidebarMenuButton>
      </SidebarMenuItem>)}
    </SidebarMenu>
  </SidebarGroup>;
}

function ProjectTree({ project }: { project: Project }) {
  const { pathname } = useLocation();
  const sections = useSections(project.id);
  const overview = `/projects/${project.id}`;
  return <>
    <SidebarGroup className="pb-0">
      <SidebarMenu><SidebarMenuItem>
        <SidebarMenuButton asChild isActive={pathname === overview}>
          <Link to={overview}><LayoutGrid /> Обзор проекта</Link>
        </SidebarMenuButton>
      </SidebarMenuItem></SidebarMenu>
    </SidebarGroup>
    {sections.isPending && <SidebarGroup><SidebarMenuSkeleton /><SidebarMenuSkeleton /></SidebarGroup>}
    {sections.data?.map((section) => <SectionGroup key={section.id} section={section} />)}
  </>;
}

function SectionGroup({ section }: { section: Section }) {
  const { pathname } = useLocation();
  const boards = useBoards(section.id);
  const active = pathname === `/sections/${section.id}`;
  return <SidebarGroup className="pb-0">
    <SidebarGroupLabel asChild className="gap-1.5 text-muted-foreground hover:text-foreground aria-[current]:text-foreground">
      <Link to={`/sections/${section.id}`} aria-current={active ? 'page' : undefined}>
        <span className="truncate">{section.name}</span>
        {section.accessScope === 'restricted' && <Lock className="size-3!" aria-label="закрытая секция" />}
      </Link>
    </SidebarGroupLabel>
    <SidebarGroupContent>
      <SidebarMenu>
        {boards.data?.map((board) => <SidebarMenuItem key={board.id}>
          <SidebarMenuButton asChild isActive={pathname === `/boards/${board.id}`}>
            <Link to={`/boards/${board.id}`}>
              {board.isCompleted ? <CircleCheck className="text-success" aria-label="завершена" /> : <SquareKanban aria-hidden="true" />}
              <span>{board.name}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>)}
        {boards.data?.length === 0 && <li className="px-2 py-1 text-xs text-muted-foreground">Досок пока нет</li>}
      </SidebarMenu>
    </SidebarGroupContent>
  </SidebarGroup>;
}

function UserMenu() {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const user = currentUser();

  async function leave() {
    await signOut();
    cache.clear();
    navigate('/login');
  }

  return <SidebarMenu><SidebarMenuItem>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton size="lg" aria-label="Меню аккаунта">
          <Avatar className="size-8"><AvatarFallback>{user?.username.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
          <span className="grid min-w-0 text-left leading-tight">
            <span className="truncate font-medium">{user?.username}</span>
            <span className="truncate text-xs text-muted-foreground">{user?.email}</span>
          </span>
          <ChevronsUpDown className="ml-auto" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-48">
        <DropdownMenuItem onSelect={toggleTheme}><SunMoon /> Сменить тему</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void leave()}><LogOut /> Выйти</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </SidebarMenuItem></SidebarMenu>;
}

function Initial({ name }: { name: string }) {
  return <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-md bg-brand text-sm font-semibold text-brand-foreground">
    {name.slice(0, 1).toUpperCase()}
  </span>;
}
