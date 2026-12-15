# Portfolio feedback and search

GitHub Pages still serves the static portfolio and its players. The generator derives the search catalog from the public fields in `projects.json` and uses a versioned file name. Keep the existing slugs stable because feedback is keyed by slug.

## Moderation

Open [Film feedback](https://alexe-andrei-film-feedback.andreialexandrualexe.chatgpt.site/admin) and sign in with the ChatGPT account that owns the service. Pending comments are private. Approve a comment to show it on the project page. In Published you can unpublish it, delete it, or add, change and remove the filmmaker's reply. Deleting the comment also removes the reply. The project count includes published visitor comments only.

The API and panel are deployed separately in the owner's **Alexe Andrei — Film feedback** project. The Worker uses a D1 binding named `DB`. Its source, schema migrations and isolated database tests live in that project's private source repository. Authorization is enforced on the server. Keep owner configuration and hashing secrets there. Never copy them into Pages. Before adding a new film, synchronize the Worker film allowlist with the slug and title from the catalog. For a domain change, update the API origin and the smoke test together.

## Voting and storage

One anonymous edit token is stored in this browser. The service hashes the token per film and updates one vote per film and hash. Ratings are stored as half-star units from 1 through 10. Only aggregates and the requesting visitor's own rating are returned. Clearing browser data loses the edit token. Anonymous voting cannot prove that two different devices belong to one person.

Submissions have size limits, throttling by browser and network, a honeypot, a duplicate check and a moderation queue. Rate limiting uses salted network hashes when the service receives the connecting address. The feedback tables contain no raw IP addresses. The service does not collect visitor email addresses. Public text is rendered as text, never as HTML.

## Checks

Run `node build.mjs`, then `node tests/portfolio.mjs` with Node 24. Run `node tests/service.mjs` to check the live service without inserting records. Run `node test.mjs` in the Worker project for isolated SQLite tests. Do not exercise votes or comment submissions against production with sample data.
