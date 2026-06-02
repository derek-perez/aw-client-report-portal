# AW Client Report Portal - MVP V1

A high-performance internal portal designed for financial planning teams to capture quarterly client financial data, execute automated deterministic math, and generate pixel-perfect executive PDF reports in minutes instead of a full day[cite: 1].

## 🚀 Core Architecture & Tech Stack
To maximize velocity and eliminate unnecessary compute overhead within the 2-hour constraint, the system leverages a lightweight, production-ready stack[cite: 1]:
* **Backend:** Node.js + Express for fast, predictable data routing and deterministic mathematical processing[cite: 1].
* **Frontend:** Vanilla HTML5, CSS3, and JavaScript to deliver a clean, responsive data-entry interface with zero framework overhead[cite: 1].
* **State Management:** Localized, schema-compliant JSON structure representing the core CRM entities for high-speed local processing[cite: 1].

---

## 📐 Implemented Financial Logic & Business Rules
The application completely eliminates manual calculation errors by enforcing strict, pre-programmed financial constraints outlined by the planning team[cite: 1]:
* **SACS Excess Equation:** Computed directly as $\text{Inflow (Net Salary)} - \text{Outflow (Agreed Budget)} = \text{Monthly Excess}$[cite: 1].
* **Private Reserve Target:** Mathematically locked at $(6 \times \text{Monthly Expenses}) + \text{Total Insurance Deductibles}$[cite: 1].
* **TCC Symmetry & Aggregation:** Automatically splits retirement packages into separate columns for dynamic couple profiles (Client 1 / Client 2), summing balances independently[cite: 1].
* **Net Worth Architecture:** Grand Total Net Worth cleanly aggregates both Retirement Totals, Non-Retirement Liquid accounts, and Trust/Real Estate values[cite: 1].
* **Compliance Isolation:** Liabilities are calculated and displayed in an isolated reference module at the bottom. Per compliance constraints, they are **never** subtracted from the Net Worth[cite: 1].

---

## 🔍 PRD Gap Analysis & Engineering Solutions
Part of the evaluation involved identifying informational gaps within the initial Product Requirements Document and applying professional judgment[cite: 1]:
1. **Insurance Deductibles Schema:** The PRD required the Private Reserve Target to include insurance deductibles, but the static onboarding profile lacked fields for them[cite: 1]. **Solution:** Extended the client data model to include dedicated fields for insurance structures to ensure mathematical accuracy[cite: 1].
2. **Canva API Volatility vs. Native PDF:** The document noted conflicting user feedback regarding Canva export vs. portal automation[cite: 1]. **Solution:** Prioritized a stable, fixed-layout native PDF generation engine to ensure a reliable "one-click" experience matching the firm's strict formatting standards[cite: 1].
3. **V1 Manual Overrides:** To safeguard against unreliable external APIs (like stale RightCapital feeds), all financial node values act as clean manual overrides, ensuring full operational autonomy for the team[cite: 1].

---

## 🛠️ Installation & Getting Started

Follow these steps to run the environment locally:

1. Clone the repository:
```bash
   git clone <your-repository-url>
```
2. Navigate tp the prpject roof:
```bash
   cd aw-client-report-portal
```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the local development server:
   ```bash
   npm start
   ```
5. Open your browser and navigate to http://localhost:3000.

---

Generated with 💡 by an AI-Augmented Software Engineer.
