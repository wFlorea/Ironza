/** PostgREST answers with at most this many rows. */
const PAGE_SIZE = 1000

type Answer<Row> = { data: Row[]; error: null } | { data: null; error: { message: string; code?: string } }

/**
 * Every row of a query, a page at a time. `page` asks for the rows `from` up to and including `to`, in an order that
 * never ties, or some would be missed.
 */
export async function allRows<Row>(page: (from: number, to: number) => PromiseLike<Answer<Row>>): Promise<Answer<Row>> {
  const rows: Row[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1)
    if (error) return { data: null, error }
    rows.push(...data)
    if (data.length < PAGE_SIZE) return { data: rows, error: null }
  }
}
