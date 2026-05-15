import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import { corsHeaders, handleOptions } from '../_shared/cors.ts';

Deno.serve(async (request) => {
  const optionsResponse = handleOptions(request);
  if (optionsResponse) return optionsResponse;

  try {
    const url = new URL(request.url);
    const eventId = url.searchParams.get('eventId');

    if (!eventId) {
      return Response.json({ error: 'Missing eventId' }, { status: 400, headers: corsHeaders });
    }

    const supabase = createClient(
      Deno.env.get('MMH_SUPABASE_URL') ?? '',
      Deno.env.get('MMH_SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data, error } = await supabase.rpc('get_event_status', {
      target_wp_event_id: eventId,
    });

    if (error) {
      return Response.json({ error: error.message }, { status: 400, headers: corsHeaders });
    }

    const status = data?.[0];
    if (!status) {
      return Response.json({ error: 'Event not found' }, { status: 404, headers: corsHeaders });
    }

    return Response.json(
      {
        eventId: status.wp_event_id,
        capacity: status.capacity,
        manualBookedCount: status.manual_booked_count,
        paidTicketCount: status.paid_ticket_count,
        pendingTicketCount: status.pending_ticket_count,
        availableCount: status.available_count,
        status: status.status,
        label: status.label,
      },
      { headers: corsHeaders },
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500, headers: corsHeaders },
    );
  }
});
