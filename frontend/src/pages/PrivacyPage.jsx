import { Link } from 'react-router-dom'
import LegalPage, { List, Section } from '../components/LegalPage'

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="26 December 2026">
      <p>
        Navio plans trips with AI. This page explains what it stores about you, who else receives it, and how to get it back or delete it.
        Navio has no ads and no analytics or tracking tools, and it doesn't sell your data.
      </p>

      <Section title="What we store">
        <List>
          <li><strong>Your account:</strong> your name, email address, an optional profile photo and a scrambled (hashed) form of your password. We can't read the password itself.</li>
          <li><strong>Google sign-in, if you use it:</strong> your Google account ID, name, email address and a link to your Google photo. We never see your Google password.</li>
          <li><strong>Your trips:</strong> destination, dates, budget, travel style, interests, notes, itineraries and the stops you mark as visited, plus any places or reviews you add.</li>
          <li><strong>Security and limits:</strong> emailed codes, which stop working after 15 minutes, and a count of the AI plans you make each day, kept for about two days. Your IP address is used briefly to block repeated attempts.</li>
        </List>
        <p>We use this to run your account, make and show your trips, and keep the service safe. Our hosting providers may also keep standard server logs, which can include IP addresses.</p>
      </Section>

      <Section title="AI plans">
        <p>
          To write an itinerary, Navio sends your trip details to Google's Gemini API: destination, dates, budget, travel style, interests and notes.
          Regenerating a day also sends your request and the venues already in the trip. Your name and email address aren't sent unless you type them in yourself.
        </p>
        <p>
          Depending on the Gemini service in use, Google may use this content to improve its products, and people at Google may review it.
          Please don't put sensitive or confidential information in your notes. See{' '}
          <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">Google's Gemini API terms</a>.
        </p>
      </Section>

      <Section title="Other services">
        <List>
          <li><strong>Loaded by your browser:</strong> maps from OpenStreetMap, destination guides and photos from Wikipedia, Wikidata and Wikimedia Commons, other photos from Unsplash, fonts from Google Fonts, and your photo from Google if you use one. These services see your IP address and what is requested, such as the map area or destination.</li>
          <li><strong>Place search:</strong> what you search for and the rough area of your trip go from our server to Photon, an OpenStreetMap search service. It doesn't receive your name, email or IP address from us.</li>
          <li><strong>Hosting and email:</strong> the companies that host Navio and its database, and deliver its emails, handle your data for us.</li>
        </List>
        <p>These services may process data in other countries.</p>
      </Section>

      <Section title="Shared trips and photos">
        <p>
          A trip is private until you share it. Anyone with the link can then see the itinerary, but not your name, email, dates or notes.
          The AI writes the itinerary using your dates and notes, so its text can still hint at them. You can turn a link off at any time.
          Copies that other people have already saved stay in their accounts.
        </p>
        <p>An uploaded profile photo can be opened by anyone who has its exact web address.</p>
      </Section>

      <Section title="Cookies and browser storage">
        <p>
          Navio only uses what it needs to work: a cookie that keeps you signed in for up to 7 days, a cookie that protects Google sign-in for up to 10 minutes,
          and a note in your browser of the page to return to after signing in. Older visited ticks may also be in your browser until they are saved to your account.
        </p>
      </Section>

      <Section title="Your choices">
        <List>
          <li><strong>See or take your data:</strong> download it as a file from <Link to="/profile" className="text-indigo-600 hover:underline">your profile</Link>.</li>
          <li><strong>Correct it:</strong> change your name, photo and trips in the app.</li>
          <li><strong>Delete it:</strong> delete single trips, or your whole account from your profile. This removes your profile, trips, places and reviews straight away. Backups, if our database host keeps them, may take longer to clear.</li>
        </List>
        <p>We keep your data until you delete it. Depending on where you live, you may have more rights, including complaining to your data protection authority.</p>
      </Section>

      <Section title="Age">
        <p>Navio is for people aged 18 and over. We don't knowingly keep data about anyone younger.</p>
      </Section>

      <Section title="Changes">
        <p>If this policy changes, the new version and its date will appear here.</p>
      </Section>
    </LegalPage>
  )
}
