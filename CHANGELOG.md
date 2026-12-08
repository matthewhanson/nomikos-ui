# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - Unreleased

### Changed
- Rewritten as a persona chat app, one persona per site (`VITE_SITE`): the Scribe at
  nomikos.vroomfogle.com, Andraax (own theme) at andraax.vroomfogle.com
- React 19, Vite 8, Vercel AI SDK 7 (`useChat` over the UI message stream protocol)
- Tool calls shown as collapsible in-character status lines with their sources
- Conversation kept in sessionStorage; light and dark themes; mobile layout
- Deploy workflow on Node 24 and current GitHub Actions majors

### Added
- `scripts/mock-server.mjs`, a local mock of the Nomikos API

### Removed
- The separate Answer and Search modes

## [0.1.0] - 2025-12-14

### Added
- Fantasy-themed UI with purple/gold gradients and sword motifs
- Three interaction modes: Chat, Answer, and Search
- 100+ curated example queries for exploring the knowledge base
- Markdown rendering for rich formatted responses
- Responsive design for mobile and desktop
- GitHub Pages deployment workflow
- Configurable API endpoint via `VITE_NOMIKOS_URL` environment variable
