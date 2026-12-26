import React, { useMemo, useState } from 'react';
import { Plus, FileText, X, Check } from 'lucide-react';
import {
  QUOTE_CHANNELS,
  QUOTE_STATUSES,
  QUOTE_STATUS_META,
  SALES_EXECS,
  VARIANTS,
  formatDateShort,
  formatINRCompact,
  getTodayStr,
} from '../data/leads.js';

export default function QuotesView({
  quotes,
  selectedPerson,
  searchQuery,
  onAddQuote,
  onUpdateQuoteStatus,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    sentDate: getTodayStr(),
    owner: selectedPerson !== 'All' ? selectedPerson : 'Vivek',
    clientName: '',
    variant: VARIANTS[3].name,
    quotedPrice: VARIANTS[3].price,
    finalPrice: VARIANTS[3].price,
    negotiableTerms: '',
    sentVia: 'WhatsApp',
    status: 'Sent',
  });

  const visibleQuotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return quotes.filter((item) => {
      if (selectedPerson !== 'All' && item.owner !== selectedPerson) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (!q) return true;
      return [
        item.clientName,
        item.variant,
        item.sentVia,
        item.owner,
        item.negotiableTerms,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [quotes, selectedPerson, statusFilter, searchQuery]);

  const totalQuoted = useMemo(
    () => visibleQuotes.reduce((s, q) => s + (Number(q.finalPrice) || 0), 0),
    [visibleQuotes]
  );

  const openAdd = () => {
    setForm({
      sentDate: getTodayStr(),
      owner: selectedPerson !== 'All' ? selectedPerson : 'Vivek',
      clientName: '',
      variant: VARIANTS[3].name,
      quotedPrice: VARIANTS[3].price,
      finalPrice: VARIANTS[3].price,
      negotiableTerms: '',
      sentVia: 'WhatsApp',
      status: 'Sent',
    });
    setShowModal(true);
  };

  const handleVariantChange = (name) => {
    const match = VARIANTS.find((v) => v.name === name);
    setForm((f) => ({
      ...f,
      variant: name,
      quotedPrice: match ? match.price : f.quotedPrice,
      finalPrice: match ? match.price : f.finalPrice,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.clientName.trim()) return;
    onAddQuote({
      ...form,
      clientName: form.clientName.trim(),
      quotedPrice: Number(form.quotedPrice) || 0,
      finalPrice: Number(form.finalPrice) || 0,
      negotiableTerms: form.negotiableTerms.trim(),
    });
    setShowModal(false);
  };

  return (
    <div>
      <div className="page-intro">
        <div>
          <h1>Quotations</h1>
          <p>
            Track sent quotes, variant pricing &amp; negotiable terms
            {selectedPerson !== 'All' ? ` for ${selectedPerson}` : ''}.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} /> Add Quote
        </button>
      </div>

      <div className="toolbar">
        <div className="pill-tabs">
          {['All', ...QUOTE_STATUSES].map((st) => (
            <button
              key={st}
              className={`pill-tab ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
        <span className="tabular" style={{ fontSize: 13, color: '#64748b' }}>
          Total Final Value: <strong style={{ color: '#059669' }}>{formatINRCompact(totalQuoted)}</strong>
        </span>
      </div>

      <div className="sheet-wrapper">
        <div className="sheet-scroll">
          {visibleQuotes.length === 0 ? (
            <div className="empty-state" style={{ border: 'none' }}>
              <FileText size={26} />
              <h4>No quotations found</h4>
              <p>Click "Add Quote" to track a quotation sent to a client.</p>
            </div>
          ) : (
            <table className="sheet-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Variant</th>
                  <th>Sent Via</th>
                  <th>Quoted Price</th>
                  <th>Final / Agreed</th>
                  <th>Negotiable Terms</th>
                  <th>Owner</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {visibleQuotes.map((item) => {
                  const meta = QUOTE_STATUS_META[item.status] || QUOTE_STATUS_META.Sent;
                  return (
                    <tr key={item.id} style={{ cursor: 'default' }}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                          {item.clientName}
                        </div>
                        <div className="tabular" style={{ fontSize: 12, color: '#64748b' }}>
                          {formatDateShort(item.sentDate)}
                        </div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>{item.variant}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <span className="source-pill">{item.sentVia}</span>
                      </td>
                      <td
                        className="tabular"
                        style={{ whiteSpace: 'nowrap', color: '#64748b' }}
                      >
                        {formatINRCompact(item.quotedPrice)}
                      </td>
                      <td
                        className="tabular"
                        style={{ whiteSpace: 'nowrap', fontWeight: 700, color: '#059669' }}
                      >
                        {formatINRCompact(item.finalPrice)}
                      </td>
                      <td>
                        <div style={{ fontSize: 12.5, color: '#334155', maxWidth: 260 }}>
                          {item.negotiableTerms || '—'}
                        </div>
                      </td>
                      <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                        {item.owner}
                      </td>
                      <td>
                        <select
                          className="inline-assign"
                          style={{
                            height: 30,
                            fontSize: 12,
                            background: meta.bg,
                            color: meta.color,
                            borderColor: meta.border,
                          }}
                          value={item.status}
                          onChange={(e) => onUpdateQuoteStatus(item.id, e.target.value)}
                        >
                          {QUOTE_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add Quote Modal */}
      {showModal && (
        <div className="overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-clean" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Quotation</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'contents' }}>
              <div className="modal-body modal-body-spacious">
                <div className="step-stack">
                  <div className="form-grid-2">
                    <div className="field">
                      <label>Client Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. GreenPark Society"
                        value={form.clientName}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, clientName: e.target.value }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label>Charger Variant</label>
                      <select
                        value={form.variant}
                        onChange={(e) => handleVariantChange(e.target.value)}
                      >
                        {VARIANTS.map((v) => (
                          <option key={v.name} value={v.name}>
                            {v.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="field">
                      <label>Quoted Price (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        value={form.quotedPrice}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, quotedPrice: e.target.value }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label>Final / Negotiated Price (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        value={form.finalPrice}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, finalPrice: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <div className="form-grid-3">
                    <div className="field">
                      <label>Sent Via</label>
                      <select
                        value={form.sentVia}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, sentVia: e.target.value }))
                        }
                      >
                        {QUOTE_CHANNELS.map((ch) => (
                          <option key={ch} value={ch}>
                            {ch}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>Sent Date</label>
                      <input
                        type="date"
                        value={form.sentDate}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, sentDate: e.target.value }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label>Owner</label>
                      <select
                        value={form.owner}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, owner: e.target.value }))
                        }
                      >
                        {SALES_EXECS.map((ex) => (
                          <option key={ex} value={ex}>
                            {ex}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="field">
                    <label>Negotiable Terms (discount, AMC, payment terms)</label>
                    <textarea
                      rows={2}
                      placeholder="e.g. 5% bulk discount, 1-year free AMC, 40% advance..."
                      value={form.negotiableTerms}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, negotiableTerms: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer modal-footer-between">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Check size={15} /> Save Quotation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
