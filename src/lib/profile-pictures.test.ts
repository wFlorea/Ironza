import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PROFILE_PICTURES, PROFILE_PICTURE_KEY, getProfilePicture, isProfilePicture } from './profile-pictures'

const ids = PROFILE_PICTURES.map(({ id }) => id)
const account = (start: string, picture?: unknown) => ({
  id: `${start}-1111-4111-8111-111111111111`,
  user_metadata: { name: 'Sam', [PROFILE_PICTURE_KEY]: picture },
})

describe('the profile pictures', () => {
  it('has a file for every picture, and no others', () => {
    expect(readdirSync('public/profile-pictures').sort()).toEqual(ids.map((id) => `${id}.webp`).sort())
  })

  it('has no picture twice', () => {
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('isProfilePicture', () => {
  it('only takes the ready-made ones', () => {
    expect(isProfilePicture('wolf')).toBe(true)
    for (const other of ['', 'Wolf', '../icon', 'https://example.com/me.webp', null, 3]) expect(isProfilePicture(other)).toBe(false)
  })
})

describe('getProfilePicture', () => {
  it('is the one the user picked', () => {
    expect(getProfilePicture(account('00000000', 'koala')).name).toBe('Koala')
  })

  it('goes by the account until then, and when the pick isn’t one of ours', () => {
    const starter = getProfilePicture({ id: account('0000000b').id })
    expect(starter).toBe(PROFILE_PICTURES[11])
    for (const other of [undefined, null, 'unicorn', 'https://example.com/me.webp', { id: 'wolf' }]) {
      expect(getProfilePicture(account('0000000b', other))).toBe(starter)
    }
  })

  it('gives different accounts different ones', () => {
    const starters = Array.from({ length: 32 }, (_, i) => getProfilePicture(account(i.toString(16).padStart(8, '0'))).id)
    expect(new Set(starters).size).toBe(16)
  })

  it('has one for any account id', () => {
    expect(getProfilePicture({ id: 'not-a-uuid' })).toBe(PROFILE_PICTURES[0])
  })
})
