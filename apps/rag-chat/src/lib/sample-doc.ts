/**
 * Fictional sample document so the demo works instantly. Written for this
 * project; any resemblance to a real company's policy is coincidental.
 */
export const SAMPLE_DOC = {
  name: "Northwind Labs – Remote Work & Expenses Policy (sample).md",
  text: `# Northwind Labs Remote Work & Expenses Policy

Version 3.2. Owner: People Operations. This is a fictional sample document.

## 1. Eligibility

All full-time employees who have completed their 60-day onboarding period may work remotely up to four days per week. Contractors follow the terms in their individual agreements. Employees in customer-facing support roles must coordinate remote days with their team lead so that at least two people are on site during business hours.

## 2. Core hours and availability

Core collaboration hours are 10:00 to 15:00 in the employee's home office time zone. Outside core hours, employees may schedule work flexibly. Status in the team chat tool should be kept up to date, and calendar blocks should be used for focus time.

## 3. Home office stipend

Each eligible employee receives a one-time home office stipend of 600 EUR for a desk, chair, monitor or similar equipment. Equipment bought with the stipend belongs to the employee. In addition, a monthly internet allowance of 35 EUR is paid with salary. Receipts for the stipend must be submitted within 90 days of purchase.

## 4. Travel and expenses

Travel to the main office for planned team weeks is reimbursed. Economy class is required for flights under six hours; premium economy is allowed for longer flights. Hotel costs are reimbursed up to 160 EUR per night in most cities and up to 220 EUR per night in London, Paris and Zurich. Meals during business travel are covered by a daily allowance of 45 EUR. Expense reports must be filed within 30 days, and any single expense above 500 EUR requires pre-approval from a director.

## 5. Security requirements

Company laptops must use full-disk encryption and the approved VPN when connecting from public networks. Confidential documents must not be printed at home. Lost or stolen devices must be reported to the security team within 24 hours at security@northwind.example.

## 6. Working from another country

Employees may work from another country for up to 20 working days per calendar year, subject to manager approval and a tax and immigration check by People Operations. Requests must be submitted at least three weeks in advance.

## 7. Questions

Questions about this policy can be sent to people-ops@northwind.example. The policy is reviewed every twelve months.`,
} as const;

export const SAMPLE_QUESTIONS = [
  "How much is the home office stipend?",
  "What is the hotel limit in Zurich?",
  "How long can I work from another country?",
] as const;
