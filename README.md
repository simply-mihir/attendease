<div align="center">
  <h1> AttendEase — Smart Attendance Tracker</h1>
  <p>
    <b>A production-grade, full-stack attendance tracking platform with real-time analytics, automated Telegram/Push notifications, and predictive simulation capabilities.</b>
  </p>
  <p>
    <a href="https://attendease-c7wl.vercel.app">
      <img src="https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo">
    </a>
    <a href="https://github.com/simply-mihir/attendease/releases">
      <img src="https://img.shields.io/badge/Latest_Release-v1.2.0-2ea44f?style=for-the-badge&logo=github&logoColor=white" alt="Latest Release">
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/License-Restricted-red?style=for-the-badge" alt="License">
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-14-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js">
    <img src="https://img.shields.io/badge/React-18-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React">
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
    <img src="https://img.shields.io/badge/PostgreSQL-316192?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
    <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase">
    <img src="https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma">
    <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind">
    <img src="https://img.shields.io/badge/NextAuth.js-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="NextAuth">
    <img src="https://img.shields.io/badge/Google_OAuth-4285F4?style=flat-square&logo=google&logoColor=white" alt="Google">
    <img src="https://img.shields.io/badge/GitHub_OAuth-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub">
    <img src="https://img.shields.io/badge/Zustand-443E38?style=flat-square&logo=react&logoColor=white" alt="Zustand">
    <img src="https://img.shields.io/badge/Recharts-22B5BF?style=flat-square&logo=react&logoColor=white" alt="Recharts">
    <img src="https://img.shields.io/badge/Telegram_API-2CA5E0?style=flat-square&logo=telegram&logoColor=white" alt="Telegram">
    <img src="https://img.shields.io/badge/Resend-000000?style=flat-square&logo=maildotru&logoColor=white" alt="Resend">
    <img src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel">
    <img src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js">
    <img src="https://img.shields.io/badge/PWA-5A0FC8?style=flat-square&logo=pwa&logoColor=white" alt="PWA">
    <img src="https://img.shields.io/badge/Web_Push_API-5A0FC8?style=flat-square&logo=googlechrome&logoColor=white" alt="Web Push">
    <img src="https://img.shields.io/badge/OpenRouter_AI-000000?style=flat-square&logo=openai&logoColor=white" alt="OpenRouter">
    <img src="https://img.shields.io/badge/Google_Gemini-8E75B2?style=flat-square&logo=googlebard&logoColor=white" alt="Gemini">
    <img src="https://img.shields.io/badge/Vercel_Cron-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel Cron">
    <img src="https://img.shields.io/badge/Zod-3E67B1?style=flat-square&logo=zod&logoColor=white" alt="Zod">
    <img src="https://img.shields.io/badge/SWR-000000?style=flat-square&logo=vercel&logoColor=white" alt="SWR">
    <img src="https://img.shields.io/badge/SheetJS-00A651?style=flat-square&logo=microsoftexcel&logoColor=white" alt="SheetJS">
    <img src="https://img.shields.io/badge/Lucide_Icons-F28B82?style=flat-square&logo=lucide&logoColor=white" alt="Lucide">
  </p>

  <img src="docs/images/overview.png" alt="AttendEase dashboard — overall attendance, subject stats, danger-zone alerts, and streak badges" width="900">
</div>

---

**AttendEase** is an enterprise-grade academic tracker built around four architectural pillars:

1.  **Monolithic Next.js Architecture** for seamless server-side rendering and strict end-to-end type safety.
2.  **Serverless Cron Jobs** for automated, background dispatching of daily briefs and pre-class alerts.
3.  **Comprehensive Predictive Analytics** — a "What-If" simulator, a multi-subject skip optimizer, and a semester-end forecast, all projecting the impact of future attendance decisions.
4.  **Conversational AI Layer** — a hybrid offline-classifier + LLM chatbot that lets every core action (marking attendance, rescheduling, analytics) be driven by natural language or voice.

The service is highly scalable, fully containerized, and surfaces a sophisticated dark-mode glassmorphic user interface.

---

## Table of Contents

1. [Key Features](#1-key-features)
   - 1.1 [Screenshots](#11-screenshots)
   - 1.2 [Mobile Experience](#12-mobile-experience)
2. [System Architecture](#2-system-architecture)
3. [Flow Diagrams](#3-flow-diagrams)
   - 3.1 [User Interaction Workflow](#31-user-interaction-workflow)
   - 3.2 [Background Notification Pipeline](#32-background-notification-pipeline)
   - 3.3 [AI Chatbot Command Processing](#33-ai-chatbot-command-processing)
   - 3.4 [Multi-Profile & Semester Data Isolation](#34-multi-profile--semester-data-isolation)
4. [Database Schema](#4-database-schema)
5. [Quick Start — Local Development](#5-quick-start--local-development)
6. [Project Structure](#6-project-structure)
7. [Environment Configuration](#7-environment-configuration)
8. [Production Deployment Guide](#8-production-deployment-guide)
9. [License](#9-license)

---

## 1. Key Features

### Attendance & Academic Management
-  **Centralized Dashboard** — A comprehensive daily overview displaying scheduled classes and immediate actionable modules (Quick Mark), with live overall %, subject count, streak, and at-risk subject counters.
-  **Subject Administration** — Color-coded subject categorization, complex recurring schedules, per-subject minimum-attendance thresholds, and full archive/restore support for subjects from past semesters.
-  **Multi-Profile Degree Tracking** — Manage multiple degree programs (e.g. a double major, or a diploma-to-degree transition) as fully isolated profiles, each with its own semesters, subjects, schedules, and statistics — switching profiles instantly re-scopes the entire app.
-  **Semester Management** — Multi-semester tracking, allowing users to transition between academic terms seamlessly while retaining historical data.
-  **Exam Period Awareness** — Define exam date ranges per subject. The dashboard automatically swaps "Today's Classes" for an exam countdown with well-wishes, and exams factor directly into streak calculations, the Calendar, and the attendance heatmap.
-  **Precision Tracking** — Mark attendance as Present, Absent, Late, or Excused (medical leave/holiday), paired with a full audit log (`AuditLog`) of every historical edit, who/when/old-value → new-value.
-  **Schedule Overrides** — Reschedule, cancel, add an extra class, or swap two subjects for a specific date without touching the recurring weekly timetable.
-  **Interactive Calendar** — Dedicated week and month views with color-coded status dots and schedule-override indicators for at-a-glance historical attendance tracking.
-  **Medical Leave Bulk Excusal** — Mark an entire date range as excused across some or all subjects in a single action, for sick days, emergencies, or planned absences.
-  **Academic Reminders** — Comprehensive tracking for assignments, exams, extra classes, and general to-dos, with priority levels (low/medium/high) and per-channel alert toggles.
-  **Data Import / Export Engine** — Import schedules and attendance history from Excel (`.xlsx`)/CSV, or by snapping a photo of a printed timetable (AI-powered OCR auto-extracts subjects, days, and times); export the full attendance history (or a single subject's) back out as CSV at any time.

### AI & Predictive Intelligence
-  **AI Chatbot Assistant** — A floating assistant that understands natural-language commands ("mark all present", "cancel my 9 AM class", "can I bunk 3 classes?"), with voice input via the Web Speech API. A fast offline classifier resolves common requests instantly; an LLM (via OpenRouter / Google Gemini) handles complex, chained, or date-sensitive ones — see [3.3](#33-ai-chatbot-command-processing) for the full pipeline.
-  **Predictive Modeling (Simulator)** — A "what-if" computational engine that projects the statistical impact of attending or missing a chosen number of future classes for a subject.
-  **Smart Skip Optimizer** — Computes the maximum number of classes that can safely be skipped *across all subjects simultaneously*, while staying above every subject's individual minimum threshold.
-  **Attendance Forecast** — Projects each subject's attendance percentage through semester end using historical day-of-week attendance patterns, flagging subjects unlikely to pass and identifying consistently weak days.
-  **Deficit Calculator & Goal Mode** — Computes exact thresholds for maximum permissible absences or classes needed to recover from a deficit, or set a single overall target (or a custom per-subject target) and get a daily action plan of exactly which classes to attend.

### Gamification & Social
-  **Streaks & Badges** — Tracks daily attendance streaks and unlocks streak, milestone, and special-achievement badges, with dynamic progress bars toward the next one.
-  **Achievements Dashboard** — A dedicated page to browse all earned and locked badges by category (Streak / Milestone / Special), with total classes attended and current streak at a glance.
-  **Social Study Groups** — Create or join friend groups via a shareable 6-character code, compare members' overall attendance side-by-side, and send a "nudge" to a lagging friend.

### Notifications & Integrations
-  **Telegram Integration** — Leverages the Telegram Bot API to deliver zero-cost, unlimited pre-class alerts, attendance danger warnings, and comprehensive weekly reports directly to the user's device, linked in one tap from Settings.
-  **Native Browser Push** — Utilizes the Web Push API (VAPID) to send native, OS-level notifications to desktop and mobile clients, with explicit in-app guidance when push requires installing the PWA first (iOS Safari).
-  **Email Digests** — Daily briefings and weekly attendance reports dispatched via Resend, in addition to (or instead of) Telegram/push, independently toggled per channel.
-  **Granular Notification Preferences** — Per-channel (Telegram / Email / Push / in-app alarm) toggles for every alert type, managed from a single Settings panel.

### Account, Security & Platform
-  **Flexible Authentication** — Sign in with Google OAuth, GitHub OAuth, or email + password (bcrypt-hashed), all backed by NextAuth with JWT sessions.
-  **Self-Service Account Lifecycle** — Full account deletion with email + password re-confirmation, cascading cleanup of every related record (subjects, schedules, attendance, reminders, push subscriptions) in a single transaction.
-  **Progressive Web Application (PWA)** — Fully installable on iOS and Android devices, with offline support and aggressive asset caching via a Service Worker.
-  **Home-Screen Quick View Widget** — A lightweight, chrome-free standalone page (installable as a PWA shortcut) showing today's classes and overall % for one-tap attendance marking without opening the full app.

### 1.1 Screenshots

<p align="center">
  <img src="docs/images/subjects.png" alt="AttendEase subjects — per-subject attendance cards with color coding and photo import" width="900"><br/>
  <sub><b>Subjects</b> — color-coded per-subject cards with live percentage, status, and classes-held counts.</sub>
</p>

<p align="center">
  <img src="docs/images/analytics.png" alt="AttendEase analytics — subject comparison, safe/warning/danger status distribution" width="900"><br/>
  <sub><b>Analytics</b> — per-subject comparison and a safe/warning/danger status breakdown.</sub>
</p>

<p align="center">
  <img src="docs/images/calendar.png" alt="AttendEase calendar — weekly view with color-coded classes per subject" width="900"><br/>
  <sub><b>Calendar</b> — week view with schedule overrides (reschedule/swap/extra) reflected per day.</sub>
</p>

<p align="center">
  <img src="docs/images/exam-banner.png" alt="AttendEase dashboard during an active exam period, showing a well-wishes banner instead of today's classes" width="900"><br/>
  <sub><b>Exam-Aware Dashboard</b> — "Today's Classes" automatically becomes an exam countdown during an active exam period.</sub>
</p>

<p align="center">
  <img src="docs/images/chatbot.png" alt="AttendEase AI chatbot assistant answering a natural-language skip-optimizer query with a structured, per-subject breakdown" width="900"><br/>
  <sub><b>AI Chatbot Assistant</b> — natural-language queries ("Can I bunk 3 classes safely?") resolved into real, structured answers.</sub>
</p>

<p align="center">
  <img src="docs/images/achievements.png" alt="AttendEase achievements — earned streak, milestone, and special badges" width="900"><br/>
  <sub><b>Achievements & Badges</b> — streak, milestone, and special badges that unlock as attendance habits build up.</sub>
</p>

<p align="center">
  <img src="docs/images/groups.png" alt="AttendEase friend groups — shared attendance stats and nudges" width="900"><br/>
  <sub><b>Friend Groups</b> — join via a 6-character code to compare attendance and send nudges.</sub>
</p>

<p align="center">
  <img src="docs/images/reminders.png" alt="AttendEase reminders — assignments, extra classes, exams, and other tasks" width="900"><br/>
  <sub><b>Reminders & Tasks</b> — assignments, extra classes, exams, and general to-dos with priority levels and multi-channel alerts.</sub>
</p>

<p align="center">
  <img src="docs/images/medical-leave.png" alt="AttendEase medical leave — bulk-excuse a date range across selected subjects" width="900"><br/>
  <sub><b>Medical Leave</b> — bulk-mark a date range as excused across all or selected subjects.</sub>
</p>

<p align="center">
  <img src="docs/images/simulator.png" alt="AttendEase what-if simulator — project the impact of skipping or attending future classes" width="900"><br/>
  <sub><b>What-If Simulator</b> — project the statistical impact of skipping or attending upcoming classes.</sub>
</p>

<p align="center">
  <img src="docs/images/optimizer.png" alt="AttendEase skip optimizer — safely distributes skippable classes across subjects" width="900"><br/>
  <sub><b>Smart Skip Optimizer</b> — finds the safest classes to skip across every subject at once, while staying above each minimum.</sub>
</p>

<p align="center">
  <img src="docs/images/forecast.png" alt="AttendEase attendance forecast — projected attendance per subject through semester end" width="900"><br/>
  <sub><b>Attendance Forecast</b> — projects attendance through semester end from historical day-of-week patterns.</sub>
</p>

<p align="center">
  <img src="docs/images/settings.png" alt="AttendEase settings — account, notifications, semesters, export, goal mode, and the danger-zone account deletion" width="900"><br/>
  <sub><b>Settings</b> — account, notifications, semesters, data export, goal mode, and self-service account deletion.</sub>
</p>

### 1.2 Mobile Experience

AttendEase is a fully installable PWA with a dedicated mobile layout — bottom tab navigation, swipeable attendance cards, and touch-safe tap targets throughout.

<table align="center">
  <tr>
    <td align="center">
      <img src="docs/images/mobile-dashboard.png" alt="AttendEase mobile dashboard with bottom navigation" width="280"><br/>
      <sub><b>Mobile Dashboard</b></sub>
    </td>
    <td align="center">
      <img src="docs/images/mobile-calendar.png" alt="AttendEase mobile calendar week view" width="280"><br/>
      <sub><b>Mobile Calendar</b></sub>
    </td>
  </tr>
</table>

---

## 2. System Architecture

```mermaid
graph TB
    subgraph Client[" Client Layer"]
        Browser["Browser / PWA<br/>(Next.js + Tailwind)"]
    end

    subgraph Server[" Core Server"]
        NextAPI["Next.js App Router<br/>(API Routes & SSR)"]
        Cron["Vercel Cron Jobs<br/>(Background Scheduler)"]
    end

    subgraph Data[" Data Layer"]
        Prisma["Prisma ORM"]
        Postgres[("PostgreSQL<br/>Relational Database")]
    end

    subgraph External[" External APIs"]
        Telegram["Telegram Bot API<br/>(Real-time Alerts)"]
        WebPush["Web Push VAPID<br/>(Browser Notifications)"]
        Resend["Resend API<br/>(Email Dispatch)"]
        OAuth["NextAuth<br/>(Google / GitHub)"]
    end

    Browser -- "HTTPS / API Calls" --> NextAPI
    Browser -- "Authentication" --> OAuth
    
    NextAPI -- "ORM Queries" --> Prisma
    Prisma <--> Postgres
    Cron -- "Triggers /api/cron/*" --> NextAPI

    NextAPI -- "Message Dispatch" --> Telegram
    NextAPI -- "Push Protocol" --> WebPush
    NextAPI -- "Email Dispatch" --> Resend

    classDef client fill:#f3f4f6,stroke:#374151,stroke-width:2px,color:#0a0a0a
    classDef server fill:#dbeafe,stroke:#3b82f6,stroke-width:2px,color:#0a0a0a
    classDef data fill:#dcfce7,stroke:#22c55e,stroke-width:2px,color:#0a0a0a
    classDef external fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#0a0a0a
    
    class Browser client
    class NextAPI,Cron server
    class Prisma,Postgres data
    class Telegram,WebPush,Resend,OAuth external
```

---

## 3. Flow Diagrams

### 3.1 User Interaction Workflow

Decision tree mapping the primary user journey from authentication to analytics.

```mermaid
flowchart TD
    Start([ Application Entry]) --> Login[Authenticate via OAuth]

    Login --> HasSem{Active Semester<br/>Exists?}

    HasSem -- False --> CreateSem[Initialize Semester Profile]
    CreateSem --> AddSub[Register Subjects & Schedules]
    
    HasSem -- True --> Dash[Access Primary Dashboard]
    AddSub --> Dash
    
    Dash --> Mark{Scheduled Class<br/>Today?}
    Mark -- True --> QuickMark[Execute Quick Mark Action]
    QuickMark --> Calc[Recalculate Thresholds and Statistics]
    Calc --> End([End Session])
    
    Mark -- False --> ViewAnalytics[Review Analytics and Heatmaps]
    ViewAnalytics --> End

    classDef terminal fill:#111827,stroke:#374151,stroke-width:2px,color:#ffffff
    classDef process fill:#2563eb,stroke:#1d4ed8,stroke-width:2px,color:#ffffff
    classDef decision fill:#d97706,stroke:#b45309,stroke-width:2px,color:#ffffff
    
    class Start,End terminal
    class Login,CreateSem,AddSub,Dash,QuickMark,Calc,ViewAnalytics process
    class HasSem,Mark decision
```

### 3.2 Background Notification Pipeline

Asynchronous alert distribution utilizing serverless cron execution.

```mermaid
sequenceDiagram
    autonumber
    participant Cron as Serverless Cron
    participant API as Next.js API
    participant DB as PostgreSQL
    participant User as End-User Devices

    loop Rapid Polling (5-Minute Intervals)
        Cron->>API: HTTP GET /api/cron/notifications
        API->>DB: Query schedules executing within T-15 minutes
        DB-->>API: Return schedule payload
        
        alt Payload contains actionable schedules
            API->>DB: Validate historical notification dispatch records
            API->>User: Transmit "Upcoming Class" payload via Telegram/Push
            API->>DB: Insert dispatch record into audit log
        end
    end

    loop Daily Operations (Morning Batch)
        Cron->>API: HTTP GET /api/cron/notifications?type=daily
        API->>DB: Query aggregate daily schedule for active users
        API->>User: Transmit Daily Briefing Report
    end
```

### 3.3 AI Chatbot Command Processing

A two-tier NLP pipeline — a fast offline classifier handles the common cases, with the LLM reserved for complex, chained, or date/time-sensitive requests.

```mermaid
flowchart TD
    Msg([User Message]) --> Offline[Offline Intent Classifier<br/>keyword + fuzzy subject match]
    Offline --> Score{Confidence > 0.65<br/>AND simple request?}

    Score -- "Yes (e.g. 'mark DBMS present')" --> Extract[Extract intent + params locally]
    Extract --> Found{Subject / params<br/>resolved?}
    Found -- Yes --> Execute
    Found -- No --> LLM

    Score -- "No (dates, swaps, chaining, undo, casual chat)" --> LLM[OpenRouter / Gemini LLM<br/>+ system prompt: today's schedule & subjects]
    LLM --> Parse[Parse JSON intent array]
    Parse --> Execute[Execute each intent<br/>mark attendance · bulk mark · schedule override<br/>medical leave · analytics · skip optimizer · undo]

    Execute --> Scope[Scoped to active Degree Profile<br/>via getActiveSemesterFilter]
    Scope --> DB[(PostgreSQL)]
    DB --> Reply([Reply + actions taken<br/>returned to chat widget])

    classDef terminal fill:#111827,stroke:#374151,stroke-width:2px,color:#ffffff
    classDef process fill:#2563eb,stroke:#1d4ed8,stroke-width:2px,color:#ffffff
    classDef decision fill:#d97706,stroke:#b45309,stroke-width:2px,color:#ffffff
    classDef data fill:#dcfce7,stroke:#22c55e,stroke-width:2px,color:#0a0a0a

    class Msg,Reply terminal
    class Offline,Extract,LLM,Parse,Execute,Scope process
    class Score,Found decision
    class DB data
```

### 3.4 Multi-Profile & Semester Data Isolation

Every degree profile (e.g. two concurrent programs) carries its own isolated set of semesters, subjects, and statistics. Switching profiles re-points the "current" pointers on both sides and instantly re-scopes the entire app.

```mermaid
flowchart TD
    Switch([User switches Degree Profile]) --> API[PUT /api/v1/profiles/:id]
    API --> SetProfile[DegreeProfile.isCurrent = true<br/>unset on all other profiles]
    SetProfile --> Pick[pickSemesterToActivate]

    Pick --> HasDate{A semester's date range<br/>contains today?}
    HasDate -- Yes --> Activate[Activate that semester]
    HasDate -- No --> Recent[Activate most recent<br/>by startDate]
    Activate --> SetSem[Semester.isCurrent = true]
    Recent --> SetSem

    SetSem --> Invalidate[Client SWR cache invalidated]
    Invalidate --> Filter[getActiveSemesterFilter userId]

    Filter --> Exists{Active semester<br/>resolved?}
    Exists -- Yes --> Scoped["{ semesterId: activeId }"]
    Exists -- "No, but profiles exist" --> Sentinel["{ semesterId: '__no_active_semester__' }<br/>matches nothing — prevents leakage"]
    Exists -- "No profiles ever created" --> Legacy["{} — unfiltered<br/>(pre-profile legacy accounts)"]

    Scoped --> Surfaces
    Sentinel --> Surfaces
    Legacy --> Surfaces[Dashboard · Subjects · Analytics<br/>AI Chatbot · Medical Leave]

    classDef terminal fill:#111827,stroke:#374151,stroke-width:2px,color:#ffffff
    classDef process fill:#2563eb,stroke:#1d4ed8,stroke-width:2px,color:#ffffff
    classDef decision fill:#d97706,stroke:#b45309,stroke-width:2px,color:#ffffff
    classDef safe fill:#dcfce7,stroke:#22c55e,stroke-width:2px,color:#0a0a0a

    class Switch terminal
    class API,SetProfile,Pick,Activate,Recent,SetSem,Invalidate,Filter process
    class HasDate,Exists decision
    class Scoped,Sentinel,Legacy,Surfaces safe
```

---

## 4. Database Schema

### Table: `User` (dimension)
| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `cuid` | PK |
| `email` | `varchar` | Unique |
| `telegramChatId` | `varchar` | Used for bot integration |
| `timezone` | `varchar` | Default `Asia/Kolkata` |

### Table: `Subject` (dimension)
| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `cuid` | PK |
| `minAttendancePct`| `float` | Used for calculating danger thresholds (e.g. 75.0) |
| `currentPercentage`| `float` | Cached current attendance percentage |
| `totalPresent` | `integer` | Aggregated cache of present classes |

### Table: `Schedule` (dimension)
| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `cuid` | PK |
| `dayOfWeek` | `integer` | 0-6 representation |
| `startTime` | `varchar` | Standardized format (HH:MM) |

### Table: `AttendanceRecord` (fact)
| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | `cuid` | PK |
| `date` | `DateTime` | `db.Date` |
| `status` | `varchar` | Present, Absent, Late, Excused |
| `source` | `varchar` | e.g. "manual", "quick-mark", "chatbot" |
| `scheduleId` | `cuid?` | Nullable FK — null for ad-hoc/schedule-less marks |

### Full Schema Overview

The four tables above are the core of the attendance model; the complete schema spans **21 models**. Grouped by concern:

| Group | Models | Purpose |
| :--- | :--- | :--- |
| Auth | `Account`, `Session`, `VerificationToken`, `User` | NextAuth adapter tables + the user record (OAuth and credentials-based) |
| Academic Structure | `DegreeProfile`, `Semester`, `Subject`, `Schedule`, `ExamPeriod` | Degree-profile isolation, semester terms, subjects, recurring weekly timetable, exam date ranges |
| Attendance & History | `AttendanceRecord`, `ScheduleOverride`, `ClassException`, `Holiday`, `AuditLog` | Daily records, one-off reschedule/cancel/extra/swap overrides, declared holidays, and a full edit-history log |
| Notifications | `NotificationSetting`, `PushSubscription`, `SentNotification`, `Reminder` | Per-channel preferences, Web Push subscriptions, dispatch dedup records, and user-created reminders |
| Gamification & Social | `Achievement`, `FriendGroup`, `FriendGroupMember` | Earned badges, friend groups, and group membership/stats |

See [`prisma/schema.prisma`](prisma/schema.prisma) for the authoritative, fully-annotated schema.

---

## 5. Quick Start — Local Development

```bash
# 1. Resolve package dependencies
npm install

# 2. Provision environment configuration
cp .env.example .env
# Ensure all variables are properly populated

# 3. Synchronize database schema and generate ORM client
npx prisma generate
npx prisma db push

# 4. Populate database with local testing fixtures
npx tsx prisma/seed.ts

# 5. Initialize local development server
npm run dev
```

The application will bind to `localhost:3000`.

---

## 6. Project Structure

```text
attendease/
├── prisma/                       # Database schema and seed files
├── public/                       # Static assets, Service Worker, Web Manifest
├── scripts/                      # Isolated utility, database, and debugging scripts
│   ├── automation/               
│   ├── database/                 
│   ├── debugging/                
│   ├── fixes/                    
│   ├── snapshots/                
│   └── testing/                  
├── src/                          # Next.js Application Root
│   ├── app/                      # App Router (Pages, API Routes, Layouts)
│   ├── components/               # React Components (UI, Forms, Charts)
│   ├── hooks/                    # Custom React Hooks
│   ├── lib/                      # Core logic, Prisma client, Server utilities
│   └── store/                    # Global state management
├── .env                          # Environment variables
├── next.config.mjs               # Next.js configuration
├── package.json                  # NPM manifest
├── prisma.config.ts              # Prisma CLI configuration
└── vercel.json                   # Vercel deployment and cron job configuration
```

---

## 7. Environment Configuration

Define the following within your `.env` file:

| Variable | Purpose |
| :--- | :--- |
| `DATABASE_URL` | Fully qualified PostgreSQL connection string |
| `NEXTAUTH_SECRET` | Cryptographically secure 32+ character string |
| `NEXTAUTH_URL` | Canonical application URL |
| `GOOGLE_CLIENT_ID` | OAuth Client ID from Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | OAuth Client Secret from Google Cloud Console |
| `GITHUB_CLIENT_ID` | OAuth Client ID from GitHub Developer Settings |
| `GITHUB_CLIENT_SECRET` | OAuth Client Secret from GitHub Developer Settings |
| `TELEGRAM_BOT_TOKEN` | Bot authorization token generated via BotFather |
| `TELEGRAM_BOT_USERNAME` | Registered Telegram bot handle |
| `RESEND_API_KEY` | API Key generated from Resend Dashboard |
| `FROM_EMAIL` | Verified sender email address |
| `VAPID_PUBLIC_KEY` | Public key for Web Push Protocol generation |
| `VAPID_PRIVATE_KEY` | Private key for Web Push Protocol generation |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Client-exposed Web Push public key |
| `CRON_SECRET` | Shared secret for cron job authentication |

---

## 8. Production Deployment Guide

Deploying AttendEase requires provisioning PostgreSQL and configuring Vercel.

1. **Database Provisioning**: Instantiate a PostgreSQL database on Supabase. Obtain the connection string and assign it to `DATABASE_URL`.
2. **Push Protocol Keys**: Generate VAPID keys for browser notifications:
   ```bash
   npx web-push generate-vapid-keys
   ```
3. **Deployment**:
   ```bash
   npm i -g vercel
   vercel
   ```
4. **Environment Synchronization**: Ensure all variables listed in section 7 are applied within your Vercel project settings. The included `vercel.json` will automatically configure the background cron jobs.

---

## 9. License

**Copyright (c) 2026 Prateek Raushan. All Rights Reserved.**

This project is proprietary and closed-source. It is **not** licensed under any open-source license (MIT, Apache, GPL, etc.) — all rights are reserved by the copyright holder.

Copying, modifying, forking, redistributing, deploying, or sublicensing this software, in whole or in part, is **strictly prohibited** without prior written permission.

See the [`LICENSE`](LICENSE) file for the complete terms.
