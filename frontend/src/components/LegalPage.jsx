import { useEffect } from 'react'
import { CONTACT_EMAIL, OPERATOR_NAME } from '../lib/operator'

export function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      {children}
    </section>
  )
}

export function List({ children }) {
  return <ul className="list-disc space-y-2 pl-5">{children}</ul>
}

export function Contact() {
  return (
    <Section title="Contact">
      {OPERATOR_NAME && <p>Navio is run by {OPERATOR_NAME}.</p>}
      {CONTACT_EMAIL ? (
        <p>
          For questions or requests about your data, write to{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-indigo-600 hover:underline">{CONTACT_EMAIL}</a>.
        </p>
      ) : (
        <p>A contact address hasn't been set for this site yet.</p>
      )}
    </Section>
  )
}

export default function LegalPage({ title, updated, children }) {
  useEffect(() => { window.scrollTo(0, 0) }, [])

  return (
    <article className="mx-auto max-w-3xl space-y-8 text-sm leading-relaxed text-gray-600">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-gray-900">{title}</h1>
        <p className="mt-2 text-gray-400">Last updated {updated}</p>
      </header>
      {children}
      <Contact />
    </article>
  )
}
