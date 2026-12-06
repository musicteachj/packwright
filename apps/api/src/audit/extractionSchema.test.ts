import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { describe, expect, it } from 'vitest'
import { INPUT_BOUNDS } from '@packwright/label-core/schema'
import { EXTRACTED_FIELDS, GhsExtraction } from './extractionSchema'

const reading = <T>(value: T, confidence = 0.9) => ({ value, confidence })

describe('the GHS extraction schema', () => {
  it('lets a photograph say nothing at all', () => {
    // The honest answer for a blank or unreadable image, and the one a required
    // field would make unsayable. A live call against a 1x1 image returned
    // exactly this.
    expect(GhsExtraction.safeParse({}).success).toBe(true)
  })

  it('names the same fields the constant advertises', () => {
    // `satisfies` proves every name in the list is a real key. It cannot prove
    // the list is complete, so a field added to the schema and forgotten here
    // would be parsed and never prompted for.
    expect([...EXTRACTED_FIELDS].sort()).toEqual(Object.keys(GhsExtraction.shape).sort())
  })

  it('bounds each reading by the length the editor would accept', () => {
    // Before, only the reply's token budget bounded a reading, so the model could hand back a
    // value the saved-label route then refused for its length.
    const at = INPUT_BOUNDS.productIdentifier
    expect(GhsExtraction.safeParse({ productIdentifier: reading('x'.repeat(at)) }).success).toBe(
      true,
    )
    expect(
      GhsExtraction.safeParse({ productIdentifier: reading('x'.repeat(at + 1)) }).success,
    ).toBe(false)
  })

  it('counts a reading\u2019s length without its invisible characters, as the editor does', () => {
    // Soft hyphens come with OCR of hyphenated text; counted, they dropped a reading the editor
    // would have accepted.
    const visible = 'x'.repeat(INPUT_BOUNDS.productIdentifier)
    const parsed = GhsExtraction.safeParse({ productIdentifier: reading(visible + '\u00AD\u200B') })
    expect(parsed.success).toBe(true)
    expect(parsed.data?.productIdentifier?.value).toBe(visible)
  })

  it('keeps the codes read beside one that is too long to be a code', () => {
    // A whole line of codes read as one entry. Bounded per entry, the field failed, the reply's
    // validation dropped it whole, and the label lost every H-statement read from the photo.
    const runTogether = 'H225 H319 H336 P210 P233 P240 P241 P242 '.repeat(4)
    expect(runTogether.length).toBeGreaterThan(INPUT_BOUNDS.statementCode)
    const parsed = GhsExtraction.safeParse({
      hazardStatementCodes: reading(['H225', runTogether, 'H319']),
    })
    expect(parsed.success).toBe(true)
    expect(parsed.data?.hazardStatementCodes?.value).toEqual(['H225', runTogether, 'H319'])
  })

  it('keeps a supplier\u2019s name and telephone beside an address too long to save', () => {
    // Bounded by part, the whole supplier failed and was dropped, name and telephone with it.
    const runOn = 'Site, Street 1, 12345 Town; '.repeat(60)
    expect(runOn.length).toBeGreaterThan(INPUT_BOUNDS.address)
    const parsed = GhsExtraction.safeParse({
      supplier: reading({ name: 'Example Chemicals', address: runOn, telephone: '+1 555 0100' }),
    })
    expect(parsed.success).toBe(true)
    expect(parsed.data?.supplier?.value.name).toBe('Example Chemicals')
  })

  it('bounds confidence at both ends', () => {
    expect(GhsExtraction.safeParse({ productIdentifier: reading('Acetone', 0) }).success).toBe(true)
    expect(GhsExtraction.safeParse({ productIdentifier: reading('Acetone', 1) }).success).toBe(true)
    expect(GhsExtraction.safeParse({ productIdentifier: reading('Acetone', 1.4) }).success).toBe(
      false,
    )
    expect(GhsExtraction.safeParse({ productIdentifier: reading('Acetone', -0.1) }).success).toBe(
      false,
    )
  })

  it('requires a confidence beside every value', () => {
    // A value with no confidence is a value presented as certain, which is the
    // one thing this contract exists to prevent.
    const parsed = GhsExtraction.safeParse({ productIdentifier: { value: 'Acetone' } })
    expect(parsed.success).toBe(false)
  })

  it('takes a statement code as printed, whether or not this build knows it', () => {
    // Deliberate, and the reason is in the module note: the OSHA tables are
    // empty, so a closed set here would leave a US label with no valid code at
    // all. `extract.ts` classifies; the schema transcribes. Tightening this to
    // an enum would make the model substitute a code it can see for one it
    // cannot, which is the failure the free string exists to avoid.
    //
    // This comment used to cite `GhsRequest`'s own eu-clp enum as a second
    // reason. That enum was a defect and is gone; the reason above is not.
    const parsed = GhsExtraction.safeParse({ hazardStatementCodes: reading(['H225', 'H999']) })
    expect(parsed.success).toBe(true)
    expect(parsed.success && parsed.data.hazardStatementCodes?.value).toEqual(['H225', 'H999'])
  })

  it('rejects a signal word that is not one of the two', () => {
    expect(GhsExtraction.safeParse({ signalWords: reading(['Caution']) }).success).toBe(false)
    expect(GhsExtraction.safeParse({ signalWords: reading(['Danger', 'Warning']) }).success).toBe(
      true,
    )
  })

  it('drops a key nobody asked for rather than refusing the whole reading', () => {
    // Zod's default, and load-bearing on the read path for the same reason
    // `labelDocumentRoutes.ts` relies on it: what was validated is what is
    // served. One surplus key must not cost the six fields that parsed.
    const parsed = GhsExtraction.safeParse({
      productIdentifier: reading('Acetone'),
      complianceVerdict: 'non-compliant',
    })
    expect(parsed.success).toBe(true)
    expect(parsed.success && 'complianceVerdict' in parsed.data).toBe(false)
  })

  describe('the JSON schema the API is sent', () => {
    const format = zodOutputFormat(GhsExtraction)
    const schema = format.schema as {
      required?: string[]
      properties: Record<string, { properties: { value: Record<string, unknown> } }>
    }

    it('marks nothing as required, so an unreadable field can simply be absent', () => {
      expect(schema.required ?? []).toEqual([])
    })

    it('carries the signal words where the model can read them, since they are not enforced', () => {
      // `zodOutputFormat` keeps type, description, title, format, items,
      // required and a forced `additionalProperties: false`; an enum is demoted
      // into the description. Established by running it, and it is why
      // `extract.ts` re-validates rather than trusting the reply. If a future
      // SDK starts emitting `enum` properly this test is the one that notices.
      expect(JSON.stringify(schema.properties.signalWords)).toContain('Danger')
    })
  })
})
