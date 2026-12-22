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

Set `EXPO_PUBLIC_API_URL` to the local development backend's private LAN or loopback URL, including `/api`, before starting Expo. Expo Go/development mode refuses a public endpoint or missing URL, rather than falling back to production. Internal EAS builds select `EXPO_PUBLIC_APP_MODE=local`; provide the private backend URL when bundling. The production EAS profile explicitly selects `EXPO_PUBLIC_APP_MODE=production`. For production release exports/OTA updates outside that profile, set the same mode explicitly; a missing mode blocks requests. Development builds cannot opt into production mode. Local builds skip push token registration.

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

Local native Android test builds use the separate application ID `com.anonymous.onboardingapp.test`, disable OTA updates, and allow HTTP for the private LAN backend. They do not install over production. Do not provide Firebase production configuration to the local build. Verify the APK on a device before releasing any production build.
