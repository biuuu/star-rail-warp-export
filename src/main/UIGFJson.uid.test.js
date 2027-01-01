jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn() },
  dialog: { showOpenDialogSync: () => ['warps.json'] }
}), { virtual: true })
jest.mock('fs-extra', () => ({
  ensureDir: jest.fn(),
  readJsonSync: jest.fn(),
  readdir: (_, callback) => callback(null, ['gacha-list-100000001.json'])
}), { virtual: true })
jest.mock('./config', () => ({ current: '100000001', lang: 'zh-cn', save: jest.fn() }))
jest.mock('./i18n', () => ({ uigf: { fileType: 'UIGF' } }))
jest.mock('./utils', () => ({
  readJSON: jest.fn(), saveJSON: jest.fn(), sendMsg: jest.fn(), userDataPath: 'data'
}))
jest.mock('./module/system-proxy', () => ({}))
jest.mock('./module/node-mitmproxy', () => ({}))

test.each([['100000001', 100000001], [100000001, '100000001']])(
  'merges local UID %j and imported UID %j into the same account',
  async (localUid, importedUid) => {
    jest.resetModules()
    const { ipcMain } = require('electron')
    const fs = require('fs-extra')
    const { readJSON, saveJSON } = require('./utils')
    require('./config').current = localUid
    require('./UIGFJson')
    const handler = event => ipcMain.handle.mock.calls.find(([name]) => name === event)[1]
    const record = { id: '1', item_id: '1001', gacha_type: '11', gacha_id: '1001', rank_type: '4', time: '2025-01-02 12:00:00' }
    readJSON.mockResolvedValue({ uid: localUid, lang: 'zh-cn', result: [['11', [record]]] })
    fs.readJsonSync.mockReturnValue({
      info: { version: 'v4.1' },
      hkrpg: [{ uid: importedUid, lang: 'zh-cn', timezone: 8, list: [{ ...record, id: '2' }] }]
    })

    await handler('READ_DATA')()
    const { current, dataMap } = await handler('IMPORT_UIGF_JSON')()
    expect(current).toBe('100000001')
    expect([...dataMap.keys()]).toEqual([current])
    expect(dataMap.get(current).result.get('11').map(item => item.id)).toEqual(['1', '2'])
    expect(saveJSON).toHaveBeenCalledWith('gacha-list-100000001.json', expect.objectContaining({ uid: current }))
  }
)

test.each(['UIGF', 'SRGF'])('waits for %s account and config writes before finishing the import', async format => {
  jest.resetModules()
  const { ipcMain } = require('electron')
  const fs = require('fs-extra')
  const config = require('./config')
  const { saveJSON } = require('./utils')
  require('./UIGFJson')
  const importJson = ipcMain.handle.mock.calls.find(([name]) => name === 'IMPORT_UIGF_JSON')[1]
  const uids = format === 'UIGF' ? ['100000001', '100000002'] : ['100000002']
  const list = [{ id: '1', item_id: '1001', gacha_type: '11', gacha_id: '1001', time: '2025-01-02 12:00:00' }]
  fs.readJsonSync.mockReturnValue(format === 'UIGF'
    ? { info: { version: 'v4.1' }, hkrpg: uids.map(uid => ({ uid, lang: 'zh-cn', timezone: 8, list })) }
    : { info: { srgf_version: 'v1.0', uid: uids[0], lang: 'zh-cn', region_time_zone: 8 }, list })

  const files = []
  let pending = 0
  let maxPending = 0
  const write = async file => {
    maxPending = Math.max(maxPending, ++pending)
    await new Promise(resolve => setImmediate(resolve))
    files.push(file)
    pending--
  }
  config.save.mockImplementation(() => write('config.json'))
  saveJSON.mockImplementation(write)

  const { current } = await importJson()
  expect(pending).toBe(0)
  expect(maxPending).toBe(1)
  expect(files.filter(file => file !== 'config.json')).toEqual(uids.map(uid => `gacha-list-${uid}.json`))
  expect(current).toBe('100000002')
})
