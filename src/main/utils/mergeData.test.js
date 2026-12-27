const { mergeData, mergeList } = require('./mergeData')

test('first import and new banners sort and deduplicate warp IDs', () => {
  const uid = '100000001'
  const first = { id: '1682521800010412850' }
  const next = { id: '1682521800010412851' }
  const rows = [next, first, next]
  const incoming = { uid, result: new Map([['11', rows]]) }
  const local = { uid, result: new Map([['12', [next]]]) }

  expect(mergeData(undefined, incoming).get('11')).toEqual([first, next])
  const merged = mergeData(local, incoming)
  expect(merged.get('11')).toEqual([first, next])
  expect(merged.get('12')).toEqual([next])
  expect(rows).toEqual([next, first, next])
})

test('keep legacy rows without usable IDs on first import', () => {
  const result = new Map([['11', [{}, {}]]])
  expect(mergeData(undefined, { uid: '1', result })).toEqual(result)
})

test('partial imports keep local warp types and merge matching records by ID', () => {
  const local = {
    uid: '100000001',
    result: new Map([
      ['11', [{ id: '1' }, { id: '3' }]],
      ['12', [{ id: '2' }]]
    ])
  }
  const incoming = {
    uid: local.uid,
    result: new Map([
      ['11', [{ id: '3' }, { id: '4' }]],
      ['21', [{ id: '5' }]]
    ])
  }

  expect(mergeData(local, incoming)).toEqual(new Map([
    ['11', [{ id: '1' }, { id: '3' }, { id: '4' }]],
    ['12', [{ id: '2' }]],
    ['21', [{ id: '5' }]]
  ]))
  expect(local.result.has('21')).toBe(false)
  expect(mergeData(local, incoming).get('12')).not.toBe(local.result.get('12'))
})

test('an empty import preserves history only for the same UID', () => {
  const local = { uid: '100000001', result: new Map([['12', [{ id: '1' }]]]) }
  const incoming = { uid: local.uid, result: new Map() }

  expect(mergeData(local, incoming)).toEqual(local.result)
  expect(mergeData(local, { ...incoming, uid: '100000002' })).toEqual(incoming.result)
})

test('mergeList successed', () => {
  const listA = [{
    "id": "1682521800010412850",
  },
  {
    "id": "1682521800010412950",
  }]

  const listB = [{
    "id": "1682521800010412900",
  }]

  expect(mergeList(listA, listB)).toEqual([
    {
      "id": "1682521800010412850",
    },
    {
      "id": "1682521800010412900",
    },
    {
      "id": "1682521800010412950",
    }
  ])
})

test('mergeList with repeated data successed', () => {
  const listA = [{
    "id": "1682521800010412850",
  },
  {
    "id": "1682521800010412950",
  }]

  const listB = [{
    "id": "1682521800010412950",
  }]

  expect(mergeList(listA, listB)).toEqual([
    {
      "id": "1682521800010412850",
    },
    {
      "id": "1682521800010412950",
    }
  ])
})

test('mergeList empty successed', () => {
  const listA = []
  const listB = [{
    "id": "1682521800010412900",
  }]
  expect(mergeList(listA, listB)).toEqual([
    {
      "id": "1682521800010412900",
    }
  ])
})

test('mergeList empty 2 successed', () => {
  const listA = [{
    "id": "1682521800010412900",
  }]
  const listB = []
  expect(mergeList(listA, listB)).toEqual([
    {
      "id": "1682521800010412900",
    }
  ])
})

test('mergeList does not share an input array when one side is empty', () => {
  const local = [{ id: '2' }]
  const incoming = []

  const merged = mergeList(local, incoming)

  expect(merged).toEqual(local)
  expect(merged).not.toBe(local)
})
