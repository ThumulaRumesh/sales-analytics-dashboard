# Sales Analytics Dashboard

An interactive sales analytics dashboard with charts, KPI cards, a transaction ledger, and a price elasticity simulator — plus the ability to upload your own CSV file for instant analysis of custom data.

## How It Works

**Dashboard & Charts:** Pre-loaded sample transaction data is visualized through summary stat cards, charts, and a sortable/filterable transaction table.

**Custom CSV Upload:** Users can drag-and-drop or upload their own `.csv` file, which is parsed client-side and automatically analyzed and visualized — no server processing or AI involved in this feature.

**What-If Pricing Simulator:** Models the business impact of price changes using the economic concept of **price elasticity of demand** — how sensitive customer demand is to a price change. For a chosen elasticity coefficient (e.g. -1.2, typical for retail apparel) and a price adjustment (e.g. +20%), the simulator calculates:
demand change % = price change % × elasticity coefficient
and projects the resulting units sold and total revenue, comparing it against the original baseline — letting you explore whether a price change would likely increase or decrease overall revenue. This calculation is plain JavaScript math, not an AI call.

## Tech Stack

React, TypeScript, Vite, Tailwind CSS, Recharts (or relevant chart library)

## Build Note

This project was built using **Google AI Studio** (Gemini-powered "vibe coding") as part of the [Google AI Essentials specialization on Coursera](https://www.coursera.org/account/accomplishments/specialization/OSI4NWJIFLU1). The feature set and data logic (especially the elasticity simulator) were directed and reviewed by me; the implementation code was AI-generated and iterated on through AI Studio.

## Live Demo

[sales-analytics-dashboard-1055492578451.asia-southeast1.run.app](https://sales-analytics-dashboard-1055492578451.asia-southeast1.run.app)

## How to Run

1. Install dependencies: `npm install`
2. Set `GEMINI_API_KEY` in a `.env.local` file (see `.env.example`) — only needed if AI-powered features are added later
3. Run: `npm run dev`