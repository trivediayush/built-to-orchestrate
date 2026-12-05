# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| `main` / `v1.x` | Yes |

## Reporting a Vulnerability

If you discover a security vulnerability in **Built to Orchestrate**, please **do not** open a public GitHub issue.

Instead, report it privately via either:
1. **GitHub Private Vulnerability Reporting** (*Security → Advisories → Report a vulnerability* in this repository), or
2. Email the maintainer directly at **ayushtrivedi415@gmail.com** with:
   - A clear description of the issue and affected file/route
   - Steps to reproduce or proof-of-concept
   - Suggested remediation (if known)

You will receive an acknowledgment within **48 hours**, and confirmed fixes are prioritized and credited upon coordinated disclosure.

## Automated DevSecOps Safeguards

Every pull request to `main` automatically runs:
- **Secret Scanning** (Gitleaks)
- **SAST** (GitHub CodeQL for JavaScript/TypeScript)
- **Dependency & License SCA** (`npm audit` + GitHub Dependency Review)
- **Vulnerability, Misconfig & SBOM Generation** (Trivy + CycloneDX)
- **Safe-Sink Verification, TypeScript Check, Unit Tests & Production Build**
- **Mandatory Repository Owner Approval Gate** (`CODEOWNERS` + Owner Merge Gate)
