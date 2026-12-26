import React, { useMemo, useState } from 'react';
import {
  Download,
  Phone,
  PhoneCall,
  Columns3,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  ASSIGN_OPTIONS,
  LEAD_SOURCES,
  SALES_EXECS,
  SOURCE_COLORS,
  STATUSES,
  STATUS_META,
  exportLeadsToCSV,
  formatDateShort,
  formatINRCompact,
  getCallsDone,
  getDayDiffFromToday,
  getFollowUpBucket,
  getLatestRemark,
} from '../data/leads.js';

export default function LeadsTableView({
  leads,
  selectedPerson,
  searchQuery,
  onSelectLead,
  onAssignLead,
  onToast,
}) {
  const [execFilter, setExecFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showCallCols, setShowCallCols] = useState(false);

  const hasFilters =
    execFilter !== 'All' || sourceFilter !== 'All' || statusFilter !== 'All';

  const resetFilters = () => {
    setExecFilter('All');
    setSourceFilter('All');
    setStatusFilter('All');
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((l) => {
      if (execFilter !== 'All' && (l.owner || 'Unassigned') !== execFilter) {
        return false;
      }
      if (sourceFilter !== 'All' && l.leadSource !== sourceFilter) return false;
      if (statusFilter !== 'All' && l.status !== statusFilter) return false;
      if (!q) return true;
      return [
        l.id,
        l.customerName,
        l.contact,
        l.owner,
        l.variant,
        l.leadSource,
        l.state,
        l.cityArea,
        l.status,
        getLatestRemark(l),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [leads, searchQuery, execFilter, sourceFilter, statusFilter]);

  const totalValue = useMemo(
    () =>
      filtered
        .filter((l) => l.status !== 'Lost')
        .reduce((s, l) => s + (Number(l.dealValue) || 0), 0),
    [filtered]
  );

  const handleExport = () => {
    exportLeadsToCSV(filtered);
    onToast(`Exported ${filtered.length} leads`);
  };

  return (
    <div>
      <div className="page-intro">
        <div>
          <h1>{selectedPerson === 'All' ? 'Leads' : `${selectedPerson}'s Leads`}</h1>
          <p>Click any row to view/edit location condition &amp; call notes.</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={handleExport}>
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Simple Filter Row */}
      <div className="toolbar">
        <div className="filter-group">
          {selectedPerson === 'All' && (
            <select
              className="filter-select"
              value={execFilter}
              onChange={(e) => setExecFilter(e.target.value)}
              aria-label="Filter by assigned person"
            >
              <option value="All">All Owners</option>
              <option value="Unassigned">Unassigned Only</option>
              {SALES_EXECS.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          )}

          <select
            className="filter-select"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            aria-label="Filter by lead source"
          >
            <option value="All">All Sources</option>
            {LEAD_SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button className="btn btn-ghost btn-sm" onClick={resetFilters}>
              <RotateCcw size={13} /> Clear
            </button>
          )}
        </div>

        <button
          className={`toggle-chip ${showCallCols ? 'active' : ''}`}
          onClick={() => setShowCallCols((v) => !v)}
        >
          <Columns3 size={14} />
          {showCallCols ? 'Compact View' : 'Full Sheet (1st–4th Calls)'}
        </button>
      </div>

      {/* Mobile Touch-Friendly Card List (shown on <= 780px when not in Full Sheet mode) */}
      {!showCallCols && (
        <div className="mobile-lead-cards">
          {filtered.length === 0 ? (
            <div className="empty-state">
              <Search size={24} />
              <h4>No leads found</h4>
              <p>Try clearing filters or adding a new lead.</p>
            </div>
          ) : (
            filtered.map((lead) => {
              const statusMeta = STATUS_META[lead.status] || STATUS_META.New;
              const isUnassigned = !lead.owner || lead.owner === 'Unassigned';
              return (
                <div key={lead.id} className="m-lead-card">
                  <div className="m-lead-top" onClick={() => onSelectLead(lead)}>
                    <div style={{ minWidth: 0 }}>
                      <div className="m-lead-name">{lead.customerName}</div>
                      <div className="m-lead-meta">
                        <span>{lead.cityArea}</span> · <span>{lead.variant}</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div className="tabular" style={{ fontWeight: 800, fontSize: 14 }}>
                        {formatINRCompact(lead.dealValue)}
                      </div>
                      <span
                        className="badge"
                        style={{
                          background: statusMeta.bg,
                          color: statusMeta.color,
                          borderColor: statusMeta.border,
                          fontSize: 10.5,
                          marginTop: 3,
                        }}
                      >
                        {lead.status}
                      </span>
                    </div>
                  </div>

                  <div className="m-lead-tags">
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
                    <span className="cond-pill">{lead.areaType || 'City Area'}</span>
                    <span className="cond-pill subtle">
                      {lead.ownershipType === 'Co-ownership' ? 'Co-own' : 'Single'}
                    </span>
                  </div>

                  <div className="m-lead-bottom">
                    <a
                      href={`tel:${lead.contact}`}
                      className="btn btn-secondary btn-sm tabular"
                      style={{ textDecoration: 'none' }}
                    >
                      <Phone size={13} /> {lead.contact}
                    </a>
                    <select
                      className={`inline-assign ${isUnassigned ? 'unassigned' : ''}`}
                      value={lead.owner || 'Unassigned'}
                      onChange={(e) => onAssignLead(lead.id, e.target.value)}
                      aria-label={`Assign ${lead.customerName}`}
                    >
                      {ASSIGN_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Clean Leads Table (always visible on desktop; visible on mobile when Full Sheet is toggled) */}
      <div className={`sheet-wrapper ${!showCallCols ? 'desktop-only-table' : ''}`}>
        <div className="sheet-scroll">
          {filtered.length === 0 ? (
            <div className="empty-state" style={{ border: 'none', borderRadius: 0 }}>
              <Search size={26} />
              <h4>No leads found</h4>
              <p>Try clearing filters or adding a new lead.</p>
            </div>
          ) : (
            <table className={`sheet-table ${showCallCols ? 'expanded' : ''}`}>
              <thead>
                <tr>
                  <th className="grp-info sticky-col-1">Customer</th>
                  <th className="grp-info">Date</th>
                  <th className="grp-info">Assigned To</th>
                  <th className="grp-info">Source</th>
                  <th className="grp-info">Variant</th>
                  <th className="grp-info">Location Condition</th>
                  {showCallCols && (
                    <>
                      <th className="grp-info">State</th>
                      <th className="grp-info">City / Area</th>
                    </>
                  )}
                  <th className="grp-auto">Last Note (auto)</th>
                  <th className="grp-auto">Calls</th>
                  {showCallCols && (
                    <>
                      <th className="grp-call">1st call date</th>
                      <th className="grp-call">1st call remark</th>
                      <th className="grp-call">2nd call date</th>
                      <th className="grp-call">2nd call remark</th>
                      <th className="grp-call">3rd call date</th>
                      <th className="grp-call">3rd call remark</th>
                      <th className="grp-call">4th call date</th>
                      <th className="grp-call">4th call remark</th>
                    </>
                  )}
                  <th className="grp-close">Next Call</th>
                  <th className="grp-close">Status</th>
                  <th className="grp-close" style={{ textAlign: 'right' }}>
                    Value
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((lead) => {
                  const calls = getCallsDone(lead);
                  const latestRemark = getLatestRemark(lead);
                  const statusMeta = STATUS_META[lead.status] || STATUS_META.New;
                  const bucket = getFollowUpBucket(lead);
                  const dayDiff = getDayDiffFromToday(lead.nextFollowUpDate);
                  const isUnassigned = !lead.owner || lead.owner === 'Unassigned';

                  return (
                    <tr key={lead.id} onClick={() => onSelectLead(lead)}>
                      <td className="sticky-col-1">
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                          {lead.customerName}
                        </div>
                        <div className="tabular" style={{ fontSize: 12, color: '#64748b' }}>
                          {lead.contact} · {lead.cityArea}
                        </div>
                      </td>

                      <td className="tabular" style={{ whiteSpace: 'nowrap', color: '#475569' }}>
                        {formatDateShort(lead.date)}
                      </td>

                      <td onClick={(e) => e.stopPropagation()}>
                        <select
                          className={`inline-assign ${isUnassigned ? 'unassigned' : ''}`}
                          value={lead.owner || 'Unassigned'}
                          onChange={(e) => onAssignLead(lead.id, e.target.value)}
                          aria-label={`Assign ${lead.customerName}`}
                        >
                          {ASSIGN_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td>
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
                      </td>

                      <td style={{ whiteSpace: 'nowrap' }}>{lead.variant}</td>

                      <td>
                        <div className="condition-tags">
                          <span className="cond-pill">{lead.areaType || 'City Area'}</span>
                          <span className="cond-pill subtle">
                            {lead.ownershipType === 'Co-ownership' ? 'Co-own' : 'Single'}
                          </span>
                        </div>
                      </td>

                      {showCallCols && (
                        <>
                          <td style={{ whiteSpace: 'nowrap' }}>{lead.state}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>{lead.cityArea}</td>
                        </>
                      )}

                      <td>
                        <div className="cell-clamp" title={latestRemark}>
                          {latestRemark}
                        </div>
                      </td>

                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <span
                          className={`calls-badge ${
                            calls === 0 ? 'zero' : calls === 4 ? 'full' : ''
                          }`}
                        >
                          <PhoneCall size={11} /> {calls}/4
                        </span>
                      </td>

                      {showCallCols && (
                        <>
                          <td className="cell-call tabular" style={{ whiteSpace: 'nowrap' }}>
                            {formatDateShort(lead.call1Date)}
                          </td>
                          <td className="cell-call">
                            <div className="cell-clamp" title={lead.call1Remark}>
                              {lead.call1Remark || '—'}
                            </div>
                          </td>
                          <td className="cell-call tabular" style={{ whiteSpace: 'nowrap' }}>
                            {formatDateShort(lead.call2Date)}
                          </td>
                          <td className="cell-call">
                            <div className="cell-clamp" title={lead.call2Remark}>
                              {lead.call2Remark || '—'}
                            </div>
                          </td>
                          <td className="cell-call tabular" style={{ whiteSpace: 'nowrap' }}>
                            {formatDateShort(lead.call3Date)}
                          </td>
                          <td className="cell-call">
                            <div className="cell-clamp" title={lead.call3Remark}>
                              {lead.call3Remark || '—'}
                            </div>
                          </td>
                          <td className="cell-call tabular" style={{ whiteSpace: 'nowrap' }}>
                            {formatDateShort(lead.call4Date)}
                          </td>
                          <td className="cell-call">
                            <div className="cell-clamp" title={lead.call4Remark}>
                              {lead.call4Remark || '—'}
                            </div>
                          </td>
                        </>
                      )}

                      <td className="tabular" style={{ whiteSpace: 'nowrap' }}>
                        <div>{formatDateShort(lead.nextFollowUpDate)}</div>
                        {bucket === 'overdue' && (
                          <span className="due-tag overdue">
                            {Math.abs(dayDiff)}d late
                          </span>
                        )}
                        {bucket === 'today' && (
                          <span className="due-tag today">Today</span>
                        )}
                      </td>

                      <td>
                        <span
                          className="badge"
                          style={{
                            background: statusMeta.bg,
                            color: statusMeta.color,
                            borderColor: statusMeta.border,
                          }}
                        >
                          {lead.status}
                        </span>
                      </td>

                      <td
                        className="tabular"
                        style={{
                          textAlign: 'right',
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {formatINRCompact(lead.dealValue)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <div className="sheet-footer">
          <span>
            <strong>{filtered.length}</strong> of {leads.length} leads
          </span>
          <span className="tabular">
            Active pipeline: <strong style={{ color: '#059669' }}>{formatINRCompact(totalValue)}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
