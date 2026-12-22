/**
 * /privacy and /terms: PLACEHOLDERS for legal review. They describe what this site actually does (what the
 * forms collect, the one browser storage key) and mark everything a solicitor must confirm. Not legal advice;
 * replace with reviewed text before launch.
 */
import { PageMeta } from '../components/seo/PageMeta'
import { contact, site } from '../content/site'

type Section = { h: string; p: string[] }

const privacy: Section[] = [
  { h: 'Who we are', p: [`${site.name}, ${contact.address.join(', ')}. Contact: ${contact.email}.`, '[To be confirmed by legal review: registered company name, company number and data controller details.]'] },
  { h: 'What we collect', p: ['When you send a project enquiry: your name, email, phone number, company (optional), the services you selected, your brief, budget range, timeline and any additional requirements.', 'When you request a consultation: the consultation type, meeting option, preferred date and time, your contact details, the services you want to discuss and any notes.'] },
  { h: 'How we use it', p: ['Only to reply to your enquiry, prepare a quotation and arrange your consultation.', '[To be confirmed by legal review: lawful basis, retention period and any processors used to receive form submissions.]'] },
  { h: 'Stored in your browser', p: ['The services you add to your project are kept in your own browser (local storage, key “wde.project.services”) so your selection survives page changes. It is not sent anywhere until you send an enquiry. You can clear it by removing the services or clearing your browser data.', 'This site sets no advertising or analytics cookies. [To be updated if analytics are added.]'] },
  { h: 'Your rights', p: [`You can ask to see, correct or delete the personal data we hold about you by emailing ${contact.email}.`, '[To be confirmed by legal review: full UK GDPR rights wording and the right to complain to the ICO.]'] },
]

const terms: Section[] = [
  { h: 'About these terms', p: [`These terms cover the use of the ${site.shortName} website. [To be confirmed by legal review.]`] },
  { h: 'Enquiries and bookings', p: ['Sending an enquiry or consultation request does not create a contract. A consultation is confirmed only when the studio replies by email, and work begins only after you accept a written quotation.'] },
  { h: 'Prices', p: ['No prices are published on this site. Every project is quoted individually; quotations state the scope, deliverables, timeline, price and whether VAT applies. [Payment terms to be confirmed by legal review.]'] },
  { h: 'Artwork on this site', p: ['The artwork shown on this site belongs to We Do Effects or is used with permission. Work labelled as a demonstration concept was created by the studio to show a service and is not client work.'] },
  { h: 'Contact', p: [`${contact.email} · ${contact.phone}`] },
]

export function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const title = kind === 'privacy' ? 'Privacy notice' : 'Terms of use'
  const sections = kind === 'privacy' ? privacy : terms
  return (
    <>
      <PageMeta title={title} description={`${title} for the ${site.name} website. Draft for legal review.`} path={`/${kind}`} noindex />
      <header className="page-hero">
        <div className="container page-hero__copy">
          <h1 className="type-main-headline">{title}</h1>
        </div>
      </header>
      <div className="container">
        <section className="page-section">
          <div className="notice notice--draft" role="note">
            <p>
              <strong>Draft for legal review.</strong> This page is a placeholder describing how the site works. It has not been reviewed by a solicitor and must be replaced with approved text before launch.
            </p>
          </div>
          <div className="prose">
            {sections.map((s) => (
              <section key={s.h} className="prose">
                <h2 className="type-subsection-title">{s.h}</h2>
                {s.p.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </section>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}

export const PrivacyPage = () => <LegalPage kind="privacy" />
export const TermsPage = () => <LegalPage kind="terms" />
