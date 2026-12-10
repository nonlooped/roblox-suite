--!strict
-- Controlled regression fixture. In Studio, run it in a server playtest of a
-- dedicated test experience; `lune run tests/lune/run` also runs it headlessly.
-- Every spec returns a list of named cases and injects fakes through the
-- scripts' test seams, so no case touches live services. PassPurchaseHelper is
-- client-side, but its spec supplies a fake LocalPlayer and MarketplaceService,
-- so it runs safely on the server without prompting anyone.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

type Case = { name: string, run: () -> () }

local SPECS = {
    { "roblox-datastores", "SafeDataStore.spec" },
    { "roblox-networking", "RateLimiter.spec" },
    { "roblox-gamepasses", "PassPurchaseHelper.spec" },
    { "roblox-teleport", "TeleportHelper.spec" },
    { "roblox-open-cloud", "OpenCloudRequest.spec" },
}

local suite = ReplicatedStorage:WaitForChild("RobloxSuite")
local failures = 0

for _, entry in SPECS do
    local spec = suite:WaitForChild(entry[1]):WaitForChild("tests"):WaitForChild(entry[2])
    local loaded, casesOrError = pcall(require, spec)
    if not loaded or type(casesOrError) ~= "table" then
        failures += 1
        warn(`[FAIL] {spec.Name}: {tostring(casesOrError)}`)
        continue
    end

    local cases = casesOrError :: { Case }
    local passed = 0
    for _, case in cases do
        local ok, err = pcall(function()
            case.run()
        end)
        if ok then
            passed += 1
        else
            failures += 1
            warn(`[FAIL] {spec.Name} > {case.name}: {tostring(err)}`)
        end
    end
    if passed == #cases then
        print(`[PASS] {spec.Name} ({passed}/{#cases} cases)`)
    end
end

assert(failures == 0, `{failures} regression case(s) failed`)
