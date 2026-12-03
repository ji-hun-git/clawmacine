# Last Class HTTPS relay

The previous PeerJS/STUN-only path could establish signaling while failing the actual data connection across NAT/firewalls. The default Last Class transport now uses HTTPS POST polling, requiring neither WebRTC nor TURN. Other game modes are unchanged.

The deployed Sites source checkout is `../last-class-relay` alongside the game checkout. Its `.openai/hosting.json` records the hosting identity and `d1: "DB"` binding. This folder mirrors its Worker and SQL for review. Keep both copies synchronized before publishing. Build using `node scripts/build.mjs` in the Sites checkout and publish its exact pushed commit through the Sites workflow.

Public origin: https://last-class-relay-jihun.gamesandlifeai.chatgpt.site

The host owns a random private key stored locally and included only in full recovery backups. The public room code grants student access, not teacher control. Each student mailbox has its own random private key. The host's authoritative state machine validates all game messages. Projectors use the same relay with the existing read-only game handshake.

`POST /v1/rooms/CODE/host` registers/resumes a teacher, `/join` creates a student mailbox, and `/poll` batches outgoing messages while reading ordered incoming messages. Message IDs make retries idempotent. A new teacher generation prompts students to reintroduce themselves with their existing game reconnect token. Shared broadcasts are stored once rather than once per student. Polling targets 200 ms and backs off on outages. The relay only delivers events younger than 60 seconds. Active traffic runs cleanup; room records older than 24 hours are removed during a later cleanup. There is no scheduled cleanup or permanent server-side classroom backup.

Run protocol checks with Node 22.13+ using `node --test server/last-class-relay/relay.test.mjs`. Node's built-in SQLite emulates D1 for these tests; hosted D1 provisioning and real remote network behavior require deployment verification.
