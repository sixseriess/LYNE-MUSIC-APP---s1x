# LYNE desktop 2.2 migration audit

Status: preparation only. This document records compatibility constraints before replacing the bundled desktop client. It is not a claim that the migration is complete.

## Scope

- Windows desktop client only.
- Source baseline: the current LYNE client under this directory, version 0.2.19.
- Target baseline: the Liner desktop upstream main snapshot, version 2.2.0 (commit 59bd6af94031b9b9b78d83e5b36e315d65589ccf).
- Work branch: `lyne-new-liner-foundation-work`.
- Do not modify the mobile PWA branch or the live `main` branch as part of this migration.

## Compatibility rules

1. Keep the LYNE Electron identity: app name `LYNE`, app ID `com.lyne.music`, executable `lyne`, LYNE protocol and LYNE installer branding.
2. Do not clear, rename, or recreate existing user data stores as a shortcut to migration.
3. Preserve the existing auth-session storage contract and encrypted session file. A user must not be signed out merely because the UI/client foundation changes.
4. Preserve the IndexedDB database `liner_db_v1` and its existing stores. Any schema change must be additive, versioned, and covered by migration tests; never clear user playlists, likes, listening data, or cached local-file metadata.
5. Preserve the current Electron `userData` location. Since the app sets its name to LYNE, verify the resolved Windows path against the currently released app before changing Electron startup or app identity.
6. Keep the music catalog/auth/playback/lyrics API configuration compatible with the current LYNE release. Do not silently switch endpoints or token formats.
7. Keep LYNE-only social functionality and its separate API integration: friend requests, direct messages, profile pins, and remotely synced My Wave preferences.
8. Preserve LYNE-specific features and files that do not exist in upstream, including listening stats/Wrapped work, My Wave logic, LYNE social pages/API, and LYNE branding assets.
9. Keep the existing playlist/liked-song/local-file behavior and regression fixes when reconciling upstream changes.

## Initial source comparison

A recursive Git tree comparison was made between the current LYNE-bundled client and upstream desktop 2.2.0:

- 858 files in the current bundled client.
- 1,180 files in upstream 2.2.0.
- 427 upstream-only files.
- 383 shared paths with different contents.
- 105 LYNE-bundled paths not present upstream.

This is a substantial source migration, not a safe one-file UI update. Reconcile the upstream changes in logical groups and retain LYNE-only modules rather than replacing the directory wholesale.

## Required validation before release

- Build and run the Windows client from this branch.
- Verify an existing LYNE account can start, refresh its session, sign out and sign back in.
- Verify existing playlists, playlist tracks, liked songs and listening history load without being recreated.
- Verify local files and their artwork remain available.
- Verify friend requests, DMs, profile pins and My Wave preferences still use the LYNE social service.
- Run unit tests, lint, type-check and the Windows packaging workflow.
- Compare the resolved app-data path and storage keys against a real existing installation.
- Release only after the above checks pass; never publish this work branch directly as an update.

## Current finding

The existing LYNE bundle already uses LYNE branding and the LYNE Electron app ID, but it retains Liner-prefixed local storage keys and the Liner music API base URL. Those identifiers are part of the current persistence and service contract and must be treated as compatibility-sensitive until confirmed against a real installed LYNE build.
