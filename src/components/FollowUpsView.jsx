import React, { useMemo, useState } from 'react';
import { Phone, CheckCircle2, Send, X } from 'lucide-react';
import {
  ASSIGN_OPTIONS,
  formatDateShort,
  getCallsDoneToday,
  getDayDiffFromToday,
  getFollowUpBucket,
  getLatestRemark,
  getNextCallSlot,
  getPersonDailyTarget,
  getTodayStr,
  relativeDate,
} from '../data/leads.js';

export default function FollowUpsView({
  leads,
  selectedPerson,
  searchQuery,
  onSelectLead,
  onLogCall,
  onSnoozeLead,
  onAssignLead,
}) {
  const [bucketFilter, setBucketFilter] = useState('arranged');
  const [activeLogId, setActiveLogId] = useState(null);
  const [logRemark, setLogRemark] = useState('');
  const [logNextDate, setLogNextDate] = useState(relativeDate(2));

  const targetInfo = useMemo(
    () => getPersonDailyTarget(leads, selectedPerson),
    [leads, selectedPerson]
  );

  const personLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((l) => {
      if (selectedPerson !== 'All' && l.owner !== selectedPerson) return false;
      if (!q) return true;
      return [l.customerName, l.contact, l.owner, l.cityArea, getLatestRemark(l)]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [leads, selectedPerson, searchQuery]);

  const groups = useMemo(() => {
    const overdue = [];
    const today = [];
    const upcoming = [];
    const doneToday = [];

    personLeads.forEach((l) => {
      if (getCallsDoneToday(l) > 0) {
        doneToday.push(l);
      }
      if (l.status === 'Won' || l.status === 'Lost') return;
      const b = getFollowUpBucket(l);
      if (b === 'overdue') overdue.push(l);
      else if (b === 'today') today.push(l);
      else upcoming.push(l);
    });

    const sortByDate = (a, b) =>
      String(a.nextFollowUpDate || '9999-12-31').localeCompare(
        String(b.nextFollowUpDate || '9999-12-31')
      );

    return {
      overdue: overdue.sort(sortByDate),
      today: today.sort(sortByDate),
      upcoming: upcoming.sort(sortByDate),
      doneToday,
    };
  }, [personLeads]);

  const openQuickLog = (lead) => {
    setActiveLogId(lead.id);
    setLogRemark('');
    setLogNextDate(relativeDate(2));
  };

  const submitQuickLog = (lead) => {
    if (!logRemark.trim()) return;
    const slot = getNextCallSlot(lead);
    onLogCall(lead.id, {
      slot,
      date: getTodayStr(),
      remark: logRemark.trim(),
      nextFollowUpDate: logNextDate,
      status: lead.status === 'New' ? 'Contacted' : lead.status,
    });
    setActiveLogId(null);
    setLogRemark('');
  };

  const renderRows = (list) =>
    list.map((lead) => {
      const bucket = getFollowUpBucket(lead);
      const dayDiff = getDayDiffFromToday(lead.nextFollowUpDate);
      const isLogging = activeLogId === lead.id;
      const isUnassigned = !lead.owner || lead.owner === 'Unassigned';

      return (
        <div key={lead.id} className="fu-simple-row">
          <div className="fu-simple-main">
            <div className="fu-simple-left">
              <div className="fu-simple-top">
                <strong className="fu-name" onClick={() => onSelectLead(lead)}>
                  {lead.customerName}
                </strong>
                {bucket === 'overdue' && (
                  <span className="due-tag overdue" style={{ marginTop: 0 }}>
                    {Math.abs(dayDiff)}d late
                  </span>
                )}
                {bucket === 'today' && (
                  <span className="due-tag today" style={{ marginTop: 0 }}>
                    Today
                  </span>
                )}
                {(bucket === 'upcoming' || bucket === 'later') && (
                  <span className="due-tag upcoming" style={{ marginTop: 0 }}>
                    {formatDateShort(lead.nextFollowUpDate)}
                  </span>
                )}
                {getCallsDoneToday(lead) > 0 && (
                  <span className="cond-pill" style={{ background: '#ecfdf5', color: '#047857' }}>
                    Called today
                  </span>
                )}
              </div>

              <div className="fu-simple-sub">
                <a
                  href={`tel:${lead.contact}`}
                  className="drawer-phone-link tabular"
                  style={{ fontWeight: 600 }}
                >
                  <Phone size={12} /> {lead.contact}
                </a>
                <span>·</span>
                <span className="fu-simple-note">{getLatestRemark(lead)}</span>
              </div>
            </div>

            <div className="fu-simple-actions">
              <select
                className={`inline-assign ${isUnassigned ? 'unassigned' : ''}`}
                style={{ height: 32 }}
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

              {lead.status !== 'Won' && lead.status !== 'Lost' && (
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => onSnoozeLead(lead.id, 2)}
                >
                  +2d
                </button>
              )}

              <button
                className="btn btn-primary btn-sm"
                onClick={() =>
                  isLogging ? setActiveLogId(null) : openQuickLog(lead)
                }
              >
                {isLogging ? 'Close' : 'Log Call'}
              </button>
            </div>
          </div>

          {isLogging && (
            <div className="fu-inline-log">
              <input
                type="text"
                placeholder="Write what happened on this call..."
                value={logRemark}
                onChange={(e) => setLogRemark(e.target.value)}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && logRemark.trim()) submitQuickLog(lead);
                }}
              />
              <div className="fu-inline-log-right">
                <span style={{ fontSize: 12, color: '#64748b' }}>Next:</span>
                <input
                  type="date"
                  value={logNextDate}
                  onChange={(e) => setLogNextDate(e.target.value)}
                  className="mini-date-input"
                />
                <button
                  className="btn btn-primary btn-sm"
                  disabled={!logRemark.trim()}
                  onClick={() => submitQuickLog(lead)}
                >
                  <Send size={13} /> Save
                </button>
                <button
                  className="btn btn-ghost btn-icon"
                  style={{ width: 30, height: 30 }}
                  onClick={() => setActiveLogId(null)}
                  aria-label="Cancel"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      );
    });

  const sections = [
    { key: 'overdue', title: 'Late (Overdue)', list: groups.overdue, color: '#e11d48' },
    { key: 'today', title: 'Due Today', list: groups.today, color: '#d97706' },
    { key: 'upcoming', title: 'Upcoming', list: groups.upcoming, color: '#2563eb' },
    { key: 'doneToday', title: 'Called Today', list: groups.doneToday, color: '#059669' },
  ].filter((sec) => {
    if (bucketFilter === 'arranged') return sec.list.length > 0;
    return sec.key === bucketFilter;
  });

  return (
    <div>
      <div className="page-intro">
        <div>
          <h1>
            {selectedPerson === 'All'
              ? 'Follow-ups'
              : `${selectedPerson}'s Follow-ups`}
          </h1>
          <p>All client follow-ups arranged cleanly by priority.</p>
        </div>

        <div className="fu-target-pill">
          <span className="tabular" style={{ fontSize: 12.5, fontWeight: 700 }}>
            Daily Target: {targetInfo.doneToday}/{targetInfo.target} calls
          </span>
          <div className="progress-track" style={{ width: 90, height: 6 }}>
            <div
              className="progress-fill"
              style={{ width: `${targetInfo.pct}%`, background: '#059669' }}
            />
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="toolbar">
        <div className="pill-tabs">
          <button
            className={`pill-tab ${bucketFilter === 'arranged' ? 'active' : ''}`}
            onClick={() => setBucketFilter('arranged')}
          >
            All Arranged
          </button>
          <button
            className={`pill-tab ${bucketFilter === 'overdue' ? 'active' : ''}`}
            onClick={() => setBucketFilter('overdue')}
          >
            Late <span className="tab-count alert">{groups.overdue.length}</span>
          </button>
          <button
            className={`pill-tab ${bucketFilter === 'today' ? 'active' : ''}`}
            onClick={() => setBucketFilter('today')}
          >
            Today <span className="tab-count warn">{groups.today.length}</span>
          </button>
          <button
            className={`pill-tab ${bucketFilter === 'upcoming' ? 'active' : ''}`}
            onClick={() => setBucketFilter('upcoming')}
          >
            Upcoming <span className="tab-count">{groups.upcoming.length}</span>
          </button>
          <button
            className={`pill-tab ${bucketFilter === 'doneToday' ? 'active' : ''}`}
            onClick={() => setBucketFilter('doneToday')}
          >
            Called Today <span className="tab-count">{groups.doneToday.length}</span>
          </button>
        </div>
      </div>

      {sections.length === 0 || sections.every((s) => s.list.length === 0) ? (
        <div className="empty-state">
          <CheckCircle2 size={28} color="#059669" />
          <h4>All caught up!</h4>
          <p>No follow-ups in this view right now.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {sections.map((sec) => (
            <div key={sec.key} className="card" style={{ marginBottom: 0 }}>
              <div className="fu-group-head">
                <span style={{ color: sec.color, fontWeight: 700 }}>{sec.title}</span>
                <span className="tab-count">{sec.list.length}</span>
              </div>
              <div className="clean-list">
                {sec.list.length === 0 ? (
                  <div style={{ padding: 18, color: '#64748b', fontSize: 13 }}>
                    No follow-ups here.
                  </div>
                ) : (
                  renderRows(sec.list)
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
