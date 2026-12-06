// GraphQL se ne koristi (sajt i admin rade preko REST-a), pa je ugašen: manje površine za napad
// (nema upita sa velikom složenošću ni uvida u šemu).
const gone = () => new Response(null, { status: 404 })

export const POST = gone
export const GET = gone
export const OPTIONS = gone
