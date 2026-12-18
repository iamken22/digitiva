import React, { useEffect, useState } from 'react';
import { Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { DigitivaLogo } from '../DigitivaLogo';
import type {
  AgencySettings,
  AuthUser,
  ClientItem,
  FinancialRecord,
  ModuleId,
  PermissionAction,
  ProjectItem,
  Role,
  RolePermissions,
} from '../../types/digitiva';

interface GovProps {
  notify: (msg: string) => void;
  canWrite: boolean;
  canManage: boolean;
  onPublicDataChanged?: () => void;
}

const MODULE_LABELS: Array<{ id: ModuleId; label: string }> = [
  { id: 'overview', label: 'Dashboard / Overview' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'reports', label: 'Reports' },
  { id: 'content', label: 'Content Management' },
  { id: 'services', label: 'Services Management' },
  { id: 'projects', label: 'Projects / Portfolio' },
  { id: 'clients', label: 'Client Management' },
  { id: 'tasks', label: 'Task Management' },
  { id: 'team', label: 'Team Management' },
  { id: 'messages', label: 'Messages / Requests' },
  { id: 'documents', label: 'Documents' },
  { id: 'finance', label: 'Financial Management' },
  { id: 'users', label: 'User Management' },
  { id: 'roles', label: 'Roles & Permissions' },
  { id: 'settings', label: 'Settings' },
];

export function FinanceManagementView({ notify, canWrite, canManage }: GovProps) {
  const [records, setRecords] = useState<FinancialRecord[]>([]);
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [creating, setCreating] = useState(false);

  const [referenceNumber, setReferenceNumber] = useState('');
  const [recordType, setRecordType] = useState<'invoice' | 'expense'>('invoice');
  const [amount, setAmount] = useState(0);
  const [status, setStatus] = useState<FinancialRecord['status']>('pending');
  const [clientId, setClientId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [issuedDate, setIssuedDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');

  async function loadAll() {
    const res = await apiRequest<{ records: FinancialRecord[] }>('/api/admin/finance');
    setRecords(res.records);
    try {
      const [cRes, pRes] = await Promise.all([
        apiRequest<{ clients: ClientItem[] }>('/api/admin/clients'),
        apiRequest<{ projects: ProjectItem[] }>('/api/admin/projects'),
      ]);
      setClients(cRes.clients);
      setProjects(pRes.projects);
    } catch {
      // optional
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/finance', {
        method: 'POST',
        body: JSON.stringify({
          referenceNumber,
          recordType,
          amount,
          currency: 'XOF',
          status,
          clientId: clientId ? Number(clientId) : null,
          projectId: projectId ? Number(projectId) : null,
          issuedDate,
          dueDate,
          notes,
        }),
      });
      notify(`Recorded ${recordType} ${referenceNumber}.`);
      setCreating(false);
      setReferenceNumber('');
      setNotes('');
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save financial record.');
    }
  }

  async function updateStatus(rec: FinancialRecord, nextStatus: FinancialRecord['status']) {
    await apiRequest(`/api/admin/finance/${rec.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...rec, status: nextStatus }),
    });
    notify(`${rec.referenceNumber} marked ${nextStatus}.`);
    loadAll();
  }

  async function handleDelete(id: number) {
    await apiRequest(`/api/admin/finance/${id}`, { method: 'DELETE' });
    notify('Financial record removed.');
    loadAll();
  }

  const paidRevenue = records
    .filter((r) => r.recordType === 'invoice' && r.status === 'paid')
    .reduce((sum, r) => sum + r.amount, 0);
  const pendingRevenue = records
    .filter((r) => r.recordType === 'invoice' && (r.status === 'pending' || r.status === 'overdue'))
    .reduce((sum, r) => sum + r.amount, 0);
  const totalExpenses = records
    .filter((r) => r.recordType === 'expense')
    .reduce((sum, r) => sum + r.amount, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#17251B]/12 rounded-xl p-5">
          <p className="text-xs text-[#17251B]/65">Collected Revenue</p>
          <p className="mt-2 text-2xl font-bold text-[#26733F] tabular-nums font-['Space_Grotesk']">
            {new Intl.NumberFormat('en-US').format(paidRevenue)} XOF
          </p>
        </div>
        <div className="bg-white border border-[#17251B]/12 rounded-xl p-5">
          <p className="text-xs text-[#17251B]/65">Pending Receivables</p>
          <p className="mt-2 text-2xl font-bold text-[#17251B] tabular-nums font-['Space_Grotesk']">
            {new Intl.NumberFormat('en-US').format(pendingRevenue)} XOF
          </p>
        </div>
        <div className="bg-white border border-[#17251B]/12 rounded-xl p-5">
          <p className="text-xs text-[#17251B]/65">Recorded Expenses</p>
          <p className="mt-2 text-2xl font-bold text-[#17251B] tabular-nums font-['Space_Grotesk']">
            {new Intl.NumberFormat('en-US').format(totalExpenses)} XOF
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        {canWrite && (
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Ledger Entry
          </button>
        )}
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="bg-white border border-[#26733F]/40 rounded-xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Reference #</label>
              <input type="text" required value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} placeholder="INV-2026-004" className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Type</label>
              <select value={recordType} onChange={(e) => setRecordType(e.target.value as 'invoice' | 'expense')} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white">
                <option value="invoice">Invoice</option>
                <option value="expense">Expense</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Amount (XOF)</label>
              <input type="number" min={0} required value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as FinancialRecord['status'])} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white">
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Client</label>
              <select value={clientId} onChange={(e) => setClientId(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white">
                <option value="">None</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Project</label>
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white">
                <option value="">None</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Due Date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm tabular-nums" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Notes</label>
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="min-h-[40px] px-5 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium cursor-pointer">Save Entry</button>
            <button type="button" onClick={() => setCreating(false)} className="min-h-[40px] px-4 py-2 rounded-lg border border-[#17251B]/20 text-xs cursor-pointer">Cancel</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F3F7F1] text-xs text-[#17251B]/70">
              <tr>
                <th className="px-6 py-3 font-medium">Reference</th>
                <th className="px-6 py-3 font-medium">Type</th>
                <th className="px-6 py-3 font-medium">Client / Project</th>
                <th className="px-6 py-3 font-medium text-right">Amount</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17251B]/8">
              {records.map((r) => (
                <tr key={r.id}>
                  <td className="px-6 py-3.5 font-mono text-xs">{r.referenceNumber}</td>
                  <td className="px-6 py-3.5 text-xs capitalize">{r.recordType}</td>
                  <td className="px-6 py-3.5 text-xs">
                    <p className="font-medium text-[#17251B]">{r.clientName || 'Internal'}</p>
                    <p className="text-[#17251B]/60">{r.notes || r.projectTitle || '—'}</p>
                  </td>
                  <td className="px-6 py-3.5 text-xs font-mono text-right tabular-nums">
                    {new Intl.NumberFormat('en-US').format(r.amount)} {r.currency}
                  </td>
                  <td className="px-6 py-3.5">
                    <select
                      disabled={!canWrite}
                      value={r.status}
                      onChange={(e) => updateStatus(r, e.target.value as FinancialRecord['status'])}
                      className="min-h-[34px] px-2.5 py-1 rounded-md border border-[#17251B]/20 text-xs bg-white"
                    >
                      <option value="draft">Draft</option>
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="overdue">Overdue</option>
                    </select>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    {canManage && (
                      <button type="button" onClick={() => handleDelete(r.id)} className="text-xs text-red-700 hover:underline cursor-pointer inline-flex items-center">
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

export function UsersManagementView({ notify, canWrite }: GovProps) {
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [creating, setCreating] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState<number>(2);
  const [department, setDepartment] = useState('Operations');
  const [title, setTitle] = useState('Coordinator');

  async function loadAll() {
    const uRes = await apiRequest<{ users: AuthUser[] }>('/api/admin/users');
    setUsers(uRes.users);
    try {
      const rRes = await apiRequest<{ roles: Role[] }>('/api/admin/roles');
      setRoles(rRes.roles);
      if (rRes.roles.length > 0 && !roleId) setRoleId(rRes.roles[0].id);
    } catch {
      // ignore if user cannot read roles
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password, roleId, department, title }),
      });
      notify(`Created user account for ${email}.`);
      setCreating(false);
      setFullName('');
      setEmail('');
      setPassword('');
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create user.');
    }
  }

  async function toggleStatus(u: AuthUser) {
    try {
      await apiRequest(`/api/admin/users/${u.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          fullName: u.fullName,
          roleId: u.roleId,
          status: u.status === 'active' ? 'inactive' : 'active',
          department: u.department,
          title: u.title,
        }),
      });
      notify(`Updated status for ${u.fullName}.`);
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update user.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#17251B]/70">Centralized user accounts and role assignments for Back Office access.</p>
        {canWrite && (
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create User
          </button>
        )}
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="bg-white border border-[#26733F]/40 rounded-xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Work Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Initial Password (8+ chars)</label>
              <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Assigned Role</label>
              <select value={roleId} onChange={(e) => setRoleId(Number(e.target.value))} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white">
                {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Department</label>
              <input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Title</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="min-h-[40px] px-5 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium cursor-pointer">Create Account</button>
            <button type="button" onClick={() => setCreating(false)} className="min-h-[40px] px-4 py-2 rounded-lg border border-[#17251B]/20 text-xs cursor-pointer">Cancel</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F3F7F1] text-xs text-[#17251B]/70">
              <tr>
                <th className="px-6 py-3 font-medium">User</th>
                <th className="px-6 py-3 font-medium">Role</th>
                <th className="px-6 py-3 font-medium">Department</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17251B]/8">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-[#17251B]">{u.fullName}</p>
                    <p className="text-xs text-[#17251B]/60">{u.email}</p>
                  </td>
                  <td className="px-6 py-3.5 text-xs font-medium text-[#26733F]">{u.roleName}</td>
                  <td className="px-6 py-3.5 text-xs">{u.department}</td>
                  <td className="px-6 py-3.5 text-xs capitalize">{u.status}</td>
                  <td className="px-6 py-3.5 text-right">
                    {canWrite && (
                      <button type="button" onClick={() => toggleStatus(u)} className="text-xs font-medium text-[#26733F] hover:underline cursor-pointer">
                        {u.status === 'active' ? 'Deactivate' : 'Activate'}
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

export function RolesPermissionsView({ notify, canManage }: GovProps) {
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [draftPerms, setDraftPerms] = useState<RolePermissions | null>(null);
  const [creating, setCreating] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');

  async function load() {
    const res = await apiRequest<{ roles: Role[] }>('/api/admin/roles');
    setRoles(res.roles);
    if (!selectedRole && res.roles.length > 0) {
      setSelectedRole(res.roles[0]);
      setDraftPerms(res.roles[0].permissions);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function selectRole(role: Role) {
    setSelectedRole(role);
    setDraftPerms(JSON.parse(JSON.stringify(role.permissions)) as RolePermissions);
  }

  function togglePerm(mod: ModuleId, action: PermissionAction) {
    if (!draftPerms || !selectedRole || selectedRole.slug === 'super_admin' || !canManage) return;
    const current = draftPerms[mod] || [];
    const updated = current.includes(action)
      ? current.filter((a) => a !== action)
      : [...current, action];
    setDraftPerms({ ...draftPerms, [mod]: updated });
  }

  async function savePermissions() {
    if (!selectedRole || !draftPerms) return;
    try {
      await apiRequest(`/api/admin/roles/${selectedRole.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: selectedRole.name,
          description: selectedRole.description,
          permissions: draftPerms,
        }),
      });
      notify(`Saved RBAC permissions for ${selectedRole.name}.`);
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save permissions.');
    }
  }

  async function createRole(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/roles', {
        method: 'POST',
        body: JSON.stringify({
          name: newRoleName,
          description: newRoleDesc,
          permissions: { overview: ['read'] },
        }),
      });
      notify(`Created custom role "${newRoleName}".`);
      setCreating(false);
      setNewRoleName('');
      setNewRoleDesc('');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create role.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {roles.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => selectRole(r)}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
                selectedRole?.id === r.id
                  ? 'bg-[#26733F] text-white border-[#26733F]'
                  : 'bg-white text-[#17251B] border-[#17251B]/15 hover:bg-[#F3F7F1]'
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="inline-flex items-center gap-2 min-h-[38px] px-4 py-1.5 rounded-lg border border-[#17251B]/20 bg-white text-xs font-medium hover:bg-[#F3F7F1] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Custom Role
          </button>
        )}
      </div>

      {creating && (
        <form onSubmit={createRole} className="bg-white border border-[#26733F]/40 rounded-xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Role Name</label>
              <input type="text" required value={newRoleName} onChange={(e) => setNewRoleName(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Description</label>
              <input type="text" value={newRoleDesc} onChange={(e) => setNewRoleDesc(e.target.value)} className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm" />
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="min-h-[38px] px-4 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium cursor-pointer">Create Role</button>
            <button type="button" onClick={() => setCreating(false)} className="min-h-[38px] px-4 py-2 rounded-lg border border-[#17251B]/20 text-xs cursor-pointer">Cancel</button>
          </div>
        </form>
      )}

      {selectedRole && draftPerms && (
        <div className="bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#17251B]/10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-[#17251B]">{selectedRole.name}</h3>
              <p className="text-xs text-[#17251B]/65">{selectedRole.description}</p>
            </div>
            {canManage && selectedRole.slug !== 'super_admin' && (
              <button
                type="button"
                onClick={savePermissions}
                className="min-h-[38px] px-5 py-1.5 rounded-lg bg-[#26733F] text-white text-xs font-medium hover:bg-[#1e5c32] cursor-pointer"
              >
                Save Matrix
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F3F7F1] text-xs text-[#17251B]/70">
                <tr>
                  <th className="px-6 py-3 font-medium">Module</th>
                  <th className="px-6 py-3 font-medium text-center">Read</th>
                  <th className="px-6 py-3 font-medium text-center">Write</th>
                  <th className="px-6 py-3 font-medium text-center">Manage / Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#17251B]/8">
                {MODULE_LABELS.map((mod) => {
                  const perms = draftPerms[mod.id] || [];
                  const locked = selectedRole.slug === 'super_admin' || !canManage;
                  return (
                    <tr key={mod.id}>
                      <td className="px-6 py-3 text-xs font-medium text-[#17251B]">{mod.label}</td>
                      {(['read', 'write', 'manage'] as PermissionAction[]).map((action) => (
                        <td key={action} className="px-6 py-3 text-center">
                          <input
                            type="checkbox"
                            disabled={locked}
                            checked={perms.includes(action)}
                            onChange={() => togglePerm(mod.id, action)}
                            aria-label={`${selectedRole.name} ${mod.label} ${action}`}
                            className="w-4 h-4 accent-[#26733F]"
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function SettingsView({ notify, canWrite, onPublicDataChanged }: GovProps) {
  const [settings, setSettings] = useState<AgencySettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    apiRequest<{ settings: AgencySettings }>('/api/admin/settings').then((res) => setSettings(res.settings));
  }, []);

  if (!settings) {
    return <div className="h-48 bg-white border border-[#17251B]/10 rounded-xl animate-pulse" />;
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 512 * 1024) {
      notify('Logo file must be under 512 KB.');
      return;
    }

    const mimeMap: Record<string, string> = {
      svg: 'image/svg+xml',
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      webp: 'image/webp',
    };
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const mimeType = file.type || mimeMap[ext] || '';
    if (!['image/svg+xml', 'image/png', 'image/jpeg', 'image/webp'].includes(mimeType)) {
      notify('Unsupported file type. Please upload digitiva-complet-bicolore.svg or a PNG/WebP logo.');
      return;
    }

    setUploadingLogo(true);
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const res = typeof reader.result === 'string' ? reader.result : '';
          const idx = res.indexOf(',');
          resolve(idx >= 0 ? res.slice(idx + 1) : res);
        };
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });

      const resp = await apiRequest<{ logoUrl: string | null }>('/api/admin/logo', {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          mimeType,
          dataBase64,
        }),
      });
      setSettings((prev) => (prev ? { ...prev, logoUrl: resp.logoUrl } : prev));
      notify(`Official logo "${file.name}" applied across the website and Back Office.`);
      onPublicDataChanged?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to upload logo.');
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleLogoReset() {
    setUploadingLogo(true);
    try {
      const resp = await apiRequest<{ logoUrl: string | null }>('/api/admin/logo', { method: 'DELETE' });
      setSettings((prev) => (prev ? { ...prev, logoUrl: resp.logoUrl } : prev));
      notify('Brand logo reset to built-in mark.');
      onPublicDataChanged?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to reset logo.');
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      notify('Platform settings updated.');
      onPublicDataChanged?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="bg-white border border-[#17251B]/12 rounded-xl p-6 space-y-5">
        <div className="border-b border-[#17251B]/10 pb-4">
          <h2 className="text-base font-bold text-[#17251B]">Official Brand Logo (digitiva-complet-bicolore.svg)</h2>
          <p className="text-xs text-[#17251B]/65 mt-0.5">
            Upload your supplied SVG or PNG logo to render it across the header, footer, login, and Back Office with preserved proportions and colours.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-lg border border-[#17251B]/12 bg-white p-4 flex flex-col gap-2">
            <span className="text-[11px] font-medium text-[#17251B]/60">Header / Light Surface</span>
            <div className="min-h-[56px] flex items-center">
              <DigitivaLogo variant="light" logoUrl={settings.logoUrl} />
            </div>
          </div>
          <div className="rounded-lg border border-[#17251B]/12 bg-[#17251B] p-4 flex flex-col gap-2">
            <span className="text-[11px] font-medium text-white/65">Footer / Dark Surface</span>
            <div className="min-h-[56px] flex items-center">
              <DigitivaLogo variant="dark" showSignature logoUrl={settings.logoUrl} />
            </div>
          </div>
        </div>

        {canWrite && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium hover:bg-[#1e5c32] cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{uploadingLogo ? 'Uploading...' : 'Upload Official SVG / PNG Logo'}</span>
              <input
                type="file"
                accept=".svg,.png,.jpg,.jpeg,.webp,image/svg+xml,image/png,image/jpeg,image/webp"
                disabled={uploadingLogo}
                onChange={handleLogoUpload}
                className="sr-only"
              />
            </label>
            {settings.logoUrl && (
              <button
                type="button"
                disabled={uploadingLogo}
                onClick={handleLogoReset}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg border border-[#17251B]/20 text-xs font-medium text-[#17251B] hover:bg-[#F3F7F1] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Logo
              </button>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="bg-white border border-[#17251B]/12 rounded-xl p-6 space-y-6">
        <div className="border-b border-[#17251B]/10 pb-4">
          <h2 className="text-base font-bold text-[#17251B]">Agency & Platform Settings</h2>
          <p className="text-xs text-[#17251B]/65">Global preferences shared across DIGITIVA Front Office and Back Office</p>
        </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium mb-1.5">Organization Name</label>
          <input
            type="text"
            disabled={!canWrite}
            value={settings.organizationName}
            onChange={(e) => setSettings({ ...settings, organizationName: e.target.value })}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1.5">Official Signature</label>
          <input
            type="text"
            disabled={!canWrite}
            value={settings.officialSignature}
            onChange={(e) => setSettings({ ...settings, officialSignature: e.target.value })}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium mb-1.5">Default Currency</label>
          <select
            disabled={!canWrite}
            value={settings.defaultCurrency}
            onChange={(e) => setSettings({ ...settings, defaultCurrency: e.target.value as AgencySettings['defaultCurrency'] })}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm bg-white"
          >
            <option value="XOF">XOF (CFA Franc)</option>
            <option value="EUR">EUR (Euro)</option>
            <option value="USD">USD (US Dollar)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1.5">Timezone</label>
          <input
            type="text"
            disabled={!canWrite}
            value={settings.defaultTimezone}
            onChange={(e) => setSettings({ ...settings, defaultTimezone: e.target.value })}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#17251B]/20 text-sm"
          />
        </div>
      </div>

      <div className="space-y-3 pt-2">
        <label className="flex items-center gap-2.5 text-sm text-[#17251B]">
          <input
            type="checkbox"
            disabled={!canWrite}
            checked={settings.allowPublicContactForm}
            onChange={(e) => setSettings({ ...settings, allowPublicContactForm: e.target.checked })}
          />
          Accept submissions from public Contact Us form
        </label>
        <label className="flex items-center gap-2.5 text-sm text-[#17251B]">
          <input
            type="checkbox"
            disabled={!canWrite}
            checked={settings.showUnconfirmedContactPlaceholders}
            onChange={(e) => setSettings({ ...settings, showUnconfirmedContactPlaceholders: e.target.checked })}
          />
          Show wireframe confirmation notices for unverified public contact fields
        </label>
      </div>

      {canWrite && (
        <button
          type="submit"
          disabled={saving}
          className="min-h-[42px] px-6 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium hover:bg-[#1e5c32] disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      )}
      </form>
    </div>
  );
}
