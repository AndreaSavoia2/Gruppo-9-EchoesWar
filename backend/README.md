# EchoesWar — Backend Technical Documentation

**Group 9 · "Laboratorio Integrato" final project**  
**Scope:** Management-Service and Game Engine  
**JavaDoc:** [Management-Service](https://javadocmanagementeservice.vercel.app/) · [Game Engine](https://javadocengine.vercel.app/)

## Abstract

EchoesWar is a collectible card game backend supporting account management, card collections, deck construction, virtual credits, card packs, social interactions, missions and automated two-player battles. The backend consists of a Spring Boot management application and a deterministic Java game engine. PostgreSQL stores the application state, while an S3-compatible object store serves card artwork. The management application coordinates the game lifecycle and invokes the engine as an embedded library, preserving match inputs and results for subsequent replay.

This document describes the implemented backend at an architectural and functional level. It is intended for academic assessment, developer onboarding and technical handover. The Java source code, build descriptors, configuration and Flyway migrations in the supplied repository snapshot are authoritative. The supplied earlier technical and database documents provide context only. The frontend and production infrastructure are outside the scope. Findings are based on static source inspection, not on a running deployment or executed test suite.

## Contents

1. [Project overview](#1-project-overview)
2. [Architecture](#2-architecture)
3. [Technology stack and repository structure](#3-technology-stack-and-repository-structure)
4. [Management-Service](#4-management-service)
5. [Game Engine](#5-game-engine)
6. [Match lifecycle and matchmaking](#6-match-lifecycle-and-matchmaking)
7. [Database design](#7-database-design)
8. [REST API](#8-rest-api)
9. [Security](#9-security)
10. [Local deployment](#10-local-deployment)
11. [Testing](#11-testing)
12. [Development conventions](#12-development-conventions)
13. [Source references](#13-source-references)
14. [Conclusion](#14-conclusion)

## 1. Project overview

### 1.1 Purpose

EchoesWar provides the server-side functionality for a card game in which players build decks from a shared catalogue, obtain cards through packs, manage their collections and compete in simulated matches. Instead of asking the client to determine combat outcomes, the backend executes the simulation and provides a replay of the completed battle. The backend also tracks progression through missions, credits and player ratings.

### 1.2 Actors and functional capabilities

| Actor | Implemented capabilities |
| --- | --- |
| Visitor | Browse the public card catalogue; register, verify email, sign in and request password recovery. |
| Authenticated player (`ROLE_USER`) | Manage sessions, select a starter deck, maintain custom decks, view collections and credits, purchase/open packs, search users, manage friendships and trades, enter matchmaking, challenge friends and retrieve matches and missions. |
| Administrator (`ROLE_ADMIN`) | Create cards and packages, update package pull rules, consult reference catalogue data and upload card images through backoffice endpoints. |

The system supports virtual credits rather than real-money payments in the documented backend. The browser client is an external consumer of the REST interface; its implementation and user interface are not included here.

### 1.3 Main domain concepts

| Concept | Meaning |
| --- | --- |
| Echo / faction | A card's faction, used for deck composition and combat interactions. |
| School | A card classification consumed by the catalogue and engine. |
| Tier | Card rarity: common, rare or legendary. |
| Deck | A collection of card codes and quantities subject to game rules. |
| Pack | A purchasable, versioned set of rules for drawing cards. |
| Challenge | A direct invitation or matchmaking-created pairing that supplies a match's participants and input. |
| Match | The persisted execution and result of a simulation. |
| Replay | Recorded game events and state data used to represent a completed battle. |
| MMR | Matchmaking rating, updated using the Elo algorithm. |

**Source basis:** Management-Service controllers, domain entities, enums and services; `engine/src/main/java/com/echoeswars/`.

## 2. Architecture

### 2.1 Architectural style

The backend is a modular, layered application rather than a collection of independently deployed microservices. The Management-Service is the single Spring Boot application serving HTTP requests. It is organized by functional domain, with controllers, services, repositories and persistence entities inside the corresponding packages. The Game Engine is a separate Maven project compiled into a Java dependency of the Management-Service. It is also executable as a standalone command-line program, but it does not operate as a network service in the supplied deployment.

```mermaid
flowchart TB
    Client[External web client]
    subgraph Backend[Management-Service JVM]
        API[REST controllers and security]
        Services[Application services]
        Repos[JPA repositories]
        Worker[Asynchronous match execution]
        Engine[Game Engine Java library]
        API --> Services
        Services --> Repos
        Services --> Worker
        Worker --> Engine
        Worker --> Repos
    end
    DB[(PostgreSQL)]
    Storage[(Garage S3 storage)]
    Mail[SMTP / Mailpit in local development]
    Client -->|HTTP REST JSON| API
    Repos -->|JPA / JDBC| DB
    Services -->|S3 API| Storage
    Services -->|SMTP| Mail
```

*Figure 1 — Backend component architecture. The engine is inside the management process; the client is shown only to establish the system boundary.*

### 2.2 Responsibility and boundaries

| Component | Responsibility |
| --- | --- |
| Management-Service | HTTP contract, identity, authorization, catalogue, business rules, persistence, match orchestration and result retrieval. |
| Game Engine | Validate simulation input, execute card-game rules, calculate the outcome and record replay events. |
| PostgreSQL | Persistent account, game, economic and social data; database constraints and transaction support. |
| Garage | S3-compatible storage for image assets. |
| Mailpit | Local SMTP capture and browser-accessible test inbox for verification and password-reset emails. |
| Flyway | Versioned schema changes and reference-data initialization. |

### 2.3 Layering and data flow

A typical API request is processed by the Spring Security filter chain before reaching a REST controller. The controller accepts request DTOs, delegates the use case to a service and returns a response DTO. Services encapsulate business rules and transaction boundaries. Repositories provide database access; JPA entities represent persisted data. Shared response and exception handling is located in `common`.

Simulation is a special case: the orchestration service creates a persisted input snapshot, then a worker executes the engine outside the database transaction. A separate transaction saves the result. The engine consumes JSON-compatible domain data, not JPA entities or a database connection. This boundary separates combat rules from account, economic and persistence concerns.

**Source basis:** both `pom.xml` files, `Management-Service/Dockerfile`, `docker-compose.yml`, `game/simulator/SimulationService.java`, `game/simulator/MatchExecutionService.java`.

## 3. Technology stack and repository structure

### 3.1 Technologies

The versions below are the versions declared in the supplied source snapshot, not independently verified release or deployment versions.

| Area | Technology |
| --- | --- |
| Language and runtime | Java 25; Eclipse Temurin 25 build/runtime images |
| Management application | Spring Boot 4.1.2; Spring MVC, Spring Data JPA, Hibernate and Bean Validation |
| Security | Spring Security, OAuth2 Resource Server JWT support, BCrypt, PKCS12 signing keystore |
| Database | PostgreSQL 18 (`postgres:18-alpine`) |
| Schema management | Flyway, PostgreSQL-specific migrations |
| Game Engine | `com.echoeswars:engine:1.1.0`, Java 25, Jackson 2.22.4 |
| JSON in management | Jackson 3 (`tools.jackson`), JSONB persistence |
| API documentation | springdoc OpenAPI 3.2.0; Swagger UI |
| Storage | Garage 2.6.0; AWS SDK for Java S3, BOM 2.31.63 |
| Email | Spring Mail; Mailpit 1.34.1 in the local stack |
| Build and packaging | Maven Wrapper, Maven Shade, Spring Boot Maven plugin |
| Testing | JUnit Jupiter, Spring Boot test support, Spring Security test, H2 |
| Local infrastructure | Docker Compose and PowerShell setup script |

### 3.2 Repository layout

```text
Gruppo-9-EchoesWar-backend/
├── .github/workflows/          # Gemini review and dispatch workflows
├── README.md
└── backend/
    ├── README.md               # Local Docker startup
    ├── CODING_RULES.md         # Backend development conventions
    ├── .env.example            # Environment configuration template
    ├── setup-docker.ps1        # Local secrets and Garage configuration
    ├── docker-compose.yml      # Local infrastructure orchestration
    ├── garage/                 # Garage configuration assets
    ├── seed-images/            # Initial image assets
    ├── Management-Service/
    │   ├── pom.xml
    │   ├── Dockerfile
    │   └── src/
    │       ├── main/java/it/echoeswar/management/
    │       ├── main/resources/application.yaml
    │       ├── main/resources/db/migration/
    │       └── test/
    └── engine/
        ├── pom.xml
        ├── README.md
        ├── data/               # Simulation fixtures
        └── src/
            ├── main/java/com/echoeswars/
            └── test/
```

The snapshot contains 240 main-source Java files in the Management-Service and 63 in the Game Engine. The two test trees contain 70 Java files in total, including test support classes. The Management-Service contains 14 REST controllers and 33 versioned Flyway SQL migrations.

**Source basis:** repository directory inventory, Maven descriptors, Compose configuration and workflow files.

## 4. Management-Service

### 4.1 Functional modules

| Package | Main responsibilities and representative components |
| --- | --- |
| `security` | Registration/login HTTP interface, JWT issuance, account/session checks, password changes and recovery, refresh rotation and CSRF. `AuthenticationService`, `AuthenticationSessionService`, `SecurityConfig`. |
| `user` | User registration, account status, email verification, lookup and user search. `UserService`, `EmailVerificationService`. |
| `catalog` | Card, faction, school, tier and effect data; public catalogue reads. `CardService`, `CatalogController`. |
| `backoffice` | Administrator creation of cards/packs, pack-rule version changes, reference lists and image upload. `BackofficeService`. |
| `deck` | Starter deck selection, custom deck CRUD, composition validation and deck lifecycle. `DeckService`, `StarterDeckService`. |
| `collection` | Owned card quantities and duplicate conversion. `UserCardService`, `CardConversionService`. |
| `credit` | Wallet balances, transaction history and match rewards. `CreditTransactionService`, `MatchCreditRewardService`. |
| `pack` | Pack availability, purchases, opening rules and legendary-guarantee progress. `GamePackageService`, `PackagePurchaseService`. |
| `game` | Friend challenges, queue matchmaking, ratings, immutable input snapshots, simulation and replay retrieval. `ChallengeService`, `MatchmakingService`, `MatchExecutionService`. |
| `social` | Friend requests, relationships and secure card trades, including expiry scheduling. `FriendshipService`, `TradeService`. |
| `mission` | Cumulative progress and mission rewards triggered by domain actions. `MissionService`. |
| `storage` / `mail` | Image storage and transactional email integration. |
| `common` / `doc` | Shared responses, exception management, persistence utilities and OpenAPI configuration. |

### 4.2 Account and collection lifecycle

Registration creates a pending account with the user role, a credit wallet and a player rating. Email verification activates the account. Authenticated users can query their card collections and gain cards through pack openings and trades. Duplicate conversion consumes a configured batch of ten available copies of one card and credits the corresponding wallet; the implemented awards are 5 credits for common, 10 for rare and 300 for legendary cards.

### 4.3 Deck management

Players can make a one-time selection of an official starter deck (`VARKHUN`, `AETHYRA` or `NYXARIS`). The starter templates are database rows seeded by Flyway; selecting one creates a personal, immutable starter deck. Custom decks use owned cards and the active deck rules. The default rules are:

| Constraint | Base rule |
| --- | ---: |
| Cards in a deck | Exactly 30 |
| Total deck cost | At most 98 |
| Copies of a single card | At most 3 |
| Distinct Echoes | Exactly 2 |
| Active decks per user | At most 20, as enforced by `DeckService` |

Deck status values are `READY`, `ARCHIVED` and `DISABLED`. Valid custom decks are initially `READY`; soft deletion disables the deck rather than deleting the historical record. The engine independently validates the production deck constraints before allocating simulation card instances. Starter selection, ownership checks and the active-deck limit are coordinated by transactional service methods.

### 4.4 Packs and credits

Virtual credits are held in a wallet, with individual movements recorded in credit transactions. A pack purchase debits credits and records the purchased package version and paid price. A subsequent opening consumes that purchase once and adds drawn cards to the user's collection. Each package version has an immutable structured pull rule, so changes create a new commercial version rather than rewriting the rules of existing purchases.

The seeded `BASE_PACK` costs 300 credits. Its original version grants five cards: three guaranteed common cards, one guaranteed rare card and a random slot with common/rare/legendary probabilities of 85%/13%/2%. The rule includes a ten-opening legendary-guarantee cycle. These values are the seeded version, not fixed limits for all packages.

### 4.5 Social interactions and progression

Friend requests progress from `PENDING` to `ACCEPTED`, `REJECTED` or `REMOVED`. Accepted friendships can be removed; previous rejected or removed relationships remain in the database, and V33 permits a new request for the same pair once there is no active pending or accepted relationship.

Trades exchange cards between eligible users. The default trading settings require 10 valid matches, impose a 48-hour cooldown, expire proposals after 24 hours and allow one active outgoing proposal. Acceptance validates availability and transfers cards atomically; the expiration scheduler handles stale pending proposals. Trade states are `PENDING`, `COMPLETED`, `REJECTED`, `CANCELLED` and `EXPIRED`.

Missions store a definition and per-user progress. Match completion, valid custom deck creation, collection changes and completed trades can advance the appropriate mission. A completed mission can award virtual credits. Examples from the seeded missions include winning two matches, collecting twelve distinct cards and completing a trade.

**Source basis:** `user/service/UserService.java`, `deck/service/DeckService.java`, `deck/service/StarterDeckService.java`, `collection/service/CardConversionService.java`, `pack/service/PackagePurchaseService.java`, `social/service/TradeService.java`, `mission/service/MissionService.java`, `application.yaml`; migrations V5, V12, V17, V18, V20, V25 and V33.

## 5. Game Engine

### 5.1 Responsibilities and organization

The Game Engine is an independent Java library with a deterministic simulation contract. It receives two players, card definitions, decks, a rules version, initial life, a round limit and a signed 64-bit random seed. The engine has no dependency on Spring, JPA, accounts or PostgreSQL. It creates independent card instances, shuffles decks and runs rounds according to the supplied seed and rules.

| Engine package | Purpose |
| --- | --- |
| `model` | Players, cards, Echoes, schools and effect enumerations. |
| `factory`, `contract` | Input validation, production deck constraints and construction of the game. |
| `game` | Game loop, round orchestration, terminal conditions and match outcome. |
| `combat` | Attack, defense, Echo interactions and combat results. |
| `effects` | Card-effect resolution and individual effect handlers. |
| `replay` | Replay state, rounds, event types and reconstruction. |
| `input`, `io`, `result` | JSON reading/writing, compact replay representation and match result. |

### 5.2 Round processing

The base game starts each player with 10 life points and limits execution to 100 rounds (migration V31 corrected the life value). The engine's `RoundManager` resolves entry effects, advances card round state, applies round-start effects, records played cards, resolves combat, and, unless life depletion ends the round early, processes post-combat, round-end and destruction effects before replacing destroyed cards. Echo advantages and special effects modify combat outcomes. The replay records the resulting sequence of events.

```mermaid
flowchart TD
    A[Initialize players and seeded decks] --> B{Both players able to continue and round within limit?}
    B -->|Yes| C[Entry effects and round-start effects]
    C --> D[Record played cards and resolve combat]
    D --> E{Life depleted?}
    E -->|No| F[Post-combat and end-of-round effects]
    F --> G[Destroy and replace cards]
    G --> H[Record round end]
    E -->|Yes| H
    H --> B
    B -->|No| I[Determine winner or draw]
    I --> J[Produce result and replay]
```

*Figure 2 — Simplified activity diagram of the game loop, derived from `Game` and `RoundManager`.*

A player may lose through life depletion or deck exhaustion. Simultaneous defeat and reaching the round limit without a defeated player result in a draw. The public match outcome is `PLAYER_ONE_WIN`, `PLAYER_TWO_WIN` or `DRAW`. The engine reports the winner where applicable, the end reason, final life values, rounds played and engine version. The engine's replay state retains information required to reconstruct events; the public replay is a distinct wire representation with players, initial state, rounds and final state.

### 5.3 Reproducibility and integration

The Management-Service captures the seed, rules and deduplicated card definitions in `Challenge.inputSnapshot`. Deck entries reference stable card codes and quantities. `SimulationService` converts the management application's Jackson 3 JSON tree into the engine's Jackson 2 representation, invokes `GameFactory.createChallenge` and executes the game. Results are converted back to management JSON for storage. The snapshot means the simulation does not need to look up changing catalogue or deck data while running. The engine version is recorded in the match result.

The same input and compatible engine implementation are intended to produce reproducible simulation behavior. Historical match playback uses the persisted replay rather than requiring the current catalogue to recreate combat.

**Source basis:** `engine/README.md`, `GameFactory.java`, `ChallengeDeckValidator.java`, `Game.java`, `RoundManager.java`, `CombatResolver.java`, `EchoResolver.java`, `MatchJsonWriter.java`, `game/snapshot/MatchInputSnapshotFactory.java`, `game/simulator/SimulationService.java`, migrations V14 and V31.

## 6. Match lifecycle and matchmaking

### 6.1 Starting a match

Players can initiate a direct friend challenge or enter the automatic matchmaking queue with a selected deck. A direct challenge is initially pending, and the recipient can accept or reject it; the sender can cancel it. A match is created when a challenge is accepted or two queue requests are successfully paired. The backend validates the selected decks and eligibility, creates a challenge with a snapshot and persists a pending match. Only after the enclosing transaction commits is the asynchronous execution scheduled.

Automatic matchmaking captures the player's MMR when the search begins. `MatchmakingScheduler` processes searches using a progressive matching policy, widening the permitted rating difference as waiting time increases. The default initial MMR is 1000, the search timeout is 120 seconds, the scheduler delay is one second and the Elo K-factor is 32.

| Time waiting | Default maximum MMR difference |
| --- | ---: |
| 0 s | 50 |
| 10 s | 100 |
| 20 s | 200 |
| 40 s | 300 |
| 60 s | 500 |
| 90 s | Unlimited |

Queue requests use `SEARCHING`, `MATCHED`, `CANCELLED` and `EXPIRED` states. Direct challenges have a separate lifecycle (`PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED`, `EXPIRED`).

### 6.2 Match execution sequence

```mermaid
sequenceDiagram
    actor Client
    participant API as Management API
    participant S as Challenge / Matchmaking service
    participant DB as PostgreSQL
    participant W as MatchExecutionService
    participant E as Game Engine
    Client->>API: Accept challenge or enter matchmaking
    API->>S: Validate request and deck
    Note over S,DB: Once a pairing is confirmed
    S->>DB: Save challenge snapshot and PENDING match
    DB-->>S: Commit
    S->>W: Schedule execution after commit
    W->>DB: Lock and claim match (RUNNING)
    DB-->>W: Committed input snapshot
    W->>E: Simulate immutable snapshot
    Note over W,E: No database transaction during simulation
    E-->>W: Outcome and replay or failure
    alt Successful simulation
        W->>DB: Store COMPLETED result, rating, missions and rewards
    else Simulation fails
        W->>DB: Store FAILED status and failure reason
    end
    Client->>API: GET /api/v1/matches/{matchId}
    API->>DB: Read authorized match
    DB-->>API: Match status and available replay
    API-->>Client: Match response
```

*Figure 3 — Simplified sequence covering confirmed pairing and asynchronous execution. A queue entry alone does not immediately create a match.*

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> RUNNING: Worker claims match
    PENDING --> FAILED: Missing snapshot
    RUNNING --> COMPLETED: Result committed
    RUNNING --> FAILED: Execution failure
    COMPLETED --> [*]
    FAILED --> [*]
```

*Figure 4 — Normal persisted match execution states. `ABORTED` is also declared in the match status enum as a reserved state, not shown as an active transition.*

### 6.3 Results and side effects

The worker locks and claims a pending match in a short transaction. On successful execution, the completion transaction stores the result, public replay, final life, winner, round count, engine version and end timestamp. It also applies rating changes, mission progress and match credit rewards. Rating and credit timestamps prevent repeat application of these side effects. Default match awards are 10 credits for a win, 5 for a draw and 2 for a loss. Elo uses the two pre-update ratings, expected score and observed outcome to compute the new ratings. The API provides access to an authorized participant's match and completed match history.

**Source basis:** `game/service/ChallengeService.java`, `game/service/MatchmakingService.java`, `game/matchmaking/ProgressiveMatchmakingPolicy.java`, `game/matchmaking/EloRatingCalculator.java`, `game/simulator/MatchExecutionService.java`, `credit/service/MatchCreditRewardService.java`, `application.yaml`.

## 7. Database design

### 7.1 Persistence strategy

The current database is PostgreSQL 18. Flyway applies the SQL migrations in version order, from V1 through V33; Hibernate uses `ddl-auto: validate` and does not create or alter the application schema. Relational tables store accounts, catalogue and transactions. JSONB stores the immutable challenge input and replay. User and authentication-session identifiers use UUIDs; other tables use identifiers and types defined by their migration, including numeric and composite keys. Foreign keys, unique constraints, checks, partial indexes and service transactions enforce data relationships and consistency.

### 7.2 Current table inventory

The following inventory is reconstructed by applying the table creation and removal statements in V1–V33 in order. It comprises 32 application tables, excluding Flyway's own migration-history table. It is not a live database introspection.

| Domain | Tables | Purpose |
| --- | --- | --- |
| Identity | `roles`, `users`, `authentication_sessions`, `refresh_tokens`, `email_verification_tokens`, `password_reset_tokens` | Accounts, roles, session and token lifecycle. |
| Catalogue | `factions`, `schools`, `tiers`, `effects`, `cards` | Card reference data and image metadata. |
| Economy | `credit_wallets`, `credit_transactions` | Credit balance and movement history. |
| Packs | `packages`, `package_versions`, `package_pull_rules`, `package_purchases`, `package_openings` | Commercial versions, immutable pull rules, purchases and openings. |
| Decks and collection | `deck_rules`, `decks`, `deck_cards`, `deck_factions`, `user_cards` | Owned quantities, deck rules and composition, including starter templates. |
| Social | `friendships`, `trades` | Relationships and trade lifecycle. |
| Missions | `missions`, `user_missions` | Mission definitions and cumulative user progress. |
| Game | `game_rule_versions`, `challenges`, `matches`, `matchmaking_requests`, `player_ratings` | Rules, pairings, match execution, queue and ratings. |

### 7.3 Conceptual entity relationships

The diagrams below show the major persisted relationships, not every column, index or foreign key. Multiple foreign keys representing different participant roles are simplified where appropriate.

```mermaid
erDiagram
    ROLES ||--o{ USERS : assigns
    USERS ||--o{ AUTHENTICATION_SESSIONS : owns
    AUTHENTICATION_SESSIONS ||--o{ REFRESH_TOKENS : contains
    USERS ||--o{ EMAIL_VERIFICATION_TOKENS : verifies
    USERS ||--o{ PASSWORD_RESET_TOKENS : resets
    USERS ||--o| CREDIT_WALLETS : owns
    CREDIT_WALLETS ||--o{ CREDIT_TRANSACTIONS : records
    PACKAGES ||--o{ PACKAGE_VERSIONS : has
    PACKAGE_VERSIONS ||--o| PACKAGE_PULL_RULES : defines
    PACKAGE_VERSIONS ||--o{ PACKAGE_PURCHASES : purchased_as
    CREDIT_TRANSACTIONS ||--o| PACKAGE_PURCHASES : funds
    PACKAGE_PURCHASES ||--o| PACKAGE_OPENINGS : opened_as
    USERS ||--o{ USER_CARDS : owns
    CARDS ||--o{ USER_CARDS : referenced_by
    FACTIONS ||--o{ CARDS : classifies
    SCHOOLS ||--o{ CARDS : classifies
    TIERS ||--o{ CARDS : classifies
    EFFECTS o|--o{ CARDS : applies_to
```

*Figure 5 — Accounts, catalogue and economy. The owner of a pack purchase is derived via its credit transaction and wallet (V6), not a direct `user_id` on the purchase.*

```mermaid
erDiagram
    USERS o|--o{ DECKS : owns
    DECK_RULES ||--o{ DECKS : validates
    DECKS ||--o{ DECK_CARDS : contains
    CARDS ||--o{ DECK_CARDS : appears_in
    DECKS ||--o{ DECK_FACTIONS : selects
    FACTIONS ||--o{ DECK_FACTIONS : appears_in
    USERS ||--o| PLAYER_RATINGS : has
    USERS ||--o{ MATCHMAKING_REQUESTS : enters
    DECKS ||--o{ MATCHMAKING_REQUESTS : selected_for
    USERS ||--o{ CHALLENGES : participates_in
    DECKS ||--o{ CHALLENGES : used_in
    GAME_RULE_VERSIONS ||--o{ CHALLENGES : configures
    CHALLENGES ||--o| MATCHES : produces
    MATCHES o|--o{ MATCHMAKING_REQUESTS : satisfies
    USERS ||--o{ FRIENDSHIPS : participates_in
    USERS ||--o{ TRADES : participates_in
    USERS ||--o{ USER_MISSIONS : progresses
    MISSIONS ||--o{ USER_MISSIONS : defines
```

*Figure 6 — Decks, game and social progression. Unowned decks represent seeded starter templates. Participant-specific relationships are condensed.*

### 7.4 Schema evolution

| Migration range | Main changes |
| --- | --- |
| V1–V12 | Initial schema; package-rule versioning and immutable pull rules; deck lifecycle; removal of database faction advantages; reference catalogue seeding. |
| V13–V17 | Removal of simulation jobs, alignment of game persistence, matchmaking requests and ratings, base deck rule. |
| V18–V23 | Secure trading, card imagery, starter decks and adjustments to tier/school imagery and starter composition. |
| V24–V27 | Match credit rewards, mission progress, protection against duplicate pending friend challenges and asset URL alignment. |
| V28–V33 | Avatar removal, email-verification and reset token tables, base life correction, identity sequence alignment and repeatable terminal friendship cycles. |

The supplied MySQL schema is not used by the current application. In particular, `simulation_jobs`, `faction_advantages`, `avatars` and `user_avatars` were removed by migrations V13, V10 and V28. The current schema includes authentication sessions, player ratings, matchmaking requests and structured package pull rules. Earlier specifications do not override these migrations.

**Source basis:** `Management-Service/src/main/resources/db/migration/` (V1–V33) and JPA entities, particularly `Challenge`, `Match`, `Deck`, `PackagePurchase`, `User`, `AuthenticationSession` and `RefreshToken`.

## 8. REST API

### 8.1 Interface conventions

The application exposes versioned JSON REST endpoints under `/api/v1`. Some resource families include `/public` or `/private`, whereas authentication, challenges, matchmaking and matches have their own route groups. Protected operations use a Bearer access token. Controllers generally return a standard `ResponseApi<T>` envelope containing `timestamp`, `httpStatus` and `data`, with optional `message`, `error` and field-specific `errors`.

Swagger UI and the generated OpenAPI specification are the detailed request/response contract. With the local service running on its default port, the documentation is available at:

- Swagger UI: `http://localhost:8080/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`

### 8.2 Resource map

The following is a high-level endpoint index grouped by controller. All paths are relative to `/api/v1`. A representative operation is shown for each resource; refer to Swagger for complete parameters, DTO fields and status codes.

| Resource | Method and representative path | Purpose |
| --- | --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login` | Register or authenticate. |
| Account verification | `GET /auth/verify-email`, `POST /auth/resend-verification` | Activate account or resend verification. |
| Password | `POST /auth/password-reset/request`, `POST /auth/password-reset/confirm`, `POST /auth/change-password` | Recover or change credentials. |
| Sessions | `GET /auth/csrf`, `POST /auth/refresh`, `GET /auth/sessions`, `GET /auth/me`, `POST /auth/logout`, `POST /auth/logout-all` | CSRF bootstrap, renewal, identity and session management. |
| Catalogue | `GET /public/catalogs` | Browse catalogue. |
| Backoffice | `POST /private/cards`, `POST /private/packages`, `PUT /private/packages/pull-rules`, `PUT /private/cards/{cardId}/image` | Administrator catalogue and pack management. |
| Reference data | `GET /private/tiers`, `/private/effects`, `/private/factions`, `/private/schools` | Administrator reference lists. |
| Collection | `GET /private/collections`, `POST /private/collections/cards/{cardId}/convert` | View and convert owned cards. |
| Credits | `GET /private/credits`, `GET /private/credits/balance` | Transaction history and balance. |
| Decks | `GET`, `POST /private/decks`; `GET`, `PUT`, `DELETE /private/decks/{deckId}` | List, create, read, update and delete custom decks. |
| Starter decks | `GET /private/starter-decks`, `POST /private/starter-decks/{starterCode}/select` | View and select an official starter deck. |
| Packs | `GET /private/packs`, `POST /private/packs/{packageId}/purchases`, `GET /private/packs/purchases/unopened`, `POST /private/packs/purchases/{purchaseId}/open` | Browse, purchase and open packs. |
| Users | `GET /private/users` | Search users by username. |
| Friendships | `GET /private/friendships`, `POST /private/friendships/requests/{recipientUsername}` | List friends and create friendship requests; request accept, reject, cancel and friendship removal routes also exist. |
| Trades | `GET`, `POST /private/trades`; `POST /private/trades/{tradeId}/accept` | History, proposals and acceptance; additional proposal, eligibility, availability, reject and cancel routes exist. |
| Missions | `GET /private/missions` | Retrieve the player's missions and progress. |
| Challenges | `POST /challenges`, `GET /challenges/received`, `GET /challenges/sent`, `POST /challenges/{challengeId}/accept` | Direct challenge lifecycle, including details, rejection and cancellation. |
| Matchmaking | `POST /matchmaking/requests`, `GET /matchmaking/requests/current`, `GET`, `DELETE /matchmaking/requests/{requestId}` | Search, inspect or cancel a queued request. |
| Matches | `GET /matches/{matchId}`, `GET /matches` (also `/matches/completed`) | Match detail, replay and completed history. |

Public routes include catalogue access, authentication bootstrap and specified credential operations; all other operations are protected by default. See Section 9 for authorization and CSRF requirements.

**Source basis:** 14 `*Controller.java` files, `common/api/ResponseApi.java`, `common/exception/ExceptionManagement.java`, `doc/OpenApiConfig.java`, `security/config/SecurityConfig.java`.

## 9. Security

### 9.1 Authentication and account verification

Credentials are verified with Spring Security and BCrypt (cost factor 12 in the source). A new account starts in `PENDING_EMAIL_VERIFICATION`. Verification emails and password-reset emails use temporary tokens; token persistence and expiration are handled by the corresponding services. Account states also include `ACTIVE`, `DISABLED` and `BANNED`.

The application uses RSA-signed JWT access tokens with configured issuer and audience and a default lifetime of 15 minutes. A refresh token is transported in an HttpOnly cookie named `ECHOESWAR_REFRESH_TOKEN`, scoped to `/api/v1/auth`; its configured lifetime is seven days. The authentication session service manages persisted sessions and refresh-token rotation and revocation. The JWT converter verifies the account and session are still active, so an otherwise unexpired token does not bypass a revoked session. Standard server-side HTTP sessions, form login and HTTP Basic authentication are disabled.

```mermaid
sequenceDiagram
    actor Client
    participant Auth as Authentication API
    participant DB as Account and session storage
    Client->>Auth: POST /auth/login with credentials
    Auth->>DB: Verify account and establish session
    Auth-->>Client: Access JWT and refresh cookie
    Client->>Auth: GET /auth/csrf
    Auth-->>Client: CSRF token and header name
    Client->>Auth: POST /auth/refresh with cookie and CSRF header
    Auth->>DB: Validate and rotate refresh token
    Auth-->>Client: New access JWT and refresh cookie
```

*Figure 7 — Simplified credential and renewal flow.*

### 9.2 Authorization and request protection

Spring Security applies authentication globally except for explicitly permitted routes. Method annotations separate player and administrator operations. Services also use the authenticated user identity to enforce ownership and participant access. CSRF protection is configured specifically for `POST /api/v1/auth/refresh`; the CSRF endpoint returns a token and header name for this request. CORS is restricted to configured allowed origins. The refresh cookie's Secure and SameSite attributes are configurable; the local Compose setup defaults Secure to false for local HTTP.

JWT signing keys, database passwords and S3 credentials are supplied via the environment or local generated files. The application loads the PKCS12 keystore; in Compose it is created by a one-shot initialization container and mounted read-only by the Management-Service. This section documents the implemented controls, not a security certification or penetration-test result.

**Source basis:** `security/config/SecurityConfig.java`, `security/jwt/`, `security/session/`, `security/auth/`, `user/service/EmailVerificationService.java`, `application.yaml`, `docker-compose.yml`, `setup-docker.ps1`.

## 10. Local deployment

### 10.1 Requirements and startup

The repository's supported local setup uses Docker with Docker Compose, plus PowerShell on Windows or Bash and OpenSSL on Ubuntu. No host installation of Java, Maven, PostgreSQL or keytool is necessary for this route. From the repository's `backend` directory, run:

```powershell
.\setup-docker.ps1
docker compose up --build
```

On Ubuntu Server, from the same directory, run:

```bash
bash ./setup-docker.sh
docker compose up --build
```

The script prepares `.env` and `garage/garage.toml`, generating or preserving local credentials. The Compose stack builds the engine into the local Maven repository, packages the Management-Service, starts PostgreSQL, Garage and Mailpit, initializes the JWT keystore, synchronizes seed images and configures Garage bucket website access and CORS. Flyway then initializes or migrates the database on application startup.

### 10.2 Local service addresses

| Service | Default host address | Role |
| --- | --- | --- |
| Management-Service | `http://localhost:8080` | REST API |
| Swagger UI | `http://localhost:8080/swagger-ui.html` | Interactive API reference |
| PostgreSQL | `localhost:5432` | Database connection |
| Garage S3 API | `http://localhost:3900` | Object storage API |
| Garage public website | `http://echoeswar-images.web.garage.localhost:3902` | Image assets (configured public base URL) |
| Mailpit web UI | `http://localhost:8025` | Captured local email inbox |
| Mailpit SMTP | `localhost:1025` | Mail capture |

Container-to-container connections use service names, such as `postgres`, `garage` and `mailpit`, rather than the host's `localhost`. Host port overrides and public URLs are configurable.

### 10.3 Configuration groups

| Configuration | Examples |
| --- | --- |
| Database | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, application `DATABASE_URL` |
| JWT | `JWT_ISSUER`, `JWT_AUDIENCE`, `JWT_KEY_STORE_PASSWORD`, `JWT_KEY_ALIAS` |
| Browser access | `CORS_ALLOWED_ORIGINS`, `REFRESH_TOKEN_COOKIE_SECURE`, `REFRESH_TOKEN_COOKIE_SAME_SITE` |
| Storage | `STORAGE_S3_ACCESS_KEY`, `STORAGE_S3_SECRET_KEY`, `STORAGE_S3_BUCKET`, `STORAGE_PUBLIC_BASE_URL` |
| Email | `MAIL_HOST`, `MAIL_PORT`, `MAIL_FROM`, application verification/reset URL settings |
| Game | Matchmaking timeout, scheduler delay, initial MMR, K-factor and application reward settings in `application.yaml` |

Use `.env.example`, `docker-compose.yml` and `application.yaml` to determine which variables are passed into the Compose container and which are configured directly in the application. Do not commit generated credentials or keystore material.

### 10.4 Operations and standalone engine

To check containers, inspect the backend logs or stop the local stack:

```bash
docker compose ps
docker compose logs -f management-service
docker compose down
```

The named volumes preserve PostgreSQL data, Garage metadata and objects, and the signing keystore between ordinary restarts. `docker compose down -v` **deletes the project's named volumes and their data**; use only for an intentional clean reset after confirming the data can be discarded. Keep the keystore and its corresponding password consistent.

The engine can be run independently with JDK 25 and Maven. From `backend/engine`:

```bash
mvn clean verify
java -jar target/engine-1.1.0.jar data/input/match.json data/output/match-result.json
```

The CLI reads a JSON simulation input and writes a result JSON. Its README documents exit code 0 for success and 1 for error. In the integrated application the engine is invoked in memory, not as this CLI. The supplied Dockerfile builds the engine before the Management-Service and skips tests while building the image.

**Source basis:** `backend/README.md`, `setup-docker.ps1`, `.env.example`, `docker-compose.yml`, `Management-Service/Dockerfile`, `application.yaml`, `engine/README.md`.

## 11. Testing

### 11.1 Test organization

The repository includes 36 Java files under the Management-Service test tree and 34 under the engine test tree. These counts include supporting Java classes and should not be interpreted as executed test counts or measured coverage.

| Test area | Representative existing tests |
| --- | --- |
| Engine rules and combat | `GameTest`, `RoundManagerTest`, `EchoResolverTest`, `EffectResolverTest` and individual effect tests. |
| Engine contract and replay | `ChallengeContractTest`, `MatchJsonContractTest`, `ReplayJsonRoundTripTest`, `ReplayRandomizedTest`, `ReplayStateComparisonTest`. |
| Authentication and persistence | `AuthenticationSessionServiceTest`, `JwtTokenServiceTest`, `EmailVerificationTokenRepositoryPersistenceTest`, `PasswordResetTransactionTest`. |
| Deck and collection | `StarterDeckServiceTest`, `StarterDeckMigrationTest`, `StarterDeckSelectionTransactionTest`, `CardConversionServiceTest`. |
| Economy and social | `PackagePurchaseServiceTest`, `CreditTransactionServiceTest`, `TradeServiceTest`, `FriendshipServiceTest`, `MissionServiceTest`. |
| Match integration | `MatchExecutionServiceTest`, `SimulationServiceTest`, `MatchReplayAdapterTest`, `PlayerRatingPersistenceTest`, `MatchCreditRewardServiceTest`. |
| Other integrations | `CardImageStorageServiceTest`, `MailServiceTest`, `BackofficeServiceTest`. |

### 11.2 Running tests locally

With JDK 25 installed and dependency resolution available, use the Maven Wrapper. From `backend` on a Unix-like shell:

```bash
sh Management-Service/mvnw -f engine/pom.xml clean install
sh Management-Service/mvnw -f Management-Service/pom.xml test
```

On Windows PowerShell, use `Management-Service\mvnw.cmd` with the corresponding POM paths. Installing the engine first makes its `1.1.0` Maven artifact available to the Management-Service build. Individual integration tests may require the configuration specified in their test sources. The included test dependencies provide JUnit, Spring test support and H2 for applicable tests; PostgreSQL remains the actual application database.

No builds or tests were executed as part of this documentation, and no coverage percentage or passing status is claimed.

**Source basis:** both Maven descriptors and both `src/test` directory trees.

## 12. Development conventions

The repository includes `backend/CODING_RULES.md`, which defines MUST, SHOULD and MAY levels for backend development. Its general conventions are summarized below using the current implementation's package names.

- Use Java 25, Maven Wrapper and controlled dependency versions.
- Organize management code under `it.echoeswar.management` by domain feature; keep the engine under `com.echoeswars` independent of Spring and persistence.
- Keep controllers, services, repositories, entities and request/response payloads separated. Use constructor injection and appropriate DTO validation.
- Use English code identifiers, comments, JavaDoc and API messages; apply consistent Java naming conventions and database `snake_case` names.
- Put business logic and transaction boundaries in services, and keep simulation outside database transactions.
- Change shared database schemas through new Flyway migrations rather than modifying applied versions. Keep Hibernate schema validation enabled.
- Update OpenAPI documentation and tests with contract changes. Do not commit secrets or generated local environment files.

The original coding-rules document contains illustrative package names; the actual Java source layout governs this documentation. The repository has GitHub workflows for Gemini review and dispatch. This documentation does not assert that a production deployment pipeline exists.

**Source basis:** `backend/CODING_RULES.md`, source package hierarchy, `application.yaml`, `.github/workflows/`.

## 13. Source references

| Reference | Source location |
| --- | --- |
| Application build | `backend/Management-Service/pom.xml` |
| Engine build and usage | `backend/engine/pom.xml`, `backend/engine/README.md` |
| Management application | `backend/Management-Service/src/main/java/it/echoeswar/management/` |
| Engine implementation | `backend/engine/src/main/java/com/echoeswars/` |
| Runtime configuration | `backend/Management-Service/src/main/resources/application.yaml` |
| Database history | `backend/Management-Service/src/main/resources/db/migration/` (V1–V33) |
| Local deployment | `backend/README.md`, `backend/docker-compose.yml`, `backend/setup-docker.ps1`, `backend/.env.example`, `backend/Management-Service/Dockerfile` |
| Coding conventions | `backend/CODING_RULES.md` |
| Test sources | `backend/Management-Service/src/test/`, `backend/engine/src/test/` |

Supplementary documents supplied with the repository:

- `EchoesWar_Documentazione_Tecnica_Aggiornata.docx` — Italian technical overview dated 3 December 2026. Helpful architectural context; the uploaded repository is newer and contains two further migrations.
- `EchoesWarrior_Struttura_Database.md` — earlier database design and domain description.
- `echoeswarrior_schema_mysql.sql` — earlier MySQL schema, not the database initialization script for the current PostgreSQL application.

Where earlier documents differ from Java code or the complete Flyway history, this document describes the latter. The Mermaid diagrams are derived summaries of the supplied implementation, not reverse-engineered diagrams generated by executing the application. Full endpoint payloads, complete database column definitions, line-level class documentation and production deployment are outside the requested high-level scope.

## 14. Conclusion

EchoesWar's backend combines a Spring Boot application organized around business domains with a separate Java simulation library. The management layer owns accounts, persistence, economy, progression and social functionality, while the engine owns battle execution. Versioned database migrations, stored match inputs and public replays connect these parts into a coherent server-side game lifecycle. The Docker Compose setup provides the local infrastructure necessary to develop and explore the application, and the source-level test suites and generated OpenAPI interface provide references for ongoing development.
