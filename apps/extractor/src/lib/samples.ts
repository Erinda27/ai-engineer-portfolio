import type { SchemaId } from "./schemas";

/** Fictional sample inputs so every schema can be tried with one click. */
export const SAMPLES: Record<SchemaId, string> = {
  invoice: `BRIGHTLEAF DESIGN STUDIO
14 Canal Street, Leeds LS1 4AB
billing@brightleaf.example

INVOICE #INV-2026-0142
Issue date: 3 October 2026
Due date: 2 November 2026

Bill to: Harbour Coffee Ltd (accounts@harbourcoffee.example)

Description                     Qty   Unit price    Amount
Logo redesign                     1      1,200.00   1,200.00
Brand guidelines (PDF)            1        450.00     450.00
Social media templates            6         35.00     210.00

Subtotal: 1,860.00
VAT (20%): 372.00
Total due: GBP 2,232.00

Thank you for your business!`,
  resume: `Jordan Rivera
Senior Data Engineer · Lisbon, Portugal
jordan.rivera@example.com · +351 912 345 678

SKILLS
Python, SQL, Apache Spark, dbt, Airflow, AWS, Terraform

EXPERIENCE
Senior Data Engineer, Tidewater Analytics (2022 – present)
- Rebuilt the batch pipeline on Spark, cutting nightly runtime from 6h to 90 min
- Introduced dbt tests and data contracts across 40+ models

Data Engineer, Northwind Retail (2019 – 2022)
- Built the company's first event-streaming platform on Kafka
- Mentored three junior engineers

EDUCATION
MSc Computer Science, University of Porto, 2019
BSc Mathematics, University of Coimbra, 2017`,
  email: `From: Priya Shah <priya.shah@acme.example>
To: ops-team@acme.example, sam@acme.example
Subject: URGENT: Warehouse scanner outage – need fix before Friday
Date: Mon, 12 Oct 2026 09:14:00 +0100

Hi team,

Since this morning about half of the handheld scanners in Warehouse B can't sync with the inventory system. Pickers are falling back to paper, which is slowing dispatch.

Sam, could you check the Wi-Fi access points in aisles 10–18 today? Ops team, please open a ticket with the scanner vendor and ask for a replacement batch by Thursday.

We have the big retail order going out on Friday, so this really needs to be fixed by then.

Thanks,
Priya`,
};
