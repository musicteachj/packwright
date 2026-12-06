import { describe, expect, it } from 'vitest'
import {
  trimWhiteSpace,
  withInvisibleCharactersShown,
  withoutInvisibleCharacters,
  withoutInvisibleCharactersIn,
} from './invisibleCharacters'

describe('trimWhiteSpace', () => {
  it('trims what String.prototype.trim trims', () => {
    expect(trimWhiteSpace(' \t\n\u00A0\u2003https://x.test\u2028\r ')).toBe('https://x.test')
  })

  it('keeps a byte order mark, which trim removes', () => {
    // A printed Digital Link beginning with one was trimmed clean and cleared.
    expect('\uFEFFhttps://x.test'.trim()).toBe('https://x.test')
    expect(trimWhiteSpace(' \uFEFFhttps://x.test\uFEFF ')).toBe('\uFEFFhttps://x.test\uFEFF')
  })

  it('keeps U+0085, which trim keeps too', () => {
    // Unicode's White_Space property holds it; a first version trimmed it and cleared a link.
    expect('https://x.test\u0085'.trim()).toBe('https://x.test\u0085')
    expect(trimWhiteSpace('https://x.test\u0085')).toBe('https://x.test\u0085')
  })

  it('leaves text of nothing but white space empty', () => {
    expect(trimWhiteSpace(' \t ')).toBe('')
  })
})

describe('withInvisibleCharactersShown', () => {
  it('writes each invisible character as a visible marker', () => {
    expect(withInvisibleCharactersShown('a\u202Eb\uFEFFc\u{E0041}')).toBe(
      'a<U+202E>b<U+FEFF>c<U+E0041>',
    )
  })

  it('leaves visible text alone, a format character meant to be seen included', () => {
    // U+0600 is a prepended concatenation mark, category Cf but not default ignorable.
    expect(withInvisibleCharactersShown('caf\u00E9 \u0600')).toBe('caf\u00E9 \u0600')
  })
})

describe('withoutInvisibleCharactersIn', () => {
  it('cleans every string in a document, however deep, and copies it', () => {
    const document = {
      name: 'whey (\u202Emilk)',
      list: ['egg\u200Bplant', 3],
      nested: { a: 'x\uFE0F' },
    }
    const cleaned = withoutInvisibleCharactersIn(document)
    expect(cleaned).toEqual({ name: 'whey (milk)', list: ['eggplant', 3], nested: { a: 'x' } })
    expect(document.name).toBe('whey (\u202Emilk)')
  })

  it('removes the characters a reader cannot see and nothing else', () => {
    expect(withoutInvisibleCharacters('a\u00ADb\u034Fc d')).toBe('abc d')
  })
})
