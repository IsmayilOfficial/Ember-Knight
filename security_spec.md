# Ember Knight Leaderboard Security Specification

## 1. Data Invariants
1. **Identity Ownership**: Every document in `/speedrun_scores/{playerId}`, `/boss_rush_scores/{playerId}`, and `/endless_scores/{playerId}` must use `playerId == request.auth.uid` and `data.uid == request.auth.uid`.
2. **Verified Accounts Only**: All write operations (`create`, `update`, `delete`) require `request.auth != null && request.auth.token.email_verified == true`.
3. **Strict Schema & No Shadow Fields**: Incoming payloads must contain exact required keys (`hasAll` + `hasOnly`) with enforced type, range, enum, and regex constraints matching `firebase-blueprint.json`.
4. **No PII Exposure**: Public leaderboard documents contain only `uid`, sanitized `displayName` (1..24 chars), `armorId`, `difficulty`, `score`, `timeSec`/`floor`, and `updatedAt` — never email, phone, or token fields.
5. **Monotonic Personal Best Integrity**:
   - `speedrun_scores` updates must strictly improve `timeSec` (`incoming().timeSec < existing().timeSec`) or match `timeSec` with higher `score`, or update cosmetic `displayName`/`armorId` without worsening `timeSec`/`score`.
   - `boss_rush_scores` updates enforce the same time/score monotonicity.
   - `endless_scores` updates require `incoming().floor >= existing().floor` and `incoming().score >= existing().score`.
6. **Temporal Integrity**: `updatedAt` must equal `request.time`.

## 2. Adversarial "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated `create` on `/speedrun_scores/attacker`.
2. Impersonation `create` by signed-in user A writing to `/speedrun_scores/userB` (`playerId != auth.uid`).
3. UID mismatch `create` writing to `/speedrun_scores/userA` with `data.uid = "userB"`.
4. Unverified email write (`email_verified == false`) attempting `create`.
5. Shadow field injection (`extraAdmin: true` or `isVerified: true`) alongside valid fields.
6. Client-spoofed timestamp (`updatedAt: "2020-01-01T00:00:00Z"` instead of `request.time`).
7. Invalid `armorId` (`"rainbow_cheat"`) or invalid `difficulty` (`"godmode"`).
8. Display name poisoning (1KB string or HTML/special chars `"<script>alert(1)</script>"`).
9. Negative or absurd numeric poisoning (`timeSec: -5` or `floor: 9999999`).
10. Document ID poisoning (`playerId` > 128 chars or containing `$`/`.`/`/`).
11. Score/time downgrade update (trying to overwrite a faster `timeSec` with a slower one, or mutate `uid`).
12. Deleting another player's leaderboard entry (`/endless_scores/otherUid`).
