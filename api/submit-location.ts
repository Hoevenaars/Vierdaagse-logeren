// Retired legacy endpoint. The active platform uses /api/submit-signup and /api/submit-contact.
export const config={runtime:'edge'};
export default function handler():Response{return new Response(JSON.stringify({error:'This endpoint is no longer available'}),{status:410,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});}
