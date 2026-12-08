
# LAW AUTHORITY — PROJECT INSTRUCTIONS

## 1. Project Overview
Law Authority is an Indian legal information platform.

The platform provides:
- Legal News
- Judgments and Case Summaries
- Acts and Sections
- Legal Articles and Guides
- Legal Dictionary
- Government and Regulatory Notifications
- Legal Research and AI-assisted content workflows

## 2. Existing Technology Stack
- Frontend: Next.js App Router, React, TypeScript
- Backend: Node.js, Express.js, TypeScript
- Database: MongoDB with Mongoose
- Architecture: Monorepo
- Frontend directory: apps/web
- Backend directory: apps/api

## 3. Critical Development Rules
- Inspect existing code before making changes.
- Never assume a module is implemented without checking it.
- Reuse existing models, services, controllers and components.
- Do not create duplicate APIs or database models.
- Do not rewrite the architecture without approval.
- Do not delete working code unnecessarily.
- Preserve existing functionality.
- Do not modify unrelated modules.
- Follow existing naming conventions and folder structures.
- Use TypeScript properly.
- Validate API inputs and handle errors consistently.
- Protect admin routes and enforce backend authorization.
- Never expose environment variables or secrets.
- Do not invent legal citations, judgments or statutory provisions.

## 4. Legal Editorial Governance
The project has two main human roles:

Technical Manager:
- Architecture and development
- Database and API management
- AI configuration
- SEO and publishing operations
- Deployment and monitoring

Legal Reviewer / Advocate:
- Legal verification
- Statutory and judgment verification
- Legal accuracy review
- Approval or rejection of legal content

AI agents may research, classify and prepare drafts.
AI agents must never approve or publish legal content.

## 5. Development Workflow
For every task, follow:

1. Inspect
2. Understand existing implementation
3. Identify root cause or requirements
4. Prepare an implementation plan
5. Wait for approval for significant changes
6. Implement only the agreed scope
7. Run relevant tests and checks
8. Report changed files and results

## 6. Verification
After changes, run the relevant:
- TypeScript checks
- ESLint checks
- Unit/integration tests
- Frontend build
- Backend build

Use the actual scripts defined in package.json.
Do not claim a test passed unless it was executed successfully.

## 7. Git Rules
- Work on the development branch unless instructed otherwise.
- Never force-push.
- Never reset or discard user changes without permission.
- Never commit .env files, credentials or secrets.
- Explain important changes before committing.

## 8. Current Priority
Start with a complete repository audit.
Do not implement new modules until the audit and implementation plan have been reviewed.
