# Household meal sync - deployment checklist
This branch pairs with meal-plan's household-meal-sync branch. Do not deploy either client to production until the Realtime Database rules have been checked in the Emulator Suite and deployed to the Game on project. No production data is required for testing.

## Combined weekly import
The existing private Game on JSON stays the root. Add the entire existing two-serving meal-planner JSON under the "mealPlan" property:
```js
const combined = {...gameOnJson, mealPlan: mealPlannerJson};
```
Both use the same Sunday-Saturday dates and meal names. Recipe nutrients must match the personal planned per-serving estimates; known numbers or null. Unknown restaurant meals may omit recipes. Private events, movement, reviews, actual logs, and notes are never sent into the shared plan. Changes to the shared plan affect current and future planned display only. Marking cooked in the shopping app never records an actual personal meal.

## Test and release order
1. Run npm install and npm test (schema tests). With Firebase CLI and Java, run `firebase emulators:exec --project demo-game-on --only database "npm run test:rules"`. The emulator tests use fake owner, member, and outsider.
2. In Firebase Console, confirm current deployed Realtime Database rules match the existing repository's personal path protections and retain any additional production rules before editing. The new rules leave /users unchanged. Apply only the reviewed new household and invitation branches. Check Anonymous Auth enabled and add the meal planner's hosting domain to Authentication authorized domains if needed. Do not use the private personal access code in the meal planner.
3. Deploy rules first (project game-on-5db89, confirm correct default instance): `firebase deploy --only database --project game-on-5db89`. Then deploy reviewed branches using each app's existing deployment process. Do not automatically deploy the old public groceries database rules. The meal app stops using that database and keeps its locally cached data; cloud-only old shopping data is not automatically migrated. Before deploying, export/back up the legacy grocery plan and complete or record any current basket ticks.
4. In Game on, open Saturday Reset > Settings > Household meal planner, create a one-use code. On each meal-planner device (Laura and Nick), tap Connect Game on and enter a different code. The invite is claimed before access is granted; codes expire in about 14 minutes. Owner can revoke paired devices. Cached recipes cannot be remotely erased. Unused invites may still be redeemed before expiry.
5. Confirm the combined JSON in Saturday Reset. A failed household publish leaves the private week saved and exposes Retry sharing last imported plan. New household weeks are published from Game on; changing the current meal plan via the meal planner's Update plan accepts a complete refreshed plan (including shopping). The separate household database uses per-item checkbox updates. Neither device reads the owner's /users path.
6. Verify two devices can see the same menu and toggle grocery items; on Game on check the original baseline and private actuals remain intact. Check outsider access is denied and revocation cuts off live access.

The branch does not implement a recipe editor or automatic conversion of free-text quantities to shopping packs; provide a revised full meal plan when replacing meals. The shared plan holds current week only; existing Game on plan history remains private. The old database's live rules cannot be inferred from its source comment.
