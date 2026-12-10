--!strict
-- Behavioral spec for OpenCloudRequest against a scripted fake HttpService.
-- Runs headlessly (tests/lune/run.luau) and in Studio (RunRegressionTests)
-- without sending real requests.
local HttpService = game:GetService("HttpService")

local OpenCloudRequest = require(script.Parent.Parent.scripts.OpenCloudRequest)

type Case = { name: string, run: () -> () }
type CloudResponse = OpenCloudRequest.CloudResponse

local function check(condition: any, message: string)
    if not condition then
        error(message, 2)
    end
end

local function equal(actual: any, expected: any, label: string)
    if actual ~= expected then
        error(`{label}: expected {tostring(expected)}, got {tostring(actual)}`, 2)
    end
end

local function response(status: number, headers: { [string]: string }?): CloudResponse
    return {
        Success = status >= 200 and status < 300,
        StatusCode = status,
        StatusMessage = `status {status}`,
        Body = "{}",
        Headers = headers or {},
    }
end

-- Each scripted step is a response, or a string that RequestAsync throws.
local function withHttp(steps: { any }, body: (requests: { any }) -> ())
    local requests = {}
    local fake = {
        GetSecret = function(_: any, name: string)
            return `secret:{name}`
        end,
        JSONEncode = function(_: any, value: any)
            return HttpService:JSONEncode(value)
        end,
        JSONDecode = function(_: any, text: string)
            return HttpService:JSONDecode(text)
        end,
        RequestAsync = function(_: any, request: any)
            table.insert(requests, request)
            local step = table.remove(steps, 1)
            if step == nil then
                error("unexpected extra request", 0)
            elseif type(step) == "string" then
                error(step, 0)
            end
            return step
        end,
    }
    local realHttp = OpenCloudRequest._http
    OpenCloudRequest._http = fake :: any
    local ok, err = pcall(function()
        body(requests)
    end)
    OpenCloudRequest._http = realHttp
    if not ok then
        error(err, 0)
    end
end

local NO_WAIT = { ["retry-after"] = "0" }

local cases: { Case } = {}
local function case(name: string, run: () -> ())
    table.insert(cases, { name = name, run = run })
end

case("only safe or declared-idempotent methods may retry", function()
    local mayRetry, attempts = OpenCloudRequest._retryPlan("get", { maxAttempts = 4 })
    check(mayRetry and attempts == 4, "GET retries")
    mayRetry, attempts = OpenCloudRequest._retryPlan("POST", { maxAttempts = 4 })
    check(not mayRetry and attempts == 1, "POST does not retry")
    mayRetry, attempts = OpenCloudRequest._retryPlan("PATCH", { idempotent = true })
    check(mayRetry and attempts == 3, "declared idempotent PATCH retries")
end)

case("retry delay honors Retry-After, then rate-limit reset, then backoff", function()
    local limited = response(429, { ["Retry-After"] = "7", ["x-ratelimit-reset"] = "20" })
    equal(OpenCloudRequest._retryDelay(limited, 1), 7, "Retry-After (case-insensitive)")
    limited.Headers = { ["x-ratelimit-reset"] = "20" }
    equal(OpenCloudRequest._retryDelay(limited, 1), 20, "rate-limit reset")
    limited.Headers = { ["retry-after"] = "-1" }
    equal(OpenCloudRequest._retryDelay(limited, 3), 2, "invalid header falls back to backoff")
    equal(OpenCloudRequest._retryDelay(nil, 1), 0.5, "backoff without a response")
end)

case("GET retries transient statuses and sends the API key", function()
    withHttp({ response(503, NO_WAIT), response(200) }, function(requests)
        local ok, result = OpenCloudRequest.call("get", "universes/1")
        check(ok, "request succeeded")
        equal((result :: CloudResponse).StatusCode, 200, "final status")
        equal(#requests, 2, "requests")
        local request = requests[2]
        equal(request.Url, "https://apis.roblox.com/cloud/v2/universes/1", "url")
        equal(request.Method, "GET", "normalized method")
        equal(request.Headers["x-api-key"], "secret:APIKey", "api key header")
        equal(request.Body, nil, "no body")
    end)
end)

case("non-idempotent mutations are sent exactly once", function()
    withHttp({ response(503, NO_WAIT) }, function(requests)
        local ok, result, err = OpenCloudRequest.call("POST", "things", { name = "x" })
        check(not ok, "request failed")
        equal((result :: CloudResponse).StatusCode, 503, "response returned")
        equal(err, "status 503", "error")
        equal(#requests, 1, "requests")
        equal(HttpService:JSONDecode(requests[1].Body).name, "x", "JSON body")
    end)
end)

case("idempotent retries never pair a thrown error with a stale response", function()
    withHttp({ response(500, NO_WAIT), "HttpError: Timedout" }, function(requests)
        local ok, result, err = OpenCloudRequest.call(
            "PUT",
            "things/1",
            { name = "x" },
            { idempotent = true, maxAttempts = 2 }
        )
        check(not ok, "request failed")
        equal(result, nil, "no stale response")
        equal(err, "HttpError: Timedout", "latest error")
        equal(#requests, 2, "requests")
    end)
end)

case("permanent statuses and long server delays stop retries", function()
    withHttp({ response(403) }, function(requests)
        local ok = OpenCloudRequest.call("GET", "universes/1")
        check(not ok, "403 failed")
        equal(#requests, 1, "403 not retried")
    end)
    withHttp({ response(429, { ["retry-after"] = "3600" }) }, function(requests)
        local ok, result = OpenCloudRequest.call("GET", "universes/1")
        check(not ok, "429 failed")
        equal((result :: CloudResponse).StatusCode, 429, "429 response returned")
        equal(#requests, 1, "hour-long Retry-After not awaited")
    end)
end)

case("invalid requests are rejected before sending", function()
    withHttp({}, function(requests)
        local invalid: { { any } } = {
            { "TRACE", "things" },
            { "GET", "" },
            { "GET", "things/../secrets" },
            { "GET", "things", { body = true } },
            { "GET", "things", nil, { maxAttempts = 0 } },
            { "GET", "things", nil, { maxAttempts = 1.5 } },
        }
        for index, input in invalid do
            local ok, result, err = OpenCloudRequest.call(input[1], input[2], input[3], input[4])
            check(not ok and result == nil, `input {index} rejected`)
            check(type(err) == "string", `input {index} explains why`)
        end
        equal(#requests, 0, "requests")
    end)
end)

case("decodeBody handles empty, invalid, and valid JSON", function()
    withHttp({}, function()
        local empty, emptyError = OpenCloudRequest.decodeBody("")
        check(empty == nil and emptyError == nil, "empty body")
        local invalid, invalidError = OpenCloudRequest.decodeBody("{not json")
        check(invalid == nil and invalidError ~= nil, "invalid body")
        local decoded = OpenCloudRequest.decodeBody('{"path":"universes/1"}')
        equal(decoded and decoded.path, "universes/1", "decoded field")
    end)
end)

return cases
