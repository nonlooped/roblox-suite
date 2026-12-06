---
read_when: "Reproduce latency, jitter, or packet-loss problems in Studio"
last_reviewed: 2026-12-06
---

# Studio network simulation

**Official source:** https://create.roblox.com/docs/en-us/studio/network-simulator

Network Simulator is a Studio beta affecting playtests only (not live players). Enable **New Device Simulator** under **File → Beta Features**, restart Studio, and open **Test → Device Simulator → Network**.

- **Inbound** = server → client (replicated state, server remotes). **Outbound** = client → server (inputs, client remotes). Latency, jitter, and packet loss are configured independently per direction.
- Presets and edits are staged until you click **Apply** (updates a running playtest immediately).
- Simulated values add on top of real latency (including internet latency in Team Test). Both inbound and outbound latency contribute to round-trip ping.
- **Ideal Fiber** still adds 8 ms per direction; set all six fields to `0` and apply for a zero-added-delay baseline. **Reset** stages Ideal Fiber rather than disabling simulation.
- Packet loss is a percentage (`0.50%` = half a percent, not 50%).
- Custom presets persist across Studio restarts, but active applied values reset on restart.

Change one direction at a time to isolate request vs response delays, and test duplicate submissions, timeouts, and stale `UnreliableRemoteEvent` packets. The underlying `NetworkSettings` properties are `InboundNetworkMinDelayMs`, `OutboundNetworkMinDelayMs`, `InboundNetworkJitterMs`, `OutboundNetworkJitterMs`, `InboundNetworkLossPercent`, and `OutboundNetworkLossPercent`.
