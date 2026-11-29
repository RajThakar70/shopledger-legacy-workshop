# Repository Guidelines

## Agent Instructions
- Use the installed GitHub CLI (`gh`) for GitHub tasks when helpful.
- Ask the user for clarification whenever you are unsure how to proceed.
- Verify each fix yourself in a browser by exercising the affected workflow before reporting it complete.

## Project Structure and Module Organization

ShopLedger is an Express app for wholesale and retail billing, inventory, and customer credit ledgers. `server.js` serves the browser UI from `public/` and mounts handlers in `routes/` under `/api`. Browser scripts and styles live in `public/js/` and `public/css/`. Shared logic for orders, pricing, tax, inventory, and ledgers lives in `lib/`. `lib/store.js` reads and writes `data/db.json`. See `docs/architecture.png` for the application and order flows.

## Build, Test, and Development Commands

- `npm install` installs the Node.js dependencies.
- `npm start` runs the server at `http://localhost:3000`. Use `PORT=3001 npm start` to choose another port. The app serves its assets directly without a build step.
- `node --check routes/products.js` checks JavaScript syntax. Substitute the file you changed.

## Coding Style and Naming Conventions

Match the surrounding code. Server-side JavaScript uses CommonJS, two-space indentation, single quotes, and semicolons. Use camelCase for functions and variables and short, lowercase names for modules such as `pricing.js`. Keep request handling in `routes/` and reusable business rules in `lib/`. The project defines no lint or format command.

## Testing Guidelines

There is no configured test suite or coverage target. `npm test` exits with a placeholder error. Verify changes through the affected API or browser flow and record the steps in the pull request. For example, check that a product search returns the expected matches and handles an empty result. Use a disposable copy of the data for checks that write records.

## Commit and Pull Request Guidelines

Use short, descriptive commit subjects. Recent documentation commits use the `[DOCS]` prefix. Open pull requests with a summary, verification steps, and a linked issue when one exists. Include screenshots for visible UI changes.
