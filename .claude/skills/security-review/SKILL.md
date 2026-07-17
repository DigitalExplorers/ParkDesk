---
name: security-review
description: >
  Review changed files for security risks, secret exposure, auth/authz, validation, and sensitive logging.
---

# Security Review

Review changed files for secret exposure, authentication/authorization weakening, input validation gaps, injection risk, sensitive logging, unsafe file upload/path handling, CORS/session/cookie risks where applicable, and dependency-sensitive changes.

Do not print secret values. Report the location and risk without copying the secret.

