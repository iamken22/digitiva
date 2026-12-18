import React, { useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { apiRequest, downloadCsv } from '../../lib/api';
import { getDict } from '../../i18n/translations';
import type {
  AgencySettings,
  AuditLogItem,
  ClientItem,
  FinancialRecord,
  Locale,
  ModuleId,
  ProjectItem,
} from '../../types/digitiva';

interface OverviewData {
  counts: {
    publishedProjects: number;
    totalProjects: number;
    activeServices: number;
    activeClients: number;
    openTasks: number;
    unreadMessages: number;
    teamMembers: number;
    paidRevenue: number;
    pendingRevenue: number;
  };
  settings: AgencySettings;
  recentMessages: Array<{
    id: number;
    fullName: string;
    email: string;
    subject: string;
    status: string;
    createdAt: string;
  }>;
  upcomingTasks: Array<{
    id: number;
    title: string;
    priority: string;
    status: string;
    dueDate: string;
    projectTitle: string | null;
    assigneeName: string | null;
  }>;
  recentActivity: AuditLogItem[];
}

interface AnalyticsData {
  projectsByService: Array<{ label: string; count: number; budget: number }>;
  tasksByStatus: Array<{ status: string; count: number }>;
  messagesByStatus: Array<{ status: string; count: number }>;
  financeSummary: Array<{ recordType: string; status: string; total: number; count: number }>;
  teamAllocation: Array<{ fullName: string; specialty: string; allocationPercent: number; availability: string }>;
}

export function OverviewView({
  locale = 'fr',
  onNavigate,
}: {
  locale?: Locale;
  onNavigate: (mod: ModuleId) => void;
}) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const t = getDict(locale);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<OverviewData>('/api/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load overview');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-white border border-[#17251B]/10 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-xl bg-white border border-red-200 text-red-900 text-sm">
        {error || 'Unable to load dashboard.'}
      </div>
    );
  }

  const currency = data.settings.defaultCurrency;
  const formatMoney = (val: number) => `${new Intl.NumberFormat('en-US').format(val)} ${currency}`;

  const kpis = [
    {
      label: t.admin.overview.publishedProjects,
      value: `${data.counts.publishedProjects} / ${data.counts.totalProjects}`,
      sub: `${data.counts.activeServices} ${t.admin.overview.activeServicePoles}`,
      target: 'projects' as ModuleId,
    },
    {
      label: t.admin.overview.newRequests,
      value: String(data.counts.unreadMessages),
      sub: t.admin.overview.inboundInquiries,
      target: 'messages' as ModuleId,
    },
    {
      label: t.admin.overview.openTasks,
      value: String(data.counts.openTasks),
      sub: `${data.counts.teamMembers} ${t.admin.overview.teamMembersActive}`,
      target: 'tasks' as ModuleId,
    },
    {
      label: t.admin.overview.collectedRevenue,
      value: formatMoney(data.counts.paidRevenue),
      sub: `${formatMoney(data.counts.pendingRevenue)} ${t.admin.overview.pendingSuffix}`,
      target: 'finance' as ModuleId,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.target)}
            className="text-left bg-white border border-[#17251B]/12 rounded-xl p-5 hover:border-[#26733F]/50 transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-[#17251B]/65">{kpi.label}</p>
            <p className="mt-2 text-2xl font-bold text-[#17251B] tabular-nums font-['Space_Grotesk']">
              {kpi.value}
            </p>
            <p className="mt-1.5 text-xs text-[#26733F] tabular-nums">{kpi.sub}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#17251B]/10 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#17251B]">{t.admin.overview.recentRequests}</h2>
            <button
              type="button"
              onClick={() => onNavigate('messages')}
              className="text-xs font-medium text-[#26733F] hover:underline cursor-pointer"
            >
              {t.admin.overview.openInbox}
            </button>
          </div>
          {data.recentMessages.length === 0 ? (
            <p className="p-6 text-sm text-[#17251B]/60">{t.admin.overview.noRequests}</p>
          ) : (
            <div className="divide-y divide-[#17251B]/8">
              {data.recentMessages.map((msg) => (
                <div key={msg.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#17251B] truncate">{msg.subject}</p>
                    <p className="text-xs text-[#17251B]/60 truncate">
                      {msg.fullName} · {msg.email}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#26733F] shrink-0 capitalize">
                    {msg.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#17251B]/10 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#17251B]">{t.admin.overview.activeTasks}</h2>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="text-xs font-medium text-[#26733F] hover:underline cursor-pointer"
            >
              {t.admin.overview.manageTasks}
            </button>
          </div>
          {data.upcomingTasks.length === 0 ? (
            <p className="p-6 text-sm text-[#17251B]/60">{t.admin.overview.allTasksComplete}</p>
          ) : (
            <div className="divide-y divide-[#17251B]/8">
              {data.upcomingTasks.map((task) => (
                <div key={task.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#17251B] truncate">{task.title}</p>
                    <p className="text-xs text-[#17251B]/60 truncate">
                      {task.projectTitle || 'General'} · {task.assigneeName || 'Unassigned'}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#17251B]/70 tabular-nums shrink-0">
                    {task.dueDate || '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#17251B]/10 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#17251B]">{t.admin.overview.recentActivity}</h2>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17251B]/70 hover:text-[#26733F] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t.common.refresh}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F3F7F1] text-xs text-[#17251B]/70">
              <tr>
                <th className="px-6 py-3 font-medium">{t.admin.overview.actor}</th>
                <th className="px-6 py-3 font-medium">{t.admin.overview.module}</th>
                <th className="px-6 py-3 font-medium">{t.admin.overview.action}</th>
                <th className="px-6 py-3 font-medium">{t.admin.overview.summary}</th>
                <th className="px-6 py-3 font-medium text-right">{t.admin.overview.timestamp}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#17251B]/8">
              {data.recentActivity.map((item) => (
                <tr key={item.id} className="hover:bg-[#F3F7F1]/50">
                  <td className="px-6 py-3 text-xs text-[#17251B]">{item.userEmail}</td>
                  <td className="px-6 py-3 text-xs text-[#26733F] capitalize">{item.module}</td>
                  <td className="px-6 py-3 text-xs font-mono text-[#17251B]/75">{item.action}</td>
                  <td className="px-6 py-3 text-xs text-[#17251B]/80">{item.summary}</td>
                  <td className="px-6 py-3 text-xs font-mono text-[#17251B]/60 text-right tabular-nums">
                    {item.createdAt.slice(0, 16)}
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

export function AnalyticsView() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<AnalyticsData>('/api/admin/analytics')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="h-64 bg-white border border-[#17251B]/10 rounded-xl animate-pulse" />;
  }

  const maxProjects = Math.max(1, ...data.projectsByService.map((s) => s.count));
  const totalTasks = Math.max(1, data.tasksByStatus.reduce((sum, t) => sum + t.count, 0));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#17251B]/12 rounded-xl p-6">
          <h2 className="text-base font-bold text-[#17251B]">Portfolio & Budget by Service Pole</h2>
          <p className="text-xs text-[#17251B]/65 mt-1">
            Distribution of active and published engagements across DIGITIVA’s service lines
          </p>
          <div className="mt-6 space-y-4">
            {data.projectsByService.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#17251B]">{row.label}</span>
                  <span className="font-mono tabular-nums text-[#17251B]/75">
                    {row.count} projects · {new Intl.NumberFormat('en-US').format(row.budget)} XOF
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#F3F7F1] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#26733F] transition-all"
                    style={{ width: `${Math.max(4, (row.count / maxProjects) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#17251B]/12 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#17251B]">Task Completion Pipeline</h2>
            <div className="mt-4 space-y-3">
              {['todo', 'in_progress', 'review', 'done'].map((status) => {
                const found = data.tasksByStatus.find((t) => t.status === status)?.count ?? 0;
                const pct = Math.round((found / totalTasks) * 100);
                return (
                  <div key={status} className="flex items-center justify-between text-sm">
                    <span className="capitalize text-[#17251B]/80">{status.replace('_', ' ')}</span>
                    <span className="font-mono text-xs tabular-nums text-[#17251B]">
                      {found} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[#17251B]/12 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#17251B]">Team Capacity Allocation</h2>
            <div className="mt-4 space-y-3">
              {data.teamAllocation.map((m) => (
                <div key={m.fullName} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#17251B]">{m.fullName}</span>
                    <span className="font-mono tabular-nums text-[#17251B]/70">{m.allocationPercent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F3F7F1] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${m.allocationPercent >= 85 ? 'bg-[#F9CF00]' : 'bg-[#26733F]'}`}
                      style={{ width: `${m.allocationPercent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReportsView() {
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [filterModule, setFilterModule] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ auditLogs: AuditLogItem[] }>('/api/admin/reports')
      .then((res) => setAuditLogs(res.auditLogs))
      .finally(() => setLoading(false));
  }, []);

  async function exportProjectsCsv() {
    const res = await apiRequest<{ projects: ProjectItem[] }>('/api/admin/projects');
    downloadCsv(
      'digitiva-projects-report.csv',
      ['ID', 'Title', 'Service', 'Client', 'Status', 'Published', 'Translation Status', 'Budget', 'Start Date', 'Due Date'],
      res.projects.map((p) => [
        p.id,
        p.title,
        p.serviceName,
        p.clientName || '',
        p.status,
        p.isPublished ? 'Yes' : 'No',
        p.translationStatus || '',
        p.budget,
        p.startDate,
        p.dueDate,
      ])
    );
  }

  async function exportFinanceCsv() {
    const res = await apiRequest<{ records: FinancialRecord[] }>('/api/admin/finance');
    downloadCsv(
      'digitiva-financial-ledger.csv',
      ['Reference', 'Type', 'Client', 'Project', 'Amount', 'Currency', 'Status', 'Issued', 'Due'],
      res.records.map((r) => [
        r.referenceNumber,
        r.recordType,
        r.clientName || '',
        r.projectTitle || '',
        r.amount,
        r.currency,
        r.status,
        r.issuedDate,
        r.dueDate,
      ])
    );
  }

  async function exportClientsCsv() {
    const res = await apiRequest<{ clients: ClientItem[] }>('/api/admin/clients');
    downloadCsv(
      'digitiva-clients-roster.csv',
      ['ID', 'Organization', 'Industry', 'Contact', 'Email', 'Phone', 'Status'],
      res.clients.map((c) => [c.id, c.name, c.industry, c.contactName, c.contactEmail, c.phone, c.status])
    );
  }

  const filteredLogs = filterModule === 'all' ? auditLogs : auditLogs.filter((l) => l.module === filterModule);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#17251B]/12 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#17251B]">Projects Portfolio Export</h3>
            <p className="mt-1 text-xs text-[#17251B]/65">Complete project pipeline, budgets, and translation status.</p>
          </div>
          <button
            type="button"
            onClick={exportProjectsCsv}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium hover:bg-[#1e5c32] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Projects CSV
          </button>
        </div>

        <div className="bg-white border border-[#17251B]/12 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#17251B]">Financial Ledger Export</h3>
            <p className="mt-1 text-xs text-[#17251B]/65">Invoices, expenses, payment statuses, and client billing.</p>
          </div>
          <button
            type="button"
            onClick={exportFinanceCsv}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium hover:bg-[#1e5c32] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Finance CSV
          </button>
        </div>

        <div className="bg-white border border-[#17251B]/12 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#17251B]">Client Directory Export</h3>
            <p className="mt-1 text-xs text-[#17251B]/65">Active organizations, prospects, and primary contacts.</p>
          </div>
          <button
            type="button"
            onClick={exportClientsCsv}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#26733F] text-white text-xs font-medium hover:bg-[#1e5c32] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Clients CSV
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#17251B]/12 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#17251B]/10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#17251B]">System Audit Log</h2>
            <p className="text-xs text-[#17251B]/65">Chronological record of back-office and public form events</p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={filterModule}
              onChange={(e) => setFilterModule(e.target.value)}
              aria-label="Filter audit logs by module"
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#17251B]/20 text-xs bg-white"
            >
              <option value="all">All modules</option>
              {['auth', 'content', 'services', 'projects', 'clients', 'tasks', 'team', 'messages', 'documents', 'finance', 'users', 'roles', 'settings'].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'digitiva-audit-log.csv',
                  ['ID', 'Actor', 'Module', 'Action', 'Summary', 'Timestamp'],
                  filteredLogs.map((l) => [l.id, l.userEmail, l.module, l.action, l.summary, l.createdAt])
                )
              }
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#17251B]/20 text-xs font-medium hover:bg-[#F3F7F1] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-sm text-[#17251B]/60">Loading audit history...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F3F7F1] text-xs text-[#17251B]/70">
                <tr>
                  <th className="px-6 py-3 font-medium">Actor</th>
                  <th className="px-6 py-3 font-medium">Module</th>
                  <th className="px-6 py-3 font-medium">Action</th>
                  <th className="px-6 py-3 font-medium">Summary</th>
                  <th className="px-6 py-3 font-medium text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#17251B]/8">
                {filteredLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-6 py-3 text-xs">{l.userEmail}</td>
                    <td className="px-6 py-3 text-xs text-[#26733F] capitalize">{l.module}</td>
                    <td className="px-6 py-3 text-xs font-mono">{l.action}</td>
                    <td className="px-6 py-3 text-xs text-[#17251B]/80">{l.summary}</td>
                    <td className="px-6 py-3 text-xs font-mono text-right tabular-nums text-[#17251B]/60">
                      {l.createdAt.slice(0, 19).replace('T', ' ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
