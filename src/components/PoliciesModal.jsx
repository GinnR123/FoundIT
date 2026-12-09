import Modal from './Modal'

export default function PoliciesModal({ onClose }) {
  return (
    <Modal title="Terms & Privacy" onClose={onClose} wide>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-sm leading-relaxed text-ink-soft">
        <nav className="mb-4 flex gap-2" aria-label="Policy sections">
          <a className="inline-flex min-h-11 items-center rounded-md border border-line px-3 text-ink hover:bg-paper" href="#foundit-terms">Terms &amp; Conditions</a>
          <a className="inline-flex min-h-11 items-center rounded-md border border-line px-3 text-ink hover:bg-paper" href="#foundit-privacy">Privacy Policy</a>
        </nav>
        <section id="foundit-terms" className="scroll-mt-2">
          <h3 className="text-base font-semibold text-ink">Terms &amp; Conditions</h3>
          <p className="mt-2">FoundIt helps community members publish and review lost and found reports. Only post information you have the right to share, describe items honestly, and contact other members respectfully. Do not use the service for unlawful, harmful, or unrelated purposes.</p>
          <p className="mt-2">Reports and suggested matches may be incomplete or inaccurate. Verify ownership before returning an item. FoundIt does not guarantee recovery, identity, or the accuracy of user submitted information. Report owners may mark their own reports resolved; administrators may also do so.</p>
        </section>
        <section id="foundit-privacy" className="mt-6 border-t border-line pt-4">
          <h3 className="text-base font-semibold text-ink">Privacy Policy</h3>
          <p className="mt-2">FoundIt stores account details and report information so the community can follow up. Report owners can choose to show their contact details publicly; if they leave that option off, contact details are limited to the owner and administrators. Do not include passwords, financial details, home addresses, identity numbers, or other sensitive information in a report or photo.</p>
          <p className="mt-2">Photos are stored by the configured image hosting service. Automated photo scanning may identify visible personal information, but it can miss sensitive details. Review each photo before posting. Aggregated Insights show report counts and trends, not contact details.</p>
          <p className="mt-2">You can choose not to submit a report or photo. For questions about an account or submitted information, contact the FoundIt project administrator.</p>
        </section>
      </div>
      <div className="flex shrink-0 justify-end border-t border-line px-5 py-3">
        <button type="button" onClick={onClose} className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm font-medium text-black hover:bg-[#d6c9b2]">Close</button>
      </div>
    </Modal>
  )
}
