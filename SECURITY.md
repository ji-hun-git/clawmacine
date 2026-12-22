# Security Policy

## Reporting a vulnerability

If you discover a security or privacy issue in the classroom web app or the Last Class HTTPS relay, please report it privately:

- Use GitHub's private vulnerability reporting on this repository, or
- Email **chaejihun@kaist.ac.kr** with reproduction steps.

## Scope and threat model

- **Roll Call Crane (`index.html`):** Runs entirely client-side in the browser with no backend database or user accounts.
- **Last Class relay (`last-class.html`, `server/last-class-relay/`):** Uses HTTPS POST polling with a host private key stored locally (and included only in full recovery backups), separate random per-student mailbox keys, and a read-only projector handshake. Public room codes grant student join access, not teacher control. Please report any issue that weakens room authorization, leaks host keys, or allows unbounded relay resource exhaustion.
