import { useMemo, useState } from 'react';
import type { AttendeeDetails, CheckoutStep, EventCheckoutConfig, TicketOption } from '../types';

const initialAttendee: AttendeeDetails = {
  name: '',
  email: '',
  phone: '',
  notes: '',
};

export function useCheckout(event: EventCheckoutConfig) {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<CheckoutStep>('tickets');
  const [ticketCount, setTicketCount] = useState<TicketOption>(1);
  const [attendee, setAttendee] = useState<AttendeeDetails>(initialAttendee);

  const amount = useMemo(() => {
    return ticketCount === 1 ? event.ticketSingle : event.ticketDouble;
  }, [event.ticketDouble, event.ticketSingle, ticketCount]);

  function openCheckout() {
    setIsOpen(true);
    setStep('tickets');
  }

  function closeCheckout() {
    setIsOpen(false);
  }

  return {
    amount,
    attendee,
    closeCheckout,
    isOpen,
    openCheckout,
    setAttendee,
    setStep,
    setTicketCount,
    step,
    ticketCount,
  };
}
