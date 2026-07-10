# Security Policy

## Reporting a vulnerability

Please report security issues privately by emailing eko.dedy.purnomo@gmail.com instead of opening a public issue. Include steps to reproduce and, if known, the affected version.

## Scope notes

This tool fetches arbitrary URLs supplied by the user (`urls.txt` / config) and parses the returned HTML with cheerio. There is no sandboxing beyond what `fetch` and cheerio provide — don't point it at untrusted internal network targets without understanding the SSRF implications of a request-per-URL tool, and treat scraped HTML as untrusted input.

## Supported versions

Only the latest tagged release is supported. There is no LTS branch at this stage.
