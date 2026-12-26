jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn() },
  dialog: { showOpenDialogSync: () => ['warps.json'] }
}), { virtual: true })
jest.mock('fs-extra', () => ({ readJsonSync: jest.fn() }), { virtual: true })
jest.mock('./getData', () => ({
  getData: () => ({ dataMap: new Map() }),
  saveData: jest.fn(),
  changeCurrent: jest.fn()
}))
jest.mock('./config', () => ({ lang: 'zh-cn' }))
jest.mock('./i18n', () => ({ uigf: { fileType: 'UIGF' } }))
jest.mock('./utils', () => ({ sendMsg: jest.fn() }))
jest.mock('../idJson.json', () => ({
  'zh-cn': { '1001': { name: '本地名称', item_type: '角色', rank_type: '4' } }
}))

const { ipcMain } = require('electron')
const fs = require('fs-extra')
require('./UIGFJson')

test('an item missing from the local dictionary keeps its imported name and type', async () => {
  const importJson = ipcMain.handle.mock.calls.find(([name]) => name === 'IMPORT_UIGF_JSON')[1]
  const uid = '100000001'
  const common = { gacha_type: '11', gacha_id: '1001', time: '2025-01-02 12:00:00' }
  const list = [
    { ...common, id: '1', item_id: '1001', name: 'Original', item_type: 'Character', rank_type: '4' },
    { ...common, id: '2', item_id: '9999', name: 'New item', item_type: 'Light Cone', rank_type: '5' }
  ]
  fs.readJsonSync.mockReturnValue({ info: { version: 'v4.1' }, hkrpg: [{ uid, lang: 'zh-cn', timezone: 8, list }] })

  const { dataMap } = await importJson()
  expect(dataMap.get(uid).result.get('11')).toMatchObject([
    { name: '本地名称', item_type: '角色' },
    list[1]
  ])
})
