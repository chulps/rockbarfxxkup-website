const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const dist = join(__dirname, '../dist');
const script = readFileSync(join(dist, 'language.js'), 'utf8');
const origin = 'https://www.rockbarfxxkup.com';
const locales = ['en', 'ja', 'ko', 'th', 'zh-Hans'];

function visit(path, languages, { saved = null, blocked = false, referrer = '' } = {}) {
  const location = new URL(path, origin);
  const page = readFileSync(join(dist, location.pathname, 'index.html'), 'utf8');
  const links = Array.from(page.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g),
    ([, hreflang, href]) => ({ hreflang, href }));
  const result = { saved };
  location.replace = value => { result.redirect = value; };
  const document = {
    referrer,
    querySelectorAll: () => links,
    addEventListener(event, handler) { if (event === 'click') result.click = handler; }
  };
  const localStorage = {
    getItem() { if (blocked) throw Error('storage blocked'); return result.saved; },
    setItem(key, value) {
      assert.equal(key, 'fxxkup-language');
      if (blocked) throw Error('storage blocked');
      result.saved = value;
    }
  };
  assert.match(page, /<script src="\/language\.js" defer(?:="defer")?><\/script>/);
  runInNewContext(script, { document, location, URL, URLSearchParams, localStorage,
    navigator: { languages, language: 'ja-JP' } });
  return result;
}

test('public entry pages use the first supported browser language and keep the query and section', () => {
  for (const section of ['/', '/menu/', '/music/', '/whisky/']) {
    for (const [browser, prefix] of [['ja-JP','ja'], ['ko-KR','ko'], ['th-TH','th'], ['zh-CN','zh-hans']]) {
      assert.equal(visit(section + '?ref=ta#list', ['fr-FR', browser, 'en-US']).redirect,
        '/' + prefix + section + '?ref=ta#list');
    }
    assert.equal(visit(section, ['en-US','ja']).redirect, undefined);
    assert.equal(visit(section, ['fr-FR']).redirect, undefined);
    for (const lang of locales.slice(1)) {
      assert.equal(visit('/' + lang.toLowerCase() + section, ['en-US'], {saved:'en'}).redirect, undefined);
    }
  }
});

test('saved choice, internal navigation, and restricted storage', () => {
  assert.equal(visit('/', ['ja'], { saved:'en' }).redirect, undefined);
  assert.equal(visit('/', ['ja'], { saved:'zh-Hans' }).redirect, '/zh-hans/');
  assert.equal(visit('/', [], { saved:'invalid' }).redirect, '/ja/');
  assert.equal(visit('/', ['ja'], { blocked:true }).redirect, '/ja/');
  assert.equal(visit('/?lang=en', ['ja'], { blocked:true }).redirect, undefined);
  assert.equal(visit('/menu/', ['ja'], { referrer:origin + '/music/' }).redirect, undefined);
  assert.equal(visit('/', ['ja'], { referrer:'https://www.tripadvisor.jp/' }).redirect, '/ja/');
  const link = { hreflang:'en', href:origin + '/menu/' };
  const click = { target: { closest: () => link } };
  const picker = visit('/ja/menu/', ['ja']);
  picker.click(click);
  assert.equal(picker.saved, 'en');
  visit('/ja/menu/', ['ja'], { blocked:true }).click(click);
  assert.equal(link.href, origin + '/menu/?lang=en');
});
