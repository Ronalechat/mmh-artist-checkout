import { useMemo } from 'react';
import { AttendeeForm } from '../AttendeeForm/AttendeeForm';
import { EventSummary } from '../EventSummary/EventSummary';
import { Modal } from '../Modal/Modal';
import { PaymentStep } from '../PaymentStep/PaymentStep';
import { ProgressSteps } from '../ProgressSteps/ProgressSteps';
import { TicketSelector } from '../TicketSelector/TicketSelector';
import { useCapacity } from '../../hooks/useCapacity';
import { useCheckout } from '../../hooks/useCheckout';
import { getStripe } from '../../lib/stripe';
import type { CheckoutRuntimeConfig, EventCheckoutConfig } from '../../types';
import styles from '../../App.module.css';

type CheckoutFlowProps = {
  capacity: ReturnType<typeof useCapacity>;
  config: CheckoutRuntimeConfig;
  event: EventCheckoutConfig;
  isSoldOut: boolean;
};

export function CheckoutFlow({ capacity, config, event, isSoldOut }: CheckoutFlowProps) {
  const checkout = useCheckout(event);
  const stripePromise = useMemo(() => getStripe(config.stripePublishableKey), [config.stripePublishableKey]);

  return (
    <>
      <button className={styles.bookButton} disabled={isSoldOut || capacity.isLoading} onClick={checkout.openCheckout} type="button">
        {isSoldOut ? 'Sold Out' : 'Book Now'}
      </button>

      <Modal isOpen={checkout.isOpen} onClose={checkout.closeCheckout}>
        <div className={styles.modalGrid}>
          <EventSummary amount={checkout.amount} event={event} status={capacity.status} ticketCount={checkout.ticketCount} />
          <main className={styles.flow}>
            <ProgressSteps currentStep={checkout.step} />
            {checkout.step === 'tickets' ? (
              <TicketSelector
                event={event}
                onContinue={() => checkout.setStep('details')}
                onSelect={checkout.setTicketCount}
                selected={checkout.ticketCount}
              />
            ) : null}
            {checkout.step === 'details' ? (
              <AttendeeForm
                attendee={checkout.attendee}
                onBack={() => checkout.setStep('tickets')}
                onChange={checkout.setAttendee}
                onContinue={() => checkout.setStep('payment')}
              />
            ) : null}
            {checkout.step === 'payment' ? (
              <PaymentStep
                attendee={checkout.attendee}
                config={config}
                event={event}
                onBack={() => checkout.setStep('details')}
                onSuccess={() => {
                  checkout.setStep('success');
                  void capacity.refresh();
                }}
                stripePromise={stripePromise}
                ticketCount={checkout.ticketCount}
              />
            ) : null}
            {checkout.step === 'success' ? (
              <div className={styles.success}>
                <h3>Booking received</h3>
                <p>Your booking has been received. A confirmation email will be sent once the booking is confirmed.</p>
                <button className={styles.bookButton} onClick={checkout.closeCheckout} type="button">
                  Close
                </button>
              </div>
            ) : null}
          </main>
        </div>
      </Modal>
    </>
  );
}
