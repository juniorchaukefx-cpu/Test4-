# Firebase Security Specification - AlphaForex AI Scanner

## 1. Data Invariants
- **User Ownership**: All trade records must be owned by a specific user. Users can only access (create, read, update, delete) their own trade data.
- **Identity Integrity**: The `userId` field in any trade document must strictly match the `request.auth.uid`.
- **Immutable Fields**: `symbol`, `type`, and `timestamp` of a trade should not be modifiable once created (or modified only within strict bounds).
- **Profile Security**: User profiles in `/users/{userId}` are private to that user.

## 2. The "Dirty Dozen" Payloads (Abridged for brevity)
1. **Identity Spoofing**: Attempt to create a trade with `userId: 'attacker_uid'` while authenticated as `victim_uid`.
2. **Resource Poisoning**: Create a trade with a 2MB string in the `reasons` field.
3. **Orphaned Write**: Create a trade without an existing user profile record.
4. **Shadow Field**: Update a trade to include `isPremium: true` in a collection where that field isn't allowed.
5. **Timestamp Trust**: Create a trade with a `timestamp` from 2010.
6. **Unauthorized Read**: Attempt to list all trades without a `where` clause filtering by `userId`.
7. **Negative Price**: Create a trade with `entryPrice: -50.0`.
8. **Invalid ID**: Create a user profile with an ID containing malicious characters.
9. **License Bypass**: Attempt to set `licenseVerified: true` manually via client SDK.
10. **Global Fetch**: Query `/trades` collection entirely as a signed-in user.
11. **Type Mismatch**: Send an array instead of a string for `symbol`.
12. **Status Hop**: (N/A for current schema, but relevant for future status fields).

## 3. Test Runner
(See `firestore.rules.test.ts` for implementation details).
