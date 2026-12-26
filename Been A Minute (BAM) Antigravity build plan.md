# Been A Minute (BAM): Antigravity build plan

Drafted from your notebook page · 26 December 2026

## What BAM is

A web app that gets friends from “it’s been a minute” to actually meeting. The home screen shows plans and people, not a list of chats. Every event creates its own group with chat, invites, a shared map and an AI helper.

## MVP scope

- Sign up and log in, with a profile name and avatar.
- Create an event (title, time, place). This creates its group.
- Invite people with a link.
- Real-time group chat.
- A map showing members who choose to share their location.
- AI helper: type @bam to suggest a time or place, or to summarize what you missed.

Leave for later: stories, streaks, calls, native mobile apps and the business phase.

## Look and feel

- Dark base with coral, violet and lime gradients.
- Home is a “Pulse” screen: large event cards with countdowns and member avatars.
- Chat, map and plan are three tabs inside each event.
- Rounded shapes, a bold display font and springy motion. Design for phone screens first.

## Tech stack

| Part | Choice |
| --- | --- |
| App | Next.js, TypeScript, Tailwind CSS |
| Real-time | Socket.IO |
| Database | PostgreSQL with Prisma |
| Map | MapLibre with OpenStreetMap data |
| AI | Gemini API, called only from the server |
| Hosting | Linux VM on Oracle Cloud, with HTTPS |

## Location and security rules

- Location sharing is off by default. A person turns it on per event, can stop at any time, and it ends automatically when the event ends.
- Only members of that group can see it. Store the latest position only, with no history.
- A web page can’t reliably track location once it’s closed or the phone is locked, so show “last seen” times.
- The server checks group membership on every request and socket message.
- Invite links expire. API keys stay in environment variables.

## How to use Antigravity

Open an empty folder as a new project, pick the planning mode if offered, and paste prompt 1. Read the plan it proposes before approving. Test each step yourself before pasting the next.

## Prompt 1: foundation and design

```
Build "Been A Minute" (BAM), a mobile-first web app for friends to plan meetups. It must not look or behave like WhatsApp or Snapchat: the home screen shows events and people, not a chat list.
Stack: Next.js, TypeScript, Tailwind, PostgreSQL, Prisma, Socket.IO.
Design: dark base, coral/violet/lime gradients, bold display font, rounded cards, springy motion.
In this step build only: email sign-up and login, profile, and a "Pulse" home screen with event cards and countdowns using sample data.
Show me your plan first. Then run the app and check the screens at phone width.
```

## Prompt 2: events, groups and invites

```
Add event creation (title, time, place). Each event creates a group with the creator as admin. Add expiring invite links that let a new person sign up and join. Check membership on the server for every request. Add tests proving a non-member cannot read a group.
```

## Prompt 3: chat and live map

```
Inside each event add three tabs: Chat, Map, Plan. Chat is real-time with Socket.IO and saved to the database. Map uses MapLibre with OpenStreetMap-based tiles from a provider whose terms allow this use. Location sharing is opt-in per event, has a visible stop button, stores only the latest position, ends when the event ends, and shows "last seen" time. Test with two users.
```

## Prompt 4: AI helper

```
Add a demo assistant called @bam in group chat. Do not connect any AI service or API. Use prewritten replies for three actions: suggest a time, suggest a place, and summarize the plan using the event's saved details. Show them as quick-action buttons, add a short typing animation and label the assistant "Demo".
```

## Prompt 5: deploy to Oracle Cloud

```
Prepare this app for an Ubuntu VM on Oracle Cloud. Give me Docker Compose for the app and PostgreSQL, Caddy for HTTPS on my domain, an example env file, database backups and step-by-step deploy commands. Do not expose the database to the internet.
```

## Before you invite real users

- You need a domain name, because browsers only share location over HTTPS.
- Add a short privacy notice and a way to delete an account and its data.
- Check Oracle’s current free-tier limits and Gemini API pricing.
