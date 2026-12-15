# Security policy

## Report a vulnerability privately

Use **Security → Report a vulnerability** on [the repository](https://github.com/sitapix/litter-robot-card/security) when available. If private reporting is disabled, use a private contact method listed on the [maintainer’s profile](https://github.com/sitapix). Keep undisclosed vulnerabilities out of public issues and discussions.

Include the affected card version, Home Assistant version, browser, impact and steps to reproduce. A minimal example with invented data helps. Remove access tokens, passwords, private URLs and household details from logs and screenshots.

Expect an initial response within a few business days. The maintainer will coordinate a fix and release where possible, or explain why a report was declined.

## Scope

Litter-Robot Card runs in the Home Assistant frontend. Report issues with the card, its editors and configuration handling here. Send issues in Home Assistant Core, the Whisker integration or third-party services to the project responsible.

## Supported versions

| Version                                                                           | Security fixes                 |
| --------------------------------------------------------------------------------- | ------------------------------ |
| [Latest published release](https://github.com/sitapix/litter-robot-card/releases) | Supported                      |
| Previous minor in the same major version                                          | Critical fixes when practical  |
| Older minor or major versions                                                     | Upgrade to a supported release |

For prereleases and early 0.x builds, only the latest build in each line is considered. Use the latest stable release for everyday dashboards.
