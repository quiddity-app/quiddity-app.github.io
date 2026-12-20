// Checks the published files, which are plain HTML and CSS with nothing to
// compile: the page is well-formed enough to be read, and every link that
// points into the site, or at the Quiddity project, goes somewhere.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const siteDir = fileURLToPath(new URL('../site/', import.meta.url))
const pages = readdirSync(siteDir).filter((name) => name.endsWith('.html'))

/** Every value of `attr` on any tag in `html`, however it is quoted. */
const attributes = (html, attr) =>
  [
    ...html.matchAll(
      new RegExp(`\\s${attr}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>"']+))`, 'gi'),
    ),
  ].map((m) => m[1] ?? m[2] ?? m[3])

/** The file's text, without comments that could stand in for real markup. */
const read = (name, comments) =>
  readFileSync(join(siteDir, name), 'utf8').replace(comments, '')
const htmlComments = /<!--[\s\S]*?-->/g
const cssComments = /\/\*[\s\S]*?\*\//g

/** Whether `html` has an element with this id, compared literally. */
const hasId = (html, id) => attributes(html, 'id').includes(id)

test('there is an index page', () => {
  assert.ok(pages.includes('index.html'))
})

for (const page of pages) {
  const html = read(page, htmlComments)

  test(`${page} declares its language, charset and a title`, () => {
    assert.match(html, /^<!DOCTYPE html>/i)
    assert.match(html, /<html lang="en-GB">/)
    assert.match(html, /<meta charset="utf-8">/i)
    assert.match(html, /<meta name="viewport"/)
    assert.match(html, /<title>[^<]+<\/title>/)
    assert.match(html, /<meta name="description" content="[^"]+">/)
  })

  test(`${page} has one h1`, () => {
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1)
  })

  test(`${page} gives every image alt text, empty if decorative`, () => {
    for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
      assert.match(tag, /\salt="/, tag)
    }
  })

  test(`${page} links only over https, or to files that exist`, () => {
    const targets = [...attributes(html, 'href'), ...attributes(html, 'src')]
    assert.ok(targets.length > 0)
    for (const target of targets) {
      if (target.startsWith('#')) {
        assert.ok(hasId(html, target.slice(1)), `${target} has no target`)
      } else if (/^[a-z]+:/i.test(target)) {
        assert.ok(target.startsWith('https://'), `${target} is not https`)
      } else {
        const [file, fragment] = target.split('#')
        // An empty path is the current page; a leading slash is the site's root.
        const name = file.split('?')[0].replace(/^\//, '')
        const path = name === '' ? join(siteDir, page) : resolve(siteDir, name)
        assert.ok(!relative(siteDir, path).startsWith('..'), `${target} leaves the site`)
        assert.ok(existsSync(path) && path !== siteDir, `${target} is missing`)
        if (fragment && path.endsWith('.html')) {
          assert.ok(
            hasId(readFileSync(path, 'utf8').replace(htmlComments, ''), fragment),
            `${target} has no target`,
          )
        }
      }
    }
    for (const src of attributes(html, 'src')) {
      assert.notEqual(src, '', 'an image has an empty src')
    }
  })

  test(`${page} links to the project's three homes`, () => {
    const hrefs = attributes(html, 'href')
    for (const url of [
      'https://github.com/quiddity-app/quiddity',
      'https://github.com/quiddity-app/quiddity/releases',
      'https://quiddity-app.github.io/quiddity/',
    ]) {
      assert.ok(hrefs.includes(url), `no link to ${url}`)
    }
  })

  test(`${page} says nothing of testimonials or numbers it can't support`, () => {
    // The site makes only claims the app's own docs make: see AGENTS.md.
    assert.doesNotMatch(html, /testimonial|\d[\d,]*\+? (users|downloads|stars)/i)
  })
}

test('the stylesheet sets a dark scheme', () => {
  const css = read('style.css', cssComments)
  assert.match(css, /prefers-color-scheme: dark/)
})
