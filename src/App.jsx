import React, { useEffect, useMemo, useState } from 'react';
import { initialTasks } from './data.js';

const CATEGORIES = ['Study', 'Personal', 'Work', 'Shopping', 'Health', 'Other'];
const FILTERS = [
  ['overview', 'Overview'], ['all', 'All Tasks'], ['today', 'My Day'], ['active', 'Active'],
  ['completed', 'Completed'], ['important', 'Important'], ['upcoming', 'Upcoming'], ['overdue', 'Overdue'], ['settings', 'Settings'],
];

function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dueInfo(task) {
  if (!task.dueDate) return { text: 'No due date', className: '' };
  if (task.completed) return { text: 'Completed', className: 'done' };
  const today = new Date(`${dateKey()}T00:00:00`);
  const due = new Date(`${task.dueDate}T00:00:00`);
  const days = Math.round((due - today) / 86400000);
  if (days < 0) return { text: 'Overdue', className: 'overdue' };
  if (days === 0) return { text: 'Due Today', className: 'today' };
  if (days === 1) return { text: 'Due Tomorrow', className: 'soon' };
  return { text: `Due in ${days} Days`, className: 'soon' };
}

function readTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem('dayflow.tasks'));
    return Array.isArray(saved) ? saved : initialTasks;
  } catch { return initialTasks; }
}

export default function App() {
  const [tasks, setTasks] = useState(readTasks);
  const [theme, setTheme] = useState(() => localStorage.getItem('dayflow.theme') || 'light');
  const [mainFilter, setMainFilter] = useState('overview');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [messageIndex, setMessageIndex] = useState(0);

  const messages = ['Small steps lead to big achievements.', 'Focus on progress, not perfection.', 'One task at a time.', 'Your future is built by what you do today.', 'Stay consistent. Keep moving forward.'];

  useEffect(() => localStorage.setItem('dayflow.tasks', JSON.stringify(tasks)), [tasks]);
  useEffect(() => {
    localStorage.setItem('dayflow.theme', theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const todayKey = dateKey();
  const counts = useMemo(() => ({
    all: tasks.length,
    active: tasks.filter(t => !t.completed).length,
    completed: tasks.filter(t => t.completed).length,
    important: tasks.filter(t => t.important).length,
    today: tasks.filter(t => !t.completed && t.dueDate === todayKey).length,
    upcoming: tasks.filter(t => !t.completed && t.dueDate && t.dueDate > todayKey).length,
    overdue: tasks.filter(t => !t.completed && t.dueDate && t.dueDate < todayKey).length,
  }), [tasks, todayKey]);

  const visibleTasks = useMemo(() => {
    let result = [...tasks];
    if (mainFilter === 'active') result = result.filter(t => !t.completed);
    if (mainFilter === 'completed') result = result.filter(t => t.completed);
    if (mainFilter === 'important') result = result.filter(t => t.important);
    if (mainFilter === 'today') result = result.filter(t => t.dueDate === todayKey);
    if (mainFilter === 'upcoming') result = result.filter(t => !t.completed && t.dueDate && t.dueDate > todayKey);
    if (mainFilter === 'overdue') result = result.filter(t => !t.completed && t.dueDate && t.dueDate < todayKey);

    if (categoryFilter !== 'All') result = result.filter(t => t.category === categoryFilter);
    const term = search.trim().toLowerCase();
    if (term) result = result.filter(t => [t.title, t.description, t.category].some(value => String(value || '').toLowerCase().includes(term)));
    return result.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
    });
  }, [tasks, mainFilter, categoryFilter, search, todayKey]);

  function openAdd() { setEditingTask(null); setFormOpen(true); }
  function openEdit(task) { setEditingTask(task); setFormOpen(true); }

  function saveTask(form) {
    if (editingTask) {
      setTasks(items => items.map(item => item.id === editingTask.id ? { ...item, ...form, updatedAt: new Date().toISOString() } : item));
    } else {
      setTasks(items => [{ ...form, id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), completed: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, ...items]);
    }
    setFormOpen(false); setEditingTask(null);
  }

  function toggleComplete(id) {
    setTasks(items => items.map(task => task.id === id ? { ...task, completed: !task.completed, updatedAt: new Date().toISOString() } : task));
  }
  function toggleImportant(id) {
    setTasks(items => items.map(task => task.id === id ? { ...task, important: !task.important, updatedAt: new Date().toISOString() } : task));
  }
  function deleteTask(task) {
    if (window.confirm(`Delete “${task.title}”?`)) setTasks(items => items.filter(item => item.id !== task.id));
  }

  const completion = counts.all ? Math.round((counts.completed / counts.all) * 100) : 0;
  const progressMessage = completion === 100 ? "Well done! You've completed all your tasks." : completion >= 75 ? 'Almost there. Keep going!' : completion >= 35 ? "You're making wonderful progress!" : 'Great start! Keep moving forward.';

  const filterTitle = mainFilter === 'overview' ? 'Task Dashboard' : (FILTERS.find(item => item[0] === mainFilter)?.[1] || 'Tasks');

  return (
    <div className="app-shell">
      <Sidebar mainFilter={mainFilter} setMainFilter={setMainFilter} counts={counts} theme={theme} setTheme={setTheme} mobileNav={mobileNav} setMobileNav={setMobileNav} />
      <main className="main-content">
        <header className="dashboard-header">
          <button className="menu-button" onClick={() => setMobileNav(true)} aria-label="Open menu">☰</button>
          <div className="heading-block">
            <p className="date-line">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
            <h1>Make Today Count.</h1>
            <p>Organize your priorities and make progress one task at a time.</p>
          </div>
          <div className="header-actions">
            <SearchBar search={search} setSearch={setSearch} />
            <button className="primary-button" onClick={openAdd}><span>＋</span> Add Task</button>
          </div>
        </header>

        {mainFilter === 'settings' ? (
          <Settings tasks={tasks} setTasks={setTasks} theme={theme} setTheme={setTheme} />
        ) : (
          <>
            {mainFilter === 'overview' && <StatsCards counts={counts} />}
            {mainFilter === 'overview' && <div className="overview-grid">
              <ProductivityTracker total={counts.all} completed={counts.completed} pending={counts.active} percentage={completion} message={progressMessage} />
              <div className="motivation-card"><span className="quote-mark">“</span><p>{messages[messageIndex]}</p><button onClick={() => setMessageIndex((messageIndex + 1) % messages.length)}>New thought ↻</button></div>
            </div>}

            <section className="task-section">
              <div className="section-heading">
                <div><p className="eyebrow">MY WORKSPACE</p><h2>{filterTitle}</h2></div>
                <span className="result-count">{visibleTasks.length} {visibleTasks.length === 1 ? 'task' : 'tasks'}</span>
              </div>
              <CategoryFilters selected={categoryFilter} setSelected={setCategoryFilter} />
              <TaskList tasks={visibleTasks} mainFilter={mainFilter} openAdd={openAdd} toggleComplete={toggleComplete} toggleImportant={toggleImportant} openEdit={openEdit} deleteTask={deleteTask} search={search} />
            </section>
          </>
        )}
        <Footer />
      </main>
      {formOpen && <TaskForm task={editingTask} onSave={saveTask} onClose={() => { setFormOpen(false); setEditingTask(null); }} />}
    </div>
  );
}

function Sidebar({ mainFilter, setMainFilter, counts, theme, setTheme, mobileNav, setMobileNav }) {
  const topItems = [['overview','Overview','⌂'],['all','All Tasks','▦'],['today','My Day','◷']];
  const filterItems = [['active','Active','○'],['completed','Completed','✓'],['important','Important','★'],['upcoming','Upcoming','↗'],['overdue','Overdue','!']];
  function selectFilter(value) { setMainFilter(value); setMobileNav(false); }
  return (
    <>
      {mobileNav && <button className="nav-backdrop" onClick={() => setMobileNav(false)} aria-label="Close menu" />}
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
        <div className="brand"><div className="brand-mark">D</div><div><strong>DAYFLOW</strong><span>Plan. Focus. Flow.</span></div></div>
        <nav>
          <div className="nav-group">{topItems.map(([value,label,icon]) => <button key={value} className={mainFilter === value ? 'active' : ''} onClick={() => selectFilter(value)}><span className="nav-icon">{icon}</span>{label}</button>)}</div>
          <p className="nav-label">SMART FILTERS</p>
          <div className="nav-group">{filterItems.map(([value,label,icon]) => <button key={value} className={mainFilter === value ? 'active' : ''} onClick={() => selectFilter(value)}><span className="nav-icon">{icon}</span>{label}<b>{counts[value] || 0}</b></button>)}</div>
        </nav>
        <div className="sidebar-bottom">
          <button className={mainFilter === 'settings' ? 'active' : ''} onClick={() => selectFilter('settings')}><span className="nav-icon">⚙</span> Settings</button>
          <button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}><span>{theme === 'light' ? '☾' : '☀'}</span><span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span><i className={theme === 'dark' ? 'on' : ''}><b /></i></button>
        </div>
      </aside>
    </>
  );
}

function SearchBar({ search, setSearch }) {
  return <div className="search-box"><span>⌕</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks..." aria-label="Search tasks" />{search && <button onClick={() => setSearch('')} aria-label="Clear search">×</button>}</div>;
}

function StatsCards({ counts }) {
  const cards = [['▦','Total Tasks',counts.all,'blue'],['✓','Completed',counts.completed,'green'],['◷','Pending',counts.active,'lavender'],['★','Important',counts.important,'amber']];
  return <section className="stats-grid">{cards.map(([icon,label,value,color]) => <article className="stat-card" key={label}><div className={`stat-icon ${color}`}>{icon}</div><div><p>{label}</p><strong>{value}</strong></div></article>)}</section>;
}

function ProductivityTracker({ total, completed, pending, percentage, message }) {
  return <article className="progress-card"><div className="progress-heading"><div><p className="eyebrow">PRODUCTIVITY OVERVIEW</p><h3>Today’s progress</h3></div><div className="percentage"><strong>{percentage}%</strong><span>complete</span></div></div><div className="progress-track"><div style={{ width: `${percentage}%` }} /></div><div className="progress-meta"><span><b>{completed}</b> completed</span><span><b>{pending}</b> remaining</span><span><b>{total}</b> total tasks</span></div><p className="progress-message">✦ {message}</p></article>;
}

function CategoryFilters({ selected, setSelected }) {
  return <div className="category-row"><span>Category</span>{['All', ...CATEGORIES].map(category => <button key={category} className={selected === category ? 'active' : ''} onClick={() => setSelected(category)}>{category}</button>)}</div>;
}

function TaskList({ tasks, mainFilter, openAdd, toggleComplete, toggleImportant, openEdit, deleteTask, search }) {
  if (!tasks.length) {
    const messages = { all:'No tasks yet. Add your first task to get started.', active:"You're all caught up! No active tasks.", completed:'Completed tasks will appear here.', important:'Star important tasks to find them here.', upcoming:'No upcoming tasks at the moment.', overdue:'Great! You have no overdue tasks.' };
    return <div className="empty-state"><div>✓</div><h3>{search ? 'No matching tasks found' : 'Nothing here yet'}</h3><p>{search ? 'Try another search or category filter.' : (messages[mainFilter] || 'There are no tasks matching this view.')}</p>{mainFilter !== 'completed' && <button className="primary-button" onClick={openAdd}>＋ Add Task</button>}</div>;
  }
  return <div className="task-list">{tasks.map(task => <TaskCard key={task.id} task={task} toggleComplete={toggleComplete} toggleImportant={toggleImportant} openEdit={openEdit} deleteTask={deleteTask} />)}</div>;
}

function TaskCard({ task, toggleComplete, toggleImportant, openEdit, deleteTask }) {
  const due = dueInfo(task);
  return <article className={`task-card ${task.completed ? 'completed' : ''}`}>
    <button className={`check-button ${task.completed ? 'checked' : ''}`} onClick={() => toggleComplete(task.id)} aria-label={task.completed ? 'Mark active' : 'Mark complete'}>{task.completed && '✓'}</button>
    <div className="task-main"><h3>{task.title}</h3>{task.description && <p>{task.description}</p>}<div className="task-badges"><span className="category-badge">{task.category}</span><span className={`priority-badge ${task.priority.toLowerCase()}`}>{task.priority} priority</span><span className={`due-badge ${due.className}`}>◷ {due.text}</span></div></div>
    <div className="task-actions"><button className={`star-button ${task.important ? 'important' : ''}`} onClick={() => toggleImportant(task.id)} aria-label="Toggle important">★</button><button onClick={() => openEdit(task)} aria-label="Edit task">✎</button><button className="delete-button" onClick={() => deleteTask(task)} aria-label="Delete task">⌫</button></div>
  </article>;
}

function TaskForm({ task, onSave, onClose }) {
  const [form, setForm] = useState(task ? { title: task.title, description: task.description || '', dueDate: task.dueDate || '', category: task.category, priority: task.priority, important: !!task.important } : { title:'', description:'', dueDate:'', category:'Personal', priority:'Medium', important:false });
  function submit(e) { e.prevent.preventDefault(); }
  function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) { setError('Please enter a task title.'); return; }
    onSave({ ...form, title: form.title.trim(), description: form.description.trim() });
  }
  return <div className="modal-backdrop" role="presentation" onMouseDown={e => e.target === e.currentTarget && onClose()}><form className="task-modal" onSubmit={handleSubmit}><div className="modal-heading"><div><p className="eyebrow">TASK DETAILS</p><h2>{task ? 'Edit Task' : 'Add a New Task'}</h2></div><button type="button" onClick={onClose} aria-label="Close">×</button></div>
    <label>Task title <span>*</span><input autoFocus value={form.title} onChange={e => { setForm({...form,title:e.target.value}); setError(''); }} placeholder="What needs to be done?" />{error && <small className="form-error">{error}</small>}</label>
    <label>Description<textarea value={form.description} onChange={e => setForm({...form,description:e.target.value})} placeholder="Add a short note or details..." rows="3" /></label>
    <div className="form-grid"><label>Due date<input type="date" value={form.dueDate} onChange={e => setForm({...form,dueDate:e.target.value})} /></label><label>Category<select value={form.category} onChange={e => setForm({...form,category:e.target.value})}>{CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></label></div>
    <label>Priority</label><div className="priority-options">{['Low','Medium','High'].map(priority => <button type="button" key={priority} className={`${priority.toLowerCase()} ${form.priority === priority ? 'selected' : ''}`} onClick={() => setForm({...form,priority})}><i />{priority}</button>)}</div>
    <label className="important-option"><input type="checkbox" checked={form.important} onChange={e => setForm({...form,important:e.target.checked})}/><span>★</span><div><strong>Mark as important</strong><small>Keep this task at the top of your priorities</small></div></label>
    <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button">{task ? 'Save Changes' : 'Add Task'}</button></div>
  </form></div>;
}

function Settings({ tasks, setTasks, theme, setTheme }) {
  function clearCompleted() { const count = tasks.filter(t => t.completed).length; if (count && window.confirm(`Clear ${count} completed task${count === 1 ? '' : 's'}?`)) setTasks(tasks.filter(t => !t.completed)); }
  function clearAll() { if (tasks.length && window.confirm('Clear all tasks? This cannot be undone.')) setTasks([]); }
  return <section className="settings-page"><div className="section-heading"><div><p className="eyebrow">PREFERENCES</p><h2>Settings</h2></div></div><div className="settings-list"><article><div><strong>Appearance</strong><p>Choose a comfortable color theme.</p></div><button className="theme-setting" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? '☾ Dark Mode' : '☀ Light Mode'}</button></article><article><div><strong>Clear completed tasks</strong><p>Remove all tasks already marked as completed.</p></div><button className="danger-outline" onClick={clearCompleted}>Clear Completed</button></article><article><div><strong>Clear all tasks</strong><p>Permanently remove every task from DAYFLOW.</p></div><button className="danger-button" onClick={clearAll}>Clear All Tasks</button></article><article><div><strong>About DAYFLOW</strong><p>Plan Your Day. Find Your Flow.</p></div><span className="version">Version 1.0</span></article></div></section>;
}

function Footer() { return <footer><div className="footer-brand"><strong>DAYFLOW</strong><span>Small steps. Meaningful progress.</span></div><p>“Plan Your Day. Find Your Flow.”</p><small>© {new Date().getFullYear()} DAYFLOW</small></footer>; }
