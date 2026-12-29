# Spec: Scan (F2)

## Goal

Get a user from zero to 10 clean items in minutes. The flow must be forgiving, fast and satisfying.

## Flow

1. **Entry:** a floating Scan button, or the empty-state CTA. Request camera permission with a one-line reason; offer photo-library import as the fallback.
2. **Modes:** _Single_ (one item, review) and _Batch_ (default after the first item). In batch the user keeps snapping, and processing happens in the background.
3. **Capture screen:** live camera with a guide frame. Live hints: "move closer", "more light", "lay it flat", "plain background helps". The shutter is disabled while the frame is unusable (blur or darkness).
4. **Quality gate (on-device, ~instant):** blur (Laplacian variance), exposure, subject coverage 40–90% of the frame. If it fails, show a soft warning with "use anyway".
5. **Cut-out (on-device):** iOS Vision foreground-instance mask; Android ML Kit subject segmentation. Result is a transparent PNG/WebP, cropped to the bounding box with padding. If it fails or confidence is low, keep the original and flag `needs_cutout` for the server fallback.
6. **Prepare:** resize to ≤1024px, compute SHA-256 and dominant colours, write to the local DB with `status=pending`, and show the item in the closet immediately with a shimmer.
7. **Upload queue:** persistent (survives kill and offline), parallelism 3, resumable, exponential backoff.
8. **Server:** `POST /items` is idempotent on the hash, then a tagging job. The result syncs back and the shimmer is replaced by the name and chips.
9. **Review:** a "Review" tray lists `needs_review` items (confidence < 0.6). Each is a one-tap confirm, or edit via chips (category, colour, formality, warmth, season, name).
10. **Done state:** a "Your closet: N items" summary with an immediate "Generate an outfit" CTA once ≥ 1 top, 1 bottom and 1 pair of shoes exist.

## Edge cases

- Duplicate photo (same hash): "You already have this", with a link to the item.
- Multiple garments in one photo: v1 asks the user to retake ("one item at a time"). Multi-item detection is v2.
- Offline: capture and queue work offline, and tagging waits for a connection.
- Bad cut-out: "Retake" or "Use original".
- Free-plan item limit reached: soft upsell and the existing closet remains usable.
- Permission denied: library import path plus a deep link to settings.
- Low storage / upload failure: item stays `pending` with a retry affordance.

## Acceptance criteria

- Capture-to-closet-card (shimmer) under 1.5s; tags typically back within 5s on a normal connection.
- Batch of 20 items completes without blocking the camera.
- Killing the app mid-upload resumes with no duplicates.
- Works identically on iOS and Android simulators and one low-end Android device.
- Analytics: `scan_started`, `item_captured`, `quality_gate_failed`, `cutout_failed`, `item_tagged`, `item_edited`, `scan_session_completed {count}`.

## Tech notes

`expo-camera` or `react-native-vision-camera` (frame processors for the blur/coverage checks) · Expo Modules API wrappers for the Vision and ML Kit segmentation (one small native module with a shared TS interface) · `expo-image-manipulator` for resize · a persistent queue stored in SQLite.
