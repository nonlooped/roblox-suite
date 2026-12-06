---
read_when: "Create a pass, find its asset ID, or configure sales and test access"
last_reviewed: 2026-12-06
---

# Creation and setup of game passes

**Official source:** https://create.roblox.com/docs/en-us/production/monetization/passes

## Create a pass and copy its ID

1. Creator Dashboard → Creations → select your published experience → Monetization → Passes → **Create a Pass**.
2. Upload a circular-crop-safe icon (`.jpg`, `.png`, or `.bmp`, max 512×512; keep key detail inside the center circle).
3. Enter name and description, then submit.
4. Hover the pass → **⋯** → **Copy Asset ID**. Use this numeric ID in `MarketplaceService` calls (`GetProductInfoAsync`, `PromptGamePassPurchase`, `UserOwnsGamePassAsync`, `GetPassOwnershipAsync`).

## Enable external store sales

Select the pass → **Sales** → enable **Item for Sale** → set price (1 to 1,000,000,000 Robux) → save. For Buy Robux bonus promotions, opt in under the pass's **Promotions** tab (requires thumbnail, non-random-item status, and 50–800 Robux price if on sale).

## Group-owned experiences

Passes inherit ownership from their parent experience. For group-owned experiences, manage passes under the group's Creator Dashboard with a role that has monetization permissions.

## Dedicated test setup

- Maintain a separate test experience/universe mirroring production; never test purchases against production data.
- Enable **Studio Access to API Services** only when a specific backend API requires it and only on the test experience.
- Studio mock purchases do **not** enforce the May 30, 2026 same-experience pass/product ownership check—confirm every pass ID belongs to the target experience before publishing.
- Follow the [server grant pattern](purchase-flow-and-granting.md#verify-before-granting) and [test checklist](purchase-flow-and-granting.md#test-on-a-dedicated-experience).

## Common setup mistakes

- Passing `Enum.InfoType.Product` instead of `Enum.InfoType.GamePass` to `GetProductInfoAsync`.
- Hardcoding Robux prices in UI instead of reading `GetProductInfoAsync` (breaks regional pricing).
- Prompting already-owning players instead of checking `GetPassOwnershipAsync(...).Owned`.
- Placing grant logic in a `LocalScript`.
