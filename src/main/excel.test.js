const ExcelJS = require('./module/exceljs.min.js')
const { ipcMain } = require('electron')
const fs = require('fs-extra')
const { getData } = require('./getData')
const gachaTypes = require('../gachaType.json')

jest.mock('electron', () => ({
  app: { getPath: () => '.' },
  ipcMain: { handle: jest.fn() },
  dialog: { showSaveDialogSync: () => 'warps.xlsx' }
}), { virtual: true })
jest.mock('fs-extra', () => ({ ensureFile: jest.fn(), writeFile: jest.fn() }), { virtual: true })
jest.mock('./getData', () => ({
  getData: jest.fn(),
  getGachaType: lang => new Map(require('../gachaType.json')).get(lang)
}))
jest.mock('./i18n', () => ({ excel: { header: { name: 'Name' } } }))
require('./excel')

test.each(gachaTypes)('exports each %s warp type to a separate Excel sheet', async (lang, types) => {
  fs.writeFile.mockClear()
  const result = new Map(types.map(({ key }) => [key, [{ name: key, rank_type: '3' }]]))
  getData.mockReturnValue({ current: 'test', dataMap: new Map([['test', { lang, result }]]) })
  const [, save] = ipcMain.handle.mock.calls.find(([event]) => event === 'SAVE_EXCEL')
  await save()

  expect(fs.writeFile).toHaveBeenCalledTimes(1)
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(fs.writeFile.mock.calls[0][1])
  expect(workbook.worksheets).toHaveLength(types.length + 1)
  const raw = workbook.getWorksheet('rawData')
  expect(raw.rowCount).toBe(types.length + 1)
  types.forEach(({ key, name }, index) => {
    const sheet = workbook.worksheets[index]
    expect(sheet.getCell('B2').value).toBe(key)
    expect(raw.getCell(`G${index + 2}`).value).toBe(key)
    expect(sheet.name.length).toBeLessThanOrEqual(31)
    const label = name.replace(/[*?:\/\\]/g, ' ')
    if (label.length <= 31) {
      expect(sheet.name).toBe(label)
    } else {
      expect(sheet.name.startsWith(key)).toBe(true)
      expect(sheet.name.endsWith(label.slice(-10))).toBe(true)
    }
  })
})
