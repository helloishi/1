# AIR schema: check against contract 1.2.0

Source of truth: `ai-connect/zeroeight-api-air-v1-contract-1.2.0-202610201900.txt` (its line 1 still says `1.1.0-202610201900`). Diagram checked: `ai-connect/schema-air-1.1.0.png` (left half; the right half is core zeroeight, of which only `Company` matters here). No 1.2.0 diagram was supplied, so the category links below are not on any picture yet.

## What changed from 1.1.0

- `air_places.category` and `air_recognizeds.category` (string) → `air_category_id` (bigint, `null: false`), a key to a new categories list.
- New route `GET /api/air/v1/categories(.:format)`, sample rows `{id, code, created_at, title, updated_at}`: 1 hotel / Hotel, 2 cafe / Cafe.
- `place` params: `:air_category_id, *обязательно` replaces `:category` ("always hotel").
- The places sample and every `mentions[].recognized` carry `air_category_id` instead of `category`.
- **The schema dump has no `air_categories` table**, although both columns point at it. Its columns here are inferred from the sample; nullability, uniqueness of `code` and scoping (global or per company) are unknown (README backend question 11).
- `air_responses.category` is still a string and unrelated as far as the contract says; the frontend does not use it.

## What changed from 1.0.0 to 1.1.0

- `air_hotels` → `air_recognizeds` (any recognised place, with `category`), `air_hotel_mentions` → `air_mentions` (no `recommended` column any more).
- `air_matches`: `air_hotel_id` → `air_recognized_id` (a place is linked to recognised records, not to a hotels registry).
- `air_hotels.active` is gone with the table; `air_llms.provider` and `air_llms.model` are nullable (no `null: false`).
- `air_questions` belong to an **offering** (`air_offering_id`), no longer to a feature/location/reason/segment; `title` is gone, only `text`.
- `air_features`, `air_locations`, `air_reasons`, `air_segments` are gone from the contract (observed on staging on 19 Oct 2026: their endpoints answer 404).
- `air_llms`: `title`/`key` → `provider`/`model`.
- `air_responses`: new `category` and `base_air_response_id` (link to another response).
- `air_places.title` and `category` became `null: false` (in 1.2.0 `category` is replaced by `air_category_id`, also `null: false`).

## Result

The 9 tables of the dump are on the diagram. 10 of the 11 foreign keys of 1.1.0 are drawn correctly; the 2 category keys of 1.2.0 point at a table that is in neither the dump nor the diagram.

| Diagram link | Contract column | Status |
|---|---|---|
| Company 1 — * Place | `air_places.company_id` (not null) | ✓ |
| Place 1 — * Offering | `air_offerings.air_place_id` (not null) | ✓ |
| Place 1 — * Match | `air_matches.air_place_id` (not null) | ✓ |
| Recognized 1 — * Match | `air_matches.air_recognized_id` (not null) | ✓ |
| Recognized 1 — * Mention | `air_mentions.air_recognized_id` (not null) | ✓ |
| Response 1 — * Mention | `air_mentions.air_response_id` (not null) | ✓ |
| Offering 1 — * Question | `air_questions.air_offering_id` (nullable) | ✓ |
| Question 1 — * Response | `air_responses.air_question_id` (nullable) | ✓ |
| Llm 1 — * Response | `air_responses.air_llm_id` (not null) | ✓ |
| Prompt 1 — * Response | `air_responses.air_prompt_id` (nullable) | ✓ |
| Response 1 — * Response | `air_responses.base_air_response_id` (nullable) | **missing on the diagram** |
| Category 1 — * Place | `air_places.air_category_id` (not null) | **new in 1.2.0**: `air_categories` table missing from the dump; columns inferred from the sample: id, code, title, created_at, updated_at |
| Category 1 — * Recognized | `air_recognizeds.air_category_id` (not null) | **new in 1.2.0**: same table, same gap |

## Corrections to make on the diagram

0. **Add `air_categories`** with its links to Place and Recognized (and to the schema dump in the contract).
1. **Add the self-link on Response** (`base_air_response_id`). The contract doesn't say what it means; most likely a repeat or re-extraction of an earlier response.
2. **The "MatchOffering + Location / Reason / Feature / Segment" block is not in contract 1.1.0.** Either it's a plan for later (then mark it as such, e.g. dashed), or it should be removed. It is also not connected to Offering, although the name suggests it links offerings to those dictionaries.
3. **Typo:** `Respose` → `Response`.
4. Nullable keys (Offering→Question, Question→Response, Prompt→Response, Response→Response) are drawn the same as required ones; mark them `o|` if the diagram is meant to show optionality.

## Text of the contract vs the schema

1. **"Для каждой air_llm к каждому air_offering доступен свой набор вопросов"** — no column supports this: `air_questions` has only `air_offering_id`; the LLM appears only on `air_responses.air_llm_id`. Either questions are the same for all LLMs (what the frontend shows), or the backend means "questions that have responses for this LLM". Needs a decision; if questions really differ per LLM, `air_questions` needs `air_llm_id`.
2. **`analytics_data` requires `air_place_id`**: it says whose mentions to count (through `air_matches`). The backend must check that the place, the question and the responses belong to the caller's company.
3. **`air_questions.air_offering_id` is nullable**: a question without an offering belongs to no company's offering. The frontend hides such questions (owner decision: questions are listed per offering); `analytics_data` could still chart them for a hotel.
4. **Place ↔ Recognized is many-to-many through Match.** `mentions_count`/`min_position` for a place go Mention → Recognized → Match → Place. The contract shows no indexes at all, so a duplicate match (same place, same recognised record) is possible and would double-count mentions.
5. **`analytics_data` returns response ids**, and `analytics_data/:id` takes a response id (not a separate analytics record).
6. **Path typo**: the auth section says `/api/ai-connect/v1/…`, the routes and the allowed prefix are `/api/air/v1/…`.
7. **Questions and LLMs are read-only in the API** (only `GET` routes in the contract), so they are created outside this API (the owner's superadmin).

## Corrected AIR diagram (contract 1.2.0)

```mermaid
erDiagram
  COMPANY ||--o{ AIR_PLACES : "company_id"
  AIR_PLACES ||--o{ AIR_OFFERINGS : "air_place_id"
  AIR_PLACES ||--o{ AIR_MATCHES : "air_place_id"
  AIR_RECOGNIZEDS ||--o{ AIR_MATCHES : "air_recognized_id"
  AIR_RECOGNIZEDS ||--o{ AIR_MENTIONS : "air_recognized_id"
  AIR_RESPONSES ||--o{ AIR_MENTIONS : "air_response_id"
  AIR_OFFERINGS |o--o{ AIR_QUESTIONS : "air_offering_id"
  AIR_QUESTIONS |o--o{ AIR_RESPONSES : "air_question_id"
  AIR_LLMS ||--o{ AIR_RESPONSES : "air_llm_id"
  AIR_PROMPTS |o--o{ AIR_RESPONSES : "air_prompt_id"
  AIR_RESPONSES |o--o{ AIR_RESPONSES : "base_air_response_id"
  AIR_CATEGORIES ||--o{ AIR_PLACES : "air_category_id"
  AIR_CATEGORIES ||--o{ AIR_RECOGNIZEDS : "air_category_id"

  AIR_CATEGORIES {
    bigint id "inferred from the sample, no table in the dump"
    string code
    string title
  }
  AIR_PLACES {
    bigint company_id FK
    string title
    bigint air_category_id FK
    text notes
  }
  AIR_OFFERINGS {
    string title
    bigint air_place_id FK
  }
  AIR_MATCHES {
    bigint air_place_id FK
    bigint air_recognized_id FK
  }
  AIR_RECOGNIZEDS {
    string title
    bigint air_category_id FK
    text notes
  }
  AIR_MENTIONS {
    bigint air_recognized_id FK
    bigint air_response_id FK
    integer position
    text context
  }
  AIR_QUESTIONS {
    text text
    boolean active
    bigint air_offering_id FK
  }
  AIR_RESPONSES {
    string category
    bigint air_prompt_id FK
    bigint air_question_id FK
    bigint air_llm_id FK
    text request_text
    text response_text
    jsonb request_json
    jsonb response_json
    text error_text
    boolean extracted
    bigint base_air_response_id FK
  }
  AIR_LLMS {
    string provider
    string model
    boolean active
  }
  AIR_PROMPTS {
    text text
    text context
  }
```
