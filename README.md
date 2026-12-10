# Employee Onboarding — Mobile App

A React Native application for field staff to register employees, submit documents and manage onboarding applications.

## Architecture

![Static architecture diagram](docs/architecture.svg)

## Features

- Guided employee registration and application review
- Portrait capture and document uploads
- Employee search and profile updates
- Application correction workflows
- Push notifications

## Technology stack

React Native · Expo · TypeScript · Expo Router

## Getting started

```bash
npm ci
npx expo start
```

Set `EXPO_PUBLIC_API_URL` to your development backend's API base URL, including `/api`, before starting. Otherwise, the application falls back to its configured hosted backend.

Native Android builds require the appropriate Firebase configuration through `GOOGLE_SERVICES_JSON` or a local `google-services.json` file. Keep credentials and signing keys out of version control.

Run lint checks with `npm run lint`.

## Repository structure

| Directory | Purpose |
| --- | --- |
| `app/` | Expo Router screens and onboarding workflows |
| `src/api/` | Backend API client |
| `src/components/` | Reusable UI and form components |
| `src/context/` | Onboarding state |
| `src/services/` | Notification integration |

## Related repositories

- [Backend API](https://github.com/rmp7439/onboarding-backend)
- [Administration dashboard](https://github.com/rmp7439/onboarding-admin)

Use synthetic employee records and documents for development and testing.
