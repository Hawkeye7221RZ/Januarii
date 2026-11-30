const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });

const authorized = (request, env) => {
  const key = new URL(request.url).searchParams.get('key');
  return Boolean(env.ADMIN_KEY) && key === env.ADMIN_KEY;
};

// Simpan jawaban (dipakai Bila)
export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: 'Data tidak valid.' }, 400); }
  const { name, activity, date, time, message } = b || {};
  if (!name || !activity || !date) {
    return json({ error: 'Nama, kegiatan, dan tanggal wajib diisi.' }, 400);
  }
  const r = await env.DB
    .prepare('INSERT INTO responses (name, activity, date, time, message) VALUES (?, ?, ?, ?, ?)')
    .bind(String(name).slice(0, 60), String(activity).slice(0, 200), String(date).slice(0, 20),
          String(time || '').slice(0, 10), String(message || '').slice(0, 500))
    .run();
  return json({ id: r.meta.last_row_id }, 201);
}

// Lihat semua jawaban (khusus kamu, pakai kunci admin)
export async function onRequestGet({ request, env }) {
  if (!authorized(request, env)) return json({ error: 'Kunci salah.' }, 401);
  const { results } = await env.DB.prepare('SELECT * FROM responses ORDER BY id DESC').all();
  return json(results);
}
