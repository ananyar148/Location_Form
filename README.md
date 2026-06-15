# Location Form

A production-ready, full-stack monolith built with **Next.js App Router**. Users fill in their name and email, optionally pick a location on an interactive **Google Maps** embed (by clicking or searching an address), and submit the form. The backend sends a confirmation email to the user via **SMTP/Nodemailer** containing all submitted details.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Google Maps API Setup](#google-maps-api-setup)
- [SMTP Email Setup](#smtp-email-setup)
- [Running the App](#running-the-app)
- [How It Works](#how-it-works)
- [API Reference](#api-reference)
- [Form Validation Rules](#form-validation-rules)
- [Error Handling](#error-handling)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

---

## Features

- **Interactive Google Maps** — click anywhere on the map to drop a marker and capture coordinates
- **Address search** — type any address or place name into the search box; the map flies to it and captures its coordinates automatically
- **Reverse geocoding** — clicking the map resolves coordinates into a human-readable address via the Geocoding API
- **Optional location** — map selection is not required; users can submit with just name and email
- **Email confirmation** — Nodemailer sends an HTML email to the user; includes location details if provided, shows "Not provided" if skipped
- **Client-side form validation** — powered by React Hook Form with user-friendly inline error messages
- **Loading, success, and error states** — spinner while submitting, green/red alert banners on result
- **Dark-themed UI** — sleek slate color palette, fully responsive, centered card layout
- **Monolith architecture** — frontend and backend in the same Next.js codebase; no separate server needed

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | JavaScript (no TypeScript) |
| Styling | Tailwind CSS v4 |
| Form management | React Hook Form |
| Map | Google Maps JavaScript API via `@react-google-maps/api` |
| Address search | Google Places API — new `PlaceAutocompleteElement` Web Component |
| Reverse geocoding | Google Geocoding API |
| Email | Nodemailer over SMTP |
| Runtime | Node.js |

---

## Project Structure

```
location-form/
│
├── app/
│   ├── api/
│   │   └── send-email/
│   │       └── route.js          # POST /api/send-email — validates data, sends email
│   │
│   ├── components/
│   │   └── MapPicker.js          # Google Maps embed + address search + marker
│   │
│   ├── globals.css               # Tailwind CSS entry point
│   ├── layout.js                 # Root layout — sets background, metadata
│   └── page.js                   # Main page — form UI, state, submit logic
│
├── .env.local                    # Environment variables (never commit this)
├── .gitignore
├── next.config.mjs
├── package.json
├── postcss.config.mjs
└── README.md
```

### File responsibilities at a glance

**`app/page.js`**
The entire single-page application. Manages form state with React Hook Form, tracks the selected map location in `useState` (defaults to `null`), and calls the API route on submit. When no location is selected, coordinates are sent as `null` and the API handles it gracefully. No custom hooks, no unnecessary abstractions.

**`app/components/MapPicker.js`**
Client-only component loaded via `next/dynamic` with `ssr: false` — Leaflet-free, Google Maps only. Uses `useLoadScript` to load the Maps script once. On load, injects a `PlaceAutocompleteElement` (the new Places API Web Component — not the deprecated `Autocomplete` class) into a container div for address search. Map clicks call the Geocoding API to reverse-resolve coordinates into a readable address. Both paths bubble `onLocationSelect(lat, lng, address)` up to the parent.

**`app/api/send-email/route.js`**
Next.js Route Handler (server-side). Validates that `name` and `email` are present — location is explicitly optional. Builds a Nodemailer transporter from environment variables and sends an HTML-formatted email. If coordinates are present the email includes address, latitude, and longitude rows; if absent it shows "Not provided". Returns structured JSON with appropriate HTTP status codes for all outcomes.

---

## Prerequisites

- **Node.js** v18 or higher
- **npm** v9 or higher
- A **Google Cloud** account with billing enabled (required for Maps APIs to function)
- An **SMTP email account** (Gmail with an App Password, or any SMTP provider)

---

## Installation

```bash
# 1. Clone or download the project
git clone <your-repo-url>
cd location-form

# 2. Install dependencies
npm install

# 3. Create your environment file
# Copy the template below into a new file called .env.local
# and fill in your values
```

---

## Environment Variables

Create a `.env.local` file in the project root:

```env
# ── SMTP (Email) ─────────────────────────────────────────────
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@example.com
SMTP_PASS=your_app_password
FROM_EMAIL=you@example.com

# ── Google Maps ───────────────────────────────────────────────
# MUST be prefixed with NEXT_PUBLIC_ to be available in the browser
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

> **Important:** Never commit `.env.local` to version control. It is already covered by `.gitignore` via the `.env*` pattern.

| Variable | Required | Description |
|---|---|---|
| `SMTP_HOST` | Yes | SMTP server hostname (e.g. `smtp.gmail.com`) |
| `SMTP_PORT` | Yes | `587` for STARTTLS, `465` for SSL |
| `SMTP_USER` | Yes | Email address used to authenticate with SMTP |
| `SMTP_PASS` | Yes | SMTP password or App Password |
| `FROM_EMAIL` | Yes | Sender address shown in outgoing emails |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Yes | Google Maps API key (browser-exposed) |

> After changing any variable, **restart the dev server** — Next.js only reads `.env.local` at startup.

---

## Google Maps API Setup

Three Google APIs must be enabled on the same key.

### Step 1 — Create a project and API key

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project or select an existing one
3. Go to **APIs & Services → Credentials**
4. Click **Create Credentials → API Key**
5. Copy the generated key

### Step 2 — Enable required APIs

Go to **APIs & Services → Library** and enable all three:

| API | Purpose |
|---|---|
| **Maps JavaScript API** | Renders the interactive map |
| **Places API (New)** | Powers the address search (`PlaceAutocompleteElement`) |
| **Geocoding API** | Converts clicked map coordinates into a readable address |

> Enable **Places API (New)** specifically — not the legacy "Places API". The app uses the modern `PlaceAutocompleteElement` Web Component which requires the new version.

### Step 3 — Add the key to `.env.local`

```env
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=AIzaSy...your_key
```

### Step 4 — Configure key restrictions

In **Credentials → your API key**:

- **Development:** set Application restrictions to **None** (unrestricted)
- **Production:** restrict to **HTTP referrers** and add your domain:
  ```
  https://yourdomain.com/*
  ```
- For local dev with restrictions enabled, also add:
  ```
  http://localhost:3000/*
  ```

### Step 5 — Enable billing

Google Maps APIs require a billing account to be linked to your project, even though the free monthly credit ($200) covers normal usage. Go to [console.cloud.google.com/billing](https://console.cloud.google.com/billing) to confirm billing is active.

---

## SMTP Email Setup

### Gmail (most common)

Gmail requires an **App Password** — your actual account password will be rejected.

1. Enable **2-Step Verification** on your Google account
2. Go to [myaccount.google.com](https://myaccount.google.com) → **Security → App passwords**
3. Create a new App Password (name it anything, e.g. "Location Form")
4. Use the generated 16-character password as `SMTP_PASS`

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASS=abcdefghijklmnop
FROM_EMAIL=you@gmail.com
```

> **Google Workspace users:** The App Password must be generated while signed in as the Workspace account. Your domain administrator must also have SMTP AUTH enabled. If App Passwords don't appear in your account security settings, contact your admin.

### Other providers

| Provider | `SMTP_HOST` | `SMTP_PORT` |
|---|---|---|
| Outlook / Hotmail | `smtp.office365.com` | `587` |
| Yahoo Mail | `smtp.mail.yahoo.com` | `587` |
| Mailgun | `smtp.mailgun.org` | `587` |
| SendGrid | `smtp.sendgrid.net` | `587` |
| Amazon SES | `email-smtp.<region>.amazonaws.com` | `587` |

---

## Running the App

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> If port 3000 is already in use, Next.js will automatically try 3001, 3002, etc. Check the terminal output for the actual URL.

### Production build

```bash
npm run build
npm start
```

---

## How It Works

### User flow

```
1. User opens the page
2. Fills in Name (required) and Email (required)
3. Optionally selects a location:
   a. Types an address in the search box and picks from the dropdown, OR
   b. Clicks anywhere on the map
4. If a location was selected, address + coordinates appear below the map
5. User clicks Submit
6. Frontend sends POST /api/send-email with name, email, and location (or nulls)
7. Backend validates name + email, then sends an HTML email via SMTP
8. Success or error message appears on screen
```

### Location is optional

The map section is fully optional. If the user submits without selecting a location:
- `latitude` and `longitude` are sent as `null`
- The API skips location validation entirely
- The email includes a "Location: Not provided" row instead of coordinates

### Location selection paths

**Address search:**
- User types in the `PlaceAutocompleteElement` search box
- Google Places API returns autocomplete suggestions
- On selection, `place.fetchFields()` retrieves coordinates and formatted address
- Marker is placed on the map; coordinates and address update below the map

**Map click:**
- User clicks anywhere on the `GoogleMap`
- Raw `lat`/`lng` from the click event are captured
- `google.maps.Geocoder` reverse-geocodes the point into a human-readable address
- Marker is placed; coordinates and address update below the map

Both paths call `onLocationSelect(lat, lng, address)` which stores the result in the parent's state. Only one marker exists at a time — each new selection replaces the previous one.

### Email content

| Field | Present when |
|---|---|
| Name | Always |
| Email | Always |
| Address | Location selected and geocoding succeeded |
| Latitude | Location selected |
| Longitude | Location selected |
| Location: Not provided | No location selected |
| Submitted At | Always (UTC timestamp) |

---

## API Reference

### `POST /api/send-email`

Validates the form data and dispatches the confirmation email.

**Request body**

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "latitude": 37.774929,
  "longitude": -122.419418,
  "address": "San Francisco, CA, USA"
}
```

Submit without location:

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "latitude": null,
  "longitude": null,
  "address": ""
}
```

| Field | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | User's full name |
| `email` | string | Yes | Must be a valid email format |
| `latitude` | number \| null | No | Decimal latitude — omit or send `null` if no location |
| `longitude` | number \| null | No | Decimal longitude — omit or send `null` if no location |
| `address` | string | No | Human-readable address; included in email if non-empty |

**Success — `200 OK`**

```json
{ "success": true, "message": "Email sent successfully!" }
```

**Error responses**

| Status | Cause | Message |
|---|---|---|
| `400` | Missing `name` or `email` | `"Name and email are required."` |
| `400` | Invalid email format | `"Invalid email address."` |
| `502` | SMTP auth or connection failure | `"Failed to connect to the mail server. Check your SMTP settings."` |
| `500` | Unexpected server error | `"Unexpected server error. Please try again."` |

---

## Form Validation Rules

Client-side validation runs via React Hook Form before the request is sent. The API applies a second validation layer on the server.

| Field | Rule | Error message |
|---|---|---|
| Name | Required | `"Name is required."` |
| Email | Required | `"Email is required."` |
| Email | Must be valid format | `"Please enter a valid email address."` |
| Location | Optional — no validation | — |

---

## Error Handling

### Frontend

| Scenario | Behaviour |
|---|---|
| Empty name or email | Inline red error message below the field |
| Invalid email format | Inline red error message below the field |
| No location selected | Form submits normally — location is optional |
| Network failure | Red alert: "Network error. Please check your connection and try again." |
| API returns `success: false` | Red alert showing the server's message |
| Google Maps fails to load | Map area shows "Failed to load Google Maps. Check your API key." — form still usable without map |

### Backend

| Scenario | HTTP Status | Behaviour |
|---|---|---|
| Missing `name` or `email` | `400` | Returns `{ success: false, message }` |
| Invalid email format | `400` | Returns `{ success: false, message }` |
| `latitude`/`longitude` are null | — | Handled gracefully — email sends with "Not provided" |
| SMTP `EAUTH` error | `502` | Returns friendly message |
| SMTP `ECONNREFUSED` | `502` | Returns friendly message |
| Any other exception | `500` | Logs to server console, returns generic message |

---

## Deployment

### Vercel (recommended)

```bash
npm install -g vercel
vercel
```

Add all six environment variables in the Vercel dashboard under **Project → Settings → Environment Variables**.

### Other Node.js hosts (Render, Railway, Fly.io, etc.)

```bash
npm run build
npm start
```

Set environment variables in your host's secrets/config panel. The app runs on port `3000` by default.

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

Pass environment variables via `--env-file` or `-e` flags:

```bash
docker run --env-file .env.local -p 3000:3000 location-form
```

---

## Troubleshooting

**Map shows "Failed to load Google Maps. Check your API key."**
- Verify `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is set in `.env.local` and is the correct key
- Restart the dev server after updating the key
- Confirm the key is unrestricted (or has `localhost` in its allowed referrers) in Google Cloud Console
- Confirm billing is enabled on the project

**Address search box shows no suggestions**
- Confirm **Places API (New)** is enabled — not the legacy "Places API"
- Check the browser console for `REQUEST_DENIED` or `ApiNotActivatedMapError`

**Clicking the map doesn't show an address**
- Confirm **Geocoding API** is enabled in Google Cloud Console

**Form doesn't submit without map selection**
- This was a bug that has been fixed — `latitude` and `longitude` are sent as `null` when no location is picked, and the backend handles it gracefully

**Email fails with `EAUTH` (535 error)**
- For Gmail: use a 16-character App Password, not your real account password
- For Google Workspace: the App Password must be generated on the Workspace account itself; SMTP AUTH must be enabled by the domain admin
- Double-check `SMTP_USER` and `SMTP_PASS` match exactly

**Email fails with `ECONNREFUSED`**
- Check `SMTP_HOST` and `SMTP_PORT` are correct for your provider
- Port `587` uses STARTTLS (`secure: false`); port `465` uses SSL (`secure: true`) — the app sets this automatically

**Port 3000 already in use**
- Next.js will fall back to port 3001 automatically — check the terminal for the actual URL
- To free port 3000: find the PID with `netstat -ano | findstr :3000` then kill it with `taskkill /PID <pid> /F`

**Environment variable changes not picked up**
- Next.js only reads `.env.local` at startup — always restart the dev server after any change
- Variables exposed to the browser must be prefixed `NEXT_PUBLIC_`; SMTP variables must not have this prefix (server-only)
