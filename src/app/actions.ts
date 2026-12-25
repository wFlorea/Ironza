'use server'

import { refresh } from 'next/cache'

/** Loads the page that's open again, keeping what's being typed on it. */
export async function refreshPage(): Promise<void> {
  refresh()
}
