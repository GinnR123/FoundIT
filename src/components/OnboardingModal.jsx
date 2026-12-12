import { useState } from 'react'
import Modal from './Modal'

const STEPS = [
  { title: 'Welcome to FoundIt', description: 'FoundIt is your community Lost & Found. Help others by reporting lost or found items.' },
  { title: 'Report Items', description: 'Use the "Report Item" button to post lost or found items. Include location and description to help others.' },
  { title: 'Browse & Search', description: 'Check the Feed, Map, and Finder tab to discover reports and find matches.' },
  { title: 'Stay Safe', description: 'Meet in safe, public places for handoffs. Check community trends in Insights for updates.' },
]

export default function OnboardingModal({ onClose, onComplete }) {
  const [step, setStep] = useState(0)

  function next() {
    if (step < STEPS.length - 1) setStep(step + 1)
    else {
      onComplete()
      onClose()
    }
  }

  function prev() {
    if (step > 0) setStep(step - 1)
  }

  return (
    <Modal title="Welcome" onClose={onClose}>
      <div className="flex flex-1 flex-col p-6 pt-2">
        <h3 className="text-xl font-semibold text-ink">{STEPS[step].title}</h3>
        <p className="mt-2 text-sm text-ink-soft">{STEPS[step].description}</p>
        <div className="mt-6 flex flex-1 items-end justify-between">
          <div className="flex gap-1">
            {STEPS.map((_, i) => (
              <div key={i} className={`h-1.5 w-6 rounded-full ${i === step ? 'bg-accent' : 'bg-line'}`} />
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={prev} disabled={step === 0} className="rounded-md px-3 py-1.5 text-sm font-medium text-ink-soft disabled:opacity-50">Back</button>
            <button type="button" onClick={next} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-black">
              {step === STEPS.length - 1 ? 'Get Started' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
