# Security Policy

## Scope

`crypto-markets-cli` reads public exchange metadata endpoints only and never requires API keys or secrets.

If you extend this library in your own application to call private or trading endpoints on any Siebly SDK:

- Always restrict API keys with strict IP whitelists.
- Grant only the minimum permissions needed for your workflow (for example, read-only permissions when you do not place orders).
- Never commit API keys, secrets, or passphrases to source control.

## Reporting a Vulnerability

If you find a security issue in this repository, please open a private security advisory on GitHub at https://github.com/harbourlark/crypto-markets-cli/security/advisories/new or email the maintainer via GitHub.
