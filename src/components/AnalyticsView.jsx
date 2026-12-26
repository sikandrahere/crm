import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts';
import { Plus, ArrowRight } from 'lucide-react';
import {
  ASSIGN_OPTIONS,
  LEAD_SOURCES,
  SALES_EXECS,
  SOURCE_COLORS,
  STATUSES,
  STATUS_META,
  VARIANTS,
  formatINRCompact,
  getCallsDone,
  getFollowUpBucket,
  getPersonDailyTarget,
} from '../data/leads.js';

function CleanTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div
      style={{
        background: '#0f172a',
        color: '#ffffff',
        padding: '8px 12px',
        borderRadius: 9,
        fontSize: 12,
      }}
    >
      {label && <div style={{ fontWeight: 700, marginBottom: 2 }}>{label}</div>}
      {payload.map((entry, idx) => (
        <div key={idx}>
          {entry.name}: <strong>{entry.value}</strong>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsView({
  leads,
  scopedLeads,
  selectedPerson,
  onSelectPerson,
  onSelectLead,
  onNavigate,
  onAssignLead,
  onOpenAdd,
}) {
  const [summaryTab, setSummaryTab] = useState('source');

  const stats = useMemo(() => {
    const total = scopedLeads.length;
    const wonLeads = scopedLeads.filter((l) => l.status === 'Won');
    const unassigned = leads.filter(
      (l) => !l.owner || l.owner === 'Unassigned'
    ).length;
    const pipeline = scopedLeads
      .filter((l) => l.status !== 'Lost')
      .reduce((s, l) => s + (Number(l.dealValue) || 0), 0);
    const overdue = scopedLeads.filter(
      (l) => getFollowUpBucket(l) === 'overdue'
    ).length;
    const today = scopedLeads.filter(
      (l) => getFollowUpBucket(l) === 'today'
    ).length;

    return {
      total,
      unassigned,
      wonCount: wonLeads.length,
      pipeline,
      overdue,
      today,
      dueNow: overdue + today,
    };
  }, [scopedLeads, leads]);

  const dailyTargets = useMemo(() => {
    return SALES_EXECS.map((name) => ({
      name,
      ...getPersonDailyTarget(leads, name),
    }));
  }, [leads]);

  const recentLeads = useMemo(() => {
    if (selectedPerson !== 'All') {
      return scopedLeads.slice(0, 5);
    }
    const unassigned = leads.filter((l) => !l.owner || l.owner === 'Unassigned');
    const assigned = leads.filter((l) => l.owner && l.owner !== 'Unassigned');
    return [...unassigned, ...assigned].slice(0, 5);
  }, [leads, scopedLeads, selectedPerson]);

  const sourceData = useMemo(
    () =>
      LEAD_SOURCES.map((src) => ({
        name: src.replace('Channel Partner', 'Partner').replace('Cold Outreach', 'Cold'),
        Leads: scopedLeads.filter((l) => l.leadSource === src).length,
        Won: scopedLeads.filter((l) => l.leadSource === src && l.status === 'Won').length,
      }))
        .filter((d) => d.Leads > 0)
        .sort((a, b) => b.Leads - a.Leads),
    [scopedLeads]
  );

  const statusData = useMemo(
    () =>
      STATUSES.map((status) => ({
        status,
        Leads: scopedLeads.filter((l) => l.status === status).length,
        color: STATUS_META[status]?.color || '#64748b',
      })),
    [scopedLeads]
  );

  const variantData = useMemo(() => {
    const maxCount = Math.max(
      1,
      ...VARIANTS.map((v) => scopedLeads.filter((l) => l.variant === v.name).length)
    );
    return VARIANTS.map((v) => {
      const count = scopedLeads.filter((l) => l.variant === v.name).length;
      return { name: v.name, count, pct: Math.round((count / maxCount) * 100) };
    }).filter((v) => v.count > 0);
  }, [scopedLeads]);

  const teamData = useMemo(
    () =>
      SALES_EXECS.map((name) => {
        const subset = leads.filter((l) => l.owner === name);
        return {
          name,
          total: subset.length,
          calls: subset.reduce((s, l) => s + getCallsDone(l), 0),
          won: subset.filter((l) => l.status === 'Won').length,
        };
      }),
    [leads]
  );

  return (
    <div>
      <div className="page-intro">
        <div>
          <h1>
            {selectedPerson === 'All' ? 'Overview' : `${selectedPerson}'s Dashboard`}
          </h1>
          <p>
            {selectedPerson === 'All'
              ? 'Click any name in the top bar to freeze the dashboard for that person.'
              : `Locked to ${selectedPerson}'s leads, daily target, follow-ups, visits & quotes.`}
          </p>
        </div>
        <button className="btn btn-primary" onClick={onOpenAdd}>
          <Plus size={16} /> Add Lead
        </button>
      </div>

      {/* SECTION 1: Numbers + Per-Day Follow-up Targets */}
      <div className="section-step-label">
        <span className="step-dot">1</span> Today's Numbers &amp; Daily Targets
      </div>
      <div className="kpi-grid">
        <div className="kpi-card clickable" onClick={() => onNavigate('leads')}>
          <div className="kpi-label">
            {selectedPerson === 'All' ? 'Total Leads' : `${selectedPerson}'s Leads`}
          </div>
          <div className="kpi-value tabular">{stats.total}</div>
          <div className="kpi-foot">{stats.wonCount} deals won</div>
        </div>

        <div className="kpi-card clickable" onClick={() => onNavigate('leads')}>
          <div className="kpi-label">Need Assigning</div>
          <div
            className="kpi-value tabular"
            style={{ color: stats.unassigned > 0 ? '#d97706' : '#059669' }}
          >
            {stats.unassigned}
          </div>
          <div className="kpi-foot">
            {stats.unassigned > 0 ? 'Assign from list below' : 'All assigned!'}
          </div>
        </div>

        <div className="kpi-card clickable" onClick={() => onNavigate('followups')}>
          <div className="kpi-label">Calls Due</div>
          <div
            className="kpi-value tabular"
            style={{ color: stats.overdue > 0 ? '#e11d48' : '#0f172a' }}
          >
            {stats.dueNow}
          </div>
          <div className="kpi-foot">
            {stats.overdue} late · {stats.today} today
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Total Value</div>
          <div className="kpi-value tabular">{formatINRCompact(stats.pipeline)}</div>
          <div className="kpi-foot success">Active EV deals</div>
        </div>
      </div>

      {/* Individual Daily Follow-up Target Strip */}
      <div className="targets-grid">
        {dailyTargets.map((t) => {
          const isSelected = selectedPerson === t.name;
          return (
            <button
              key={t.name}
              type="button"
              className={`target-card ${isSelected ? 'active' : ''}`}
              onClick={() => onSelectPerson(isSelected ? 'All' : t.name)}
              title={`Filter dashboard to ${t.name}`}
            >
              <div className="target-card-top">
                <span className="target-name">{t.name}</span>
                <span className="target-ratio tabular">
                  <strong>{t.doneToday}</strong> / {t.target}
                </span>
              </div>
              <div className="progress-track" style={{ height: 6 }}>
                <div
                  className="progress-fill"
                  style={{
                    width: `${t.pct}%`,
                    background:
                      t.pct >= 100
                        ? '#059669'
                        : t.remaining > 0
                        ? '#f59e0b'
                        : '#059669',
                  }}
                />
              </div>
              <div className="target-sub">
                {t.activeCount} active leads ·{' '}
                {t.remaining > 0 ? `${t.remaining} calls left today` : 'Target met!'}
              </div>
            </button>
          );
        })}
      </div>

      {/* SECTION 2: New Leads — Assign in 1 click */}
      <div className="section-step-label" style={{ marginTop: 20 }}>
        <span className="step-dot">2</span>{' '}
        {selectedPerson === 'All'
          ? 'Assign New Leads'
          : `${selectedPerson}'s Recent Leads`}
      </div>
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Recent Leads</div>
            <div className="card-desc">
              Shows source, location type (Highway / City) and direct Assign dropdown.
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('leads')}>
            All Leads <ArrowRight size={14} />
          </button>
        </div>

        <div className="clean-list">
          {recentLeads.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
              No leads assigned to {selectedPerson} yet.
            </div>
          ) : (
            recentLeads.map((lead) => {
              const isUnassigned = !lead.owner || lead.owner === 'Unassigned';
              return (
                <div
                  key={lead.id}
                  className={`recent-lead-row ${isUnassigned ? 'is-unassigned' : ''}`}
                >
                  <div className="lead-row-main" onClick={() => onSelectLead(lead)}>
                    <div className="lead-row-title">
                      <strong>{lead.customerName}</strong>
                      <span className="source-pill">
                        <span
                          className="legend-dot"
                          style={{
                            background: SOURCE_COLORS[lead.leadSource] || '#64748b',
                            width: 7,
                            height: 7,
                            marginRight: 2,
                          }}
                        />
                        {lead.leadSource}
                      </span>
                      {lead.areaType && (
                        <span className="cond-pill">{lead.areaType}</span>
                      )}
                      {lead.ownershipType && (
                        <span className="cond-pill subtle">
                          {lead.ownershipType === 'Single Ownership' ? 'Single' : 'Co-own'}
                        </span>
                      )}
                    </div>
                    <div className="lead-row-sub">
                      <span className="tabular">{lead.contact}</span> · {lead.variant} ·{' '}
                      {lead.cityArea}
                    </div>
                  </div>

                  <div className="tabular" style={{ fontWeight: 700, fontSize: 13.5 }}>
                    {formatINRCompact(lead.dealValue)}
                  </div>

                  <select
                    className={`inline-assign ${isUnassigned ? 'unassigned' : ''}`}
                    value={lead.owner || 'Unassigned'}
                    onChange={(e) => onAssignLead(lead.id, e.target.value)}
                    aria-label={`Assign ${lead.customerName}`}
                  >
                    {ASSIGN_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt === 'Unassigned' ? 'Assign...' : opt}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* SECTION 3: ONE Clean Tabbed Summary Card */}
      <div className="section-step-label">
        <span className="step-dot">3</span> Reports &amp; Summary
      </div>
      <div className="card" style={{ marginBottom: 0 }}>
        <div className="card-header">
          <div className="pill-tabs">
            {[
              { id: 'source', label: 'By Source' },
              { id: 'stage', label: 'By Stage' },
              { id: 'charger', label: 'By Charger' },
              { id: 'team', label: 'By Team' },
            ].map((tab) => (
              <button
                key={tab.id}
                className={`pill-tab ${summaryTab === tab.id ? 'active' : ''}`}
                style={{ padding: '6px 14px', fontSize: 12.5 }}
                onClick={() => setSummaryTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span style={{ fontSize: 12, color: '#64748b' }}>
            {summaryTab === 'source' && 'Where leads are coming from'}
            {summaryTab === 'stage' && 'How many leads are at each stage'}
            {summaryTab === 'charger' && 'Most requested EV charger types'}
            {summaryTab === 'team' && 'Overall team performance'}
          </span>
        </div>

        <div className="card-body">
          {summaryTab === 'source' && (
            <div className="chart-box" style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sourceData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CleanTooltip />} />
                  <Bar dataKey="Leads" fill="#0f172a" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  <Bar dataKey="Won" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {summaryTab === 'stage' && (
            <div className="chart-box" style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={statusData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="status"
                    width={92}
                    tick={{ fontSize: 12.5, fill: '#334155', fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CleanTooltip />} />
                  <Bar dataKey="Leads" radius={[0, 6, 6, 0]} maxBarSize={22}>
                    {statusData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {summaryTab === 'charger' && (
            <div className="variant-list" style={{ maxWidth: 560 }}>
              {variantData.map((v) => (
                <div className="variant-bar-row" key={v.name}>
                  <div className="variant-bar-top">
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{v.name}</span>
                    <span className="tabular" style={{ color: '#64748b' }}>
                      {v.count} leads
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${v.pct}%`, background: '#059669' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {summaryTab === 'team' && (
            <table className="simple-table">
              <thead>
                <tr>
                  <th>Team Member</th>
                  <th>Assigned Leads</th>
                  <th>Calls Done</th>
                  <th>Deals Won</th>
                </tr>
              </thead>
              <tbody>
                {teamData.map((t) => (
                  <tr key={t.name}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', fontWeight: 600 }}>
                        <span className="avatar-circle">{t.name.charAt(0)}</span>
                        {t.name}
                      </div>
                    </td>
                    <td className="tabular">{t.total}</td>
                    <td className="tabular">{t.calls}</td>
                    <td className="tabular" style={{ fontWeight: 700, color: '#059669' }}>
                      {t.won}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
