import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  UNO_FAMILY_MARKDOWN_LIMITS,
  hasUnoFamilyMarkdownSyntax,
  readUnoFamilyMarkdown,
  readUnoFamilyMarkdownInline,
  type UnoFamilyBlock,
  type UnoFamilyInline,
} from '../../src/core/page-document';

/** The accepted paragraph children of a single-paragraph document. */
function paragraphChildren(source: string): readonly UnoFamilyInline[] {
  const result = readUnoFamilyMarkdown(source);
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error('expected acceptance');
  expect(result.blocks).toHaveLength(1);
  const block = result.blocks[0] as UnoFamilyBlock;
  expect(block.kind).toBe('paragraph');
  if (block.kind !== 'paragraph') throw new Error('expected paragraph');
  return block.children;
}

describe('readUnoFamilyMarkdown — positive donor formatting', () => {
  it('keeps inert text and classifies an https link without rewriting it', () => {
    const children = paragraphChildren('See [the map](https://maps.example/directions?to=sample) today.');
    expect(children.map((node) => node.kind)).toEqual(['text', 'link', 'text']);
    const link = children[1];
    expect(link).toMatchObject({
      kind: 'link',
      href: 'https://maps.example/directions?to=sample',
      category: 'https',
    });
    expect((link as { children: readonly UnoFamilyInline[] }).children).toEqual([
      { kind: 'text', text: 'the map' },
    ]);
  });

  it('admits a mailto link and preserves its exact accepted string', () => {
    const children = paragraphChildren('[Write to us](mailto:contact@example.invalid)');
    expect(children[0]).toMatchObject({
      kind: 'link',
      href: 'mailto:contact@example.invalid',
      category: 'mailto',
    });
  });

  it('parses strong, emphasis and a code span', () => {
    const children = paragraphChildren('**bold** and *soft* and `code`');
    expect(children.map((node) => node.kind)).toEqual(['strong', 'text', 'em', 'text', 'code']);
    expect(children[0]).toEqual({ kind: 'strong', children: [{ kind: 'text', text: 'bold' }] });
    expect(children[4]).toEqual({ kind: 'code', text: 'code' });
  });

  it('treats a backslash escape as literal text', () => {
    const children = paragraphChildren('a \\* b');
    expect(children).toEqual([{ kind: 'text', text: 'a * b' }]);
  });

  it('parses an unordered list in source order', () => {
    const result = readUnoFamilyMarkdown('- first\n- second\n- third');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.blocks).toHaveLength(1);
    expect(result.blocks[0]).toEqual({
      kind: 'list',
      ordered: false,
      items: [
        [{ kind: 'text', text: 'first' }],
        [{ kind: 'text', text: 'second' }],
        [{ kind: 'text', text: 'third' }],
      ],
    });
  });

  it('parses an ordered list, a heading and a fenced block', () => {
    const result = readUnoFamilyMarkdown('### Steps\n\n1. one\n2. two\n\n```ts\nconst a = 1;\n```');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.blocks.map((block) => block.kind)).toEqual(['heading', 'list', 'code']);
    expect(result.blocks[0]).toMatchObject({ kind: 'heading', level: 3 });
    expect(result.blocks[1]).toMatchObject({ kind: 'list', ordered: true });
    expect(result.blocks[2]).toEqual({ kind: 'code', language: 'ts', text: 'const a = 1;' });
  });

  it('treats a bare angle bracket as inert text', () => {
    expect(paragraphChildren('A & B "quoted" < not markup')).toEqual([
      { kind: 'text', text: 'A & B "quoted" < not markup' },
    ]);
    expect(paragraphChildren('a > b')).toEqual([{ kind: 'text', text: 'a > b' }]);
  });

  it('normalises CRLF so one source parses identically on every host', () => {
    expect(readUnoFamilyMarkdown('- one\r\n- two')).toEqual(readUnoFamilyMarkdown('- one\n- two'));
  });

describe('readUnoFamilyMarkdown — hostile and malformed refusal matrix', () => {
  const hostile: readonly (readonly [string, string])[] = [
    ['raw element', 'hello <b>bold</b>'],
    ['closing tag', 'a </div> b'],
    ['image', '![alt](https://example.invalid/a.png)'],
    ['script scheme', '[x](javascript:alert(1))'],
    ['data scheme', '[x](data:text/html,script)'],
    ['blob scheme', '[x](blob:https://example.invalid/id)'],
    ['protocol relative', '[x](//example.invalid/path)'],
    ['percent-encoded scheme', '[x](%6a%61%76%61%73%63%72%69%70%74:alert(1))'],
    ['nested encoding', '[x](%256a%2561vascript:alert(1))'],
    ['tel scheme', '[x](tel:+15550100)'],
    ['credentials in origin', '[x](https://user:pass@example.invalid/p)'],
    ['unbalanced strong', '**unclosed'],
    ['unbalanced emphasis', '*unclosed'],
    ['unbalanced code span', 'a `code'],
    ['malformed link', '[label](https://example.invalid/p'],
    ['reference link', '[[ref]]'],
    ['unclosed fence', '```ts\nconst a = 1;'],
    ['empty', ''],
  ];

  it.each(hostile)('refuses %s', (_label, source) => {
    const result = readUnoFamilyMarkdown(source);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason.startsWith('markdown:')).toBe(true);
  });

  it('refuses a non-string field', () => {
    expect(readUnoFamilyMarkdown(undefined)).toEqual({ ok: false, reason: 'markdown:not-a-string' });
    expect(readUnoFamilyMarkdown(42)).toEqual({ ok: false, reason: 'markdown:not-a-string' });
  });

  it('refuses a control character', () => {
    expect(readUnoFamilyMarkdown('a\u0007b')).toEqual({ ok: false, reason: 'markdown:unsupported-html' });
  });

  it('refuses a field beyond the declared character cap', () => {
    const oversized = 'a'.repeat(UNO_FAMILY_MARKDOWN_LIMITS.blockChars + 1);
    expect(readUnoFamilyMarkdown(oversized)).toEqual({ ok: false, reason: 'markdown:too-large' });
  });

  it('refuses more list items than the declared bound', () => {
    const lines = Array.from({ length: UNO_FAMILY_MARKDOWN_LIMITS.listItems + 1 }, (_, i) => `- item ${i}`);
    expect(readUnoFamilyMarkdown(lines.join('\n'))).toEqual({ ok: false, reason: 'markdown:too-large' });
  });

  it('refuses a construct nested beyond the declared bound', () => {
    expect(readUnoFamilyMarkdown('**'.repeat(3) + 'x' + '**'.repeat(3))).toEqual({
      ok: false,
      reason: 'markdown:unbalanced',
    });
  });
});

/**
 * `UNO-WO-116 / R01`: one well-formedness decision for every authored Markdown field.
 *
 * A JavaScript string can carry a lone high surrogate, a lone low surrogate, a reversed pair or an interrupted pair; none of
 * those is text any renderer can represent, so the whole field is refused with the new closed reason before parsing. Valid
 * supplementary characters, combining sequences and mixed scripts stay accepted, and a supplementary pair still counts once
 * against the declared cap.
 */
describe('readUnoFamilyMarkdown — Unicode well-formedness', () => {
  const malformed: readonly (readonly [string, string])[] = [
    ['lone high surrogate', 'Lead \uD800 tail'],
    ['lone low surrogate', 'Lead \uDC00 tail'],
    ['reversed pair', 'Lead \uDC00\uD800 tail'],
    ['interrupted pair', 'Lead \uD800A\uDC00 tail'],
    ['lone surrogate inside a code span', 'a `code \uD800` b'],
    ['lone surrogate inside a link label', '[label \uDC00](https://example.invalid/p)'],
  ];

  it.each(malformed)('refuses %s with the closed ill-formed reason', (_label, source) => {
    expect(readUnoFamilyMarkdown(source)).toEqual({ ok: false, reason: 'markdown:ill-formed-unicode' });
  });

  it('refuses a malformed field before the size cap, so the reason is never a cap', () => {
    const manyLone = '\uD800'.repeat(UNO_FAMILY_MARKDOWN_LIMITS.blockChars);
    expect(readUnoFamilyMarkdown(manyLone)).toEqual({ ok: false, reason: 'markdown:ill-formed-unicode' });
  });

  it('keeps a valid supplementary pair, a combining sequence and mixed scripts as authored text', () => {
    const multilingual = 'Übersicht \u{1F600} e\u0301 概要 שלום مرحبا नमस्ते ไทย';
    const result = readUnoFamilyMarkdown(multilingual);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.blocks).toEqual([{ kind: 'paragraph', children: [{ kind: 'text', text: multilingual }] }]);
  });

  it('counts a supplementary pair once, so the code-point cap is not halved', () => {
    const astral = '\u{1F600}';
    const exactly = astral.repeat(UNO_FAMILY_MARKDOWN_LIMITS.blockChars);
    expect(exactly.length).toBe(UNO_FAMILY_MARKDOWN_LIMITS.blockChars * 2);
    expect(readUnoFamilyMarkdown(exactly).ok).toBe(true);
    expect(readUnoFamilyMarkdown(astral.repeat(UNO_FAMILY_MARKDOWN_LIMITS.blockChars + 1))).toEqual({
      ok: false,
      reason: 'markdown:too-large',
    });
  });

  it('does not repair or normalise accepted text', () => {
    // A combining sequence and a zero-width joiner sequence are legitimate authored text and stay byte-identical.
    const sequence = 'e\u0301' + ' ' + '\u{1F469}\u200D\u{1F4BB}';
    expect(paragraphChildren(sequence)).toEqual([{ kind: 'text', text: sequence }]);
  });
});



  it('returns a deep-frozen accepted document', () => {
    const result = readUnoFamilyMarkdown('**strong** and [link](https://example.invalid/p)');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(Object.isFrozen(result.blocks)).toBe(true);
    const block = result.blocks[0];
    if (block === undefined) throw new Error('expected one block');
    expect(Object.isFrozen(block)).toBe(true);
    if (block.kind !== 'paragraph') return;
    expect(Object.isFrozen(block.children)).toBe(true);
    expect(Object.isFrozen(block.children[0])).toBe(true);
  });
});

/**
 * `OWNER-LIVE-06` AC1 — deciding whether an undeclared field authors Markdown.
 *
 * WHY THE POSITIVE CASES ARE THE LEAK AND THE NEGATIVE CASES ARE THE RISK. A recurring defect published `**Berlin**` literally because a
 * `content.prose` body carried Markdown without the `"markdown": true` flag; the platform now reads the field itself. That fix would be
 * worse than the bug if it guessed: an ordinary sentence that happens to contain punctuation must keep its exact plain paragraph. These
 * cases therefore pin both directions — the constructs the renderer draws, and the prose it must leave alone — and the refusals, which
 * must stay plain rather than becoming a 404 or a half-rendered sentence.
 */
describe('OWNER-LIVE-06 — undeclared Markdown is detected by parsing, not by guessing', () => {
  it.each([
    ['strong', '**Berlin** and **Frankfurt** are locations within this website.'],
    ['unordered list', '- first item\n- second item'],
    ['ordered list', '1. first step\n2. second step'],
    ['paragraph break', 'One paragraph.\n\nAnother paragraph.'],
    ['code span', 'The address is written `en-001` here.'],
    ['link', 'See [the map](https://maps.example.invalid/directions).'],
    ['heading', '### An in-field heading'],
    ['escape', '\\*\\*Berlin\\*\\* is literal'],
  ])('detects %s', (_label, source) => {
    expect(hasUnoFamilyMarkdownSyntax(source)).toBe(true);
  });

  it.each([
    ['plain sentence', 'One sentence with no formatting at all.'],
    ['soft-wrapped prose', 'A soft-wrapped line\ncontinues on the next line.'],
    ['arithmetic', 'Prices: 5 x 3 = 15 and 2 x 4 = 8.'],
    ['an underscore inside a word', 'some_name_here stays one word'],
    ['a bare angle bracket', 'A & B < not markup'],
    ['empty field', ''],
  ])('leaves %s on the plain path', (_label, source) => {
    expect(hasUnoFamilyMarkdownSyntax(source)).toBe(false);
  });

  it.each([
    ['unbalanced strong', '**unclosed'],
    ['raw element', 'hello <b>bold</b>'],
    ['image', '![alt](https://example.invalid/a.png)'],
    ['unsafe destination', '[x](javascript:alert(1))'],
    ['unterminated code span', 'a `code'],
  ])('does not detect %s, so a refused field keeps its plain text', (_label, source) => {
    expect(hasUnoFamilyMarkdownSyntax(source)).toBe(false);
    expect(readUnoFamilyMarkdown(source).ok).toBe(false);
  });
});

/**
 * `OWNER-LIVE-06` AC1 — a delimiter inside an escape or a code span is literal.
 *
 * WHY THE NAIVE SCAN WAS WRONG. Closing an emphasis at the next `*` treats `\*` and a backtick span as delimiters, so `*a \* b*` closed in
 * the middle of the escape and the code-span example closed inside the span. Both are valid authored Markdown, and both must parse cleanly
 * without weakening any refusal: the escape-aware scan skips exactly those two constructs and refuses an unterminated one.
 */
describe('OWNER-LIVE-06 — escaped delimiters and code spans do not close emphasis', () => {
  it('parses an escaped delimiter inside emphasis as literal text', () => {
    expect(paragraphChildren('*a \\* b*')).toEqual([{ kind: 'em', children: [{ kind: 'text', text: 'a * b' }] }]);
    expect(paragraphChildren('**a \\*\\* b**')).toEqual([
      { kind: 'strong', children: [{ kind: 'text', text: 'a ** b' }] },
    ]);
  });

  it('parses a delimiter inside a code span inside emphasis', () => {
    expect(paragraphChildren('**use `**` here**')).toEqual([
      {
        kind: 'strong',
        children: [
          { kind: 'text', text: 'use ' },
          { kind: 'code', text: '**' },
          { kind: 'text', text: ' here' },
        ],
      },
    ]);
  });

  it('keeps intentional escapes literal and never emits an element for them', () => {
    expect(paragraphChildren('\\*\\*Berlin\\*\\*')).toEqual([{ kind: 'text', text: '**Berlin**' }]);
    expect(paragraphChildren('\\*not em\\*')).toEqual([{ kind: 'text', text: '*not em*' }]);
    expect(paragraphChildren('\\`not code\\`')).toEqual([{ kind: 'text', text: '`not code`' }]);
    expect(paragraphChildren('\\_not em\\_')).toEqual([{ kind: 'text', text: '_not em_' }]);
    expect(paragraphChildren('\\\\')).toEqual([{ kind: 'text', text: '\\' }]);
  });

  it('keeps code literal, both inline and fenced', () => {
    expect(paragraphChildren('`**Berlin**`')).toEqual([{ kind: 'code', text: '**Berlin**' }]);
    expect(readUnoFamilyMarkdown('```\n**Berlin**\n```')).toEqual({
      ok: true,
      blocks: [{ kind: 'code', language: '', text: '**Berlin**' }],
    });
  });

  it('offers the same inline grammar to a caller that owns its block structure', () => {
    expect(readUnoFamilyMarkdownInline('**strong** and *soft* and `code`')?.map((node) => node.kind)).toEqual([
      'strong',
      'text',
      'em',
      'text',
      'code',
    ]);
    // Every refusal is the family reader's own: an unmatched delimiter or markup returns null, never a partial run.
    expect(readUnoFamilyMarkdownInline('*unclosed')).toBeNull();
    expect(readUnoFamilyMarkdownInline('a <b> b')).toBeNull();
    expect(readUnoFamilyMarkdownInline('')).toBeNull();
  });

  it('refuses hostile input that hides inside emphasis after the escape-aware scan', () => {
    expect(readUnoFamilyMarkdown('**a <b> b**').ok).toBe(false);
    expect(readUnoFamilyMarkdown('**a ![alt](https://example.invalid/i.png) b**').ok).toBe(false);
  });
});

/** One committed prose field, flattened out of its Page document. */
interface CommittedProseField {
  readonly file: string;
  readonly id: string;
  readonly declared: boolean;
  readonly text: string;
}

/**
 * Every `content.prose` body committed under `deployment/efs/content`, read from disk rather than from a fixture.
 *
 * A missing directory answers an empty list, which is what a lineage with no JSON Pages carries: the invariant below is then
 * vacuously true instead of the test failing for a directory that legitimately holds Markdown Pages only.
 */
function committedProseFields(): readonly CommittedProseField[] {
  const directory = 'deployment/efs/content';
  let names: readonly string[];
  try {
    names = readdirSync(directory);
  } catch {
    return [];
  }
  const fields: CommittedProseField[] = [];
  const walk = (file: string, node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) walk(file, item);
      return;
    }
    if (node === null || typeof node !== 'object') return;
    const record = node as Record<string, unknown>;
    const props = record['props'];
    if (record['module'] === 'content.prose' && props !== null && typeof props === 'object') {
      const body = props as Record<string, unknown>;
      if (typeof body['text'] === 'string') {
        fields.push({
          file,
          id: String(record['id'] ?? ''),
          declared: body['markdown'] === true,
          text: body['text'],
        });
      }
    }
    for (const value of Object.values(record)) walk(file, value);
  };
  for (const name of [...names].sort()) {
    if (!name.endsWith('.json')) continue;
    walk(name, JSON.parse(readFileSync(join(directory, name), 'utf8')) as unknown);
  }
  return fields;
}

/**
 * `OWNER-LIVE-06` AC1 — the committed corpus may not publish Markdown as literal text, and may not declare it falsely.
 *
 * WHY THIS IS A TEST AND NOT A ONE-OFF AUDIT. The leak recurred because the flag was opt-in and a generator forgot it, so the durable
 * repair is an invariant on the corpus itself: every committed prose field either declares Markdown — which the strict document reader
 * then validates, fail-closed — or authors none at all. A future migration that drops the flag, or a hand edit that adds a list to a plain
 * field, fails here rather than at a visitor's eyes. It names no Site, Page or locale; it reads whatever the lineage publishes.
 */
describe('OWNER-LIVE-06 — the committed JSON corpus declares the Markdown it authors', () => {
  it('declares Markdown in every prose field that authors it, and declares it only where it parses', () => {
    const fields = committedProseFields();
    const undeclared = fields
      .filter((field) => !field.declared && hasUnoFamilyMarkdownSyntax(field.text))
      .map((field) => `${field.file}#${field.id}`);
    const invalidDeclared = fields
      .filter((field) => field.declared && !readUnoFamilyMarkdown(field.text).ok)
      .map((field) => `${field.file}#${field.id}`);
    expect(undeclared).toEqual([]);
    expect(invalidDeclared).toEqual([]);
  });
});
