# Roll Call Crane

A classroom picker for a projector. First the order of the groups is set, by an old roulette wheel or by a race of endangered animals. Then a crane picks one student's can from each group. The teacher marks the student present or absent. If the student is absent, their cans leave the machine and the crane picks again.

Live: https://ji-hun-git.github.io/clawmacine/

<p align="center">
  <img src="assets/demo.gif" width="100%" alt="Screen recording of Roll Call Crane: the roulette wheel sets the group order, cans drop into the machine, the axolotl on the crane for Group 3 plays with the cans and grabs one, and the can turns round to reveal the student, who is marked present."/>
</p>

<p align="center"><sub>Recorded round: the wheel sets the order, the crane for Group 3 picks a can, and the revealed student is marked present.</sub></p>

## A round

1. **Roster.** Add names, set the number of groups (up to 8), paste a list (a line such as `Group 2` starts a new group), shuffle names into groups, or drag a name to another group. Tap a name to mark it absent before the game starts. Each group picks its animal here.
2. **Order.** Choose **Wheel** or **Race** on the left.
   - **Wheel:** a steel ball rides the track, drops past the diamonds and rattles into a pocket. The pocket's number is the next group.
   - **Race:** the groups' animals run one lane each. The finishing order is the group order.

   When the order is set, **To the crane** unlocks after a moment, so a spare press of Space cannot skip the order.
3. **Crane.** The group's animal rides the crane. Every can in the machine wears a **?** label, so nobody can tell whose can is whose. Press **START** (or Space) and a three-count runs; then the crane moves on its own. Before the real grab it plays with one or two other cans: it hovers over one, swats one across the pile, or lifts one and drops it. Nobody steers it.
4. **Roll call.** The can comes out of the chute still showing **?** and turns round to the name, which takes the whole screen. Press **P** for present or **A** for absent. **Z** undoes the last mark. After present, **Next** (or Space) moves to the next group, whose crane waits for START again. After absent, that student's cans leave and the crane picks again by itself.

## Board mode

A third game, separate from the crane. Every name sits on a tile of a lit board. Press **Light up** (or Space) and a light chases across the tiles, slows down and stops on one name. Mark the student present or absent. Either way the name is marked on the board and sits out every later pick; after an absent mark the lights run again by themselves. **Z** takes back the last mark.

**Shuffle** (or S) moves the tiles to new places with one of five animations picked at random: scatter, swirl, tornado, card flip or rain. It only changes where tiles sit, never the odds. A picked name flies off the board into the **Picked** tray beside it, numbered in order, with absent names listed below; the board closes up around the gap.

Under the board: **Edit names** (type a name on the last tile, or press × on a tile to remove it), **Clear marks**, **Load roster** (replace the board with the roster's names) and **Copy picks**. The board's names and marks are saved in the browser. The winner is drawn uniformly from the names still unmarked before the first light; in a test of 3,200 picks over 16 names every name came up between 183 and 224 times.

## Last Class

Open [`last-class.html`](last-class.html), or choose **Last Class** alongside the original modes. This standalone multiplayer RPG takes place in an original moonlit coastal classroom. Each student receives a persistent procedural rabbit, with directional movement, different ears, markings, accessories, blinking and writing animation.

1. **Teacher:** choose **Begin a last class**, copy the student link from **Class journal**, and keep this host tab open. The teacher has their own rabbit; enable **Walk with the class** to move it. The journal is closed during play.
2. **Students:** the shared link only asks for a name. Walk with WASD, arrows, clicking or the phone D-pad. Click the physical board, press **E**, or choose the dialogue action to walk over before writing.
3. Write **From this class...** and **I describe Games as...** (280 characters each). Drafts are private and saved on the student's device. **Share my draft live** explicitly publishes unfinished text. Submitted words become paper rabbits in the clearing, and appear with the student's name and rabbit in the ending.
4. **Departure:** open the final vote for unanimous launch, begin a teacher-controlled countdown, or use the persistent **Launch rocket now** button. It works before voting, during voting and during the countdown, and is available again in the ending. A flight already underway cannot be restarted. A teacher decision reports unfinished reflections, preserves the original votes and records a separate launch reason. Offline students remain on the ballot; the teacher can exclude a ballot while preserving its writing, wait for reconnection, or launch manually. Reopening preserves all submitted memories.
5. **Projector:** open or copy a separate projector link from the journal. It is a read-only spectator, never a student or voter. Its management UI stays hidden; hover or focus the top edge for local sound/fullscreen controls.
6. **Cinematic:** default 44 seconds, configurable from 20–90. Paper memories board once before takeoff, rabbits come together, the rocket ignites and ascends without orbiting paper rabbits, and the scene fades completely to black. There is no landing. Cancel or skip from the host. Preview/replay works even with an empty room.
7. **Ending:** every submitted reflection, name and rabbit travels right to left. The teacher controls synchronized 0.25–3× speed, pause, previous, next and replay. Longer writing receives more time and scrolls vertically when necessary. Students can pause locally and scroll within long cards. Export saves UTF-8 text.

The supplied **To the Moon – Main Theme** loops in the clearing and crossfades into **For River – Piano (Johnny's Version)**, which loops in the ending. Browser playback needs a user gesture; projector viewers can enable sound locally. **M** or the sound buttons mute music and all synthesized effects together. Music and SFX have separate volume controls. Wind/water ambience, footsteps, chalk, countdown and rocket sounds are synthesized locally. The host can replace the main theme with a local file.

### Persistence, networking and classroom size

The teacher remains authoritative, but Last Class now carries classroom messages through a public HTTPS relay instead of requiring direct WebRTC connections between PCs. Students do not need an account. `js/last-class-config.js` selects the relay; the other game modes retain their existing networking. Campus networks must allow both `ji-hun-git.github.io` and `last-class-relay-jihun.gamesandlifeai.chatgpt.site` over HTTPS. There is no automatic teacher failover: keep the teacher tab open. Start or resume a room after reloading this release; old WebRTC tabs cannot communicate with the new transport.

Room state is saved to localStorage and sessionStorage, including phase, ballots, identities, appearances, memories, cinematic timestamps and ending playback controls. Reopen the same host URL and choose **Resume class room** after refresh or browser restart. Recovery continues the timeline; it does not reset a vote or flight. Students reconnect using their persisted token, replacing duplicate connections without creating another character. A closed host still interrupts new connections until recovered.

Use **Download a full recovery backup** and the title screen's file picker to move a room to another device. The previous host must be closed before claiming the same room ID. The backup includes private reconnect credentials and belongs with the teacher. Browser storage can be cleared by the browser; an exported backup provides a separate recovery copy. Private drafts remain on the student's device until submitted or explicitly shared.

The default capacity is 80, configurable from 1–200 and never below the existing class size. This is a room limit, not a guarantee that a network/device can handle 200 live students. The HTTPS relay batches movement and messages with a target poll interval of 200 ms, subject to network latency. Broadcast snapshots are stored once for the room; disconnected records remain in the ballot. A shared clock drives the timeline, including return from background tabs. Korean/English UI shares the original game's `rcc-lang` preference; writing prompts and student text remain unchanged.

Relay source and protocol checks are in `server/last-class-relay`. Messages are eligible for delivery for 60 seconds. Cleanup runs during active classroom traffic; inactive room records are removed on a later cleanup after 24 hours. The teacher browser and recovery export hold the durable class record. New recovery exports also carry the private relay ownership key; never share these files with students.

Run `node --test tools/last-class-state.test.cjs`. Serve over HTTP for local QA (`python -m http.server 8765`). Original map provenance and the generation prompt are in [`assets/last-class/README.md`](assets/last-class/README.md). Browser QA results and known limits are in [`docs/last-class-release.md`](docs/last-class-release.md).

## Keys

| Key | What it does |
|---|---|
| Space | Spin the wheel, start the race, go to the crane, start the crane (a second press skips the count), next group |
| K | Skip what is playing |
| P / A | Present / absent |
| Z | Undo the last mark |
| F | Full screen |
| M | Sound on or off |
| R | Roster (before the order is set) |
| S | Shuffle the board |
| [ / ] | Slower / faster |
| ? | Show the keys |

## Skip

While something plays, a **Skip** button appears (or press **K**). In the order games it takes the place of the main button; in the crane it sits under the caption. It ends the spin, the race, the light chase, a shuffle or the crane's hunt at once, shows the result it was going to give, and stops at the next thing you decide: the next spin, ORDER SET, the name card with Present and Absent ready, or the next group's START. Skip never changes the odds: the race order, the board's pick and the crane's student are drawn before the animation starts, and a skipped wheel spin runs the same ball physics to the end without drawing it. Pressed while the crane waits for START, Skip starts it and goes straight to the pick.

## Speed

The **Speed** slider in the top-right corner (0.5× to 3×, also [ and ]) speeds up or slows down every game: the wheel, the race, the crane and the board, and the pauses between beats. The time you get to mark a student present or absent never drops below 1.5 seconds.

## Language and quality

The **한국어 / English** button in the top-right switches every control, caption and the roster editor between Korean and English. Student and group names are never translated. The choice is saved in the browser.

**Quality** keeps the animation smooth on slower laptops and projectors. On **Auto** (the default) the page lowers its render resolution when frames start to drop and raises it again once frames are fast again. **High** always uses full resolution and **Low** always uses the lightest setting.

## The animals

| Animal | IUCN status | How it runs |
|---|---|---|
| Great hammerhead shark | Critically Endangered | Flops. It still finishes. |
| Hawksbill sea turtle | Critically Endangered | Both front flippers at once, slow and steady |
| Axolotl | Critically Endangered | A wiggling sprawl walk, gills streaming |
| Red panda | Endangered | Bounds, tail streaming |
| Sunda pangolin | Critically Endangered | On its hind legs, like real pangolins; curls into a ball at speed |

## Fair by construction

- **Wheel:** the result comes from the ball physics. In 800 simulated spins with 4 groups, every group came up about equally often.
- **Race:** the finishing order is drawn uniformly at random before the start. The animals' speed curves are then shaped to arrive in that order, with lead changes and sometimes a photo finish. Re-rolling the curves never changes the order, so no animal is favoured.
- **Crane:** the crane first draws a student uniformly from the names still in the machine, then aims at that student's most reachable can. Every student has the same number of cans. The hovering, swatting and fake grabs come after the draw and never change it. Physics decides whether the grab holds; a miss or a slip tries the same student again. Only the drawn student's can, let go by the claw, counts in the chute; any other can that lands there goes back into the machine.

## Run it

Open `index.html` in a browser. There is no build step and no server. Matter.js is vendored in `lib/`. Fonts load from Google Fonts and fall back to system fonts offline. The roster and the chosen order mode are saved in the browser.

```
index.html
css/style.css
js/game.js        director: acts, lighting, reveal, keys, undo
js/roulette.js    the wheel and its ball physics
js/race.js        the animal race
js/board.js       the light board (Board mode)
js/machine.js     the crane (Matter.js cans, pendulum claw, camera)
js/art.js         palette and the lit tin can
js/animals/*.js   the five animals (kit.js is the shared drawing kit)
js/roster.js      roster editor
js/sfx.js         synthesised sound
js/i18n.js        English and Korean text
tools/animal-smoke.js  smoke test for an animal module
tools/animals.html     every animal in every pose
tools/cans.html        can preview
tools/claw.html        claw close-up preview
```

## Testing and local verification

Run the Last Class relay and state-machine test suites with Node.js:

```bash
node --test server/last-class-relay/relay.test.mjs
node tools/last-class-state.test.cjs
```

Visual inspection helpers are available under `tools/` (`tools/animals.html`, `tools/cans.html`, `tools/claw.html`).

## Last Class relay architecture

The default Last Class multiplayer transport (`server/last-class-relay/`) uses HTTPS POST polling instead of WebRTC/PeerJS so students on restrictive campus networks can join reliably:

- `POST /v1/rooms/CODE/host` registers or resumes a teacher session using a locally stored host private key.
- `POST /v1/rooms/CODE/join` creates an isolated student mailbox with its own random private key.
- `POST /v1/rooms/CODE/poll` batches outgoing messages and reads ordered incoming messages with idempotent message IDs; shared broadcasts are stored once per room in D1 (`server/last-class-relay/schema.sql`).
- Projectors connect through the same relay with a read-only handshake. See [server/last-class-relay/README.md](server/last-class-relay/README.md) for deployment details.

## Limitations and non-goals

- **No accounts or persistent gradebook:** Roll Call Crane is a projector-first classroom utility. Attendance state lives in the browser session (and optional Last Class recovery backups), not in a permanent student-records database.
- **Audio and physics budgets:** Heavy physics scenes scale automatically via the built-in quality/lag governor, and browser autoplay policies still require an initial user gesture for sound.

## Contributing, security and changelog

- Contributing guide: [CONTRIBUTING.md](CONTRIBUTING.md)
- Security policy: [SECURITY.md](SECURITY.md)
- Change history: [CHANGELOG.md](CHANGELOG.md)
- Citation metadata: [CITATION.cff](CITATION.cff)

## Related repositories

- [grok-bot-face](https://github.com/ji-hun-git/grok-bot-face): spring-driven motion UI components, cursor-tracking bot face, and Windows desktop overlays.
- [universe-25-simulation](https://github.com/ji-hun-git/universe-25-simulation): agent-based simulation of Calhoun's Universe 25 mouse colony.
- [ai-agent-building-kit](https://github.com/ji-hun-git/ai-agent-building-kit): dependency-free agent harness with `pass^k` evaluation gates.
