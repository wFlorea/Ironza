import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MUSCLE_GROUPS } from './exercises-data'
import { REST_DAY, SPLIT_OPTIONS } from './splits'

const picture = (name: string) => `public/muscles/${name}.webp`

describe('the muscle pictures', () => {
  it('has one for every workout type, and none for a rest day', () => {
    for (const { id, picture: name } of SPLIT_OPTIONS) {
      if (id === REST_DAY) expect(name).toBeNull()
      else expect(existsSync(picture(name!)), id).toBe(true)
    }
  })

  it('has one for every muscle group', () => {
    expect(MUSCLE_GROUPS.filter((group) => !existsSync(picture(group)))).toEqual([])
  })
})
