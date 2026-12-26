// Date helpers relative to today so demo stays live any day
export function relativeDate(offsetDays = 0) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayStr() {
  return relativeDate(0);
}

export const SALES_EXECS = ['Vivek', 'Rahul', 'Priya', 'Amit'];
export const ASSIGN_OPTIONS = ['Unassigned', ...SALES_EXECS];

export const VARIANTS = [
  { name: '3.3kW AC Home', price: 35000, category: 'AC' },
  { name: '7.4kW AC Wallbox', price: 75000, category: 'AC' },
  { name: '22kW Dual AC', price: 185000, category: 'AC' },
  { name: '30kW DC Fast', price: 650000, category: 'DC' },
  { name: '60kW DC Fast', price: 1250000, category: 'DC' },
  { name: '120kW Highway DC', price: 2200000, category: 'DC' },
];

export const LEAD_SOURCES = [
  'IndiaMART',
  'Justdial',
  'TradeIndia',
  'Meta Ads',
  'Google Ads',
  'Website',
  'Referral',
  'Channel Partner',
  'Cold Outreach',
  'EV Expo',
];

export const STATUSES = [
  'New',
  'Contacted',
  'Site Survey',
  'Quote Sent',
  'Negotiation',
  'Won',
  'Lost',
];

export const STATES = [
  'Maharashtra',
  'Delhi NCR',
  'Karnataka',
  'Gujarat',
  'Tamil Nadu',
  'Uttar Pradesh',
  'Rajasthan',
  'Telangana',
];

export const OWNERSHIP_TYPES = ['Single Ownership', 'Co-ownership'];
export const AREA_TYPES = ['City Area', 'Highway'];
export const SITE_CONDITIONS = [
  'Survey Pending',
  'Ready / Power OK',
  'Load Upgrade Needed',
  'Civil Work Pending',
];

export const QUOTE_CHANNELS = ['WhatsApp', 'Email', 'In-Person', 'PDF Link'];
export const QUOTE_STATUSES = ['Sent', 'Negotiating', 'Approved', 'Rejected'];
export const VISIT_PURPOSES = [
  'Site Survey',
  'Power Load Check',
  'Client Demo',
  'Price Discussion',
  'Agreement Signing',
  'Installation Check',
];
export const OFFICE_PURPOSES = [
  'Product Enquiry',
  'Charger Demo',
  'Quotation Discussion',
  'Dealership Talk',
  'Agreement / Payment',
];

export const SOURCE_COLORS = {
  'Meta Ads': '#2563EB',
  'Google Ads': '#0D9488',
  IndiaMART: '#D97706',
  Justdial: '#F97316',
  TradeIndia: '#9333EA',
  Website: '#7C3AED',
  Referral: '#059669',
  'Channel Partner': '#0891B2',
  'Cold Outreach': '#64748B',
  'EV Expo': '#E11D48',
};

export const STATUS_META = {
  New: { color: '#2563EB', bg: '#EFF6FF', border: '#BFDBFE' },
  Contacted: { color: '#0891B2', bg: '#ECFEFF', border: '#A5F3FC' },
  'Site Survey': { color: '#7C3AED', bg: '#F5F3FF', border: '#DDD6FE' },
  'Quote Sent': { color: '#D97706', bg: '#FFFBEB', border: '#FDE68A' },
  Negotiation: { color: '#EA580C', bg: '#FFF7ED', border: '#FED7AA' },
  Won: { color: '#059669', bg: '#ECFDF5', border: '#A7F3D0' },
  Lost: { color: '#E11D48', bg: '#FFF1F2', border: '#FECDD3' },
};

export const QUOTE_STATUS_META = {
  Sent: { color: '#2563EB', bg: '#EFF6FF', border: '#BFDBFE' },
  Negotiating: { color: '#D97706', bg: '#FFFBEB', border: '#FDE68A' },
  Approved: { color: '#059669', bg: '#ECFDF5', border: '#A7F3D0' },
  Rejected: { color: '#E11D48', bg: '#FFF1F2', border: '#FECDD3' },
};

// Auto-computed fields
export function getLatestRemark(lead) {
  const remarks = [
    lead.call4Remark,
    lead.call3Remark,
    lead.call2Remark,
    lead.call1Remark,
  ];
  for (const r of remarks) {
    if (r && String(r).trim().length > 0) return String(r).trim();
  }
  return 'No calls yet';
}

export function getCallsDone(lead) {
  const slots = [
    [lead.call1Date, lead.call1Remark],
    [lead.call2Date, lead.call2Remark],
    [lead.call3Date, lead.call3Remark],
    [lead.call4Date, lead.call4Remark],
  ];
  return slots.filter(
    ([d, r]) => (d && String(d).trim()) || (r && String(r).trim())
  ).length;
}

export function getCallsDoneToday(lead) {
  const today = getTodayStr();
  let count = 0;
  for (let i = 1; i <= 4; i++) {
    if (lead[`call${i}Date`] === today) count += 1;
  }
  return count;
}

export function getNextCallSlot(lead) {
  for (let i = 1; i <= 4; i++) {
    if (!lead[`call${i}Date`] && !lead[`call${i}Remark`]) return i;
  }
  return 4;
}

// Compute per-day follow-up target per person based on their active leads
export function getPersonDailyTarget(leads, person) {
  const active = leads.filter((l) => {
    if (l.status === 'Won' || l.status === 'Lost') return false;
    if (person === 'All') return true;
    return l.owner === person;
  });
  const dueOrOverdue = active.filter((l) =>
    ['overdue', 'today'].includes(getFollowUpBucket(l))
  ).length;
  const doneToday = leads
    .filter((l) => (person === 'All' ? true : l.owner === person))
    .reduce((sum, l) => sum + getCallsDoneToday(l), 0);

  // Target is max of (calls due/overdue + calls already done today) or a healthy daily minimum scaled to active leads
  const scaledMin = active.length > 0 ? Math.max(1, Math.ceil(active.length * 0.5)) : 0;
  const target = Math.max(dueOrOverdue + doneToday, scaledMin);
  const remaining = Math.max(0, target - doneToday);
  const pct = target > 0 ? Math.min(100, Math.round((doneToday / target) * 100)) : 0;

  return { target, doneToday, remaining, pct, activeCount: active.length };
}

// Month helper for month-wise closed vs expected summary
export function getMonthKey(dateStr) {
  if (!dateStr || String(dateStr).length < 7) return null;
  return String(dateStr).slice(0, 7); // YYYY-MM
}

export function getMonthOffsetKey(offsetMonths = 0) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offsetMonths);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getMonthLabel(monthKey) {
  if (!monthKey) return '';
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });
}

export function getLeadClosedMonth(lead) {
  const dates = [
    lead.call4Date,
    lead.call3Date,
    lead.call2Date,
    lead.call1Date,
    lead.date,
  ].filter(Boolean);
  return getMonthKey(dates[0]);
}

export function formatINR(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatINRCompact(value) {
  const num = Number(value) || 0;
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}k`;
  return `₹${num}`;
}

export function formatDateShort(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
  });
}

export function getDayDiffFromToday(dateStr) {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  const target = new Date(y, m - 1, d);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function getFollowUpBucket(lead) {
  if (lead.status === 'Won' || lead.status === 'Lost') return 'closed';
  if (!lead.nextFollowUpDate) return 'unscheduled';
  const diff = getDayDiffFromToday(lead.nextFollowUpDate);
  if (diff === null) return 'unscheduled';
  if (diff < 0) return 'overdue';
  if (diff === 0) return 'today';
  if (diff <= 7) return 'upcoming';
  return 'later';
}

export function exportLeadsToCSV(leads) {
  const headers = [
    'Date',
    'Assigned To',
    'Customer Name',
    'Contact',
    'Variant',
    'Lead source',
    'State',
    'City/Area',
    'Ownership Type',
    'Location Type',
    'Site Condition',
    'Latest remark (auto)',
    'Calls done (auto)',
    '1st call date',
    '1st call remark',
    '2nd call date',
    '2nd call remark',
    '3rd call date',
    '3rd call remark',
    '4th call date',
    '4th call remark',
    'Next follow-up date',
    'Status',
    'Deal value (₹)',
  ];

  const escape = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = leads.map((l) => [
    l.date,
    l.owner,
    l.customerName,
    l.contact,
    l.variant,
    l.leadSource,
    l.state,
    l.cityArea,
    l.ownershipType || '',
    l.areaType || '',
    l.siteCondition || '',
    getLatestRemark(l),
    getCallsDone(l),
    l.call1Date,
    l.call1Remark,
    l.call2Date,
    l.call2Remark,
    l.call3Date,
    l.call3Remark,
    l.call4Date,
    l.call4Remark,
    l.nextFollowUpDate,
    l.status,
    l.dealValue,
  ]);

  const csv = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(',')),
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `EV_Point_CRM_Leads_${getTodayStr()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function createInitialLeads() {
  return [
    {
      id: 'EV-121',
      date: relativeDate(-46),
      owner: 'Vivek',
      customerName: 'Royal Heritage Hotel',
      contact: '9829088112',
      variant: '60kW DC Fast',
      leadSource: 'Referral',
      state: 'Rajasthan',
      cityArea: 'Jaipur / MI Road',
      ownershipType: 'Single Ownership',
      areaType: 'City Area',
      siteCondition: 'Ready / Power OK',
      call1Date: relativeDate(-45),
      call1Remark: 'Wants guest EV fast charger in portico.',
      call2Date: relativeDate(-40),
      call2Remark: 'Site survey clear, load available.',
      call3Date: relativeDate(-35),
      call3Remark: 'PO issued with full advance.',
      call4Date: relativeDate(-32),
      call4Remark: 'Installed & closed last month.',
      nextFollowUpDate: '',
      status: 'Won',
      dealValue: 1280000,
    },
    {
      id: 'EV-122',
      date: relativeDate(-42),
      owner: 'Rahul',
      customerName: 'CityLine EV Autos',
      contact: '9900456123',
      variant: '30kW DC Fast',
      leadSource: 'IndiaMART',
      state: 'Karnataka',
      cityArea: 'Bengaluru / Electronic City',
      ownershipType: 'Co-ownership',
      areaType: 'City Area',
      siteCondition: 'Ready / Power OK',
      call1Date: relativeDate(-41),
      call1Remark: 'Fleet showroom fast charger enquiry.',
      call2Date: relativeDate(-36),
      call2Remark: 'Approved final price with 1-yr AMC.',
      call3Date: relativeDate(-31),
      call3Remark: 'Deal closed & commissioned last month.',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: '',
      status: 'Won',
      dealValue: 670000,
    },
    {
      id: 'EV-119',
      date: relativeDate(0),
      owner: 'Unassigned',
      customerName: 'Bharat Auto Mall & Plaza',
      contact: '9821456701',
      variant: '60kW DC Fast',
      leadSource: 'IndiaMART',
      state: 'Maharashtra',
      cityArea: 'Navi Mumbai / Vashi',
      ownershipType: 'Co-ownership',
      areaType: 'Highway',
      siteCondition: 'Survey Pending',
      call1Date: '',
      call1Remark: '',
      call2Date: '',
      call2Remark: '',
      call3Date: '',
      call3Remark: '',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: relativeDate(0),
      status: 'New',
      dealValue: 1250000,
    },
    {
      id: 'EV-120',
      date: relativeDate(0),
      owner: 'Unassigned',
      customerName: 'Shree Sai EV Charging Point',
      contact: '9765011982',
      variant: '30kW DC Fast',
      leadSource: 'TradeIndia',
      state: 'Gujarat',
      cityArea: 'Vadodara / Alkapuri',
      ownershipType: 'Single Ownership',
      areaType: 'City Area',
      siteCondition: 'Ready / Power OK',
      call1Date: '',
      call1Remark: '',
      call2Date: '',
      call2Remark: '',
      call3Date: '',
      call3Remark: '',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: relativeDate(0),
      status: 'New',
      dealValue: 650000,
    },
    {
      id: 'EV-101',
      date: relativeDate(-14),
      owner: 'Vivek',
      customerName: 'GreenPark Residency Society',
      contact: '9820412356',
      variant: '22kW Dual AC',
      leadSource: 'Meta Ads',
      state: 'Maharashtra',
      cityArea: 'Pune / Baner',
      ownershipType: 'Co-ownership',
      areaType: 'City Area',
      siteCondition: 'Ready / Power OK',
      call1Date: relativeDate(-13),
      call1Remark: 'Chairman interested in 2 dual AC chargers for B1 parking.',
      call2Date: relativeDate(-9),
      call2Remark: '3-phase transformer load check done by electrician.',
      call3Date: relativeDate(0),
      call3Remark: 'Spoke today — society AGM approval likely this weekend.',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: relativeDate(0),
      status: 'Negotiation',
      dealValue: 370000,
    },
    {
      id: 'EV-102',
      date: relativeDate(-20),
      owner: 'Vivek',
      customerName: 'Highway King Dhaba',
      contact: '9811245678',
      variant: '60kW DC Fast',
      leadSource: 'Google Ads',
      state: 'Delhi NCR',
      cityArea: 'Gurugram / NH-48',
      ownershipType: 'Single Ownership',
      areaType: 'Highway',
      siteCondition: 'Ready / Power OK',
      call1Date: relativeDate(-19),
      call1Remark: 'Wants fast charger to attract EV highway travelers.',
      call2Date: relativeDate(-15),
      call2Remark: 'Site survey completed; 100kW LT connection feasible.',
      call3Date: relativeDate(-10),
      call3Remark: 'DISCOM approval timeline explained & revenue share discussed.',
      call4Date: relativeDate(-3),
      call4Remark: 'Advance 40% received, civil foundation started.',
      nextFollowUpDate: relativeDate(5),
      status: 'Won',
      dealValue: 1320000,
    },
    {
      id: 'EV-103',
      date: relativeDate(-8),
      owner: 'Rahul',
      customerName: 'Metro Cab EV Fleet',
      contact: '9900123498',
      variant: '120kW Highway DC',
      leadSource: 'IndiaMART',
      state: 'Karnataka',
      cityArea: 'Bengaluru / Whitefield',
      ownershipType: 'Co-ownership',
      areaType: 'City Area',
      siteCondition: 'Load Upgrade Needed',
      call1Date: relativeDate(-7),
      call1Remark: 'Depot charging for 25 electric sedans; urgent requirement.',
      call2Date: relativeDate(0),
      call2Remark: 'Asked for dual-gun CCS2 specs & warranty SLA today.',
      call3Date: '',
      call3Remark: '',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: relativeDate(-2),
      status: 'Quote Sent',
      dealValue: 2450000,
    },
    {
      id: 'EV-104',
      date: relativeDate(-11),
      owner: 'Vivek',
      customerName: 'Rajeshwar Hospitality',
      contact: '9825077889',
      variant: '30kW DC Fast',
      leadSource: 'EV Expo',
      state: 'Gujarat',
      cityArea: 'Ahmedabad / SG Highway',
      ownershipType: 'Single Ownership',
      areaType: 'Highway',
      siteCondition: 'Civil Work Pending',
      call1Date: relativeDate(-10),
      call1Remark: 'Met at EV Expo stall; wants charger for boutique hotel.',
      call2Date: relativeDate(-5),
      call2Remark: 'Parking bay photos received on WhatsApp.',
      call3Date: '',
      call3Remark: '',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: relativeDate(-1),
      status: 'Site Survey',
      dealValue: 680000,
    },
    {
      id: 'EV-105',
      date: relativeDate(-3),
      owner: 'Priya',
      customerName: 'Ananya Verma (Villa)',
      contact: '9876543210',
      variant: '7.4kW AC Wallbox',
      leadSource: 'Website',
      state: 'Uttar Pradesh',
      cityArea: 'Noida / Sector 44',
      ownershipType: 'Single Ownership',
      areaType: 'City Area',
      siteCondition: 'Ready / Power OK',
      call1Date: relativeDate(-2),
      call1Remark: 'Booked Tata Nexon EV; delivery in 15 days.',
      call2Date: '',
      call2Remark: '',
      call3Date: '',
      call3Remark: '',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: relativeDate(0),
      status: 'Contacted',
      dealValue: 78000,
    },
    {
      id: 'EV-106',
      date: relativeDate(-16),
      owner: 'Amit',
      customerName: 'Sunrise Tech Park',
      contact: '9444011223',
      variant: '60kW DC Fast',
      leadSource: 'Channel Partner',
      state: 'Tamil Nadu',
      cityArea: 'Chennai / OMR',
      ownershipType: 'Co-ownership',
      areaType: 'City Area',
      siteCondition: 'Ready / Power OK',
      call1Date: relativeDate(-15),
      call1Remark: 'Admin team requested proposal for employee EV parking.',
      call2Date: relativeDate(-11),
      call2Remark: 'Technical call completed with facility head.',
      call3Date: relativeDate(-6),
      call3Remark: 'Commercial quote sent for 60kW + 2x 7.4kW combo.',
      call4Date: relativeDate(-1),
      call4Remark: 'Procurement asked for 5% bulk discount.',
      nextFollowUpDate: relativeDate(0),
      status: 'Negotiation',
      dealValue: 1480000,
    },
    {
      id: 'EV-107',
      date: relativeDate(-1),
      owner: 'Vivek',
      customerName: 'Karan Mehta',
      contact: '9829012399',
      variant: '3.3kW AC Home',
      leadSource: 'Meta Ads',
      state: 'Rajasthan',
      cityArea: 'Jaipur / Vaishali Nagar',
      ownershipType: 'Single Ownership',
      areaType: 'City Area',
      siteCondition: 'Survey Pending',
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
      dealValue: 35000,
    },
    {
      id: 'EV-108',
      date: relativeDate(-24),
      owner: 'Rahul',
      customerName: 'Deccan EV Motors',
      contact: '9849055441',
      variant: '30kW DC Fast',
      leadSource: 'Referral',
      state: 'Telangana',
      cityArea: 'Hyderabad / Gachibowli',
      ownershipType: 'Single Ownership',
      areaType: 'City Area',
      siteCondition: 'Ready / Power OK',
      call1Date: relativeDate(-23),
      call1Remark: 'Referred by Highway King owner; showroom fast charger.',
      call2Date: relativeDate(-18),
      call2Remark: 'Site inspected, earthing pit quote approved.',
      call3Date: relativeDate(-12),
      call3Remark: 'PO issued with 50% advance via NEFT.',
      call4Date: relativeDate(-5),
      call4Remark: 'Installed & commissioned successfully. Happy client.',
      nextFollowUpDate: '',
      status: 'Won',
      dealValue: 695000,
    },
    {
      id: 'EV-109',
      date: relativeDate(-12),
      owner: 'Priya',
      customerName: 'Emerald Mall Management',
      contact: '9822334455',
      variant: '120kW Highway DC',
      leadSource: 'Google Ads',
      state: 'Maharashtra',
      cityArea: 'Mumbai / Thane West',
      ownershipType: 'Co-ownership',
      areaType: 'Highway',
      siteCondition: 'Load Upgrade Needed',
      call1Date: relativeDate(-11),
      call1Remark: 'Interested in basement public charging hub.',
      call2Date: relativeDate(-6),
      call2Remark: 'Fire NOC & ventilation guidelines reviewed.',
      call3Date: relativeDate(-2),
      call3Remark: 'CFO reviewing 3-year ROI projection sheet.',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: relativeDate(12),
      status: 'Quote Sent',
      dealValue: 2350000,
    },
    {
      id: 'EV-110',
      date: relativeDate(-6),
      owner: 'Vivek',
      customerName: 'Shivam Logistics Hub',
      contact: '9717098765',
      variant: '30kW DC Fast',
      leadSource: 'IndiaMART',
      state: 'Delhi NCR',
      cityArea: 'Faridabad / IMT',
      ownershipType: 'Co-ownership',
      areaType: 'Highway',
      siteCondition: 'Civil Work Pending',
      call1Date: relativeDate(-5),
      call1Remark: 'Wants 2x 30kW DC chargers for EV cargo vans.',
      call2Date: relativeDate(-1),
      call2Remark: 'Asked for EMI/lease financing option.',
      call3Date: '',
      call3Remark: '',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: relativeDate(-1),
      status: 'Quote Sent',
      dealValue: 1300000,
    },
    {
      id: 'EV-111',
      date: relativeDate(-19),
      owner: 'Amit',
      customerName: 'BlueBell Apartments',
      contact: '9898112200',
      variant: '22kW Dual AC',
      leadSource: 'Cold Outreach',
      state: 'Gujarat',
      cityArea: 'Surat / Vesu',
      ownershipType: 'Co-ownership',
      areaType: 'City Area',
      siteCondition: 'Survey Pending',
      call1Date: relativeDate(-18),
      call1Remark: 'Secretary asked to email brochure.',
      call2Date: relativeDate(-12),
      call2Remark: 'Budget postponed until next society AGM.',
      call3Date: relativeDate(-7),
      call3Remark: 'Committee chose local low-cost vendor instead.',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: '',
      status: 'Lost',
      dealValue: 190000,
    },
    {
      id: 'EV-112',
      date: relativeDate(-4),
      owner: 'Vivek',
      customerName: 'Vikas Malhotra',
      contact: '9810033445',
      variant: '7.4kW AC Wallbox',
      leadSource: 'Referral',
      state: 'Delhi NCR',
      cityArea: 'New Delhi / Vasant Kunj',
      ownershipType: 'Single Ownership',
      areaType: 'City Area',
      siteCondition: 'Ready / Power OK',
      call1Date: relativeDate(-3),
      call1Remark: 'Buying MG ZS EV; wants wallbox + MCB box installed.',
      call2Date: '',
      call2Remark: '',
      call3Date: '',
      call3Remark: '',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: relativeDate(3),
      status: 'Site Survey',
      dealValue: 82000,
    },
    {
      id: 'EV-113',
      date: relativeDate(-28),
      owner: 'Rahul',
      customerName: 'Saffron Resort & Spa',
      contact: '9829566778',
      variant: '22kW Dual AC',
      leadSource: 'Website',
      state: 'Rajasthan',
      cityArea: 'Udaipur / Fateh Sagar',
      ownershipType: 'Single Ownership',
      areaType: 'Highway',
      siteCondition: 'Ready / Power OK',
      call1Date: relativeDate(-27),
      call1Remark: 'Luxury resort wants guest EV charging amenity.',
      call2Date: relativeDate(-22),
      call2Remark: 'Placement near valet porch finalized.',
      call3Date: relativeDate(-16),
      call3Remark: 'Quote approved by GM.',
      call4Date: relativeDate(-9),
      call4Remark: 'Installation complete, QR payment active.',
      nextFollowUpDate: '',
      status: 'Won',
      dealValue: 215000,
    },
    {
      id: 'EV-114',
      date: relativeDate(-2),
      owner: 'Priya',
      customerName: 'Apex Diagnostic Centre',
      contact: '9845099881',
      variant: '7.4kW AC Wallbox',
      leadSource: 'Meta Ads',
      state: 'Karnataka',
      cityArea: 'Bengaluru / Indiranagar',
      ownershipType: 'Single Ownership',
      areaType: 'City Area',
      siteCondition: 'Survey Pending',
      call1Date: relativeDate(0),
      call1Remark: 'Callback requested after 5 PM to discuss parking space.',
      call2Date: '',
      call2Remark: '',
      call3Date: '',
      call3Remark: '',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: relativeDate(0),
      status: 'Contacted',
      dealValue: 76000,
    },
    {
      id: 'EV-115',
      date: relativeDate(-15),
      owner: 'Vivek',
      customerName: 'Grand Horizon Plaza',
      contact: '9820776655',
      variant: '60kW DC Fast',
      leadSource: 'Channel Partner',
      state: 'Maharashtra',
      cityArea: 'Nagpur / Wardha Road',
      ownershipType: 'Co-ownership',
      areaType: 'Highway',
      siteCondition: 'Ready / Power OK',
      call1Date: relativeDate(-14),
      call1Remark: 'Commercial complex owner exploring revenue-share EV hub.',
      call2Date: relativeDate(-9),
      call2Remark: 'Shared load sanction letter copy.',
      call3Date: relativeDate(-4),
      call3Remark: 'Legal team checking 5-year site lease clause.',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: relativeDate(16),
      status: 'Negotiation',
      dealValue: 1290000,
    },
    {
      id: 'EV-116',
      date: relativeDate(-7),
      owner: 'Amit',
      customerName: 'Noida Express Petrol Pump',
      contact: '9911088776',
      variant: '60kW DC Fast',
      leadSource: 'Cold Outreach',
      state: 'Uttar Pradesh',
      cityArea: 'Noida / Expressway',
      ownershipType: 'Single Ownership',
      areaType: 'Highway',
      siteCondition: 'Load Upgrade Needed',
      call1Date: relativeDate(-6),
      call1Remark: 'Dealer wants to add DC charger under IOCL EV guideline.',
      call2Date: relativeDate(-2),
      call2Remark: 'Asked for canopy clearance & electrical drawing.',
      call3Date: '',
      call3Remark: '',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: relativeDate(-3),
      status: 'Site Survey',
      dealValue: 1250000,
    },
    {
      id: 'EV-117',
      date: relativeDate(-22),
      owner: 'Priya',
      customerName: 'Dr. Sneha Kulkarni',
      contact: '9823044556',
      variant: '7.4kW AC Wallbox',
      leadSource: 'Google Ads',
      state: 'Maharashtra',
      cityArea: 'Pune / Kothrud',
      ownershipType: 'Single Ownership',
      areaType: 'City Area',
      siteCondition: 'Ready / Power OK',
      call1Date: relativeDate(-21),
      call1Remark: 'Personal clinic parking wallbox.',
      call2Date: relativeDate(-17),
      call2Remark: 'Cable run length measured (18 meters).',
      call3Date: relativeDate(-11),
      call3Remark: 'Final bill paid via UPI; handover done.',
      call4Date: '',
      call4Remark: '',
      nextFollowUpDate: '',
      status: 'Won',
      dealValue: 86000,
    },
    {
      id: 'EV-118',
      date: relativeDate(0),
      owner: 'Vivek',
      customerName: 'TechNova Coworking',
      contact: '9848011229',
      variant: '22kW Dual AC',
      leadSource: 'EV Expo',
      state: 'Telangana',
      cityArea: 'Hyderabad / Madhapur',
      ownershipType: 'Co-ownership',
      areaType: 'City Area',
      siteCondition: 'Survey Pending',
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
      dealValue: 195000,
    },
  ];
}

export function createInitialFieldVisits() {
  return [
    {
      id: 'FV-201',
      date: relativeDate(-1),
      owner: 'Vivek',
      clientName: 'Highway King Dhaba',
      location: 'NH-48, Gurugram Exit 12',
      purpose: 'Installation Check',
      areaType: 'Highway',
      ownershipType: 'Single Ownership',
      siteCondition: 'Ready / Power OK',
      notes: 'Civil foundation completed, earthing pit ready for charger mount.',
      lat: 28.4595,
      lng: 77.0266,
      gpsAccuracy: 12,
      mapLink: 'https://www.google.com/maps?q=28.4595,77.0266',
      photoUrl: '',
    },
    {
      id: 'FV-202',
      date: relativeDate(0),
      owner: 'Vivek',
      clientName: 'Rajeshwar Hospitality',
      location: 'SG Highway, Ahmedabad',
      purpose: 'Site Survey',
      areaType: 'Highway',
      ownershipType: 'Single Ownership',
      siteCondition: 'Civil Work Pending',
      notes: 'Measured 25m cable run from LT room to front parking bay.',
      lat: 23.0225,
      lng: 72.5714,
      gpsAccuracy: 18,
      mapLink: 'https://www.google.com/maps?q=23.0225,72.5714',
      photoUrl: '',
    },
    {
      id: 'FV-203',
      date: relativeDate(-2),
      owner: 'Rahul',
      clientName: 'Metro Cab EV Fleet',
      location: 'Whitefield Depot, Bengaluru',
      purpose: 'Power Load Check',
      areaType: 'City Area',
      ownershipType: 'Co-ownership',
      siteCondition: 'Load Upgrade Needed',
      notes: 'Current 80kW load insufficient for 120kW DC; BESCOM upgrade needed.',
      lat: 12.9698,
      lng: 77.75,
      gpsAccuracy: 15,
      mapLink: 'https://www.openstreetmap.org/?mlat=12.9698&mlon=77.75#map=16/12.9698/77.75',
      photoUrl: '',
    },
    {
      id: 'FV-204',
      date: relativeDate(-3),
      owner: 'Priya',
      clientName: 'Emerald Mall Management',
      location: 'Thane West, Mumbai',
      purpose: 'Client Demo',
      areaType: 'Highway',
      ownershipType: 'Co-ownership',
      siteCondition: 'Load Upgrade Needed',
      notes: 'Walked mall admin through RFID app & revenue share model.',
      lat: 19.2183,
      lng: 72.9781,
      gpsAccuracy: 20,
      mapLink: 'https://www.google.com/maps?q=19.2183,72.9781',
      photoUrl: '',
    },
    {
      id: 'FV-205',
      date: relativeDate(-4),
      owner: 'Amit',
      clientName: 'Noida Express Petrol Pump',
      location: 'Noida Expressway KM-9',
      purpose: 'Site Survey',
      areaType: 'Highway',
      ownershipType: 'Single Ownership',
      siteCondition: 'Load Upgrade Needed',
      notes: 'Canopy clearance OK; electrical drawing requested by dealer.',
      lat: 28.5355,
      lng: 77.391,
      gpsAccuracy: 14,
      mapLink: 'https://www.google.com/maps?q=28.5355,77.391',
      photoUrl: '',
    },
    {
      id: 'FV-206',
      date: relativeDate(-5),
      owner: 'Vivek',
      clientName: 'GreenPark Residency Society',
      location: 'Baner Road, Pune',
      purpose: 'Price Discussion',
      areaType: 'City Area',
      ownershipType: 'Co-ownership',
      siteCondition: 'Ready / Power OK',
      notes: 'Basement B1 parking fits 2 dual AC chargers comfortably.',
      lat: 18.559,
      lng: 73.7868,
      gpsAccuracy: 10,
      mapLink: 'https://www.google.com/maps?q=18.559,73.7868',
      photoUrl: '',
    },
  ];
}

export function createInitialOfficeVisits() {
  return [
    {
      id: 'OV-301',
      date: relativeDate(0),
      clientName: 'Rohan Deshmukh',
      contact: '9822100456',
      fromWhere: 'Pune · IndiaMART',
      purpose: 'Quotation Discussion',
      metWith: 'Vivek',
      conclusion: 'Interested in 60kW DC. Asked for revised EMI breakup by tomorrow.',
    },
    {
      id: 'OV-302',
      date: relativeDate(-1),
      clientName: 'Kiran Patel (Hotel Owner)',
      contact: '9898077654',
      fromWhere: 'Surat · Referral',
      purpose: 'Charger Demo',
      metWith: 'Rahul',
      conclusion: 'Liked live 30kW DC demo. Site survey booked for next week.',
    },
    {
      id: 'OV-303',
      date: relativeDate(-3),
      clientName: 'Meera Nair',
      contact: '9444123987',
      fromWhere: 'Chennai · Website',
      purpose: 'Dealership Talk',
      metWith: 'Amit',
      conclusion: 'Wants channel partner pricing for Tamil Nadu region.',
    },
    {
      id: 'OV-304',
      date: relativeDate(-4),
      clientName: 'Sandeep Agarwal',
      contact: '9811099223',
      fromWhere: 'Faridabad · Justdial',
      purpose: 'Product Enquiry',
      metWith: 'Vivek',
      conclusion: 'Compared 22kW AC vs 30kW DC; leaning toward 30kW DC.',
    },
    {
      id: 'OV-305',
      date: relativeDate(-6),
      clientName: 'Dr. Sneha Kulkarni',
      contact: '9823044556',
      fromWhere: 'Pune · Google Ads',
      purpose: 'Agreement / Payment',
      metWith: 'Priya',
      conclusion: 'Paid full amount via UPI and confirmed installation date.',
    },
  ];
}

export function createInitialQuotes() {
  return [
    {
      id: 'QT-401',
      sentDate: relativeDate(-4),
      owner: 'Vivek',
      clientName: 'GreenPark Residency Society',
      variant: '22kW Dual AC',
      quotedPrice: 390000,
      finalPrice: 370000,
      negotiableTerms: '5% society discount, free 1-year AMC & RFID cards',
      sentVia: 'WhatsApp',
      status: 'Negotiating',
    },
    {
      id: 'QT-402',
      sentDate: relativeDate(-10),
      owner: 'Vivek',
      clientName: 'Highway King Dhaba',
      variant: '60kW DC Fast',
      quotedPrice: 1380000,
      finalPrice: 1320000,
      negotiableTerms: '40% advance, free branding board, 2-year warranty',
      sentVia: 'In-Person',
      status: 'Approved',
    },
    {
      id: 'QT-403',
      sentDate: relativeDate(-3),
      owner: 'Rahul',
      clientName: 'Metro Cab EV Fleet',
      variant: '120kW Highway DC',
      quotedPrice: 2550000,
      finalPrice: 2450000,
      negotiableTerms: 'Bulk fleet rate, SLA uptime 98%, staggered payment',
      sentVia: 'Email',
      status: 'Sent',
    },
    {
      id: 'QT-404',
      sentDate: relativeDate(-2),
      owner: 'Priya',
      clientName: 'Emerald Mall Management',
      variant: '120kW Highway DC',
      quotedPrice: 2400000,
      finalPrice: 2350000,
      negotiableTerms: 'Revenue share 70:30 option, 3-year maintenance included',
      sentVia: 'PDF Link',
      status: 'Sent',
    },
    {
      id: 'QT-405',
      sentDate: relativeDate(-6),
      owner: 'Amit',
      clientName: 'Sunrise Tech Park',
      variant: '60kW DC Fast',
      quotedPrice: 1550000,
      finalPrice: 1480000,
      negotiableTerms: '5% corporate discount on combo (60kW + 2x 7.4kW)',
      sentVia: 'Email',
      status: 'Negotiating',
    },
    {
      id: 'QT-406',
      sentDate: relativeDate(-1),
      owner: 'Vivek',
      clientName: 'Shivam Logistics Hub',
      variant: '30kW DC Fast',
      quotedPrice: 1350000,
      finalPrice: 1300000,
      negotiableTerms: '2x unit discount, EMI/lease option under review',
      sentVia: 'WhatsApp',
      status: 'Negotiating',
    },
  ];
}
