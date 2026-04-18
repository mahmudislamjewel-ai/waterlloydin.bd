# WaterLloyd Security Specification

## Data Invariants
1. All readings must be public (`visibility == 'public'`).
2. Every reading must contain exactly 10 fields.
3. Coordinates and sensor values must be numeric.
4. `createdAt` must be a valid timestamp or ISO string.

## The "Dirty Dozen" Payloads (Deny Cases)
1. Missing `ph`: `{ "username": "test", "lat": 0, "lon": 0, "tds": 0, "turbidity": 0, "temperature": 0, "qualityScore": 0, "visibility": "public", "createdAt": "2026-04-18T00:00:00Z" }`
2. Extra field `hacker`: Adding a hidden field to bypass validation.
3. Private visibility: Setting `visibility: "private"`.
4. String latitude: `{ "lat": "23.7" }`
5. Negative TDS (not strictly forbidden by user prompt but good practice, though I'll stick to requested types first).
6. Unauthorized update: Attempting to modify an existing reading.
7. Unauthorized delete: Attempting to delete a reading.
8. Incorrect `createdAt` type: Using a boolean.
9. Long `username`: Preventing resource exhaustion.
10. Junk `readingId`: ID poisoning.
11. No auth but private visibility (not relevant since all must be public).
12. Bulk download/dump attempt (list without visibility check).

## Firestore Rules Draft
Stored in `firestore.rules`.
