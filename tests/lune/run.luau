--[[
Headless regression runner. From the repository root:

    lune run tests/lune/run

Runs every critical-domain spec against RobloxMock with per-case results, then
runs the Studio entry point (tests/RunRegressionTests.server.luau) unchanged in
portable mode. Exits nonzero on any failure.
]]

local fs = require("@lune/fs")
local process = require("@lune/process")

local RobloxMock = require("./RobloxMock")

local SPECS = {
    "roblox-datastores/tests/SafeDataStore.spec",
    "roblox-networking/tests/RateLimiter.spec",
    "roblox-gamepasses/tests/PassPurchaseHelper.spec",
    "roblox-teleport/tests/TeleportHelper.spec",
    "roblox-open-cloud/tests/OpenCloudRequest.spec",
}
local STUDIO_RUNNER = "tests/RunRegressionTests"

local root = string.gsub(process.cwd, "[/\\]$", "")
if not fs.isFile(`{root}/default.project.json`) then
    print("Run from the repository root: lune run tests/lune/run")
    process.exit(2)
end

local failedSpecs = 0
local totalCases = 0
local passedCases = 0

local function printOutput(output: { string })
    for _, line in output do
        print(`      {line}`)
    end
end

for _, specPath in SPECS do
    local mock = RobloxMock.new(root)
    local loaded, cases = pcall(mock.require, mock.find(specPath))
    if not loaded or type(cases) ~= "table" or #cases == 0 then
        failedSpecs += 1
        print(`FAIL  {specPath}: could not load cases: {tostring(cases)}`)
        printOutput(mock.output)
        continue
    end

    local failures = {}
    for _, case in cases do
        local outputStart = #mock.output
        local ok, err = pcall(case.run)
        if not ok then
            table.insert(failures, {
                name = case.name,
                err = tostring(err),
                output = table.move(mock.output, outputStart + 1, #mock.output, 1, {}),
            })
        end
    end

    local passed = #cases - #failures
    totalCases += #cases
    passedCases += passed
    print(`{if #failures == 0 then "PASS" else "FAIL"}  {specPath} ({passed}/{#cases} cases)`)
    if #failures > 0 then
        failedSpecs += 1
        for _, failure in failures do
            print(`    x {failure.name}: {failure.err}`)
            printOutput(failure.output)
        end
    end
end

-- Portable mode: the Studio fixture must find, load, and pass every spec too.
local mock = RobloxMock.new(root)
local runnerOk, runnerError = pcall(mock.run, STUDIO_RUNNER)
local reportedPasses = 0
for _, line in mock.output do
    if string.find(line, "^%[PASS%]") then
        reportedPasses += 1
    end
end
if runnerOk and reportedPasses == #SPECS then
    print(`PASS  {STUDIO_RUNNER}.server.luau (portable mode, {reportedPasses}/{#SPECS} specs)`)
else
    failedSpecs += 1
    print(`FAIL  {STUDIO_RUNNER}.server.luau (portable mode, {reportedPasses}/{#SPECS} specs)`)
    if not runnerOk then
        print(`    x {tostring(runnerError)}`)
    end
    printOutput(mock.output)
end

print(`\n{passedCases}/{totalCases} cases passed; {failedSpecs} failing suite(s)`)
process.exit(if failedSpecs == 0 then 0 else 1)
