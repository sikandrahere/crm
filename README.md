# VoltGrid CRM — EV Point Implementation Dashboard (Demo)

React + Vite demo CRM built for EV charging point lead generation, tracking, call logs, and follow-ups — preloaded with 18 realistic hardcoded leads and persisted in `localStorage`.

## Run locally

```powershell
cd d:\crm
npm install
npm run dev
```

## Included Features
- **Analytics**: KPI cards, Lead Generation by Source (Leads vs Won), Pipeline Stage Funnel, EV Charger Variant Demand (AC/DC), State-wise Distribution, Sales Exec Performance (`Vivek`, `Rahul`, `Priya`, `Amit`), and High-Value Active Deals.
- **All Leads Master Sheet**: Matches your exact columns (`Date`, `Vivek`, `Customer Name`, `Contact`, `Variant`, `Lead source`, `State`, `City/Area`, `Latest remark (auto)`, `Calls done (auto)`, `1st–4th call date & remark`, `Next follow-up date`, `Status`, `Deal value (₹)`), with filters, sorting, sticky columns, call-column toggle, and CSV export.
- **Follow-ups Tracker**: Smart Overdue / Due Today / Next 7 Days / All Active buckets with inline one-click Call Logging (`1st → 2nd → 3rd → 4th`), `+2d Snooze`, `Dial` link, and Exec filter.
- **Add / Edit Lead Form**: Auto-suggests EV charger deal value by variant, validates inputs, and previews `Latest remark (auto)` & `Calls done (auto)` live.
- **Reset Demo Data**: Restores the initial 18 hardcoded leads anytime from the sidebar footer.
