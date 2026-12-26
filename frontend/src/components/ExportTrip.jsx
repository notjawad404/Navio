import { useState } from 'react'
import { tripCalendar } from '../lib/calendar'
import { saveFile } from '../lib/saveFile'

const BUTTON = 'shrink-0 cursor-pointer rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-[13.5px] font-semibold text-gray-700 transition-colors hover:border-indigo-200 hover:text-indigo-600'

export default function ExportTrip({ trip }) {
  const [needsDates, setNeedsDates] = useState(false)
  const title = trip.name || trip.destination

  // Browsers suggest the page title as the PDF's file name
  const print = () => {
    const pageTitle = document.title
    window.addEventListener('afterprint', () => { document.title = pageTitle }, { once: true })
    document.title = title
    window.print()
  }

  const addToCalendar = () => {
    setNeedsDates(!trip.startDate)
    if (!trip.startDate) return
    const filename = `${title.replace(/[\\/:*?"<>|]/g, ' ').trim() || 'trip'}.ics`
    saveFile(tripCalendar(trip), filename, 'text/calendar')
  }

  return (
    <>
      <button type="button" onClick={print} className={BUTTON}>Save as PDF</button>
      <button type="button" onClick={addToCalendar} className={BUTTON}>Add to calendar</button>
      {needsDates && !trip.startDate && (
        <p role="alert" className="self-center text-[13px] text-red-600">
          Add dates to this trip first, so its stops land on the right days.
        </p>
      )}
    </>
  )
}
