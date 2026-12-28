const mergeList = (a, b) => {
  if (!b || !b.length) return a ? [...a] : []
  // Legacy imports without reliable IDs must keep their original rows.
  if (!a?.length && !b.every(item => typeof item.id === 'string' && /^[1-9]\d*$/.test(item.id))) {
    return [...b]
  }
  const list = [...b, ...(a || [])]
  const result = []
  const idSet = new Set()
  list.forEach(item => {
    if (!idSet.has(item.id)) {
      result.push(item)
    }
    idSet.add(item.id)
  })
  return result.sort((m, n) => {
    const num = BigInt(m.id) - BigInt(n.id)
    if (num > 0) {
      return 1
    } else if (num < 0) {
      return -1
    }
    return 0
  })
}

const mergeData = (local, origin) => {
  const localResult = local?.uid === origin.uid ? local?.result : undefined
  const originResult = new Map()
  for (const [key, value] of localResult || []) {
    originResult.set(key, mergeList(value))
  }
  for (const [key, value] of origin.result) {
    originResult.set(key, mergeList(localResult?.get(key), value))
  }
  return originResult
}

module.exports = { mergeData, mergeList }
