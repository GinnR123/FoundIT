import { useState } from 'react'
import { AlertTriangle, CheckCircle, Lock, MapPin, Shield } from 'lucide-react'
import Modal from './Modal'

const tabs = [
  { id: 'terms', label: 'Terms', icon: Shield },
  { id: 'privacy', label: 'Privacy', icon: Lock },
  { id: 'safety', label: 'Safety Rules', icon: AlertTriangle },
]

export default function PoliciesModal({ onClose }) {
  const [activeTab, setActiveTab] = useState('terms')

  return (
    <Modal title="Terms & Privacy" onClose={onClose} wide hideTitle>
      <div role="tablist" aria-label="FoundIt policies" className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-5">
        {tabs.map(({ id, label, icon: Icon }) => {
          const selected = activeTab === id
          return (
            <button
              key={id}
              id={`foundit-policy-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              aria-controls={`foundit-policy-panel-${id}`}
              onClick={() => setActiveTab(id)}
              onKeyDown={(event) => {
                const index = tabs.findIndex((tab) => tab.id === id)
                let nextIndex = index
                if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length
                else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length
                else if (event.key === 'Home') nextIndex = 0
                else if (event.key === 'End') nextIndex = tabs.length - 1
                else return
                event.preventDefault()
                const nextId = tabs[nextIndex].id
                setActiveTab(nextId)
                document.getElementById(`foundit-policy-tab-${nextId}`)?.focus()
              }}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${selected ? 'border-accent text-ink' : 'border-transparent text-ink-soft hover:text-ink'}`}
            >
              <Icon size={15} aria-hidden="true" />
              {label}
            </button>
          )
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-ink-soft">
        <p className="mb-5 text-xs text-ink-soft">Pilot information · Updated December 13, 2026</p>

        {tabs.map(({ id }) => <div
          key={id}
          id={`foundit-policy-panel-${id}`}
          role="tabpanel"
          aria-labelledby={`foundit-policy-tab-${id}`}
          tabIndex={0}
          hidden={activeTab !== id}
          className="space-y-6 outline-none"
        >
          {id === 'terms' && <TermsContent />}
          {id === 'privacy' && <PrivacyContent />}
          {id === 'safety' && <SafetyContent />}
        </div>)}
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-4">
        <p className="text-xs text-ink-soft">Questions or account-removal requests? Contact the FoundIt project administrator through the official support channel for this service.</p>
        <button type="button" onClick={onClose} className="inline-flex min-h-10 shrink-0 items-center rounded-full bg-accent px-5 text-sm font-medium text-black hover:bg-[#d6c9b2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">Close</button>
      </div>
    </Modal>
  )
}

function TermsContent() {
  return <>
    <Section title="Using FoundIt">
      <p>FoundIt helps community members share and find lost-and-found reports. By using it, you agree to post honest information you have the right to share, treat others respectfully, and avoid spam, harassment, unlawful use, or unrelated promotions.</p>
    </Section>

    <Section title="Reports and ownership">
      <ul className="list-disc space-y-2 pl-5 marker:text-accent">
        <li>Reports and suggested matches can be incomplete or inaccurate. FoundIt does not guarantee that an item will be recovered.</li>
        <li>Sign-in verifies an account, but FoundIt does not independently verify a person’s real-world identity, a report’s accuracy, or ownership of an item.</li>
        <li>Before handing over an item, ask the claimant to describe identifying details that were not included in the report. Never ask for passwords, one-time codes, or device unlock codes.</li>
        <li>FoundIt does not arrange or mediate exchanges between users. Report owners can edit, resolve, or remove their own reports; administrators can manage reports across the service.</li>
      </ul>
    </Section>
  </>
}

function PrivacyContent() {
  return <>
    <Section title="Information in the service">
      <p>FoundIt stores account name and email, report details, the location text and map pin you submit, and any optional contact details or photos you add. Do not post passwords, one-time codes, financial details, personal ID numbers, home addresses, or private documents.</p>
    </Section>

    <Callout icon={MapPin} title="Report locations can be visible">
      A report’s location text and map pin may be shown to other visitors. Choose a safe public area and do not pin your home or another private location. Insights show broad area categories, not report pins or contact details; groups with fewer than three reports are combined for privacy.
    </Callout>

    <Section title="Contact visibility and data controls">
      <ul className="list-disc space-y-2 pl-5 marker:text-accent">
        <li>Contact details are private by default. The report owner and administrators can see them; other visitors can see them only when the owner chooses to make them public.</li>
        <li>You can edit or delete your own reports. Deleting hides a report from the public feed and Insights, but the database keeps a soft-deleted record. The current app does not automatically remove its image from Cloudinary.</li>
        <li>This pilot has no self-service account deletion. Contact the project administrator through the service’s official support channel to request account removal.</li>
      </ul>
    </Section>

    <Section title="External services">
      <ul className="space-y-3">
        <Disclosure title="Google sign-in" text="If you choose Google sign-in, Google is used to authenticate your account." />
        <Disclosure title="Cloudinary photos" text="Report photos you upload are stored by Cloudinary; the database stores their image links and identifiers." />
        <Disclosure title="OpenStreetMap and Nominatim" text="The map uses OpenStreetMap data. When you use Find on map, the location text you entered is sent to OpenStreetMap’s Nominatim service to look up coordinates." />
        <Disclosure title="Google Gemini (when enabled)" text="AI Finder may send your search text and relevant report details for matching. Photo scanning may send the selected image for analysis. AI results can be incomplete; review reports and photos yourself." />
      </ul>
    </Section>

    <p className="text-xs">Uploaded photos may be scanned for visible sensitive information, but automated scanning can miss details. Review each photo before posting.</p>
  </>
}

function SafetyContent() {
  return <>
    <Callout icon={AlertTriangle} title="Never pay to get an item back">
      Do not pay, wire, or transfer money for shipping, gas, or a reward before you have met safely and inspected the item. Be cautious if someone pressures you, asks for money or codes, or refuses a public handoff.
    </Callout>

    <Section title="Safer handoffs">
      <ol className="list-decimal space-y-3 pl-5 marker:font-semibold marker:text-accent">
        <li><strong className="text-ink">Choose a public place.</strong> Meet during daylight in a busy, well-lit location. Use a security desk, staffed public building, or other supervised place when available.</li>
        <li><strong className="text-ink">Bring someone you trust.</strong> Avoid meeting a stranger alone; tell someone where you are going.</li>
        <li><strong className="text-ink">Verify without revealing secrets.</strong> Ask the claimant to describe a detail not shown in the post. Do not disclose or request passwords, one-time codes, full ID numbers, or device unlock codes.</li>
        <li><strong className="text-ink">Stop if something feels wrong.</strong> Leave, stop communicating, and report suspicious behavior to the project administrator or appropriate local safety personnel.</li>
      </ol>
    </Section>

    <Callout icon={CheckCircle} title="Protect your personal details">
      Keep home addresses, private phone numbers, account credentials, and identifying details out of public report text and photos. Share contact information publicly only if you are comfortable with anyone viewing it.
    </Callout>
  </>
}

function Section({ title, children }) {
  return <section className="space-y-2">
    <h3 className="text-base font-semibold tracking-tight text-ink">{title}</h3>
    {children}
  </section>
}

function Callout({ icon: Icon, title, children }) {
  return <aside className="flex gap-3 rounded-xl border border-accent/25 bg-paper/60 p-4">
    <Icon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
    <div className="space-y-1">
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="text-sm leading-relaxed text-ink-soft">{children}</p>
    </div>
  </aside>
}

function Disclosure({ title, text }) {
  return <li className="flex gap-2">
    <CheckCircle size={15} aria-hidden="true" className="mt-1 shrink-0 text-found" />
    <span><strong className="text-ink">{title}:</strong> {text}</span>
  </li>
}
