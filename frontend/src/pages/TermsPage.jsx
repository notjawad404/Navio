import { Link } from 'react-router-dom'
import LegalPage, { List, Section } from '../components/LegalPage'

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="26 December 2026">
      <p>
        These terms cover your use of Navio. By creating an account or using the service, you agree to them.
        The <Link to="/privacy" className="text-indigo-600 hover:underline">privacy policy</Link> explains how your data is handled.
      </p>

      <Section title="Your account">
        <List>
          <li>You must be 18 or older.</li>
          <li>Use an email address that belongs to you, and keep your password to yourself. You are responsible for what happens in your account.</li>
          <li>You can delete your account at any time from your profile.</li>
        </List>
      </Section>

      <Section title="Check AI plans before you travel">
        <p>
          Itineraries are written by AI and can be wrong. Places may be closed, moved or invented, and times, prices, routes and map pins may be off.
          Check opening hours, bookings and transport yourself before relying on a plan.
        </p>
        <p>
          Navio doesn't give safety, medical, visa or legal advice. Follow official travel advice for your destination.
          Navio isn't a travel agent and doesn't make bookings for you.
        </p>
      </Section>

      <Section title="Fair use">
        <p>Please don't:</p>
        <List>
          <li>break the law, or harm or harass other people</li>
          <li>try to get into other people's accounts or trips</li>
          <li>get around limits, overload the service or collect its content with automated tools</li>
          <li>use trip notes to make the AI produce harmful content or anything unrelated to travel</li>
        </List>
        <p>The number of AI plans you can make each day is limited, and the limit may change.</p>
      </Section>

      <Section title="Your content">
        <p>
          What you add to Navio stays yours. You allow us to store and process it, and to send it to the services listed in the privacy policy, so that Navio can work.
          If you share a trip, anyone with the link can view it and save a copy. Only add content and photos you have the right to use.
        </p>
      </Section>

      <Section title="Other services">
        <p>Maps, place search, destination guides and photos come from other services, which have their own terms. We don't control them or their content.</p>
      </Section>

      <Section title="The service">
        <p>
          Navio is provided as it is. Features may change, and the service may be interrupted or end. Keep your own copy of anything important.
          We may suspend or close accounts that break these terms.
        </p>
        <p>
          As far as the law allows, we aren't responsible for losses that come from relying on an itinerary or from the service being unavailable.
          Nothing here limits rights or responsibilities that the law doesn't allow to be limited, including your rights as a consumer.
        </p>
      </Section>

      <Section title="Changes">
        <p>If these terms change, the new version and its date will appear here. By continuing to use Navio after that, you accept the new version.</p>
      </Section>
    </LegalPage>
  )
}
