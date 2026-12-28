import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'
import { isCharacter, isWeapon } from './utils.js'

const idJson = createRequire(import.meta.url)('../idJson.json')

test('counts Japanese characters imported from the item dictionary and fetched in game', () => {
  assert.ok(isCharacter(idJson['ja-jp']['1001'].item_type))
  assert.ok(isCharacter('キャラクター'))
})

test('counts Korean light cones imported from the item dictionary and fetched in game', () => {
  assert.ok(isWeapon(idJson['ko-kr']['20000'].item_type))
  assert.ok(isWeapon('광추'))
})
