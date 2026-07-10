## ADDED Requirements

### Requirement: Subcommand dispatch
The CLI SHALL read the first argument as a subcommand name and route execution to the matching command handler.

#### Scenario: Known subcommand
- **WHEN** the CLI is invoked with `scrape` as the first argument
- **THEN** `runScrapeCommand` is called with the remaining arguments

#### Scenario: Missing subcommand
- **WHEN** the CLI is invoked with no arguments
- **THEN** usage text listing available subcommands is printed and the process exits with a non-zero code

#### Scenario: Unknown subcommand
- **WHEN** the CLI is invoked with an argument that doesn't match any registered subcommand
- **THEN** an error naming the unknown subcommand plus usage text is printed and the process exits with a non-zero code

### Requirement: Help output
The CLI SHALL print usage text and exit with code 0 when invoked with `-h` or `--help` as the first argument.

#### Scenario: Top-level help
- **WHEN** the CLI is invoked with `-h` or `--help`
- **THEN** usage text listing available subcommands is printed and the process exits 0

### Requirement: Scrape subcommand flags
`runScrapeCommand` SHALL accept a positional urls-file argument (default `urls.txt`) and a `-c`/`--concurrency` flag overriding `config.concurrency`, parsed via `node:util`'s `parseArgs`.

#### Scenario: Default urls-file
- **WHEN** `scrape` is invoked with no positional argument
- **THEN** `urls.txt` is used as the urls-file

#### Scenario: Concurrency override
- **WHEN** `scrape` is invoked with `-c 10` (or `--concurrency 10`)
- **THEN** the run uses concurrency 10 regardless of `config.json`'s value

### Requirement: Shared scrape pipeline
The worker-pool loop (fetch, parse, save, export, progress reporting) SHALL be implemented once in `processUrls` and used by every command that needs to scrape a list of URLs, rather than duplicated per command.

#### Scenario: Scrape command uses shared pipeline
- **WHEN** `runScrapeCommand` processes its urls-file
- **THEN** it delegates to `processUrls` for the fetch/parse/save/export loop, identical in behavior to before this change
