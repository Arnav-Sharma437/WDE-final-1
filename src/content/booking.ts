/**
 * Consultation booking (reference/WDE-Content-Data.json: CONSULT, MEET, BOOKING; supplied by the client).
 * There is no live calendar connected: the hours below are the prototype's suggested booking window, so the
 * site takes a booking REQUEST with a preferred date and time, and the studio confirms by email.
 * These are the consultation types and meeting options. Availability itself is set and published by the studio
 * in /admin and served by the API (server/bookings.ts); bookingWindow is only the draft it starts from.
 */
export const consultations = [
  { id: 'discovery', name: 'Discovery call', minutes: 30, description: 'A first conversation about your brand, goals and the services in your project.' },
  { id: 'creative', name: 'Creative consultation', minutes: 45, description: 'A deeper session on direction, references and deliverables for your project.' },
  { id: 'kickoff', name: 'Project kickoff', minutes: 60, description: 'For confirmed projects: timelines, inputs and the first milestone.' },
] as const

export const meetingOptions = [
  { id: 'video', name: 'Video call', detail: 'Online meeting. The studio shares the link before the call.' },
  { id: 'phone', name: 'Phone call', detail: 'The studio calls the number you provide.' },
  { id: 'studio', name: 'In studio', detail: 'Unit 5, Dokal Industrial Estate, Southall UB2 5AD.' },
] as const

/** Preferred times offered (Europe/London), Monday to Friday, from tomorrow up to 60 days ahead. */
export const bookingWindow = { workingDays: [1, 2, 3, 4, 5], slots: ['09:30', '10:30', '11:30', '13:00', '14:00', '15:00', '16:00'], minNoticeDays: 1, horizonDays: 60, timeZone: 'Europe/London' } as const

export type ConsultationId = (typeof consultations)[number]['id']
export type MeetingId = (typeof meetingOptions)[number]['id']
