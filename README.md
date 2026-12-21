# Mirror

Mirror is a money tracker for Nigerian bank accounts. Link your banks through [Mono](https://mono.co), see where your money goes, and compare habits with someone you trust without showing them your single transactions.

![Mirror login screen](docs/login.png)

## Run it

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/). No keys or setup file are needed.

```bash
git clone https://github.com/Jibs007/abbey-fullstack-challenge-jibola.git
cd abbey-fullstack-challenge-jibola
docker compose up
```

Mirror runs on your own computer; there is no hosted copy. The first start takes a few minutes. When you see `Mirror on http://localhost:8080`, open <http://localhost:8080> and click **Use demo account**.

| Demo login           | Why it is useful                                                       |
| -------------------- | ---------------------------------------------------------------------- |
| `ada@example.com`    | Christantus, the demo account. Partners with Tunde, invited by Chioma. |
| `tunde@example.com`  | Shares amounts with Christantus, not only percentages.                 |
| `chioma@example.com` | Has invited Christantus and is waiting for an answer.                  |
| `zainab@example.com` | Nobody's partner. Christantus is refused Zainab's numbers.             |

The password for all four is `Password123!`, and Settings will not let anyone change it. Their data is reset each time the app container starts.

If a port is already in use, choose others: `APP_PORT=8090 DB_PORT=5544 docker compose up`.

## How it meets the brief

![Mirror overview screen](docs/overview.png)

| Requirement        | In Mirror                                                                                                                                                             |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Authentication** | Sign up, log in and log out, with server-side sessions stored in Postgres and bcrypt password hashes. Changing your password in Settings logs out your other devices. |
| **Accounts**       | Each person saves, edits and reads back their own profile, linked banks, transactions and spending summaries.                                                         |
| **Relationships**  | **Money partners.** One person invites, the other accepts, and either can leave at any time. Partners compare totals and percentages, never transactions.             |

![Two partners compared side by side](docs/partners.png)

## Linking a bank

Mirror has two sources of data:

- **Practice data** powers the demo accounts and works without any keys. It is six months of made-up spending at two banks.
- **Mono sandbox** shows the real integration: linking, balances, syncing and unlinking. It uses Mono's test banks, so no real bank details are involved.

To turn on Mono, run `cp .env.example .env`, add your own sandbox keys (`test_pk_…` and `test_sk_…`) and start the app again. Mirror ignores live keys. Then:

1. Click **Link a bank** and choose GTBank.
2. Choose **Success**, then **Available**.
3. Pick the account marked `NGN` and click **Continue**.

Mono's sandbox transactions are all transfers, so a linked test bank shows one category. The demo account shows the categories properly.

## How it is built

```mermaid
flowchart LR
  B["Browser<br/>React, Tailwind, shadcn/ui"] -->|"JSON and session cookie"| A["Express API<br/>TypeScript"]
  A -->|Prisma| D[("Postgres")]
  B -.->|"Bank login happens here"| W["Mono window"]
  A -->|"Secret key stays on the server"| M["Mono API"]
```

| Decision                                               | Why                                                                                                          |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Server-side sessions, not tokens in the browser        | Logging out really ends the session, and page scripts cannot read the cookie.                                |
| Money stored as whole kobo                             | No rounding errors from decimals.                                                                            |
| Partner numbers are worked out on the server           | The API never sends a partner's transactions, banks or balances, so there is nothing to hide in the browser. |
| Categories come from simple rules the user can correct | Easy to explain, and "always for this narration" lets each person teach Mirror.                              |
| One app serves the API and the website                 | One thing to start, and no cross-site cookie setup.                                                          |

```
client/   React app
server/   Express API, database schema and demo data
shared/   Validation rules used by both
postman/  Postman collection
```

## Security and privacy

- Every query is limited to the logged-in user. Someone else's record gives a 404, and a non-partner's summary gives a 403.
- Each partner chooses whether to share percentages only (the default) or amounts as well.
- All input is validated, and login attempts are rate limited.
- Mirror never asks for a BVN, NIN, card or bank login. It stores Mono's account ID and the last four digits, not the full account number.

## API

Import [`postman/Mirror.postman_collection.json`](postman/Mirror.postman_collection.json) into Postman and run it from top to bottom. It covers the full invite, accept, compare and remove journey, including the requests that should be refused.

All paths start with `/api`.

| Area           | Endpoints                                                                                                                                             |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication | `POST /auth/register`, `/auth/login`, `/auth/demo`, `/auth/logout`, `/auth/password`                                                                  |
| Profile        | `GET /me`, `PATCH /me/profile`, `POST /me/onboarding/complete`                                                                                        |
| Accounts       | `GET /accounts`, `DELETE /accounts/:id`                                                                                                               |
| Mono           | `POST /mono/exchange`, `POST /mono/:id/sync`                                                                                                          |
| Transactions   | `GET /transactions`, `PATCH /transactions/:id`, `DELETE /transactions`                                                                                |
| Summaries      | `GET /summary`, `GET /summary/cards`                                                                                                                  |
| Partners       | `GET /partners`, `POST /partners/invite`, `POST /partners/:id/accept`, `PATCH /partners/:id`, `DELETE /partners/:id`, `GET /partners/:userId/compare` |
| Practice data  | `POST /practice/generate`                                                                                                                             |

## Develop and test

You need Node 22.12 or newer, and Docker for the database.

```bash
cp .env.example .env
npm install
npm run dev
```

Then, in a second terminal:

```bash
npm run db:seed
npm test
```

The development site is at <http://localhost:5173>. The tests cover sign-up rules, money totals, dates, categories, the Mono import (against a stand-in for Mono), and who can see what.

## Known limits

- Invites appear inside Mirror. No email is sent.
- Only naira accounts can be linked. Mono's window may still list others, and Mirror refuses them.
- If you share amounts, a partner who checks before and after you spend could work out the size of a purchase. Percentages only is the safer default.
- Narrations made up only of numbers cannot be remembered with "always".

---

Bank logos are from [nigerianbanks.xyz](https://nigerianbanks.xyz) and belong to their banks.
