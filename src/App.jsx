import React, { useEffect, useMemo, useState } from 'react';
import {
  Zap,
  BarChart3,
  Table2,
  CalendarClock,
  MapPin,
  FileText,
  Plus,
  Search,
  RotateCcw,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import {
  SALES_EXECS,
  createInitialFieldVisits,
  createInitialLeads,
  createInitialOfficeVisits,
  createInitialQuotes,
  getFollowUpBucket,
  getPersonDailyTarget,
  relativeDate,
} from './data/leads.js';
import AnalyticsView from './components/AnalyticsView.jsx';
import LeadsTableView from './components/LeadsTableView.jsx';
import FollowUpsView from './components/FollowUpsView.jsx';
import VisitsView from './components/VisitsView.jsx';
import QuotesView from './components/QuotesView.jsx';
import LeadFormModal from './components/LeadFormModal.jsx';
import LeadDetailDrawer from './components/LeadDetailDrawer.jsx';

const STORAGE_KEY = 'voltgrid_ev_crm_v6';

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.leads)) {
        return {
          leads: parsed.leads,
          fieldVisits: Array.isArray(parsed.fieldVisits)
            ? parsed.fieldVisits
            : createInitialFieldVisits(),
          officeVisits: Array.isArray(parsed.officeVisits)
            ? parsed.officeVisits
            : createInitialOfficeVisits(),
          quotes: Array.isArray(parsed.quotes)
            ? parsed.quotes
            : createInitialQuotes(),
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    leads: createInitialLeads(),
    fieldVisits: createInitialFieldVisits(),
    officeVisits: createInitialOfficeVisits(),
    quotes: createInitialQuotes(),
  };
}

export default function App() {
  const initial = useMemo(loadStore, []);
  const [leads, setLeads] = useState(initial.leads);
  const [fieldVisits, setFieldVisits] = useState(initial.fieldVisits);
  const [officeVisits, setOfficeVisits] = useState(initial.officeVisits);
  const [quotes, setQuotes] = useState(initial.quotes);

  const [activeView, setActiveView] = useState('analytics');
  // Frozen person selector to lock Dashboard & all views to one person by name
  const [selectedPerson, setSelectedPerson] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [selectedLeadId, setSelectedLeadId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ leads, fieldVisits, officeVisits, quotes })
      );
    } catch {
      // ignore quota errors
    }
  }, [leads, fieldVisits, officeVisits, quotes]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = (message) => setToast({ message, id: Date.now() });

  const scopedLeads = useMemo(() => {
    if (selectedPerson === 'All') return leads;
    return leads.filter((l) => l.owner === selectedPerson);
  }, [leads, selectedPerson]);

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) || null,
    [leads, selectedLeadId]
  );

  const activeTarget = useMemo(
    () => getPersonDailyTarget(leads, selectedPerson),
    [leads, selectedPerson]
  );

  const badges = useMemo(() => {
    const overdue = scopedLeads.filter(
      (l) => getFollowUpBucket(l) === 'overdue'
    ).length;
    const today = scopedLeads.filter(
      (l) => getFollowUpBucket(l) === 'today'
    ).length;
    const unassigned = leads.filter(
      (l) => !l.owner || l.owner === 'Unassigned'
    ).length;
    return { overdue, today, dueNow: overdue + today, unassigned };
  }, [scopedLeads, leads]);

  const openAddModal = () => {
    setEditingLead(null);
    setIsFormOpen(true);
  };

  const openEditModal = (lead) => {
    setSelectedLeadId(null);
    setEditingLead(lead);
    setIsFormOpen(true);
  };

  const handleSaveLead = (payload) => {
    if (payload.id) {
      setLeads((prev) =>
        prev.map((l) => (l.id === payload.id ? { ...l, ...payload } : l))
      );
      showToast(`Updated ${payload.customerName}`);
    } else {
      const nextNum =
        leads.reduce((max, l) => {
          const n = parseInt(String(l.id).replace(/\D/g, ''), 10);
          return Number.isFinite(n) ? Math.max(max, n) : max;
        }, 100) + 1;
      const newLead = { ...payload, id: `EV-${nextNum}` };
      setLeads((prev) => [newLead, ...prev]);
      showToast(`Added ${newLead.customerName} (${newLead.leadSource})`);
    }
    setIsFormOpen(false);
    setEditingLead(null);
  };

  const handleDeleteLead = (id) => {
    const target = leads.find((l) => l.id === id);
    setLeads((prev) => prev.filter((l) => l.id !== id));
    setSelectedLeadId(null);
    showToast(`Deleted ${target?.customerName || id}`);
  };

  const handleAssignLead = (leadId, newOwner) => {
    const target = leads.find((l) => l.id === leadId);
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, owner: newOwner } : l))
    );
    showToast(`Assigned ${target?.customerName || leadId} → ${newOwner}`);
  };

  const handleStatusChange = (leadId, newStatus) => {
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              status: newStatus,
              nextFollowUpDate:
                newStatus === 'Won' || newStatus === 'Lost' ? '' : l.nextFollowUpDate,
            }
          : l
      )
    );
    showToast(`Stage updated → ${newStatus}`);
  };

  const handleUpdateLeadField = (leadId, field, value) => {
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, [field]: value } : l))
    );
    showToast(`Updated location details`);
  };

  const handleLogCall = (leadId, { slot, date, remark, nextFollowUpDate, status }) => {
    setLeads((prev) =>
      prev.map((l) => {
        if (l.id !== leadId) return l;
        return {
          ...l,
          [`call${slot}Date`]: date,
          [`call${slot}Remark`]: remark,
          nextFollowUpDate:
            status === 'Won' || status === 'Lost' ? '' : nextFollowUpDate,
          status,
        };
      })
    );
    showToast(`Call #${slot} saved — daily target updated`);
  };

  const handleSnoozeLead = (leadId, days) => {
    const targetDate = relativeDate(days);
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId ? { ...l, nextFollowUpDate: targetDate } : l
      )
    );
    showToast(`Follow-up moved +${days} days`);
  };

  const handleAddFieldVisit = (visit) => {
    const id = `FV-${200 + fieldVisits.length + 1}`;
    setFieldVisits((prev) => [{ ...visit, id }, ...prev]);
    showToast(`Field visit saved — ${visit.location}`);
  };

  const handleUpdateFieldVisit = (id, patch) => {
    setFieldVisits((prev) =>
      prev.map((v) => (v.id === id ? { ...v, ...patch } : v))
    );
    showToast('Field visit updated');
  };

  const handleAddOfficeVisit = (visit) => {
    const id = `OV-${300 + officeVisits.length + 1}`;
    setOfficeVisits((prev) => [{ ...visit, id }, ...prev]);
    showToast(`Office visit saved — ${visit.clientName}`);
  };

  const handleAddQuote = (quote) => {
    const id = `QT-${400 + quotes.length + 1}`;
    setQuotes((prev) => [{ ...quote, id }, ...prev]);
    showToast(`Quotation added — ${quote.clientName}`);
  };

  const handleUpdateQuoteStatus = (id, status) => {
    setQuotes((prev) =>
      prev.map((q) => (q.id === id ? { ...q, status } : q))
    );
    showToast(`Quote status → ${status}`);
  };

  const handleResetDemo = () => {
    setLeads(createInitialLeads());
    setFieldVisits(createInitialFieldVisits());
    setOfficeVisits(createInitialOfficeVisits());
    setQuotes(createInitialQuotes());
    setSelectedPerson('All');
    setSelectedLeadId(null);
    setSearchQuery('');
    showToast('Demo data reset');
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (value.trim() && activeView === 'analytics') {
      setActiveView('leads');
    }
  };

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="navbar-inner">
          <div className="nav-left">
            <div className="brand" onClick={() => setActiveView('analytics')}>
              <div className="brand-icon">
                <Zap size={18} />
              </div>
              <div>
                <div className="brand-name">VoltGrid</div>
                <span className="brand-tag">EV Point CRM</span>
              </div>
            </div>

            <nav className="top-tabs" aria-label="Main navigation">
              <button
                className={`top-tab ${activeView === 'analytics' ? 'active' : ''}`}
                onClick={() => setActiveView('analytics')}
              >
                <BarChart3 size={14} />
                Dashboard
              </button>

              <button
                className={`top-tab ${activeView === 'leads' ? 'active' : ''}`}
                onClick={() => setActiveView('leads')}
              >
                <Table2 size={14} />
                Leads
                <span className="tab-count">{scopedLeads.length}</span>
              </button>

              <button
                className={`top-tab ${activeView === 'followups' ? 'active' : ''}`}
                onClick={() => setActiveView('followups')}
              >
                <CalendarClock size={14} />
                Follow-ups
                {badges.dueNow > 0 && (
                  <span
                    className={`tab-count ${badges.overdue > 0 ? 'alert' : 'warn'}`}
                  >
                    {badges.dueNow}
                  </span>
                )}
              </button>

              <button
                className={`top-tab ${activeView === 'visits' ? 'active' : ''}`}
                onClick={() => setActiveView('visits')}
              >
                <MapPin size={14} />
                Visits
              </button>

              <button
                className={`top-tab ${activeView === 'quotes' ? 'active' : ''}`}
                onClick={() => setActiveView('quotes')}
              >
                <FileText size={14} />
                Quotes
              </button>
            </nav>
          </div>

          <div className="nav-right">
            <div className="search-box">
              <Search size={14} />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>

            <button
              className="btn btn-ghost btn-icon mobile-search-toggle"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle search"
            >
              <Search size={17} />
            </button>

            <button
              className="btn btn-ghost btn-icon"
              onClick={handleResetDemo}
              title="Reset demo data"
              aria-label="Reset demo data"
            >
              <RotateCcw size={15} />
            </button>

            <button className="btn btn-primary header-add-btn" onClick={openAddModal}>
              <Plus size={15} /> <span className="add-btn-label">Add Lead</span>
            </button>
          </div>
        </div>

        {/* Expandable Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="mobile-search-bar">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search customer, phone, source..."
              value={searchQuery}
              autoFocus
              onChange={(e) => handleSearchChange(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="btn-link-muted"
                onClick={() => setSearchQuery('')}
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* FROZEN PERSON FILTER BAR — stays pinned while scrolling */}
        <div className="person-freeze-bar">
          <div className="person-freeze-inner">
            <div className="person-pills">
              <span className="freeze-label">
                <Lock size={12} /> View:
              </span>
              {['All', ...SALES_EXECS].map((name) => (
                <button
                  key={name}
                  className={`person-pill ${selectedPerson === name ? 'active' : ''}`}
                  onClick={() => setSelectedPerson(name)}
                >
                  {name === 'All' ? 'All Team' : name}
                </button>
              ))}
            </div>

            <div className="freeze-target">
              <span className="freeze-target-text tabular">
                {selectedPerson === 'All' ? 'Team' : selectedPerson}'s Daily Target:{' '}
                <strong>
                  {activeTarget.doneToday}/{activeTarget.target}
                </strong>{' '}
                calls
              </span>
              <div className="freeze-progress">
                <div
                  className="freeze-progress-fill"
                  style={{ width: `${activeTarget.pct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="content">
        {activeView === 'analytics' && (
          <AnalyticsView
            leads={leads}
            scopedLeads={scopedLeads}
            selectedPerson={selectedPerson}
            onSelectPerson={setSelectedPerson}
            onSelectLead={(lead) => setSelectedLeadId(lead.id)}
            onNavigate={setActiveView}
            onAssignLead={handleAssignLead}
            onOpenAdd={openAddModal}
          />
        )}

        {activeView === 'leads' && (
          <LeadsTableView
            leads={scopedLeads}
            selectedPerson={selectedPerson}
            searchQuery={searchQuery}
            onSelectLead={(lead) => setSelectedLeadId(lead.id)}
            onAssignLead={handleAssignLead}
            onToast={showToast}
          />
        )}

        {activeView === 'followups' && (
          <FollowUpsView
            leads={leads}
            selectedPerson={selectedPerson}
            searchQuery={searchQuery}
            onSelectLead={(lead) => setSelectedLeadId(lead.id)}
            onLogCall={handleLogCall}
            onSnoozeLead={handleSnoozeLead}
            onAssignLead={handleAssignLead}
          />
        )}

        {activeView === 'visits' && (
          <VisitsView
            fieldVisits={fieldVisits}
            officeVisits={officeVisits}
            selectedPerson={selectedPerson}
            searchQuery={searchQuery}
            onAddFieldVisit={handleAddFieldVisit}
            onUpdateFieldVisit={handleUpdateFieldVisit}
            onAddOfficeVisit={handleAddOfficeVisit}
          />
        )}

        {activeView === 'quotes' && (
          <QuotesView
            quotes={quotes}
            selectedPerson={selectedPerson}
            searchQuery={searchQuery}
            onAddQuote={handleAddQuote}
            onUpdateQuoteStatus={handleUpdateQuoteStatus}
          />
        )}
      </main>

      <LeadFormModal
        isOpen={isFormOpen}
        initialLead={editingLead}
        defaultOwner={selectedPerson !== 'All' ? selectedPerson : 'Unassigned'}
        onClose={() => {
          setIsFormOpen(false);
          setEditingLead(null);
        }}
        onSave={handleSaveLead}
      />

      {selectedLead && (
        <LeadDetailDrawer
          key={selectedLead.id}
          lead={selectedLead}
          onClose={() => setSelectedLeadId(null)}
          onEdit={openEditModal}
          onDelete={handleDeleteLead}
          onLogCall={handleLogCall}
          onAssignLead={handleAssignLead}
          onStatusChange={handleStatusChange}
          onUpdateLeadField={handleUpdateLeadField}
        />
      )}

      {toast && (
        <div className="toast" key={toast.id}>
          <CheckCircle2 size={16} color="#34d399" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Thumb-friendly Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          className={`mb-nav-item ${activeView === 'analytics' ? 'active' : ''}`}
          onClick={() => setActiveView('analytics')}
        >
          <BarChart3 size={19} />
          <span>Home</span>
        </button>

        <button
          className={`mb-nav-item ${activeView === 'leads' ? 'active' : ''}`}
          onClick={() => setActiveView('leads')}
        >
          <Table2 size={19} />
          <span>Leads</span>
        </button>

        <button
          className={`mb-nav-item ${activeView === 'followups' ? 'active' : ''}`}
          onClick={() => setActiveView('followups')}
        >
          <span className="mb-icon-wrap">
            <CalendarClock size={19} />
            {badges.dueNow > 0 && (
              <span className={`mb-dot ${badges.overdue > 0 ? 'alert' : 'warn'}`}>
                {badges.dueNow > 9 ? '9+' : badges.dueNow}
              </span>
            )}
          </span>
          <span>Calls</span>
        </button>

        <button
          className={`mb-nav-item ${activeView === 'visits' ? 'active' : ''}`}
          onClick={() => setActiveView('visits')}
        >
          <MapPin size={19} />
          <span>Visits</span>
        </button>

        <button
          className={`mb-nav-item ${activeView === 'quotes' ? 'active' : ''}`}
          onClick={() => setActiveView('quotes')}
        >
          <FileText size={19} />
          <span>Quotes</span>
        </button>
      </nav>
    </div>
  );
}
