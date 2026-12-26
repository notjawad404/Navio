import { dateOfDay } from '../lib/dates'
import { formatSpan, normalizeDay } from '../lib/itinerary'

function PrintStop({ place, isLast }) {
  const travel = place.travelToNext

  return (
    <li className="grid break-inside-avoid grid-cols-[92px_minmax(0,1fr)] gap-x-4 py-2">
      <span className="text-[12px] font-semibold text-gray-600 tabular-nums">{formatSpan(place.startTime, place.endTime)}</span>
      <div className="text-[12px] leading-normal text-gray-700">
        <p className="text-[13.5px] font-semibold text-gray-900">{place.place}</p>
        {place.activity && <p>{place.activity}</p>}
        {place.description && <p className="text-gray-500">{place.description}</p>}
        {travel?.minutes > 0 && !isLast && <p className="mt-1 text-gray-500">Next stop: {travel.mode}, {travel.minutes} min</p>}
      </div>
    </li>
  )
}

export default function PrintItinerary({ plan, startDate }) {
  return (
    <div className="hidden print:block">
      {(plan.days || []).map(day => {
        const places = normalizeDay(day).slots.flatMap(slot => slot.places)
        return (
          <section key={day.day} className="mt-6">
            <div className="break-inside-avoid break-after-avoid border-b border-gray-300 pb-2">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-500">
                {[`Day ${day.day}`, dateOfDay(startDate, day.day), day.area].filter(Boolean).join(' · ')}
              </p>
              <h2 className="font-display text-xl font-semibold text-gray-900">{day.theme}</h2>
            </div>
            <ol className="divide-y divide-gray-100">
              {places.map((place, i) => <PrintStop key={i} place={place} isLast={i === places.length - 1} />)}
            </ol>
            {day.tips && <p className="mt-2 break-inside-avoid text-[12px] text-gray-700"><strong>Tip:</strong> {day.tips}</p>}
          </section>
        )
      })}

      {(plan.estimatedCost || plan.generalTips?.length > 0) && (
        <section className="mt-6 break-inside-avoid text-[12px] text-gray-700">
          <h2 className="font-display text-xl font-semibold text-gray-900">Good to know</h2>
          {plan.estimatedCost && <p className="mt-2"><strong>Estimated cost:</strong> {plan.estimatedCost}</p>}
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {(plan.generalTips || []).map((tip, i) => <li key={i}>{tip}</li>)}
          </ul>
        </section>
      )}
    </div>
  )
}
