# Working on the Quiddity site

This is the front page at https://quiddity-app.github.io/. It is deliberately
plain HTML and CSS in `site/`, with no build step: a page that explains an
app shouldn't need a toolchain to change.

- **Don't duplicate the docs.** They are published from the main repository
  at https://quiddity-app.github.io/quiddity/. Link to them.
- **Only say what is true of the app.** Take claims from its README and docs,
  and say plainly when something is a pre-release. No invented testimonials,
  numbers or promises.
- **British English.**
- Pull requests only; `main` is published by `.github/workflows/pages.yml`.
- `npm test` runs the checks in `test/` (Node's own runner, no
  dependencies): the page declares its language, every link goes somewhere,
  nothing is served over plain HTTP. They are also what Renovate's updates
  are validated against, so a change that breaks the page should break a test.
