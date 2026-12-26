import React, { useEffect, useState } from 'react';
import { X, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import {
  AREA_TYPES,
  ASSIGN_OPTIONS,
  LEAD_SOURCES,
  OWNERSHIP_TYPES,
  SITE_CONDITIONS,
  SOURCE_COLORS,
  STATES,
  STATUSES,
  VARIANTS,
  formatINRCompact,
  getCallsDone,
  getLatestRemark,
  getTodayStr,
  relativeDate,
} from '../data/leads.js';

function emptyFormState(defaultOwner = 'Unassigned') {
  return {
    date: getTodayStr(),
    owner: defaultOwner,
    customerName: '',
    contact: '',
    variant: VARIANTS[1].name,
    leadSource: 'IndiaMART',
    state: STATES[0],
    cityArea: '',
    ownershipType: OWNERSHIP_TYPES[0],
    areaType: AREA_TYPES[0],
    siteCondition: SITE_CONDITIONS[0],
    call1Date: '',
    call1Remark: '',
    call2Date: '',
    call2Remark: '',
    call3Date: '',
    call3Remark: '',
    call4Date: '',
    call4Remark: '',
    nextFollowUpDate: relativeDate(1),
    status: 'New',
    dealValue: VARIANTS[1].price,
  };
}

const STEPS = [
  { id: 1, title: 'Customer' },
  { id: 2, title: 'Charger & Value' },
  { id: 3, title: 'Assign & Save' },
];

const QUICK_SOURCES = [
  'IndiaMART',
  'Justdial',
  'TradeIndia',
  'Meta Ads',
  'Google Ads',
  'Website',
];

export default function LeadFormModal({
  isOpen,
  initialLead,
  defaultOwner = 'Unassigned',
  onClose,
  onSave,
}) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(() => emptyFormState(defaultOwner));
  const [errors, setErrors] = useState({});
  const [showOtherSource, setShowOtherSource] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setErrors({});
      if (initialLead) {
        const src = initialLead.leadSource || 'IndiaMART';
        setForm({
          date: initialLead.date || getTodayStr(),
          owner: initialLead.owner || 'Unassigned',
          customerName: initialLead.customerName || '',
          contact: initialLead.contact || '',
          variant: initialLead.variant || VARIANTS[0].name,
          leadSource: src,
          state: initialLead.state || STATES[0],
          cityArea: initialLead.cityArea || '',
          ownershipType: initialLead.ownershipType || OWNERSHIP_TYPES[0],
          areaType: initialLead.areaType || AREA_TYPES[0],
          siteCondition: initialLead.siteCondition || SITE_CONDITIONS[0],
          call1Date: initialLead.call1Date || '',
          call1Remark: initialLead.call1Remark || '',
          call2Date: initialLead.call2Date || '',
          call2Remark: initialLead.call2Remark || '',
          call3Date: initialLead.call3Date || '',
          call3Remark: initialLead.call3Remark || '',
          call4Date: initialLead.call4Date || '',
          call4Remark: initialLead.call4Remark || '',
          nextFollowUpDate: initialLead.nextFollowUpDate || '',
          status: initialLead.status || 'New',
          dealValue: initialLead.dealValue ?? 0,
        });
        setShowOtherSource(!QUICK_SOURCES.includes(src));
      } else {
        setForm(emptyFormState(defaultOwner));
        setShowOtherSource(false);
      }
    }
  }, [isOpen, initialLead, defaultOwner]);

  if (!isOpen) return null;

  const isEditing = Boolean(initialLead);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleVariantPick = (v) => {
    setForm((prev) => ({
      ...prev,
      variant: v.name,
      dealValue: !isEditing ? v.price : prev.dealValue,
    }));
  };

  const validateStep1 = () => {
    const nextErrors = {};
    if (!form.customerName.trim()) {
      nextErrors.customerName = 'Please enter customer name';
    }
    const cleanPhone = String(form.contact).replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      nextErrors.contact = 'Please enter a 10-digit mobile number';
    }
    if (!form.cityArea.trim()) {
      nextErrors.cityArea = 'Please enter city or area';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const goNext = () => {
    if (step === 1 && !validateStep1()) return;
    setStep((s) => Math.min(3, s + 1));
  };

  const goBack = () => setStep((s) => Math.max(1, s - 1));

  const handleStepClick = (targetStep) => {
    if (targetStep === step) return;
    if (targetStep > 1 && step === 1 && !validateStep1()) return;
    setStep(targetStep);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    const cleanPhone = String(form.contact).replace(/\D/g, '').slice(0, 10);
    const updatedCall1Date =
      form.call1Remark.trim() && !form.call1Date ? getTodayStr() : form.call1Date;

    onSave({
      ...form,
      customerName: form.customerName.trim(),
      contact: cleanPhone,
      cityArea: form.cityArea.trim(),
      dealValue: Number(form.dealValue) || 0,
      call1Date: updatedCall1Date,
      id: initialLead?.id,
    });
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal modal-clean" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3>{isEditing ? 'Edit Lead' : 'Add New Lead'}</h3>
            <p style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
              Step {step} of 3 — {step === 1 ? 'Who is asking?' : step === 2 ? 'Which EV charger?' : 'Who should call?'}
            </p>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Visual 3-Step Indicator */}
        <div className="stepper">
          {STEPS.map((s) => {
            const done = s.id < step;
            const active = s.id === step;
            return (
              <button
                key={s.id}
                type="button"
                className={`stepper-item ${active ? 'active' : ''} ${done ? 'done' : ''}`}
                onClick={() => handleStepClick(s.id)}
              >
                <span className="stepper-num">
                  {done ? <Check size={13} /> : s.id}
                </span>
                <span className="stepper-label">{s.title}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'contents' }}>
          <div className="modal-body modal-body-spacious">
            {/* ========== STEP 1: CUSTOMER ========== */}
            {step === 1 && (
              <div className="step-stack">
                <div>
                  <div className="step-field-heading">Where did this lead come from?</div>
                  <div className="source-quick-picks" style={{ marginBottom: 0 }}>
                    {QUICK_SOURCES.map((src) => (
                      <button
                        key={src}
                        type="button"
                        className={`source-pick-chip ${
                          !showOtherSource && form.leadSource === src ? 'active' : ''
                        }`}
                        onClick={() => {
                          setShowOtherSource(false);
                          handleChange('leadSource', src);
                        }}
                      >
                        <span
                          className="legend-dot"
                          style={{
                            background: SOURCE_COLORS[src] || '#059669',
                            width: 7,
                            height: 7,
                            marginRight: 0,
                          }}
                        />
                        {src}
                      </button>
                    ))}
                    <button
                      type="button"
                      className={`source-pick-chip ${showOtherSource ? 'active' : ''}`}
                      onClick={() => setShowOtherSource(true)}
                    >
                      Other...
                    </button>
                  </div>

                  {showOtherSource && (
                    <div className="field" style={{ marginTop: 10, maxWidth: 260 }}>
                      <select
                        value={form.leadSource}
                        onChange={(e) => handleChange('leadSource', e.target.value)}
                      >
                        {LEAD_SOURCES.map((src) => (
                          <option key={src} value={src}>
                            {src}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="form-grid-2">
                  <div className="field">
                    <label>Customer Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Bharat Auto Mall"
                      value={form.customerName}
                      onChange={(e) => handleChange('customerName', e.target.value)}
                      autoFocus={!isEditing}
                    />
                    {errors.customerName && (
                      <span className="error-text">{errors.customerName}</span>
                    )}
                  </div>

                  <div className="field">
                    <label>Mobile Number *</label>
                    <input
                      type="tel"
                      placeholder="e.g. 9820412356"
                      value={form.contact}
                      onChange={(e) => handleChange('contact', e.target.value)}
                    />
                    {errors.contact && (
                      <span className="error-text">{errors.contact}</span>
                    )}
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="field">
                    <label>City / Area *</label>
                    <input
                      type="text"
                      placeholder="e.g. Pune, Baner"
                      value={form.cityArea}
                      onChange={(e) => handleChange('cityArea', e.target.value)}
                    />
                    {errors.cityArea && (
                      <span className="error-text">{errors.cityArea}</span>
                    )}
                  </div>

                  <div className="field">
                    <label>State</label>
                    <select
                      value={form.state}
                      onChange={(e) => handleChange('state', e.target.value)}
                    >
                      {STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-grid-3">
                  <div className="field">
                    <label>Ownership</label>
                    <select
                      value={form.ownershipType}
                      onChange={(e) => handleChange('ownershipType', e.target.value)}
                    >
                      {OWNERSHIP_TYPES.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Location Type</label>
                    <select
                      value={form.areaType}
                      onChange={(e) => handleChange('areaType', e.target.value)}
                    >
                      {AREA_TYPES.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Site Condition</label>
                    <select
                      value={form.siteCondition}
                      onChange={(e) => handleChange('siteCondition', e.target.value)}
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
            )}

            {/* ========== STEP 2: CHARGER & VALUE ========== */}
            {step === 2 && (
              <div className="step-stack">
                <div>
                  <div className="step-field-heading">Pick EV charger type</div>
                  <div className="variant-card-grid">
                    {VARIANTS.map((v) => {
                      const active = form.variant === v.name;
                      return (
                        <button
                          key={v.name}
                          type="button"
                          className={`variant-pick-card ${active ? 'active' : ''}`}
                          onClick={() => handleVariantPick(v)}
                        >
                          <div className="variant-pick-top">
                            <span className="variant-pick-name">{v.name}</span>
                            <span className="variant-cat">{v.category}</span>
                          </div>
                          <div className="variant-pick-price tabular">
                            Est. {formatINRCompact(v.price)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="field">
                    <label>Expected Deal Value (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      value={form.dealValue}
                      onChange={(e) => handleChange('dealValue', e.target.value)}
                    />
                    <span className="helper-text">Auto-filled from charger type (you can edit)</span>
                  </div>

                  <div className="field">
                    <label>Current Stage</label>
                    <select
                      value={form.status}
                      onChange={(e) => handleChange('status', e.target.value)}
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* ========== STEP 3: ASSIGN & FOLLOW-UP ========== */}
            {step === 3 && (
              <div className="step-stack">
                <div className="form-grid-2">
                  <div className="field">
                    <label>Assign to team member</label>
                    <select
                      value={form.owner}
                      onChange={(e) => handleChange('owner', e.target.value)}
                    >
                      {ASSIGN_OPTIONS.map((ex) => (
                        <option key={ex} value={ex}>
                          {ex === 'Unassigned' ? 'Decide later (Unassigned)' : ex}
                        </option>
                      ))}
                    </select>
                    <span className="helper-text">You can also change this anytime from the Dashboard</span>
                  </div>

                  <div className="field">
                    <label>Lead Date</label>
                    <input
                      type="date"
                      value={form.date}
                      onChange={(e) => handleChange('date', e.target.value)}
                    />
                  </div>
                </div>

                <div className="field">
                  <label>Next Follow-up Date</label>
                  <div className="date-quick-row">
                    {[
                      { label: 'Today', val: relativeDate(0) },
                      { label: 'Tomorrow', val: relativeDate(1) },
                      { label: 'In 3 Days', val: relativeDate(3) },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        className={`source-pick-chip ${
                          form.nextFollowUpDate === opt.val ? 'active' : ''
                        }`}
                        onClick={() => handleChange('nextFollowUpDate', opt.val)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="date"
                    style={{ marginTop: 8, maxWidth: 220 }}
                    value={form.nextFollowUpDate}
                    onChange={(e) => handleChange('nextFollowUpDate', e.target.value)}
                  />
                </div>

                {!isEditing ? (
                  <div className="field">
                    <label>First Note (Optional)</label>
                    <textarea
                      rows={3}
                      placeholder="e.g. Wants 30kW charger for hotel parking, asked for price quote..."
                      value={form.call1Remark}
                      onChange={(e) => handleChange('call1Remark', e.target.value)}
                    />
                    <span className="helper-text">
                      Saved as Call #1 — you can add Call #2, #3, #4 later in one click.
                    </span>
                  </div>
                ) : (
                  <div>
                    <div className="auto-preview-banner" style={{ marginTop: 0 }}>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>
                          LATEST REMARK (AUTO)
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>
                          {getLatestRemark(form)}
                        </div>
                      </div>
                      <span className="calls-badge">{getCallsDone(form)}/4 calls</span>
                    </div>
                    <div className="call-slot-grid">
                      {[1, 2, 3, 4].map((num) => {
                        const lbl =
                          num === 1 ? '1st' : num === 2 ? '2nd' : num === 3 ? '3rd' : '4th';
                        return (
                          <div className="call-slot-card" key={num}>
                            <div className="call-slot-title">{lbl} Call</div>
                            <input
                              type="date"
                              value={form[`call${num}Date`]}
                              onChange={(e) => handleChange(`call${num}Date`, e.target.value)}
                              style={{ padding: '6px 8px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12 }}
                            />
                            <textarea
                              rows={2}
                              placeholder={`${lbl} call note...`}
                              value={form[`call${num}Remark`]}
                              onChange={(e) => handleChange(`call${num}Remark`, e.target.value)}
                              style={{ padding: '6px 8px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12.5 }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="modal-footer modal-footer-between">
            {step > 1 ? (
              <button type="button" className="btn btn-secondary" onClick={goBack}>
                <ArrowLeft size={15} /> Back
              </button>
            ) : (
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
            )}

            {step < 3 ? (
              <button type="button" className="btn btn-primary" onClick={goNext}>
                Next <ArrowRight size={15} />
              </button>
            ) : (
              <button type="submit" className="btn btn-primary">
                <Check size={15} /> {isEditing ? 'Save Changes' : 'Save Lead'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
