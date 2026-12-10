import Modal from './Modal'

export default function PoliciesModal({ onClose }) {
  return (
    <Modal title="Terms & Privacy" onClose={onClose} wide hideTitle>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-3 pt-2 text-sm leading-relaxed text-ink-soft">
        <section id="foundit-terms" className="scroll-mt-2">
          <h3 className="text-base font-semibold tracking-tight text-ink">Terms &amp; Conditions</h3>
          <p className="mt-2">FoundIt helps community members publish and review lost and found reports. Only post information you have the right to share, describe items honestly, and contact other members respectfully. Do not use the service for unlawful, harmful, or unrelated purposes.</p>
          <p className="mt-2">Reports and suggested matches may be incomplete or inaccurate. Verify ownership before returning an item. FoundIt does not guarantee recovery, identity, or the accuracy of user submitted information. Report owners may mark their own reports resolved; administrators may also do so.</p>
        </section>
        <section id="foundit-privacy" className="mt-8 scroll-mt-2">
          <h3 className="text-base font-semibold tracking-tight text-ink">Privacy Policy</h3>
          <p className="mt-2">FoundIt stores account details and report information so the community can follow up. Report owners can choose to show their contact details publicly; if they leave that option off, contact details are limited to the owner and administrators. Do not include passwords, financial details, home addresses, identity numbers, or other sensitive information in a report or photo.</p>
          <p className="mt-2">Photos are stored by the configured image hosting service. Automated photo scanning may identify visible personal information, but it can miss sensitive details. Review each photo before posting. Aggregated Insights show report counts and trends, not contact details.</p>
          <p className="mt-2">You can choose not to submit a report or photo. For questions about an account or submitted information, contact the FoundIt project administrator.</p>
        </section>
      </div>
      <div className="flex shrink-0 justify-end px-6 pb-5 pt-2">
        <button type="button" onClick={onClose} className="inline-flex min-h-10 items-center rounded-full bg-accent px-5 text-sm font-medium text-black hover:bg-[#d6c9b2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">Close</button>
      </div>
    </Modal>
  )
}
