import { employees } from './employees.js'
import { officeDefaultLayoutKey, officeLayoutKey } from './officeDesign.js'
import { applyCompactSeating, compactSeatingKey, restoreStaff, storageKey } from './roster.js'
import { loadOfficeLayout } from '../sim/editorLayout.js'

export function readBrowserOffice() {
  const office = loadOfficeLayout()
  let staff = employees
  let defaultDesign = office.design
  try {
    const stored = localStorage.getItem(storageKey)
    if (localStorage.getItem(officeDefaultLayoutKey)) {
      defaultDesign = loadOfficeLayout(localStorage, officeDefaultLayoutKey).design
    } else if (localStorage.getItem(officeLayoutKey)) {
      localStorage.setItem(officeDefaultLayoutKey, JSON.stringify(defaultDesign))
    }
    staff = restoreStaff(JSON.parse(stored))
    if (stored && !localStorage.getItem(compactSeatingKey)) {
      staff = applyCompactSeating(staff)
      localStorage.setItem(storageKey, JSON.stringify(staff))
      localStorage.setItem(compactSeatingKey, '1')
    }
  } catch { /* Use whatever could be loaded from this browser. */ }
  return { office, staff, defaultDesign }
}
