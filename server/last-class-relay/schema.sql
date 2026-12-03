CREATE TABLE rooms (code TEXT PRIMARY KEY, secret TEXT NOT NULL, boot TEXT NOT NULL, seen INTEGER NOT NULL, cleaned INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE sessions (room TEXT NOT NULL REFERENCES rooms(code) ON DELETE CASCADE, id TEXT NOT NULL, secret TEXT NOT NULL, seen INTEGER NOT NULL, cursor INTEGER NOT NULL DEFAULT 0, closed INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(room,id));
--> statement-breakpoint
CREATE TABLE events (seq INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL REFERENCES rooms(code) ON DELETE CASCADE, sender TEXT NOT NULL, target TEXT NOT NULL, mid TEXT NOT NULL, payload TEXT NOT NULL, created INTEGER NOT NULL, UNIQUE(room,sender,mid));
--> statement-breakpoint
CREATE INDEX events_delivery ON events(room,target,seq);
--> statement-breakpoint
CREATE INDEX events_expiry ON events(room,created);
