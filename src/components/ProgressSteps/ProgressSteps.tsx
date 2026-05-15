import type { CheckoutStep } from '../../types';
import styles from './ProgressSteps.module.css';

const steps: Array<{ id: CheckoutStep; label: string }> = [
  { id: 'tickets', label: 'Tickets' },
  { id: 'details', label: 'Details' },
  { id: 'payment', label: 'Payment' },
];

const stepOrder: CheckoutStep[] = ['tickets', 'details', 'payment', 'success'];

export function ProgressSteps({ currentStep }: { currentStep: CheckoutStep }) {
  const activeIndex = stepOrder.indexOf(currentStep);

  return (
    <ol className={styles.steps}>
      {steps.map((step, index) => (
        <li className={index <= activeIndex ? styles.activeStep : styles.step} key={step.id}>
          <span>{index + 1}</span>
          {step.label}
        </li>
      ))}
    </ol>
  );
}
