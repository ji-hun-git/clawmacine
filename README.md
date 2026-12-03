# Roll Call Crane

A classroom picker for a projector. First the order of the groups is set, by an old roulette wheel or by a race of endangered animals. Then a crane picks one student's can from each group. The teacher marks the student present or absent. If the student is absent, their cans leave the machine and the crane picks again.

Live: https://ji-hun-git.github.io/clawmacine/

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

Choose **Last Class** beside Wheel, Race and Board, or open [`last-class.html`](last-class.html). This is a separate, live classroom room with original overhead pixel artwork inspired by the atmosphere of *To the Moon*: a little fenced clearing, a lighthouse, a paper rabbit and a shared chalkboard.

1. **Teacher:** click **Open a class room**, then copy the student link. Keep this tab open on the projector. The teacher is an observer and is not counted in the student ballot.
2. **Students:** follow the link, enter a name, and join. Walk with WASD, arrows, a click on the grass, or the phone's directional pad. Click the chalkboard or press **E** to walk over and write. **Write on the chalkboard** is also available without walking for keyboard and touch access.
3. Complete **From this class** and **I describe Games as**. Writing is visible live on **Read our chalkboard**, including unfinished drafts. **Leave this memory** commits both sentences. Each sentence has a 280-character limit. Saved memories remain editable until that student votes.
4. When the whole class is present, the teacher opens the final vote. This freezes the group being asked to vote. Students open their writing and choose **Save & vote for the moon**. A disconnected student's ballot stays required; the teacher can reopen the room or explicitly remove someone, which also reopens voting. There is no automatic launch while students are still joining.
5. When everyone in the frozen group votes, an eight-second countdown starts. The class's paper memories gather around a rocket, the rocket rises, and the scene fades to black. There is **no landing scene**. Students' names and committed sentences slowly scroll sideways over black. Pause, drag/scroll sideways, or save the memories as UTF-8 text. Reduced-motion devices begin the memory film paused.

The provided **To the Moon – Main Theme** loops in the clearing. It crossfades to the provided **For River – Piano (Johnny's Version)** during the final fade; that track loops through the ending. The projector plays music after the teacher clicks to open the room; students can opt into their own audio. Music may need a second tap if the browser blocks playback. The projector's controls include volume and a replacement local audio file. Rocket rumble and countdown chimes are synthesized with Web Audio.

### Live connections and recovery

The mode works on GitHub Pages without a custom application server. PeerJS 1.5.5 is vendored under `lib/` with its MIT license. The default [PeerJS Cloud service](https://peerjs.com/server/cloud) handles discovery; browser WebRTC connections carry the room data. Some campus networks block WebRTC or need a TURN relay. `js/last-class-config.js` documents optional self-hosted signaling / ICE configuration. Test student connections on the classroom network before the session. Rooms accept up to 40 students; the teacher broadcasts positions at up to 10 Hz.

The teacher's room and each student's identity/draft are saved in that tab's `sessionStorage`, not to a cloud database. Refresh the teacher's tab, then choose **Resume class room**: saved memories return, the vote reopens, and students reconnect. A student refresh rejoins the same identity after they click **Enter the clearing**. Closing the teacher's tab ends live hosting. **Save everyone's memories** downloads a copy before you leave. Anyone with the shared room link can join while gathering and read the chalkboard.

Run the state-machine tests with `node --test tools/last-class-state.test.cjs`. Serve the folder over HTTP for local testing, for example `python -m http.server 8765`, rather than opening `last-class.html` as a `file:` URL. No application build step is needed.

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
