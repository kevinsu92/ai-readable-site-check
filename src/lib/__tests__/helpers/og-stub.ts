export const ogImage = (o: object) => new Response(JSON.stringify(o), { headers: { "content-type": "application/json" } });
