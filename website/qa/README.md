# MINA private confirmation QA

Only the access-protected private deployment may run the form; leave send/subscribe feature flags disabled until the single live QA run is separately approved. Never bind a production database or use a production-account Brevo key. The QA account/list must be separate, empty, and have no marketing automations. Use a fresh test alias.

- Schema: apply mina-confirmation.sql only to the dedicated EU QA D1 database and bind it as MINA_QA_CONFIRM_DB under Pages Preview.
- Tests: from website, run node --test qa/confirmation.test.mjs with Node 24 (native SQLite). Providers are simulated and no HTTP requests leave the process.
- Expiry: 15 minutes. A valid new issuance sweeps expired digests after a 60-second settling window. To finish idle QA cleanup, disable the QA form after the run, wait until the last token has expired plus 60 seconds, and execute the following against the dedicated QA D1 only:
  DELETE FROM mina_qa_confirmation WHERE expires <= CAST(strftime('%s','now') AS INTEGER)*1000-60000;
  Check the row count without selecting digests. Never delete unexpired consumed markers or restore a snapshot containing active tokens. If restoration is needed, rotate the token encryption key before reopening. D1 Time Travel may retain historical pseudonymous records according to the plan.
- A definitive provider rejection is retryable. After an ambiguous write, the same token only reconciles the provider state, never re-creates the contact. If no insertion is confirmed before expiry, the participant must explicitly request a new link. Create-only CRM changes prevent updating or duplicating existing contacts.
- Link fragment is never sent with GET, is removed from browser history by the landing page and is only submitted in the explicit same-origin POST. Never log request bodies, response bodies, provider headers or addresses.
- Credentials after approval only: set encrypted Preview secrets, never put values in Git or chat; revoke both temporary provider keys in their own control panels and remove the secret bindings and test switches. Verify key revocation and deploy the disabled preview.
