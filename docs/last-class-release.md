# Last Class redesign verification

Verified on 2026-12-03 using installed desktop Chrome, Playwright, the real PeerJS Cloud signaling service, and local HTTP hosting. UI tests use separate browser contexts for teacher/student identities. Load tests additionally create real WebRTC peers inside a browser harness; these are not separate physical devices.

## Actual results

| Area | Evidence / result |
|---|---|
| Authoritative model | 19 Node tests: voting, disconnects, explicit removal/exclusion, capacity, private tokens, bounded movement, drafts, consent locks, appearance persistence, teacher launch idempotence, recovery, timeline progression, credits controls and v1 migration |
| Variable live class size | 1, 2, 14, 30 and 42 concurrent student connections exercised; no join failures at the 14/30/42 milestones |
| Names and identity | Duplicate names accepted as different token identities; student reload kept ID, appearance and saved Korean writing |
| Rabbits | 80-player model capacity test; all 200 generated assigned appearance codes AND rendered front-facing PNGs unique; 200 spawn positions bounded |
| Teacher recovery | Reload during flight retained exactly the same departure/end timestamps and all 42 student records; reload in credits retained phase and vote records |
| Recovery files | Downloaded JSON backup and imported into a clean browser context; 42 records and phase restored from file |
| Draft privacy | Private text absent from host snapshot; opt-in sharing immediately visible remotely; saving committed both prompts |
| Controls | Dialogue action physically walks to board; WASD/arrow movement synced; phone D-pad moved the shared character; teacher rabbit walking worked |
| Voting | One of two votes stayed in voting; second vote began countdown; frozen offline ballots not silently erased; exclusion retains writing in model |
| Teacher launch | Forced launch warned of 40 unfinished reflections, retained zero consent votes and recorded kind=teacher; duplicate launch rejected by model |
| Cinematic | Full default unanimous flow reached ascent, fade and credits; configurable 20-second empty preview also reached credits; manual countdown, cancellation, force and skip exercised |
| Projector | Read-only spectator received full scene and credits without adding to student count or ballot; clean game view captured |
| Ending | Teacher pause held projector scroll position; previous/next seek matched teacher/projector even when paused; speed controls .25 and 3 updated shared playback; reading hold followed by a smooth glide verified |
| Long text | 560-character Korean response pair, adaptive time, phone card with 501px viewport and 800px content; manually scrolled to full 299px remainder and read final text |
| Audio | Main and For River loop flags true; main playback, ending playback and crossfade exercised; mute/re-enable and separate controls present; negative crossfade progress bug reproduced and fixed |
| Responsive / access | 1440×900, 1280×800, 1920×1080, phone 390×844, fractional DPR1.25; integer physical-pixel draw scale and snapped coordinates; fullscreen entry/exit; reduced-motion CSS |
| Language | Korean/English toggle, Korean dialogue and journal; shared original rcc-lang preference; exact writing prompts preserved |
| Existing modes | Wheel spin/skip, Race order/skip, Crane pick/reveal/present, Board pick/reveal/present and Last Class navigation passed |
| Final runtime | No JavaScript page errors in the final local regression sessions |

Screenshots are delivered with the task's local output report, including gameplay, projector, chalkboard, launch, desktop/mobile ending and full long-text reading.

## Fixed during QA

- Crossfade timestamp could be slightly earlier than the call's performance.now(), producing a negative volume: clamp progress to [0,1].
- Projector joining an already paused ending inherited a permanent local pause: separate local pause from teacher-controlled time.
- Previous/next while paused failed to reposition the host: apply authoritative control changes immediately.
- Translating elements with nested inputs could destroy controls or duplicate multiline prose: retain the inputs and original markup.
- Fractional DPI and short desktop windows could crop important scene content: integer device scaling, bounded camera offset and shorter dialogue frames.
- Moving the entire background during ascent exposed a rectangular sky edge: feather terrain independently into the flight sky.
- Skipping to credits could briefly expose the world behind the black background: keep black opaque and fade only the text/film.

## Boundaries and untested conditions

- Wi-Fi + mobile data on separate real devices, actual lecture-room NAT/firewalls, browser OS audio output and physical projector hardware were not tested here.
- 200 is a configurable room limit, not validated simultaneous network capacity. Live load evidence ends at 42 students.
- The teacher remains authoritative. The HTTPS relay transports messages through a temporary D1 mailbox; browser-local persistence and recovery backups protect the lasting record. There is no automatic host failover. New arrivals need the teacher to be connected.
- Private drafts persist on the student's device. Clearing that device's browser storage removes those private drafts; submitted writing is in the teacher state and recovery export.
- The original map is a baked custom illustration with separate collision/animation layers, not an editable RPG Maker tile set. Asset provenance and exact generation prompt: [art notes](../assets/last-class/README.md).
- Background-tab logic uses saved absolute times and interval checks. Real mobile OS process suspension remains outside these desktop-browser tests.

## Post-deploy verification scope

After Pages publishes, repeat new-asset/script loading, live host creation, a distinct student join, board submission, teacher launch/skip and ending/audio loading against the public URL. The task's final local report records the deployment outcome and exact commit.

## Teacher launch / spinning-bunny follow-up — 2026-12-03

- Added a persistent teacher launch button outside the journal: gathering, voting, countdown override and credits replay are supported. In-flight duplicate commands are ignored, including a stale countdown command arriving after departure.
- Empty rooms can launch; incomplete writing only requires acknowledging the unfinished count. Votes are never fabricated. Completed reflections and identities survive relaunch.
- Removed the orbiting paper-rabbit loop from the flight renderer. Paper memories gather and board before takeoff, then stay inside the rocket.
- Browser checks: empty launch, zero-vote launch with one incomplete student, countdown bypass, relaunch with preserved memories, student-hidden controls, mobile placement and journal close access. Early/mid-flight screenshots showed no orbiting bunny. No JavaScript page errors in these checks.

## Cross-network connection repair — 2026-12-03

- User confirmed that the page loaded on other PCs/networks but joining timed out. The old default relied on PeerJS signaling plus direct WebRTC without a working TURN relay. Such signaling does not ensure a usable data connection through NAT/firewalls.
- Added an HTTPS mailbox relay on Sites/Cloudflare Workers with D1. Last Class uses it by default. The teacher still validates all commands and owns the lasting state. Other game modes retain their original transports.
- Client batches requests at a target 200 ms interval, coalesces snapshots/motion, retries exact message IDs, and backs off during outages. The server deduplicates retries and separates private mailboxes, teacher credentials and public broadcast delivery. Reloading the teacher changes its generation; students reintroduce themselves using their existing private reconnect token.
- New full recovery backups carry the relay ownership key separately from the room object. Restore removes that field before normalizing/publication. No recovery key is included in public game snapshots or student links.
- Browser QA with the WebRTC constructor deliberately disabled: teacher creation, separate-context student join, movement, editable physical chalkboard, Korean reflection save, temporary offline recovery, teacher reload, read-only projector, synchronized immediate launch and return. Wrong room codes produced actionable messages. A forged teacher key returned HTTP 401.
- Load QA used 42 live HTTPS clients on this execution machine, including heartbeat messages. All 42 saved reflections. A fresh teacher browser restored the backup and recovered 42 online identities and all 42 memories. These remain simulated clients, not 42 physical computers.
- Six protocol tests cover unauthorized access, mailbox privacy, request deduplication, lost join-response cursor recovery, teacher generations, expiry and CORS. All six plus the existing 19 model tests passed. Worker ESM artifact validation passed.
- Public deployment verification must still confirm hosted D1 provisioning and live HTTPS joining. Actual two-device tests across different physical networks are still unverified; a network blocking the relay hostname can still prevent access.
