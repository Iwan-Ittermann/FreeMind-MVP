import { useState } from 'react';
import { useTutorialSteps } from '@/hooks/useTutorialSteps';

/** Onboarding-tour state for the discussion page (step 0 = closed). */
export function useDiscussionTour() {
  const [step, setStep] = useState(0);
  const { steps, totalSteps } = useTutorialSteps();
  const active = step > 0 ? steps[step - 1] ?? null : null;
  return {
    step,
    totalSteps,
    active,
    open: step > 0 && !!active,
    start: () => setStep(1),
    close: () => setStep(0),
    next: () => setStep((s) => (s >= totalSteps ? 0 : s + 1)),
  };
}
