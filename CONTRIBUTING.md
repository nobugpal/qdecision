# Contributing to Qdecision

Thanks for considering a contribution.

## Before You Start

- Use Node.js `22+`
- Copy `.env.example` to `.env`
- Choose one provider path:
  - Ollama for local-first usage
  - OpenAI for cloud API usage

## Local Development

```bash
npm install
cp .env.example .env
npm run db:push
npm run dev
```

If you want the project to prepare Ollama models and the local SQLite database automatically, use:

```bash
npm run start:local
```

## Quality Bar

Before opening a PR, run:

```bash
npm run check
npm run build
```

If your change touches user-facing behavior, please add or update tests.

## Pull Request Notes

- Keep scope tight
- Explain the user-facing reason for the change
- Include screenshots or terminal output when the change affects UX or setup
- Mention any environment assumptions
