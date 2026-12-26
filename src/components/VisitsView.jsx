import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  MapPin,
  Building2,
  X,
  Check,
  Navigation,
  Camera,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import {
  AREA_TYPES,
  OFFICE_PURPOSES,
  OWNERSHIP_TYPES,
  SALES_EXECS,
  SITE_CONDITIONS,
  VISIT_PURPOSES,
  formatDateShort,
  getTodayStr,
} from '../data/leads.js';

// Resize & compress uploaded/camera image so localStorage stays fast during demos
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function mapsUrl(lat, lng) {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

function normalizeMapLink(raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) return val;
  return `https://${val}`;
}

function getMapLinkLabel(url) {
  const lower = String(url || '').toLowerCase();
  if (lower.includes('google.') || lower.includes('goo.gl')) return 'Google Maps';
  if (lower.includes('mappls') || lower.includes('mapmyindia')) return 'Mappls';
  if (lower.includes('openstreetmap')) return 'OpenStreetMap';
  if (lower.includes('apple.com')) return 'Apple Maps';
  if (lower.includes('waze.com')) return 'Waze';
  return 'Map Link';
}

function getVisitMapLink(v) {
  if (v.mapLink && String(v.mapLink).trim()) {
    return normalizeMapLink(v.mapLink);
  }
  if (v.lat != null && v.lng != null) {
    return mapsUrl(v.lat, v.lng);
  }
  return '';
}

export default function VisitsView({
  fieldVisits,
  officeVisits,
  selectedPerson,
  searchQuery,
  onAddFieldVisit,
  onUpdateFieldVisit,
  onAddOfficeVisit,
}) {
  const [subTab, setSubTab] = useState('field');
  const [showFieldModal, setShowFieldModal] = useState(false);
  const [showOfficeModal, setShowOfficeModal] = useState(false);
  const [previewVisit, setPreviewVisit] = useState(null);

  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const rowFileInputRef = useRef(null);
  const [attachTargetId, setAttachTargetId] = useState(null);

  const [fieldForm, setFieldForm] = useState({
    date: getTodayStr(),
    owner: selectedPerson !== 'All' ? selectedPerson : 'Vivek',
    clientName: '',
    location: '',
    purpose: VISIT_PURPOSES[0],
    areaType: AREA_TYPES[0],
    ownershipType: OWNERSHIP_TYPES[0],
    siteCondition: SITE_CONDITIONS[0],
    notes: '',
    lat: null,
    lng: null,
    gpsAccuracy: null,
    mapLink: '',
    photoUrl: '',
  });

  const [officeForm, setOfficeForm] = useState({
    date: getTodayStr(),
    clientName: '',
    contact: '',
    fromWhere: '',
    purpose: OFFICE_PURPOSES[0],
    metWith: selectedPerson !== 'All' ? selectedPerson : 'Vivek',
    conclusion: '',
  });

  const visibleField = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fieldVisits.filter((v) => {
      if (selectedPerson !== 'All' && v.owner !== selectedPerson) return false;
      if (!q) return true;
      return [v.clientName, v.location, v.purpose, v.areaType, v.ownershipType, v.owner, v.notes]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [fieldVisits, selectedPerson, searchQuery]);

  const visibleOffice = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return officeVisits.filter((v) => {
      if (selectedPerson !== 'All' && v.metWith !== selectedPerson) return false;
      if (!q) return true;
      return [v.clientName, v.contact, v.fromWhere, v.purpose, v.metWith, v.conclusion]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [officeVisits, selectedPerson, searchQuery]);

  const openFieldAdd = () => {
    setGpsError('');
    setGpsLoading(false);
    setFieldForm({
      date: getTodayStr(),
      owner: selectedPerson !== 'All' ? selectedPerson : 'Vivek',
      clientName: '',
      location: '',
      purpose: VISIT_PURPOSES[0],
      areaType: AREA_TYPES[0],
      ownershipType: OWNERSHIP_TYPES[0],
      siteCondition: SITE_CONDITIONS[0],
      notes: '',
      lat: null,
      lng: null,
      gpsAccuracy: null,
      mapLink: '',
      photoUrl: '',
    });
    setShowFieldModal(true);
  };

  const openOfficeAdd = () => {
    setOfficeForm({
      date: getTodayStr(),
      clientName: '',
      contact: '',
      fromWhere: '',
      purpose: OFFICE_PURPOSES[0],
      metWith: selectedPerson !== 'All' ? selectedPerson : 'Vivek',
      conclusion: '',
    });
    setShowOfficeModal(true);
  };

  const handleCaptureGPS = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('GPS not supported on this device. You can use Demo GPS.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setFieldForm((f) => ({
          ...f,
          lat,
          lng,
          gpsAccuracy: Math.round(pos.coords.accuracy || 0),
          mapLink: f.mapLink.trim() ? f.mapLink : mapsUrl(lat, lng),
        }));
        setGpsLoading(false);
      },
      () => {
        setGpsLoading(false);
        setGpsError('Location permission blocked. Allow GPS or click Demo GPS.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleUseDemoGPS = () => {
    setGpsError('');
    setFieldForm((f) => ({
      ...f,
      lat: 28.613939,
      lng: 77.209021,
      gpsAccuracy: 12,
      mapLink: f.mapLink.trim() ? f.mapLink : mapsUrl(28.613939, 77.209021),
    }));
  };

  const handleFormPhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    try {
      const dataUrl = await compressImage(file);
      setFieldForm((f) => ({ ...f, photoUrl: dataUrl }));
    } catch {
      // ignore invalid image
    } finally {
      setPhotoBusy(false);
      e.target.value = '';
    }
  };

  const triggerRowPhoto = (visitId) => {
    setAttachTargetId(visitId);
    rowFileInputRef.current?.click();
  };

  const handleRowPhotoSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !attachTargetId) return;
    try {
      const dataUrl = await compressImage(file);
      onUpdateFieldVisit?.(attachTargetId, { photoUrl: dataUrl });
    } catch {
      // ignore invalid image
    } finally {
      setAttachTargetId(null);
      e.target.value = '';
    }
  };

  const submitField = (e) => {
    e.preventDefault();
    if (!fieldForm.clientName.trim() || !fieldForm.location.trim()) return;
    onAddFieldVisit({
      ...fieldForm,
      clientName: fieldForm.clientName.trim(),
      location: fieldForm.location.trim(),
      mapLink: normalizeMapLink(fieldForm.mapLink),
      notes: fieldForm.notes.trim(),
    });
    setShowFieldModal(false);
  };

  const submitOffice = (e) => {
    e.preventDefault();
    if (!officeForm.clientName.trim() || !officeForm.fromWhere.trim()) return;
    onAddOfficeVisit({
      ...officeForm,
      clientName: officeForm.clientName.trim(),
      fromWhere: officeForm.fromWhere.trim(),
      conclusion: officeForm.conclusion.trim(),
    });
    setShowOfficeModal(false);
  };

  return (
    <div>
      {/* Hidden file input for attaching photo directly on any row */}
      <input
        ref={rowFileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        onChange={handleRowPhotoSelected}
      />

      <div className="page-intro">
        <div>
          <h1>Visits</h1>
          <p>
            Track field site visits with live GPS &amp; photo, plus office meetings
            {selectedPerson !== 'All' ? ` for ${selectedPerson}` : ''}.
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={subTab === 'field' ? openFieldAdd : openOfficeAdd}
        >
          <Plus size={16} />
          {subTab === 'field' ? 'Add Field Visit' : 'Add Office Visit'}
        </button>
      </div>

      {/* Simple Toggle Tabs */}
      <div className="toolbar">
        <div className="pill-tabs">
          <button
            className={`pill-tab ${subTab === 'field' ? 'active' : ''}`}
            onClick={() => setSubTab('field')}
          >
            <MapPin size={14} /> Field Visits
            <span className="tab-count">{visibleField.length}</span>
          </button>
          <button
            className={`pill-tab ${subTab === 'office' ? 'active' : ''}`}
            onClick={() => setSubTab('office')}
          >
            <Building2 size={14} /> Office Visits
            <span className="tab-count">{visibleOffice.length}</span>
          </button>
        </div>
      </div>

      {/* FIELD VISITS TABLE */}
      {subTab === 'field' && (
        <div className="sheet-wrapper">
          <div className="sheet-scroll">
            {visibleField.length === 0 ? (
              <div className="empty-state" style={{ border: 'none' }}>
                <MapPin size={26} />
                <h4>No field visits yet</h4>
                <p>Click "Add Field Visit" to save GPS location &amp; site photo.</p>
              </div>
            ) : (
              <table className="sheet-table">
                <thead>
                  <tr>
                    <th>Location &amp; Client</th>
                    <th>Photo</th>
                    <th>Visited On</th>
                    <th>Visited By</th>
                    <th>Purpose</th>
                    <th>Area &amp; Ownership</th>
                    <th>Condition / Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleField.map((v) => {
                    const linkUrl = getVisitMapLink(v);
                    return (
                      <tr key={v.id} style={{ cursor: 'default' }}>
                        <td>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>
                            {v.location}
                          </div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            {v.clientName}
                          </div>
                          {linkUrl && (
                            <a
                              href={linkUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="gps-link"
                              title={linkUrl}
                            >
                              <Navigation size={11} /> {getMapLinkLabel(linkUrl)}
                              <ExternalLink size={10} />
                            </a>
                          )}
                        </td>

                        <td>
                          {v.photoUrl ? (
                            <img
                              src={v.photoUrl}
                              alt={v.location}
                              className="visit-thumb"
                              onClick={() => setPreviewVisit(v)}
                              title="Click to view full photo"
                            />
                          ) : (
                            <button
                              type="button"
                              className="add-photo-mini"
                              onClick={() => triggerRowPhoto(v.id)}
                            >
                              <Camera size={12} /> Photo
                            </button>
                          )}
                        </td>

                        <td className="tabular" style={{ whiteSpace: 'nowrap' }}>
                          {formatDateShort(v.date)}
                        </td>
                        <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                          {v.owner}
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>{v.purpose}</td>
                        <td>
                          <div className="condition-tags">
                            <span className="cond-pill">{v.areaType}</span>
                            <span className="cond-pill subtle">{v.ownershipType}</span>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, fontSize: 12, color: '#0f172a' }}>
                            {v.siteCondition}
                          </div>
                          <div className="cell-clamp" style={{ maxWidth: 240 }} title={v.notes}>
                            {v.notes || '—'}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* OFFICE VISITS TABLE */}
      {subTab === 'office' && (
        <div className="sheet-wrapper">
          <div className="sheet-scroll">
            {visibleOffice.length === 0 ? (
              <div className="empty-state" style={{ border: 'none' }}>
                <Building2 size={26} />
                <h4>No office visitors yet</h4>
                <p>Click "Add Office Visit" to log a client meeting.</p>
              </div>
            ) : (
              <table className="sheet-table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Visit Date</th>
                    <th>From Where</th>
                    <th>Purpose</th>
                    <th>Met With</th>
                    <th>Conclusion After Meeting</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleOffice.map((v) => (
                    <tr key={v.id} style={{ cursor: 'default' }}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                          {v.clientName}
                        </div>
                        <div className="tabular" style={{ fontSize: 12, color: '#64748b' }}>
                          {v.contact || '—'}
                        </div>
                      </td>
                      <td className="tabular" style={{ whiteSpace: 'nowrap' }}>
                        {formatDateShort(v.date)}
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <span className="source-pill">{v.fromWhere}</span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>{v.purpose}</td>
                      <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                        {v.metWith}
                      </td>
                      <td>
                        <div style={{ fontSize: 12.5, color: '#334155', maxWidth: 280 }}>
                          {v.conclusion || '—'}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ADD FIELD VISIT MODAL (with Live GPS + Location Photo) */}
      {showFieldModal && (
        <div className="overlay" onClick={() => setShowFieldModal(false)}>
          <div className="modal modal-clean" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Field Visit</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowFieldModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={submitField} style={{ display: 'contents' }}>
              <div className="modal-body modal-body-spacious">
                <div className="step-stack">
                  {/* Live GPS + Photo Capture Box */}
                  <div className="capture-grid">
                    <div className="capture-box">
                      <div className="capture-title">
                        <Navigation size={14} /> Live GPS Location
                      </div>
                      {fieldForm.lat != null && fieldForm.lng != null ? (
                        <div className="gps-captured">
                          <span className="tabular" style={{ fontSize: 12, fontWeight: 600 }}>
                            {fieldForm.lat}, {fieldForm.lng}
                            {fieldForm.gpsAccuracy ? ` (±${fieldForm.gpsAccuracy}m)` : ''}
                          </span>
                          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                            <a
                              href={mapsUrl(fieldForm.lat, fieldForm.lng)}
                              target="_blank"
                              rel="noreferrer"
                              className="gps-link"
                              style={{ marginTop: 0 }}
                            >
                              Open Map <ExternalLink size={10} />
                            </a>
                            <button
                              type="button"
                              className="btn-link-muted"
                              onClick={() =>
                                setFieldForm((f) => ({
                                  ...f,
                                  lat: null,
                                  lng: null,
                                  gpsAccuracy: null,
                                }))
                              }
                            >
                              Clear
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={handleCaptureGPS}
                            disabled={gpsLoading}
                          >
                            <Navigation size={13} />
                            {gpsLoading ? 'Getting GPS...' : 'Capture Live GPS'}
                          </button>
                          {gpsError && (
                            <div style={{ fontSize: 11.5, color: '#b45309' }}>
                              {gpsError}{' '}
                              <button
                                type="button"
                                className="btn-link-muted"
                                style={{ color: '#059669', fontWeight: 700 }}
                                onClick={handleUseDemoGPS}
                              >
                                Use Demo GPS
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="capture-box">
                      <div className="capture-title">
                        <Camera size={14} /> Location Photo
                      </div>
                      {fieldForm.photoUrl ? (
                        <div className="photo-preview-wrap">
                          <img
                            src={fieldForm.photoUrl}
                            alt="Site preview"
                            className="photo-preview-img"
                          />
                          <button
                            type="button"
                            className="photo-remove-btn"
                            onClick={() => setFieldForm((f) => ({ ...f, photoUrl: '' }))}
                            title="Remove photo"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ) : (
                        <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                          <Camera size={13} />
                          {photoBusy ? 'Processing...' : 'Take / Upload Photo'}
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            style={{ display: 'none' }}
                            onChange={handleFormPhotoChange}
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  <div className="field">
                    <label>Location Link (Google Maps, Mappls, OpenStreetMap, etc.)</label>
                    <input
                      type="text"
                      placeholder="https://maps.app.goo.gl/... or any map link"
                      value={fieldForm.mapLink}
                      onChange={(e) =>
                        setFieldForm((f) => ({ ...f, mapLink: e.target.value }))
                      }
                    />
                    <span className="helper-text">
                      Auto-fills when you capture GPS, or paste any map link manually.
                    </span>
                  </div>

                  <div className="form-grid-2">
                    <div className="field">
                      <label>Client Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rajeshwar Hospitality"
                        value={fieldForm.clientName}
                        onChange={(e) =>
                          setFieldForm((f) => ({ ...f, clientName: e.target.value }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label>Location / Address *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. NH-48, Gurugram"
                        value={fieldForm.location}
                        onChange={(e) =>
                          setFieldForm((f) => ({ ...f, location: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <div className="form-grid-3">
                    <div className="field">
                      <label>Date Visited</label>
                      <input
                        type="date"
                        value={fieldForm.date}
                        onChange={(e) =>
                          setFieldForm((f) => ({ ...f, date: e.target.value }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label>Visited By</label>
                      <select
                        value={fieldForm.owner}
                        onChange={(e) =>
                          setFieldForm((f) => ({ ...f, owner: e.target.value }))
                        }
                      >
                        {SALES_EXECS.map((ex) => (
                          <option key={ex} value={ex}>
                            {ex}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>Visit Purpose</label>
                      <select
                        value={fieldForm.purpose}
                        onChange={(e) =>
                          setFieldForm((f) => ({ ...f, purpose: e.target.value }))
                        }
                      >
                        {VISIT_PURPOSES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-grid-3">
                    <div className="field">
                      <label>Location Type</label>
                      <select
                        value={fieldForm.areaType}
                        onChange={(e) =>
                          setFieldForm((f) => ({ ...f, areaType: e.target.value }))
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
                      <label>Ownership</label>
                      <select
                        value={fieldForm.ownershipType}
                        onChange={(e) =>
                          setFieldForm((f) => ({ ...f, ownershipType: e.target.value }))
                        }
                      >
                        {OWNERSHIP_TYPES.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>Site Condition</label>
                      <select
                        value={fieldForm.siteCondition}
                        onChange={(e) =>
                          setFieldForm((f) => ({ ...f, siteCondition: e.target.value }))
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

                  <div className="field">
                    <label>Notes / Outcome</label>
                    <textarea
                      rows={2}
                      placeholder="What did you observe at the site?"
                      value={fieldForm.notes}
                      onChange={(e) =>
                        setFieldForm((f) => ({ ...f, notes: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer modal-footer-between">
                <button type="button" className="btn btn-ghost" onClick={() => setShowFieldModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Check size={15} /> Save Field Visit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD OFFICE VISIT MODAL */}
      {showOfficeModal && (
        <div className="overlay" onClick={() => setShowOfficeModal(false)}>
          <div className="modal modal-clean" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Office Visit</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowOfficeModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={submitOffice} style={{ display: 'contents' }}>
              <div className="modal-body modal-body-spacious">
                <div className="step-stack">
                  <div className="form-grid-2">
                    <div className="field">
                      <label>Client Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rohan Deshmukh"
                        value={officeForm.clientName}
                        onChange={(e) =>
                          setOfficeForm((f) => ({ ...f, clientName: e.target.value }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label>Mobile Number</label>
                      <input
                        type="tel"
                        placeholder="98XXXXXXXX"
                        value={officeForm.contact}
                        onChange={(e) =>
                          setOfficeForm((f) => ({ ...f, contact: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="field">
                      <label>From Where They Came *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Pune · IndiaMART"
                        value={officeForm.fromWhere}
                        onChange={(e) =>
                          setOfficeForm((f) => ({ ...f, fromWhere: e.target.value }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label>Date of Visit</label>
                      <input
                        type="date"
                        value={officeForm.date}
                        onChange={(e) =>
                          setOfficeForm((f) => ({ ...f, date: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="field">
                      <label>Visit Purpose</label>
                      <select
                        value={officeForm.purpose}
                        onChange={(e) =>
                          setOfficeForm((f) => ({ ...f, purpose: e.target.value }))
                        }
                      >
                        {OFFICE_PURPOSES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>Met With</label>
                      <select
                        value={officeForm.metWith}
                        onChange={(e) =>
                          setOfficeForm((f) => ({ ...f, metWith: e.target.value }))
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
                    <label>Conclusion After Meeting</label>
                    <textarea
                      rows={3}
                      placeholder="Final outcome or next step decided..."
                      value={officeForm.conclusion}
                      onChange={(e) =>
                        setOfficeForm((f) => ({ ...f, conclusion: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer modal-footer-between">
                <button type="button" className="btn btn-ghost" onClick={() => setShowOfficeModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Check size={15} /> Save Office Visit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PHOTO LIGHTBOX PREVIEW */}
      {previewVisit && (
        <div className="overlay" onClick={() => setPreviewVisit(null)}>
          <div
            className="modal modal-clean"
            style={{ maxWidth: 640 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3>{previewVisit.location}</h3>
                <p style={{ fontSize: 12.5, color: '#64748b' }}>
                  {previewVisit.clientName} · {formatDateShort(previewVisit.date)} ·{' '}
                  {previewVisit.owner}
                </p>
              </div>
              <button
                className="btn btn-ghost btn-icon"
                onClick={() => setPreviewVisit(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ padding: 16 }}>
              <img
                src={previewVisit.photoUrl}
                alt={previewVisit.location}
                style={{
                  width: '100%',
                  maxHeight: '60vh',
                  objectFit: 'contain',
                  borderRadius: 10,
                  background: '#0f172a',
                }}
              />
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 12,
                  gap: 10,
                  flexWrap: 'wrap',
                  fontSize: 13,
                  color: '#475569',
                }}
              >
                <span>{previewVisit.notes || previewVisit.siteCondition}</span>
                {getVisitMapLink(previewVisit) && (
                  <a
                    href={getVisitMapLink(previewVisit)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                    style={{ textDecoration: 'none' }}
                  >
                    <Navigation size={13} /> Open in {getMapLinkLabel(getVisitMapLink(previewVisit))}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
