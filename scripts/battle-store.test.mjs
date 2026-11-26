import assert from 'node:assert/strict'
import test from 'node:test'
import { battleFileName } from './battle-store.mjs'

test('battleFileName aceita battle-v1 e devolve o nome da entidade', () => {
  assert.equal(
    battleFileName({ battleId: 'abc-123', roster: {}, turns: [] }),
    'abc-123.battle.json',
  )
})

test('battleFileName rejeita id inseguro e JSON sem roster/turns', () => {
  assert.throws(() => battleFileName({ battleId: '../x', roster: {}, turns: [] }))
  assert.throws(() => battleFileName({ battleId: 'abc', turns: [] }))
  assert.throws(() => battleFileName({ battleId: 'abc', roster: {} }))
})
