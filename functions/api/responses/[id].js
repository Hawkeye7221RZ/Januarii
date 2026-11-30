const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });

// Hapus satu jawaban (khusus kamu)
export async function onRequestDelete({ request, env, params }) {
  const key = new URL(request.url).searchParams.get('key');
  if (!env.ADMIN_KEY || key !== env.ADMIN_KEY) return json({ error: 'Kunci salah.' }, 401);
  await env.DB.prepare('DELETE FROM responses WHERE id = ?').bind(params.id).run();
  return json({ ok: true });
}
