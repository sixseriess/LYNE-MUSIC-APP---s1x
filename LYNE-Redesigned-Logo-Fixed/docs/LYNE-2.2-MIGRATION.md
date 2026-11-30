# LYNE desktop 2.2 migration audit

Status: migration preparation and persistence hardening. The new desktop UI/foundation has not yet been ported. This document records compatibility constraints and verified branch changes; it is not a claim that the migration is complete.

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

## Persistence and identity findings

The current LYNE client declares these compatibility-sensitive values:

- Electron app name: `LYNE`; Windows AppUserModelID: `com.lyne.music`.
- Packaged identity: `desktopName: "lyne"`, `appId: "com.lyne.music"`, product name `LYNE`, executable `lyne`.
- Encrypted auth files: `auth/session.json` and `auth/youtube-session.json`, rooted under Electron `app.getPath("userData")`.
- Renderer auth fallback key: `liner_auth_session`.
- IndexedDB: `liner_db_v1`, schema version 4.
- LYNE My Wave preference key: `lyne_my_wave_mode_v1`.
- LYNE social account/token and preferences are managed separately in the LYNE social API integration.

The upstream 2.2.0 source currently inspected also uses `liner_db_v1` at schema version 4 and the same encrypted auth file names. This is encouraging for compatibility, but it is not proof that a real installed LYNE profile will be discovered: Electron's `userData` directory is derived from packaged app identity. Keep LYNE's package identity and verify the resolved path on Windows before shipping.

Do not rename legacy `liner_*` keys just because the visible product name is LYNE. They are existing persisted identifiers and changing them can make user data appear to vanish.

## Initial source comparison

A recursive Git tree comparison was made between the current LYNE-bundled client and upstream desktop 2.2.0:

- 858 files in the current bundled client.
- 1,180 files in upstream 2.2.0.
- 427 upstream-only files.
- 383 shared paths with different contents.
- 105 LYNE-bundled paths not present upstream.

This is a substantial source migration, not a safe one-file UI update. Reconcile the upstream changes in logical groups and retain LYNE-only modules rather than replacing the directory wholesale.

## Branch changes made

- Removed the startup cleanup that deleted `liner_right_sidebar`, `liner_sidebar_position`, `liner_sidebar_width`, and `liner_queue_popup_open` from local storage. These are existing layout-preference keys; deleting them during startup could reset a user's saved layout. The change is isolated to `lyne-new-liner-foundation-work`.
- No database, auth-session, account, playlist, liked-song, or listening-history records were migrated, deleted, or rewritten by this change.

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

## Incremental port completed

- Added `src/features/collection/lib/openRelease.ts`, adapted to LYNE's existing catalog adapter (`api.getAlbum`, `toClientTrack`, and `mediaUrl`) and player engine.
- Search-result album selection now follows the newer desktop interaction: known multi-track albums/EPs open their collection page; a one-track release is played directly; unknown release metadata gets a short lookup window and safely falls back to opening the album page.
- This does not replace LYNE's catalog, player, account storage, or social API.
- The change is committed on the migration branch only. A Windows build and runtime regression tests are still required before merge or release.

- Added LYNE-mapped aliases for the newer desktop design tokens (brand accent, fill/surface, control radii, and type scale) while retaining LYNE's existing light/dark theme values. This establishes a compatibility layer for subsequent component ports; it does not replace LYNE's global theme or add upstream font dependencies.

- Updated the LYNE sidebar shell and navigation controls toward the 2.2 layout: compact LYNE wordmark, 44×36 navigation hit targets, rounded active/hover surfaces, and theme-aware fill tokens. Kept LYNE's offline-mode filtering, route behavior, translation labels, settings modal, and LYNE branding. The upstream sidebar's separate library/profile widgets were not copied because those components are not present in the LYNE source tree and require a separate compatibility port.

- Reworked the top header to the compact 28px 2.2 layout with router-aware back/forward controls and LYNE's existing animated window-control component. The LYNE wordmark remains in the sidebar; the existing window-control IPC and minimize/maximize/close behavior are retained.

- Added a LYNE-native library rail to the refreshed sidebar for Liked Songs, Cached Songs, Local Files, owned playlists, and saved playlists. It reads existing LYNE library/cache/local-file stores and uses existing collection routes; it does not create or migrate library records.
- Added a signed-in avatar shortcut to the existing `/user/:username` profile page. That page continues to use LYNE's current user-profile API and profile-pin endpoint rather than replacing them with upstream profile storage.
- Build validation caught an incorrect barrel import for `useLikesCover`; corrected it to the hook's actual module path. The corrected branch head is being rebuilt.

- Added the sidebar library rail for Liked Songs, Cached Songs, Local Files, owned playlists, and saved playlists. It reads LYNE's existing library/cache/local-file stores and routes; it does not migrate or rewrite library records.
- Added a signed-in avatar shortcut to the existing `/user/:username` profile page, preserving its current profile-pin and follow/follower behavior.
- Added the 2.2 theme token aliases for fill/surface colors, control/item/panel radii, and type scale. Applied them to song rows and queue surfaces while retaining LYNE's existing glass treatment and light/dark palette.
- Added a crossfade cover renderer for fullscreen player artwork; it retains LYNE's cover loader and fallback component.
- Added focused tests for single-track release detection and direct playback/fallback behavior, and included them in the Windows CI test command.

- Ported the compatibility fixes from the existing desktop follow-up work: likes now send a supplied current-track snapshot when available, older playlists retry through the legacy read endpoint after a 404, local tracks can search lyrics by metadata when no embedded/stored lyrics exist, and all-search no longer loops on empty/failed results.
- Added Windows CI regression coverage for single-release playback, legacy playlist reads, and all-search empty/error handling.
- Added stable shell data attributes for the sidebar, main content, queue drawer, header, and search surfaces so the unified frosted-glass styling is scoped to LYNE's actual app chrome.
- Prepared the branch package version as 0.2.20; this is not a published release.
