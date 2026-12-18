# Activity Director — Spark edition

A classroom activity planner and live game launcher for A2–C1. GitHub Pages serves static assets; Firebase Authentication and Realtime Database are the only backend services. No Cloud Functions, Storage, paid hosting, server, or Blaze subscription is required.

## Open
https://tjdacww.github.io/ActivityDirector/

Teacher: sign in with GitHub (only the owner's GitHub identity is accepted in the interface; database rules independently restrict teacher writes to the approved Firebase UID). Choose a class and plan, open **Host / join**, create a room, share the student link and approve the nicknames. For a projector, use the separate display code. Students use the join code and anonymous authentication. They should keep their recovery code private; the browser retains anonymous sign-in across reloads. A recovery code transfers a seat to another device and revokes the old one.

**Keep the teacher launcher open and online.** It is the authoritative game controller, replacing a paid server. A disconnected teacher pauses new requests; students reconnect when it returns. Close the room when finished. Rooms expire after 24 hours. Ratings, class profiles and workspace are owner-only and persist in RTDB.

## Security / deployment
- Firebase project: activity-directory-65047 (Spark); existing Belgium Realtime Database.
- GitHub and Anonymous sign-in providers; authorised hostname tjdacww.github.io.
- The GitHub OAuth secret lives only in Firebase, never in the repository. The Firebase web config and GitHub numeric user ID are public identifiers.
- Source is served publicly, so activities and possible prompts are inspectable; the private running state, randomly assigned roles, individual projections, secret answers for a particular round and ratings are protected by database rules, not by hiding HTML.
- The database rules file must be installed with the actual teacher Firebase UID substituted for REPLACE_WITH_OWNER_FIREBASE_UID. Until that is done, leave the database locked. Do not use test mode.
- Student writes are confined to one bounded mailbox per authenticated device; joins require the active code and approval. The teacher validates and serialises moves in transactions, independently constructs each private projection and removes access on revocation. Screens receive a separate projection. Never grant anonymous reads at a parent path.
- GitHub Pages should serve main /docs. No deployment of the old Firebase Functions build.
- The Spark quota is finite. Avoid running unrelated large workloads or many simultaneous classrooms in this project; close rooms after use. Anonymous accounts can accumulate; clean old unused accounts manually in Firebase if needed. No automatic billing.

## Tests
Run `node test/test-core.js` and `node test/test-transport.js` (Node 22+). Tests exercise the game engine, classroom flows, role-specific actions, private projections and workspace conflicts. They do not replace live Firebase security-rules simulation and real multi-device testing.
