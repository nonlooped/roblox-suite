---
read_when: "Configure API keys, OAuth, scopes, or key rotation"
last_reviewed: 2026-12-06
---

# Open Cloud authentication and keys

> OAuth registration and place-publishing scope notes remain experimental pending a second human review.

**Official sources:**
- https://create.roblox.com/docs/en-us/cloud/auth/api-keys
- https://create.roblox.com/docs/en-us/cloud/auth/oauth2-overview
- https://create.roblox.com/docs/en-us/cloud/auth/oauth2-registration
- https://create.roblox.com/docs/en-us/cloud/reference/scopes
- https://create.roblox.com/docs/en-us/cloud-services/secrets

## Authentication models

| Model | Use | Stability |
| --- | --- | --- |
| **API key** (`x-api-key` header) | Automation, CI/CD, server-to-server, in-experience `HttpService` | Recommended default |
| **OAuth 2.0** | Third-party apps acting on behalf of other Roblox users | Supported, versioned |
| **Legacy cookie** | One-off internal scripts only | Unsupported; breaks without notice—avoid in production |

## Creating and scoping API keys

Create keys at [Creator Dashboard → API Keys](https://create.roblox.com/dashboard/credentials?activeTab=ApiKeysTab):
1. Create **separate keys per application** with minimum required operations (e.g. `universe.memory-store:flush` only for a flush tool).
2. Restrict scopes to specific experiences (`universeId`) or named data stores (`{universeId, datastoreName}`) instead of `*`.
3. Add **IP allowlists** (CIDR) for external servers/CI—never for keys called from Roblox game servers (whose IPs are dynamic).
4. Store keys in a secrets manager or Roblox [Secrets Store](https://create.roblox.com/docs/en-us/cloud-services/secrets). Never commit keys or paste them in public channels.

### Group keys vs place publishing

An API key inherits every resource its owning account can reach. For **group-owned resources**, create a dedicated alternate Roblox account with only the minimum required group role and generate keys there.

**Place publishing exception:** Publishing places via `PATCH /assets/v1/assets/{placeId}` requires `universe:publish` (and `universe-places:write` for save-only `published: false`). Group-owned API keys cannot be granted `universe:publish`—create that key under a user account.

### Prefill links

Tools can link creators to a pre-populated key form:

```text
https://create.roblox.com/dashboard/credentials?prefill=1&scope={scopeType}:{target}:{operations}
```

- Targets: empty (user selects), `{universeId}`, `U` (signed-in user), `G{groupId}`, `{universeId},{encodedDataStoreName}`, or `*`.
- Review all preselected permissions before generating a key.
- **Policy rule:** Never use prefill links to collect API keys from other Roblox users (violates the Creator Third-Party App Policy); use OAuth 2.0 instead.

## Key lifecycle and 60-day auto-expiry

| Status | Cause | Resolution |
| --- | --- | --- |
| `Active` | Usable | — |
| `Disabled` | **Enable Key** toggled off | Re-enable |
| `Expired` | Configured expiration passed | Update or remove expiration |
| `Auto-Expired` | **Unused or unmodified for 60 days** (even with no expiration set) | Disable then re-enable, or edit any property |
| `Revoked` | Group key owner lost group access | Regenerate |
| `Moderated` / `User Moderated` | Secret rotated by Roblox or owner moderated | Regenerate / resolve moderation |

## Introspect endpoint

Verify key validity, caller IP access, moderation status, and effective scopes when debugging 401/403 errors:

```bash
curl --location --request POST 'https://apis.roblox.com/api-keys/v1/introspect' \
  --header 'Content-Type: application/json' \
  --data '{"apiKey": "your-api-key"}'
```

## OAuth 2.0 app registration and review

Select one app category before choosing scopes; available scopes follow that category. Request only permissions exercised by implemented features. Public review requires a demo video (≤ 1 minute) covering signed-out state, consent flow, redirect, and resulting app behavior, plus justification for category and scopes. The app remains private until approved.

Note that some OpenAPI scopes (including Luau execution and place-instance operations) are marked first-party only—confirm an operation's supported credentials before designing a third-party OAuth app around it.
