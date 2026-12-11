// Weeztix public shop feed → the nights the ticket page shows, and the link that hands a buyer to Weeztix.
// A classic script so it runs in the page (even from file://), in the Squarespace snippet and under `node --test`.
const Weeztix = (() => {
  const SHOP_GUID = 'fed489e0-e9be-11e9-b692-e5ff32c0e70a';
  const SHOW_NAME_PREFIX = 'The Drowsy Chaperone';
  const FEED_URL = `https://shop.api.openticket.tech/${SHOP_GUID}/data`;
  const SHOP_URL = `https://shop.weeztix.com/${SHOP_GUID}/events`;    // every event, for when we can't show the nights
  const TICKETS_URL = `https://shop.weeztix.com/${SHOP_GUID}/tickets`; // ?event= opens that night's ticket step (checked 2026-12-11)
  const FALLBACK_MAX_PER_ORDER = 20;
  const FEED_TIMEOUT_MS = 8000;

  // Weeztix's shop shows the clock time as written in the event (19:45), whatever the offset says.
  const wallClock = iso => iso.slice(0, 16);

  const castFromName = name => {
    const match = /CAST\s+([A-Za-z]+)/i.exec(name);
    return match ? match[1][0].toUpperCase() + match[1].slice(1).toLowerCase() : '';
  };

  const isPublicTicket = t => !t.deleted_at && !t.require_coupon && !t.hide_without_coupon;

  function saleState(ticket, now) {
    if (ticket.available_from && new Date(ticket.available_from) > now) return 'not_yet';
    if (ticket.available_until && new Date(ticket.available_until) < now) return 'closed';
    if (ticket.status === 'available') return 'available';
    if (ticket.status === 'sold_out') return 'sold_out';
    return 'closed';
  }

  function toNight(event, ticket, bookingFee, now) {
    const sale = saleState(ticket, now);
    return {
      id: event.guid,
      start: wallClock(event.start),
      cast: castFromName(event.name),
      priceCents: ticket.min_price + (ticket.fees?.total ?? 0),   // ticket + ticket fee, before the booking fee
      bookingFee,
      maxPerOrder: ticket.max_orderable_amount_per_order || FALLBACK_MAX_PER_ORDER,
      sale,
      saleOpensOn: sale === 'not_yet' ? wallClock(ticket.available_from) : null,
    };
  }

  // One night per Weeztix event of this show that hasn't ended and has a ticket anyone can buy.
  // The booking fee every payment method charges on the whole order (1.8% today); the cheapest one counts.
  const NO_BOOKING_FEE = { percent: 0, fixedCents: 0 };
  function bookingFeeFromFeed(feed) {
    const fees = (feed.shops?.[0]?.payment_methods ?? [])
      .map(method => method.fees?.generic)
      .filter(Boolean)
      .map(fee => ({ percent: fee.percentages || 0, fixedCents: fee.fixed || 0 }))
      .sort((a, b) => a.percent - b.percent || a.fixedCents - b.fixedCents);
    return fees[0] ?? NO_BOOKING_FEE;
  }

  // What Weeztix charges for an order: the booking fee is worked out on the whole order and rounded once.
  // Checked 2026-12-11: 2 tickets of €32 with iDEAL = €65.15.
  function orderTotalCents(night, quantity) {
    const tickets = night.priceCents * quantity;
    const fee = night.bookingFee ?? NO_BOOKING_FEE;
    return Math.round(tickets * (1 + fee.percent / 100) + fee.fixedCents);
  }
  const ticketPriceCents = night => orderTotalCents(night, 1);

  function nightsFromFeed(feed, now = new Date()) {
    const bookingFee = bookingFeeFromFeed(feed);
    const tickets = Object.values(feed.tickets ?? {}).filter(isPublicTicket);
    return (feed.events ?? [])
      .filter(e => e.name.startsWith(SHOW_NAME_PREFIX) && new Date(e.end) > now)
      .map(e => [e, tickets.find(t => t.event_id === e.guid)])
      .filter(([, ticket]) => ticket)
      .map(([e, ticket]) => toNight(e, ticket, bookingFee, now))
      .sort((a, b) => a.start.localeCompare(b.start));
  }

  function handOffUrl(eventGuid, couponCode = '') {
    const coupon = couponCode ? `&coupon=${encodeURIComponent(couponCode)}` : '';
    return `${TICKETS_URL}?event=${encodeURIComponent(eventGuid)}${coupon}`;
  }

  // Fetches the feed and returns the nights; throws if Weeztix doesn't answer in time or answers with an error.
  async function loadNights() {
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), FEED_TIMEOUT_MS);
    try {
      const response = await fetch(FEED_URL, { signal: abort.signal, credentials: 'omit' });
      if (!response.ok) throw new Error(`Weeztix answered ${response.status}`);
      return nightsFromFeed(await response.json());
    } finally {
      clearTimeout(timeout);
    }
  }

  // A cast link opens on that cast, unless it has no nights left: then on all nights, never an empty strip.
  function castToShow(nights, linkedCast) {
    return nights.some(n => n.cast === linkedCast) ? linkedCast : 'all';
  }

  return { FEED_URL, SHOP_URL, nightsFromFeed, handOffUrl, loadNights, castToShow, orderTotalCents, ticketPriceCents };
})();

if (typeof module !== 'undefined') module.exports = Weeztix;
