import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { ClientItem, ContactMessage, DocumentItem, ProjectItem, TaskItem, TeamMember } from '../../types/digitiva';

interface OpsProps {
  notify: (msg: string) => void;
  canWrite: boolean;
  canManage: boolean;
}

export function ClientsManagementView({ notify, canWrite, canManage }: OpsProps) {
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<ClientItem | null>(null);
  const [creating, setCreating] = useState(false);

  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<ClientItem['status']>('active');
  const [notes, setNotes] = useState('');

  async function load() {
    const res = await apiRequest<{ clients: ClientItem[] }>('/api/admin/clients');
    setClients(res.clients);
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setName('');
    setIndustry('');
    setContactName('');
    setContactEmail('');
    setPhone('');
    setStatus('active');
    setNotes('');
  }

  function openEdit(c: ClientItem) {
    setCreating(false);
    setEditing(c);
    setName(c.name);
    setIndustry(c.industry);
    setContactName(c.contactName);
    setContactEmail(c.contactEmail);
    setPhone(c.phone);
    setStatus(c.status);
    setNotes(c.notes);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const payload = { name, industry, contactName, contactEmail, phone, status, notes };
    try {
      if (editing) {
        await apiRequest(`/api/admin/clients/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        notify(`Updated client "${name}".`);
      } else {
        await apiRequest('/api/admin/clients', { method: 'POST', body: JSON.stringify(payload) });
        notify(`Added client "${name}".`);
      }
      setCreating(false);
      setEditing(null);
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save client.');
    }
  }

  async function handleDelete(id: number) {
    await apiRequest(`/api/admin/clients/${id}`, { method: 'DELETE' });
    notify('Client removed.');
    load();
  }

  const filtered = clients.filter(
    (c) =>
      !search.trim() ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.contactName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search clients or contacts..."
          className="min-h-[40px] w-72 px-3.5 py-2 rounded-lg border border-[#17251B]/20 bg-white text-sm"
        />
        {canWrite && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium hover:bg-[#1e5c32] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Client
          </button>
        )}
      </div>

      {(creating || editing) && (
        <form onSubmit={handleSave} className="bg-white border border-[#26733F]/40 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-[#17251B]">{editing ? 'Edit Client' : 'New Client'}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Organization</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Industry</label>
              <input type="text" value={industry} onChange={(e) => setIndustry(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as ClientItem['status'])} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white">
                <option value="active">Active</option>
                <option value="prospect">Prospect</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Contact Name</label>
              <input type="text" value={contactName} onChange={(e) => setContactName(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Email</label>
              <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Phone</label>
              <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Notes</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="min-h-[40px] px-5 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium cursor-pointer">Save Client</button>
            <button type="button" onClick={() => { setCreating(false); setEditing(null); }} className="min-h-[40px] px-4 py-2 rounded-lg border border-[#17251B]/20 text-xs cursor-pointer">Cancel</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F3F7F1] text-xs text-[#17251B]/70">
              <tr>
                <th className="px-6 py-3 font-medium">Organization</th>
                <th className="px-6 py-3 font-medium">Primary Contact</th>
                <th className="px-6 py-3 font-medium">Projects</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17251B]/8">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-[#F3F7F1]/40">
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-[#17251B]">{c.name}</p>
                    <p className="text-xs text-[#17251B]/60">{c.industry || 'General'}</p>
                  </td>
                  <td className="px-6 py-3.5 text-xs">
                    <p className="text-[#17251B]">{c.contactName || '—'}</p>
                    <p className="text-[#17251B]/60">{c.contactEmail}</p>
                  </td>
                  <td className="px-6 py-3.5 text-xs font-mono tabular-nums">{c.projectCount ?? 0}</td>
                  <td className="px-6 py-3.5 text-xs capitalize text-[#26733F]">{c.status}</td>
                  <td className="px-6 py-3.5 text-right whitespace-nowrap space-x-3">
                    {canWrite && <button type="button" onClick={() => openEdit(c)} className="text-xs font-medium text-[#26733F] hover:underline cursor-pointer">Edit</button>}
                    {canManage && <button type="button" onClick={() => handleDelete(c.id)} className="text-xs text-red-700 hover:underline cursor-pointer inline-flex items-center"><Trash2 className="w-3.5 h-3.5" /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function TasksManagementView({ notify, canWrite, canManage }: OpsProps) {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [creating, setCreating] = useState(false);

  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [priority, setPriority] = useState<TaskItem['priority']>('medium');
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');

  async function loadAll() {
    const tRes = await apiRequest<{ tasks: TaskItem[] }>('/api/admin/tasks');
    setTasks(tRes.tasks);
    try {
      const [pRes, tmRes] = await Promise.all([
        apiRequest<{ projects: ProjectItem[] }>('/api/admin/projects'),
        apiRequest<{ team: TeamMember[] }>('/api/admin/team'),
      ]);
      setProjects(pRes.projects);
      setTeam(tmRes.team);
    } catch {
      // Optional lookups if user has restricted roles
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title,
          projectId: projectId ? Number(projectId) : null,
          assigneeId: assigneeId ? Number(assigneeId) : null,
          priority,
          status: 'todo',
          dueDate,
          description,
        }),
      });
      notify(`Created task "${title}".`);
      setCreating(false);
      setTitle('');
      setDescription('');
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create task.');
    }
  }

  async function updateTaskStatus(task: TaskItem, nextStatus: TaskItem['status']) {
    await apiRequest(`/api/admin/tasks/${task.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...task, status: nextStatus }),
    });
    notify(`Task "${task.title}" moved to ${nextStatus.replace('_', ' ')}.`);
    loadAll();
  }

  async function handleDelete(id: number) {
    await apiRequest(`/api/admin/tasks/${id}`, { method: 'DELETE' });
    notify('Task deleted.');
    loadAll();
  }

  const filtered = statusFilter === 'all' ? tasks : tasks.filter((t) => t.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#17251B]/12 rounded-lg">
          {[
            { id: 'all', label: 'All' },
            { id: 'todo', label: 'To Do' },
            { id: 'in_progress', label: 'In Progress' },
            { id: 'review', label: 'Review' },
            { id: 'done', label: 'Done' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                statusFilter === tab.id ? 'bg-[#26733F] text-white' : 'text-[#17251B]/75 hover:bg-[#F3F7F1]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {canWrite && (
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Task
          </button>
        )}
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="bg-white border border-[#26733F]/40 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-[#17251B]">Create Delivery Task</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1">Task Title</label>
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as TaskItem['priority'])} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Due Date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Project</label>
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white">
                <option value="">General Operations</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Assignee</label>
              <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white">
                <option value="">Unassigned</option>
                {team.map((m) => (
                  <option key={m.id} value={m.id}>{m.fullName}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="min-h-[40px] px-5 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium cursor-pointer">Create Task</button>
            <button type="button" onClick={() => setCreating(false)} className="min-h-[40px] px-4 py-2 rounded-lg border border-[#17251B]/20 text-xs cursor-pointer">Cancel</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F3F7F1] text-xs text-[#17251B]/70">
              <tr>
                <th className="px-6 py-3 font-medium">Task</th>
                <th className="px-6 py-3 font-medium">Assignee</th>
                <th className="px-6 py-3 font-medium">Priority</th>
                <th className="px-6 py-3 font-medium">Due</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17251B]/8">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-[#F3F7F1]/40">
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-[#17251B]">{t.title}</p>
                    <p className="text-xs text-[#17251B]/60">{t.projectTitle || 'General'}</p>
                  </td>
                  <td className="px-6 py-3.5 text-xs">{t.assigneeName || 'Unassigned'}</td>
                  <td className="px-6 py-3.5 text-xs capitalize">
                    <span className={t.priority === 'high' ? 'text-red-700 font-medium' : 'text-[#17251B]/75'}>
                      {t.priority}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-xs font-mono tabular-nums">{t.dueDate || '—'}</td>
                  <td className="px-6 py-3.5">
                    <select
                      disabled={!canWrite}
                      value={t.status}
                      onChange={(e) => updateTaskStatus(t, e.target.value as TaskItem['status'])}
                      aria-label={`Status for ${t.title}`}
                      className="min-h-[34px] px-2.5 py-1 rounded-md border border-[#17251B]/20 text-xs bg-white"
                    >
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="review">Review</option>
                      <option value="done">Done</option>
                    </select>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    {canManage && (
                      <button type="button" onClick={() => handleDelete(t.id)} className="text-xs text-red-700 hover:underline cursor-pointer inline-flex items-center">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function TeamManagementView({ notify, canWrite, canManage }: OpsProps) {
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [creating, setCreating] = useState(false);
  const [fullName, setFullName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [specialty, setSpecialty] = useState('Web Development');
  const [email, setEmail] = useState('');
  const [allocationPercent, setAllocationPercent] = useState(60);

  async function load() {
    const res = await apiRequest<{ team: TeamMember[] }>('/api/admin/team');
    setTeam(res.team);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/team', {
        method: 'POST',
        body: JSON.stringify({ fullName, roleTitle, specialty, email, availability: 'available', allocationPercent }),
      });
      notify(`Added "${fullName}" to the DIGITIVA team.`);
      setCreating(false);
      setFullName('');
      setRoleTitle('');
      setEmail('');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to add member.');
    }
  }

  async function handleDelete(id: number) {
    await apiRequest(`/api/admin/team/${id}`, { method: 'DELETE' });
    notify('Team member removed.');
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#17251B]/70">Multidisciplinary Junior Enterprise consultants and coordinators.</p>
        {canWrite && (
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Member
          </button>
        )}
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="bg-white border border-[#26733F]/40 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-[#17251B]">Add Team Member</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Role Title</label>
              <input type="text" required value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Practice Specialty</label>
              <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white">
                <option>Branding & Graphic Design</option>
                <option>Web Development</option>
                <option>Mobile App Development</option>
                <option>IT Solutions & Consulting</option>
                <option>Digital Marketing</option>
                <option>Communication & Strategy</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Allocation %</label>
              <input type="number" min={0} max={100} value={allocationPercent} onChange={(e) => setAllocationPercent(Number(e.target.value))} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm tabular-nums" />
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="min-h-[40px] px-5 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium cursor-pointer">Save Member</button>
            <button type="button" onClick={() => setCreating(false)} className="min-h-[40px] px-4 py-2 rounded-lg border border-[#17251B]/20 text-xs cursor-pointer">Cancel</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F3F7F1] text-xs text-[#17251B]/70">
              <tr>
                <th className="px-6 py-3 font-medium">Member</th>
                <th className="px-6 py-3 font-medium">Specialty</th>
                <th className="px-6 py-3 font-medium">Availability</th>
                <th className="px-6 py-3 font-medium text-right">Allocation</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17251B]/8">
              {team.map((m) => (
                <tr key={m.id}>
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-[#17251B]">{m.fullName}</p>
                    <p className="text-xs text-[#17251B]/60">{m.roleTitle} · {m.email}</p>
                  </td>
                  <td className="px-6 py-3.5 text-xs">{m.specialty}</td>
                  <td className="px-6 py-3.5 text-xs capitalize text-[#26733F]">{m.availability}</td>
                  <td className="px-6 py-3.5 text-xs font-mono text-right tabular-nums">{m.allocationPercent}%</td>
                  <td className="px-6 py-3.5 text-right">
                    {canManage && (
                      <button type="button" onClick={() => handleDelete(m.id)} className="text-xs text-red-700 hover:underline cursor-pointer inline-flex items-center">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function MessagesManagementView({ notify, canWrite, canManage }: OpsProps) {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [notes, setNotes] = useState('');
  const [nextStatus, setNextStatus] = useState<ContactMessage['status']>('in_review');

  async function load() {
    const res = await apiRequest<{ messages: ContactMessage[] }>('/api/admin/messages');
    setMessages(res.messages);
  }

  useEffect(() => {
    load();
  }, []);

  function openMessage(m: ContactMessage) {
    setSelected(m);
    setNotes(m.internalNotes || '');
    setNextStatus(m.status);
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    await apiRequest(`/api/admin/messages/${selected.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: nextStatus, internalNotes: notes, assignedTo: selected.assignedTo }),
    });
    notify(`Updated inquiry from ${selected.fullName}.`);
    setSelected(null);
    load();
  }

  async function handleDelete(id: number) {
    await apiRequest(`/api/admin/messages/${id}`, { method: 'DELETE' });
    if (selected?.id === id) setSelected(null);
    notify('Message deleted.');
    load();
  }

  const filtered = statusFilter === 'all' ? messages : messages.filter((m) => m.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-white border border-[#17251B]/12 rounded-lg">
          {['all', 'new', 'in_review', 'responded', 'archived'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                statusFilter === st ? 'bg-[#26733F] text-white' : 'text-[#17251B]/75 hover:bg-[#F3F7F1]'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
        <p className="text-xs text-[#17251B]/65">Submissions from the public Contact Us form appear here automatically.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
          {filtered.length === 0 ? (
            <p className="p-8 text-sm text-[#17251B]/60">No inquiries in this view.</p>
          ) : (
            <div className="divide-y divide-[#17251B]/8">
              {filtered.map((m) => (
                <div
                  key={m.id}
                  onClick={() => openMessage(m)}
                  className={`p-5 cursor-pointer hover:bg-[#F3F7F1]/50 transition-colors ${
                    selected?.id === m.id ? 'bg-[#F3F7F1]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-bold text-[#17251B]">{m.subject}</p>
                    <span className="text-xs font-medium capitalize text-[#26733F] shrink-0">
                      {m.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#17251B]/65">
                    {m.fullName} · {m.email} · {m.createdAt.slice(0, 10)}
                  </p>
                  <p className="mt-2 text-xs text-[#17251B]/80 line-clamp-2">{m.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          {selected ? (
            <form onSubmit={handleUpdate} className="bg-white border border-[#17251B]/12 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#17251B]">{selected.subject}</h3>
                  <p className="text-xs text-[#17251B]/65 mt-0.5">
                    From {selected.fullName} ({selected.email})
                  </p>
                </div>
                {canManage && (
                  <button type="button" onClick={() => handleDelete(selected.id)} className="text-xs text-red-700 hover:underline cursor-pointer">
                    Delete
                  </button>
                )}
              </div>
              <div className="p-4 rounded-lg bg-[#F3F7F1] text-sm leading-relaxed text-[#17251B]">
                {selected.message}
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Inquiry Status</label>
                <select
                  disabled={!canWrite}
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as ContactMessage['status'])}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white"
                >
                  <option value="new">New</option>
                  <option value="in_review">In Review</option>
                  <option value="responded">Responded</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Internal Follow-Up Notes</label>
                <textarea
                  rows={3}
                  disabled={!canWrite}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
                />
              </div>
              {canWrite && (
                <button type="submit" className="min-h-[40px] px-5 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium cursor-pointer">
                  Update Inquiry
                </button>
              )}
            </form>
          ) : (
            <div className="bg-white border border-[#17251B]/12 rounded-xl p-8 text-center text-sm text-[#17251B]/60">
              Select an inquiry on the left to review details and update follow-up notes.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function DocumentsManagementView({ notify, canWrite, canManage }: OpsProps) {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [creating, setCreating] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentItem['category']>('proposal');
  const [projectId, setProjectId] = useState('');
  const [fileRef, setFileRef] = useState('');
  const [version, setVersion] = useState('1.0');

  async function loadAll() {
    const dRes = await apiRequest<{ documents: DocumentItem[] }>('/api/admin/documents');
    setDocs(dRes.documents);
    try {
      const pRes = await apiRequest<{ projects: ProjectItem[] }>('/api/admin/projects');
      setProjects(pRes.projects);
    } catch {
      // ignore if restricted
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest('/api/admin/documents', {
      method: 'POST',
      body: JSON.stringify({
        title,
        category,
        projectId: projectId ? Number(projectId) : null,
        fileRef,
        version,
      }),
    });
    notify(`Registered document "${title}".`);
    setCreating(false);
    setTitle('');
    setFileRef('');
    loadAll();
  }

  async function handleDelete(id: number) {
    await apiRequest(`/api/admin/documents/${id}`, { method: 'DELETE' });
    notify('Document removed.');
    loadAll();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#17251B]/70">Central repository of proposals, contracts, brand guides, and technical specifications.</p>
        {canWrite && (
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Register Document
          </button>
        )}
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="bg-white border border-[#26733F]/40 rounded-xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Title</label>
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as DocumentItem['category'])} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white">
                <option value="proposal">Proposal</option>
                <option value="contract">Contract</option>
                <option value="brand_guide">Brand Guide</option>
                <option value="technical_spec">Technical Spec</option>
                <option value="report">Report</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Version</label>
              <input type="text" value={version} onChange={(e) => setVersion(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm font-mono" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">File Reference / Filename</label>
              <input type="text" value={fileRef} onChange={(e) => setFileRef(e.target.value)} placeholder="document-v1.pdf" className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Linked Project</label>
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white">
                <option value="">General Agency</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="min-h-[40px] px-5 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium cursor-pointer">Save Document</button>
            <button type="button" onClick={() => setCreating(false)} className="min-h-[40px] px-4 py-2 rounded-lg border border-[#17251B]/20 text-xs cursor-pointer">Cancel</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F3F7F1] text-xs text-[#17251B]/70">
              <tr>
                <th className="px-6 py-3 font-medium">Document</th>
                <th className="px-6 py-3 font-medium">Category</th>
                <th className="px-6 py-3 font-medium">Project</th>
                <th className="px-6 py-3 font-medium">Version</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17251B]/8">
              {docs.map((d) => (
                <tr key={d.id}>
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-[#17251B]">{d.title}</p>
                    <p className="text-xs font-mono text-[#17251B]/60">{d.fileRef || '—'}</p>
                  </td>
                  <td className="px-6 py-3.5 text-xs capitalize">{d.category.replace('_', ' ')}</td>
                  <td className="px-6 py-3.5 text-xs">{d.projectTitle || 'General'}</td>
                  <td className="px-6 py-3.5 text-xs font-mono tabular-nums">v{d.version}</td>
                  <td className="px-6 py-3.5 text-right">
                    {canManage && (
                      <button type="button" onClick={() => handleDelete(d.id)} className="text-xs text-red-700 hover:underline cursor-pointer inline-flex items-center">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
