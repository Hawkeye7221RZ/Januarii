const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });

const authorized = (url, env) =>
  Boolean(env.ADMIN_KEY) && url.searchParams.get('key') === env.ADMIN_KEY;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/api/responses') {
      // Simpan jawaban (dipakai Bila)
      if (request.method === 'POST') {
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
      // Lihat semua jawaban (khusus kamu)
      if (request.method === 'GET') {
        if (!authorized(url, env)) return json({ error: 'Kunci salah.' }, 401);
        const { results } = await env.DB.prepare('SELECT * FROM responses ORDER BY id DESC').all();
        return json(results);
      }
      return json({ error: 'Metode tidak didukung.' }, 405);
    }

    // Hapus satu jawaban (khusus kamu)
    const m = path.match(/^\/api\/responses\/(\d+)$/);
    if (m && request.method === 'DELETE') {
      if (!authorized(url, env)) return json({ error: 'Kunci salah.' }, 401);
      await env.DB.prepare('DELETE FROM responses WHERE id = ?').bind(m[1]).run();
      return json({ ok: true });
    }

    if (path.startsWith('/api/')) return json({ error: 'Tidak ditemukan.' }, 404);
    return env.ASSETS.fetch(request);
  }
};
