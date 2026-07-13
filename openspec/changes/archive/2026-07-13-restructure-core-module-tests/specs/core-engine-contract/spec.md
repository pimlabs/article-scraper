## ADDED Requirements

### Requirement: fetchWithRetry retries and backs off on failure
`fetchWithRetry` SHALL retry a failed request (non-`ok` HTTP status, network error, or timeout) up to `config.maxRetries` additional times with exponential backoff between attempts, then throw `FetchError` carrying the original failure as `cause`.

#### Scenario: Succeeds on first attempt
- **WHEN** the target URL responds with a 2xx status
- **THEN** `fetchWithRetry` resolves with the response body text, no retry occurs

#### Scenario: Succeeds after a transient failure
- **WHEN** the first attempt fails but a subsequent attempt (within `maxRetries`) succeeds
- **THEN** `fetchWithRetry` resolves with that successful attempt's body text

#### Scenario: All attempts exhausted
- **WHEN** every attempt up to and including `maxRetries` fails
- **THEN** `fetchWithRetry` throws `FetchError` with the failing URL and the last underlying error as `cause`

#### Scenario: Request exceeds timeout
- **WHEN** a request does not complete within `config.timeoutMs`
- **THEN** the request is aborted and treated as a failed attempt (subject to retry/exhaustion like any other failure)

### Requirement: runPool bounds concurrency and propagates handler errors
`runPool` SHALL run at most `concurrency` handler invocations concurrently across `items`, and SHALL reject if any handler invocation throws (no per-item error suppression).

#### Scenario: Concurrency respected
- **WHEN** `runPool` is called with `concurrency` less than `items.length`
- **THEN** at no point during execution are more than `concurrency` handler invocations in flight simultaneously

#### Scenario: Concurrency exceeds item count
- **WHEN** `concurrency` is greater than `items.length`
- **THEN** exactly `items.length` workers run (no more workers than items)

#### Scenario: Empty items array
- **WHEN** `items` is empty
- **THEN** `runPool` resolves immediately and `handler` is never called

#### Scenario: Handler throws
- **WHEN** any handler invocation throws
- **THEN** the `runPool` promise rejects with that error (callers are responsible for catching per-item errors inside their own handler if they want isolation)

### Requirement: Storage persists articles/failures and supports resume via visited-dedup
`Storage` SHALL append successfully-scraped articles and failure records as JSONL, and SHALL allow a subsequent `Storage` instance (pointed at the same `visitedFile`) to recognize previously-saved URLs as visited after `init()`.

#### Scenario: saveArticle appends and marks visited
- **WHEN** `saveArticle(article)` is called
- **THEN** a JSON line for that article is appended to `config.outputFile`, and `isVisited(article.url)` subsequently returns `true`

#### Scenario: saveFailed appends failure record
- **WHEN** `saveFailed(url, reason)` is called
- **THEN** a JSON line containing `url`, `reason`, and `failedAt` is appended to `config.failedFile`

#### Scenario: Resume across Storage instances
- **WHEN** a new `Storage` instance is constructed with the same `visitedFile` as one that already saved an article, and `init()` is called on it
- **THEN** `isVisited(url)` for that previously-saved URL returns `true`
