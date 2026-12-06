import { useId, useState, type DragEvent, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, Outlet, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, currentUser, hasSession, logout } from '@/shared/api/client';
import './DraftSite.css';

type Project = { id: string; name: string; description: string | null };
type Board = Project & { sectionId: string; isCompleted: boolean };
type Section = Project & { projectId: string; accessScope: 'project' | 'restricted' };
type Member = { id?: string; userId?: string; username: string; email?: string; role?: string };
const message = (error: unknown) => {
  const text = error instanceof Error ? error.message : String(error);
  if (text.startsWith('403:')) return 'Недостаточно прав для этого действия. Обратись к владельцу проекта.';
  if (text.startsWith('404:')) return 'Объект не найден или доступ к нему закрыт.';
  if (text.startsWith('401:')) return 'Сессия истекла. Войди в аккаунт снова.';
  if (text === 'Failed to fetch') return 'Не удалось связаться с сервером. Проверь подключение и повтори действие.';
  return text;
};
const roleNames: Record<string, string> = { owner: 'Владелец', member: 'Участник', viewer: 'Наблюдатель' };

function Notice({ error }: { error: unknown }) {
  return error ? <p className="notice" role="alert">{message(error)}</p> : null;
}

export function SiteLayout() {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [error, setError] = useState('');
  async function signOut() {
    try { await logout(); } catch (e) { setError(message(e)); }
    finally { cache.clear(); navigate('/login'); }
  }
  return <div className="draft-site"><header><Link className="brand" to="/projects">Canbanimizer</Link><nav aria-label="Главная навигация">
    {hasSession() ? <><Link to="/projects">Проекты</Link><span>{currentUser()?.username}</span><button onClick={signOut}>Выйти</button></> : <><Link to="/login">Войти</Link><Link to="/register">Регистрация</Link></>}
  </nav></header><main><Notice error={error} /><Outlet /></main></div>;
}

export function AuthPage({ register = false }: { register?: boolean }) {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setError('');
    try {
      await api(register ? '/auth/register' : '/auth/login', 'POST', values);
      cache.clear(); navigate('/projects');
    } catch (e) { setError(message(e)); } finally { setBusy(false); }
  }
  return <section className="auth-box"><h1>{register ? 'Регистрация' : 'Вход'}</h1><Notice error={error} /><form onSubmit={submit}>
    <label>Email<input name="email" type="email" autoComplete="email" required /></label>
    {register && <label>Имя пользователя<input name="username" minLength={4} maxLength={80} autoComplete="username" required /></label>}
    <label>Пароль<input name="password" type="password" minLength={8} autoComplete={register ? 'new-password' : 'current-password'} required /></label>
    <button className="primary" disabled={busy}>{busy ? 'Отправка…' : register ? 'Создать аккаунт' : 'Войти'}</button>
  </form><p>{register ? <Link to="/login">Уже есть аккаунт? Войти</Link> : <Link to="/register">Создать аккаунт</Link>}</p></section>;
}

function Editor({ value, section = false, onSave }: { value?: Project | Section; section?: boolean; onSave: (body: unknown) => Promise<void> }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setBusy(true); setError(''); setSaved(false);
    try { await onSave(body); if (!value) form.reset(); else setSaved(true); }
    catch (e) { setError(message(e)); } finally { setBusy(false); }
  }
  return <form onSubmit={submit} onChange={() => setSaved(false)}><Notice error={error} />
    <fieldset disabled={busy}><label>Название<input name="name" defaultValue={value?.name} required maxLength={120} /></label>
    <label>Описание <small>необязательно</small><textarea name="description" defaultValue={value?.description || ''} maxLength={2000} rows={3} placeholder="Кратко опиши, для чего это нужно" /></label>
    {section && <label>Доступ<select name="accessScope" defaultValue={value && 'accessScope' in value ? value.accessScope : 'project'}><option value="project">Все участники проекта</option><option value="restricted">Ограниченный доступ</option></select></label>}
    </fieldset><div className="form-actions"><button className="primary" disabled={busy}>{busy ? 'Сохранение…' : value ? 'Сохранить изменения' : 'Создать'}</button>{saved && <span className="success-message" role="status">Изменения сохранены</span>}</div>
  </form>;
}

function Protected({ children }: { children: ReactNode }) { return hasSession() ? children : <Navigate to="/login" replace />; }

export function ProjectsScreen() { return <Protected><ProjectsContent /></Protected>; }
function ProjectsContent() {
  const cache = useQueryClient(); const navigate = useNavigate();
  const query = useQuery({ queryKey: ['projects'], queryFn: () => api<Project[]>('/projects') });
  const [creating, setCreating] = useState(false);
  return <><div className="workspace-heading"><div><h1>Мои проекты</h1><p>Выбери проект, затем секцию и доску.</p></div><button className="primary" aria-expanded={creating} onClick={() => setCreating(!creating)}>{creating ? 'Отмена' : 'Создать проект'}</button></div><Notice error={query.error} />
    {query.isPending ? <p>Загрузка…</p> : <ul className="section-list project-list">{query.data?.map(project => <li key={project.id}><Link to={`/projects/${project.id}`}><div><strong>{project.name}</strong><p>{project.description || 'Без описания'}</p></div><span className="open-label">Открыть →</span></Link></li>)}</ul>}
    {query.data?.length === 0 && <p>Проектов пока нет. Создай первый.</p>}
    {creating && <section className="panel"><h2>Новый проект</h2><Editor onSave={async body => { const project = await api<Project>('/projects', 'POST', body); await cache.invalidateQueries({ queryKey: ['projects'] }); navigate(`/projects/${project.id}`); }} /></section>}</>;
}

function DeleteButton({ path, onDeleted, title }: { path: string; onDeleted: () => void; title: string }) {
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  return <><button className="danger" disabled={busy} onClick={async () => {
    if (!window.confirm(`${title}?${path.startsWith('/boards/') ? ' Колонки и карточки доски будут удалены без возможности восстановления.' : path.startsWith('/sections/') ? ' Доски и их содержимое будут удалены без возможности восстановления.' : ''}`)) return;
    setBusy(true); setError('');
    try { await api(path, 'DELETE'); onDeleted(); } catch (e) { setError(message(e)); } finally { setBusy(false); }
  }}>{busy ? 'Удаление…' : title}</button><Notice error={error} /></>;
}

function Members({ path, section = false, readOnly = false, projectId: parentProjectId }: { path: string; section?: boolean; readOnly?: boolean; projectId?: string }) {
  const cache = useQueryClient(); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const suggestionsId = useId();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const { projectId: routeProjectId } = useParams();
  const projectId = parentProjectId ?? routeProjectId;
  const query = useQuery({ queryKey: [path], queryFn: () => api<Member[]>(path) });
  const projectMembersPath = `/projects/${projectId}/members`;
  const projectMembers = useQuery({
    queryKey: [projectMembersPath],
    queryFn: () => api<Member[]>(projectMembersPath),
    enabled: section && !readOnly && Boolean(projectId),
  });
  const assignedIds = new Set((query.data ?? []).map(member => member.id || member.userId));
  const suggestions = (projectMembers.data ?? []).filter(member =>
    member.role !== 'owner' && member.email && !assignedIds.has(member.id || member.userId),
  );
  const refresh = () => { void cache.invalidateQueries({ queryKey: [path] }); };
  return <section className="panel"><h2>Участники</h2><Notice error={query.error} />
    {query.isPending && <p>Загрузка…</p>}
    <ul className="items">{query.data?.map((member, index) => <li key={member.id || member.userId || index}><div className="row"><div className="member-identity"><strong>{member.username || member.email}</strong>{member.username && member.email && <small>{member.email}</small>}</div>{member.role && <span className="scope-label">{roleNames[member.role] || member.role}</span>}
      {!readOnly && !section && member.role !== 'owner' && (member.id || member.userId) && <DeleteButton path={`${path}/${member.id || member.userId}`} title="Удалить участника" onDeleted={refresh} />}</div></li>)}</ul>
    {query.data?.length === 0 && <p>Участников пока нет.</p>}
    {added && <p className="success-message" role="status">{section ? 'Доступ к секции выдан' : 'Участник добавлен'}</p>}
    {!readOnly && <><button className="primary" aria-expanded={adding} onClick={() => { setAdding(!adding); setAdded(false); }}>{adding ? 'Отмена' : section ? 'Выдать доступ' : 'Добавить участника'}</button>{adding && <div className="member-form"><h3>{section ? 'Доступ к приватной секции' : 'Новый участник'}</h3><Notice error={error} />
    <form onSubmit={async event => { event.preventDefault(); const form = event.currentTarget; const body = Object.fromEntries(new FormData(form)); setBusy(true); setError(''); try { await api(path, 'POST', body); form.reset(); refresh(); setAdding(false); setAdded(true); } catch (e) { setError(message(e)); } finally { setBusy(false); } }}>
      <label>{section ? 'Участник проекта' : 'Email'}<input name="email" type="email" required list={section ? suggestionsId : undefined} placeholder={section ? 'Выбери участника или введи email' : undefined} autoComplete={section ? 'off' : 'email'} /></label>
      {section && <><datalist id={suggestionsId}>{suggestions.map(member => <option key={member.id || member.userId || member.email} value={member.email}>{member.username}</option>)}</datalist>
        {projectMembers.isPending && <small>Загрузка участников проекта…</small>}
        <Notice error={projectMembers.error} />
        <small>Начни вводить email для поиска. Доступ можно выдать только участнику проекта.</small>
      </>}
      {!section && <label>Роль<select name="role"><option value="member">Участник</option><option value="viewer">Наблюдатель</option></select></label>}
      <button disabled={busy}>{busy ? 'Добавление…' : 'Добавить'}</button>
    </form></div>}</>}</section>;
}

type WorkspaceView = 'overview' | 'members' | 'settings' | 'create';
function Workspace({ name, back, backLabel, section = false, children, view, onView }: {
  name: string; back: string; backLabel: string; section?: boolean; children: ReactNode;
  view: WorkspaceView; onView: (view: WorkspaceView) => void;
}) {
  return <div className="workspace">
    <aside className="workspace-sidebar">
      <Link className="workspace-back" to={back}>← {backLabel}</Link>
      <h2>{name}</h2><p className="workspace-kind">{section ? 'Секция проекта' : 'Рабочее пространство'}</p>
      <nav aria-label={section ? 'Меню секции' : 'Меню проекта'}>
        <button aria-current={view === 'overview' ? 'page' : undefined} onClick={() => onView('overview')}>{section ? 'Доски' : 'Секции'}</button>
        <button aria-current={view === 'members' ? 'page' : undefined} onClick={() => onView('members')}>Участники</button>
        <button aria-current={view === 'settings' ? 'page' : undefined} onClick={() => onView('settings')}>Настройки</button>
      </nav>
    </aside>
    <div className="workspace-content">{children}</div>
  </div>;
}
function useWorkspaceView() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('view');
  const view: WorkspaceView = raw === 'members' || raw === 'settings' || raw === 'create' ? raw : 'overview';
  function selectView(next: WorkspaceView) { setParams(next === 'overview' ? {} : { view: next }); }
  return { view, selectView };
}

export function ProjectScreen() { return <Protected><ProjectContent /></Protected>; }
function ProjectContent() {
  const { projectId } = useParams(); const path = `/projects/${projectId}`;
  const navigate = useNavigate(); const cache = useQueryClient();
  const { view, selectView } = useWorkspaceView();
  const project = useQuery({ queryKey: [path], queryFn: () => api<Project>(path) });
  const sections = useQuery({ queryKey: [path, 'sections'], queryFn: () => api<Section[]>(`${path}/sections`) });
  return <Workspace name={project.data?.name || 'Проект'} back="/projects" backLabel="Все проекты" view={view} onView={selectView}>
    <Notice error={project.error} />{project.isPending && <p>Загрузка проекта…</p>}
    {view === 'overview' && <><div className="workspace-heading"><div><h1>Секции</h1><p>{project.data?.description || 'Выбери секцию, чтобы продолжить работу.'}</p></div><button className="primary" onClick={() => selectView('create')}>Создать секцию</button></div>
      <Notice error={sections.error} />{sections.isPending && <p>Загрузка секций…</p>}
      <ul className="section-list">{sections.data?.map(section => <li key={section.id}><Link to={`/sections/${section.id}`}><div><strong>{section.name}</strong><p>{section.description || 'Без описания'}</p></div><span className="scope-label">{section.accessScope === 'restricted' ? 'Приватная' : 'Общая'}</span><span aria-hidden="true">→</span></Link></li>)}</ul>
      {sections.data?.length === 0 && <div className="workspace-empty"><h2>Пока нет секций</h2><p>Создай первую секцию для участников проекта.</p></div>}</>}
    {view === 'create' && <><div className="workspace-heading"><h1>Новая секция</h1><button onClick={() => selectView('overview')}>Отмена</button></div><section className="workspace-form"><Editor section onSave={async body => { const section = await api<Section>(`${path}/sections`, 'POST', body); await cache.invalidateQueries({ queryKey: [path, 'sections'] }); navigate(`/sections/${section.id}`); }} /></section></>}
    {view === 'members' && <><h1>Участники проекта</h1><p className="workspace-description">Управляй доступом к проекту и ролями участников.</p><Members path={`${path}/members`} /></>}
    {view === 'settings' && <><h1>Настройки проекта</h1><section className="workspace-form">{project.data && <Editor key={project.data.id} value={project.data} onSave={async body => { await api(path, 'PATCH', body); await cache.invalidateQueries({ queryKey: [path] }); }} />}<hr /><h2>Удаление проекта</h2><p>Проект и его секции будут удалены.</p><DeleteButton path={path} title="Удалить проект" onDeleted={() => { void cache.invalidateQueries({ queryKey: ['projects'] }); navigate('/projects'); }} /></section></>}
  </Workspace>;
}

export function SectionScreen() { return <Protected><SectionContent /></Protected>; }
function SectionContent() {
  const { sectionId } = useParams(); const path = `/sections/${sectionId}`;
  const navigate = useNavigate(); const cache = useQueryClient();
  const { view, selectView } = useWorkspaceView();
  const query = useQuery({ queryKey: [path], queryFn: () => api<Section>(path) });
  return <Workspace section name={query.data?.name || 'Секция'} back={query.data ? `/projects/${query.data.projectId}` : "/projects"} backLabel="К проекту" view={view} onView={selectView}>
    <Notice error={query.error} />{query.isPending && <p>Загрузка секции…</p>}
    {query.data && <>
      {view === 'overview' && <><div className="workspace-heading"><div><h1>{query.data.name}</h1><p>{query.data.description || 'У этой секции пока нет описания.'}</p></div><span className="scope-label">{query.data.accessScope === 'restricted' ? 'Приватная секция' : 'Общая секция'}</span></div>
        <SectionBoards key={query.data.id} sectionId={query.data.id} /></>}
      {view === 'settings' && <><h1>Настройки секции</h1><section className="workspace-form"><Editor key={query.data.id} value={query.data} section onSave={async body => { await api(path, 'PATCH', body); await cache.invalidateQueries({ queryKey: [path] }); }} /><hr /><h2>Удаление секции</h2><DeleteButton path={path} title="Удалить секцию" onDeleted={() => { void cache.invalidateQueries({ queryKey: [`/projects/${query.data.projectId}`, 'sections'] }); navigate(`/projects/${query.data.projectId}`); }} /></section></>}
      {view === 'members' && <><h1>Участники секции</h1>{query.data.accessScope === 'project' && <p className="workspace-description">Доступ наследуется от проекта.</p>}<Members path={query.data.accessScope === 'restricted' ? `${path}/members` : `/projects/${query.data.projectId}/members`} projectId={query.data.projectId} section={query.data.accessScope === 'restricted'} readOnly={query.data.accessScope === 'project'} /></>}
    </>}
  </Workspace>;
}

export function ProjectMembersScreen() { const { projectId } = useParams(); return <Protected><Link to={`/projects/${projectId}`}>← К проекту</Link><Members path={`/projects/${projectId}/members`} /></Protected>; }
export function SectionsScreen() { return <ProjectScreen />; }
export function SectionMembersScreen() { return <Protected><SectionMembersContent /></Protected>; }
function SectionMembersContent() {
  const { sectionId } = useParams();
  const path = `/sections/${sectionId}`;
  const query = useQuery({ queryKey: [path], queryFn: () => api<Section>(path) });
  return <><Link to={path}>← К секции</Link><h1>Участники секции{query.data ? ` «${query.data.name}»` : ''}</h1>
    <Notice error={query.error} />{query.isPending && <p>Загрузка…</p>}
    {query.data && <>{query.data.accessScope === 'project' && <p>Доступ наследуется от проекта.</p>}
      <Members path={query.data.accessScope === 'restricted' ? `${path}/members` : `/projects/${query.data.projectId}/members`} projectId={query.data.projectId} section={query.data.accessScope === 'restricted'} readOnly={query.data.accessScope === 'project'} />
    </>}
  </>;
}


type BoardMove = {
  boardId: string;
  prevBoardId: string | null;
  nextBoardId: string | null;
};

function getDropEdge(event: DragEvent<HTMLLIElement>) {
  const { top, height } = event.currentTarget.getBoundingClientRect();
  return event.clientY < top + height / 2 ? 'before' : 'after';
}

function SectionBoards({ sectionId }: { sectionId: string }) {
  const path = `/sections/${sectionId}/boards`;
  const cache = useQueryClient();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [draggedBoardId, setDraggedBoardId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const query = useQuery({ queryKey: [path], queryFn: () => api<Board[]>(path) });
  const boards = query.data ?? [];
  const move = useMutation({
    mutationFn: ({ boardId, prevBoardId, nextBoardId }: BoardMove) =>
      api<Board>(`/boards/${boardId}/move`, 'POST', {
        targetSectionId: sectionId, prevBoardId, nextBoardId,
      }),
    onSuccess: (board, { boardId }) => {
      cache.setQueryData([`/boards/${boardId}`], board);
      return cache.invalidateQueries({ queryKey: [path] });
    },
  });

  function startDrag(event: DragEvent<HTMLSpanElement>, boardId: string) {
    if (move.isPending) {
      event.preventDefault();
      return;
    }

    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', boardId);
    setDraggedBoardId(boardId);
  }

  function endDrag() {
    setDraggedBoardId(null);
    setDropTarget(null);
  }

  function highlightDropTarget(event: DragEvent, target: string) {
    if (!draggedBoardId || move.isPending) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDropTarget(target);
  }

  function leaveDropTarget(event: DragEvent) {
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
    setDropTarget(null);
  }

  function dropOnBoard(event: DragEvent<HTMLLIElement>, index: number) {
    if (!draggedBoardId || move.isPending) return;
    event.preventDefault();
    const sourceIndex = boards.findIndex(board => board.id === draggedBoardId);
    const slot = getDropEdge(event) === 'before' ? index : index + 1;
    const newIndex = sourceIndex < slot ? slot - 1 : slot;
    endDrag();

    if (sourceIndex < 0 || sourceIndex === newIndex) return;
    const otherBoards = boards.filter(board => board.id !== draggedBoardId);
    move.mutate({
      boardId: draggedBoardId,
      prevBoardId: otherBoards[newIndex - 1]?.id ?? null,
      nextBoardId: otherBoards[newIndex]?.id ?? null,
    });
  }

  return <section><div className="workspace-heading"><h2>Доски</h2><button className="primary" onClick={() => setCreating(!creating)} aria-expanded={creating}>{creating ? 'Отмена' : 'Создать доску'}</button></div>
    <Notice error={query.error} />{query.isPending && <p>Загрузка досок…</p>}
    <Notice error={move.error} />
    {move.isPending && <p role="status">Перемещение доски…</p>}
    {move.isSuccess && <p className="success-message" role="status">Доска перемещена</p>}
    <ul className="section-list">{boards.map((board, index) => <li
      key={board.id}
      className="board-list-item"
      data-dragging={draggedBoardId === board.id || undefined}
      data-drop-edge={dropTarget === `${board.id}:before` ? 'before' : dropTarget === `${board.id}:after` ? 'after' : undefined}
      onDragOver={event => highlightDropTarget(event, `${board.id}:${getDropEdge(event)}`)}
      onDragLeave={leaveDropTarget}
      onDrop={event => dropOnBoard(event, index)}
    >
      <div className="board-list-heading">
        <span className="board-drag-handle" title="Перетащи доску" aria-hidden="true" draggable={!move.isPending}
          onDragStart={event => startDrag(event, board.id)} onDragEnd={endDrag}>⠿</span>
        <Link draggable={false} to={`/boards/${board.id}`}><div><strong>{board.name}</strong><p>{board.description || 'Без описания'}</p></div><span className={`scope-label ${board.isCompleted ? 'status-completed' : 'status-active'}`}>{board.isCompleted ? 'Завершена' : 'В работе'}</span><span aria-hidden="true">→</span></Link>
      </div>
    </li>)}</ul>
    {query.data?.length === 0 && <p>Досок пока нет. Создай первую.</p>}
    {creating && <section className="workspace-form"><h3>Новая доска</h3><Editor onSave={async body => {
      const board = await api<Board>(path, 'POST', body);
      await cache.invalidateQueries({ queryKey: [path] });
      navigate(`/boards/${board.id}`);
    }} /></section>}
  </section>;
}

export function BoardScreen() { return <Protected><BoardContent /></Protected>; }
function BoardContent() {
  const { boardId } = useParams();
  const path = `/boards/${boardId}`;
  const cache = useQueryClient();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const settings = params.get('view') === 'settings';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const query = useQuery({ queryKey: [path], queryFn: () => api<Board>(path) });
  async function saveBoard(board: Board) {
    cache.setQueryData([path], board);
    await cache.invalidateQueries({ queryKey: [`/sections/${board.sectionId}/boards`] });
  }
  async function toggleCompleted() {
    setBusy(true); setError('');
    try { await saveBoard(await api<Board>(`${path}/toggle-completed`, 'POST')); }
    catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  }
  return <div className="workspace">
    <aside className="workspace-sidebar"><Link className="workspace-back" to={query.data ? `/sections/${query.data.sectionId}` : '/projects'}>← К секции</Link>
      <h2>{query.data?.name || 'Доска'}</h2><p className="workspace-kind">Доска</p>
      <nav aria-label="Меню доски"><button aria-current={!settings ? 'page' : undefined} onClick={() => setParams({})}>Обзор</button><button aria-current={settings ? 'page' : undefined} onClick={() => setParams({ view: 'settings' })}>Настройки</button></nav>
    </aside>
    <div className="workspace-content"><Notice error={query.error} />{query.isPending && <p>Загрузка доски…</p>}
      {query.data && <>{settings ? <><h1>Настройки доски</h1><section className="workspace-form"><Editor key={query.data.id} value={query.data} onSave={async body => { await saveBoard(await api<Board>(path, 'PATCH', body)); }} />
        <hr /><h2>Удаление доски</h2><p>Колонки и карточки доски тоже будут удалены.</p><DeleteButton path={path} title="Удалить доску" onDeleted={() => { void cache.invalidateQueries({ queryKey: [`/sections/${query.data.sectionId}/boards`] }); navigate(`/sections/${query.data.sectionId}`); }} /></section></> : <>
        <div className="workspace-heading"><div><h1>{query.data.name}</h1><p>{query.data.description || 'Без описания'}</p></div><span className={`scope-label ${query.data.isCompleted ? 'status-completed' : 'status-active'}`}>{query.data.isCompleted ? 'Завершена' : 'В работе'}</span></div>
        <label className="completion-switch"><input type="checkbox" role="switch" checked={query.data.isCompleted} disabled={busy} onChange={toggleCompleted} /><span><strong>Доска завершена</strong><small>Выключи, чтобы вернуть доску в работу.</small></span></label><Notice error={error} />{busy && <p role="status">Сохранение статуса…</p>}
      </>}</>}
    </div>
  </div>;
}
