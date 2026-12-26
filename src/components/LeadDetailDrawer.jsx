import React, { useState } from 'react';
import { X, Pencil, Trash2, Phone, Send } from 'lucide-react';
import {
  AREA_TYPES,
  ASSIGN_OPTIONS,
  OWNERSHIP_TYPES,
  SITE_CONDITIONS,
  SOURCE_COLORS,
  STATUSES,
  formatDateShort,
  formatINRCompact,
  getCallsDone,
  getDayDiffFromToday,
  getFollowUpBucket,
  getNextCallSlot,
  getTodayStr,
  relativeDate,
} from '../data/leads.js';

export default function LeadDetailDrawer({
  lead,
  onClose,
  onEdit,
  onDelete,
  onLogCall,
  onAssignLead,
  onStatusChange,
  onUpdateLeadField,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [callRemark, setCallRemark] = useState('');
  const [nextDate, setNextDate] = useState(relativeDate(2));

  if (!lead) return null;

  const callsDone = getCallsDone(lead);
  const nextSlot = getNextCallSlot(lead);
  const bucket = getFollowUpBucket(lead);
  const dayDiff = getDayDiffFromToday(lead.nextFollowUpDate);
  const isUnassigned = !lead.owner || lead.owner === 'Unassigned';

  const loggedCalls = [1, 2, 3, 4]
    .map((num) => ({
      num,
      date: lead[`call${num}Date`],
      remark: lead[`call${num}Remark`],
    }))
    .filter((c) => c.date || c.remark);

  const handleSaveNote = (e) => {
    e.preventDefault();
    if (!callRemark.trim()) return;
    onLogCall(lead.id, {
      slot: nextSlot,
      date: getTodayStr(),
      remark: callRemark.trim(),
      nextFollowUpDate:
        lead.status === 'Won' || lead.status === 'Lost' ? '' : nextDate,
      status: lead.status === 'New' ? 'Contacted' : lead.status,
    });
    setCallRemark('');
  };

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <div className="drawer drawer-simple" onClick={(e) => e.stopPropagation()}>
        {/* 1. Clean Header */}
        <div className="drawer-header">
          <div style={{ minWidth: 0 }}>
            <h3 style={{ fontSize: 19, fontWeight: 800, color: '#0f172a', lineHeight: 1.25 }}>
              {lead.customerName}
            </h3>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                marginTop: 6,
                flexWrap: 'wrap',
                fontSize: 13,
              }}
            >
              <a
                href={`tel:${lead.contact}`}
                className="drawer-phone-link tabular"
              >
                <Phone size={13} /> {lead.contact}
              </a>
              <span style={{ color: '#64748b' }}>
                {lead.cityArea}, {lead.state}
              </span>
            </div>
            <div style={{ marginTop: 8 }}>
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
                From {lead.leadSource}
              </span>
            </div>
          </div>

          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body drawer-body-simple">
          {/* 2. Single Clean Summary Strip */}
          <div className="drawer-summary-strip">
            <div>
              <span className="strip-label">Value</span>
              <strong className="tabular strip-val" style={{ color: '#059669' }}>
                {formatINRCompact(lead.dealValue)}
              </strong>
            </div>
            <div>
              <span className="strip-label">Charger</span>
              <strong className="strip-val">{lead.variant}</strong>
            </div>
            <div>
              <span className="strip-label">Next Call</span>
              <strong
                className="tabular strip-val"
                style={{
                  color:
                    bucket === 'overdue'
                      ? '#e11d48'
                      : bucket === 'today'
                      ? '#d97706'
                      : '#0f172a',
                }}
              >
                {bucket === 'overdue'
                  ? `${Math.abs(dayDiff)}d late`
                  : bucket === 'today'
                  ? 'Today'
                  : formatDateShort(lead.nextFollowUpDate)}
              </strong>
            </div>
          </div>

          {/* 3. Direct Assign & Stage Dropdowns */}
          <div className="form-grid-2">
            <div className="field">
              <label>Assigned To</label>
              <select
                className={`inline-assign ${isUnassigned ? 'unassigned' : ''}`}
                style={{ height: 38, width: '100%' }}
                value={lead.owner || 'Unassigned'}
                onChange={(e) => onAssignLead(lead.id, e.target.value)}
              >
                {ASSIGN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'Unassigned' ? 'Unassigned' : opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Stage</label>
              <select
                className="inline-assign"
                style={{ height: 38, width: '100%' }}
                value={lead.status}
                onChange={(e) => onStatusChange(lead.id, e.target.value)}
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Location Condition (Ownership / Area / Site Status) */}
          <div className="drawer-location-box">
            <div className="drawer-section-head" style={{ marginBottom: 8 }}>
              <span>Location Condition</span>
            </div>
            <div className="form-grid-3">
              <div className="field">
                <label>Ownership</label>
                <select
                  className="inline-assign"
                  style={{ width: '100%', fontSize: 11.5 }}
                  value={lead.ownershipType || OWNERSHIP_TYPES[0]}
                  onChange={(e) =>
                    onUpdateLeadField(lead.id, 'ownershipType', e.target.value)
                  }
                >
                  {OWNERSHIP_TYPES.map((o) => (
                    <option key={o} value={o}>
                      {o === 'Single Ownership' ? 'Single' : 'Co-own'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Area</label>
                <select
                  className="inline-assign"
                  style={{ width: '100%', fontSize: 11.5 }}
                  value={lead.areaType || AREA_TYPES[0]}
                  onChange={(e) =>
                    onUpdateLeadField(lead.id, 'areaType', e.target.value)
                  }
                >
                  {AREA_TYPES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Condition</label>
                <select
                  className="inline-assign"
                  style={{ width: '100%', fontSize: 11.5 }}
                  value={lead.siteCondition || SITE_CONDITIONS[0]}
                  onChange={(e) =>
                    onUpdateLeadField(lead.id, 'siteCondition', e.target.value)
                  }
                >
                  {SITE_CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 4. Simple Add Call Note */}
          <form className="drawer-note-box" onSubmit={handleSaveNote}>
            <div className="drawer-section-head">
              <span>Add Call Note</span>
              <span className="calls-badge" style={{ fontSize: 11 }}>
                {callsDone}/4 calls
              </span>
            </div>
            <textarea
              rows={2}
              placeholder="Write what happened on this call..."
              value={callRemark}
              onChange={(e) => setCallRemark(e.target.value)}
            />
            <div className="drawer-note-footer">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>
                  Next:
                </span>
                <input
                  type="date"
                  value={nextDate}
                  onChange={(e) => setNextDate(e.target.value)}
                  className="mini-date-input"
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={!callRemark.trim()}
              >
                <Send size={13} /> Save Note
              </button>
            </div>
          </form>

          {/* 5. Clean Call History (only filled calls) */}
          <div>
            <div className="drawer-section-head" style={{ marginBottom: 10 }}>
              <span>Call History</span>
              {loggedCalls.length < 4 && (
                <span style={{ fontSize: 11.5, color: '#94a3b8', fontWeight: 500 }}>
                  {4 - loggedCalls.length} left
                </span>
              )}
            </div>

            {loggedCalls.length === 0 ? (
              <div className="drawer-empty-note">
                No calls logged yet. Add your first note above.
              </div>
            ) : (
              <div className="simple-history-list">
                {[...loggedCalls].reverse().map((c) => (
                  <div key={c.num} className="simple-history-item">
                    <div className="simple-history-top">
                      <strong>Call {c.num}</strong>
                      <span className="tabular">{formatDateShort(c.date)}</span>
                    </div>
                    <p>{c.remark || 'Call logged'}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 6. Minimal Footer */}
        <div className="drawer-footer">
          {confirmDelete ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, color: '#e11d48', fontWeight: 600 }}>
                Delete?
              </span>
              <button
                className="btn btn-danger-soft btn-sm"
                onClick={() => onDelete(lead.id)}
              >
                Yes
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setConfirmDelete(false)}
              >
                No
              </button>
            </div>
          ) : (
            <button
              className="btn btn-ghost btn-sm"
              style={{ color: '#e11d48' }}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={14} /> Delete
            </button>
          )}

          <button className="btn btn-secondary btn-sm" onClick={() => onEdit(lead)}>
            <Pencil size={13} /> Edit Lead
          </button>
        </div>
      </div>
    </div>
  );
}
