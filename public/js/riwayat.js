// Menyimpan setiap hasil yang tampil ke database, lalu menampilkan riwayatnya.
(() => {
  const isi = document.getElementById('rwIsi'), status = document.getElementById('rwStatus');

  async function api(method, body) {
    const r = await fetch('/api/riwayat', { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }

  async function muat() {
    try {
      const data = await api('GET');
      isi.replaceChildren(...data.map(d => {
        const tr = document.createElement('tr');
        const nilai = Object.entries(d.detail).map(([k, v]) => `${k}: ${v}`).join(' · ');
        for (const t of [new Date(d.dibuat_pada + 'Z').toLocaleString('id-ID'), d.alat, nilai, d.kesimpulan]) tr.insertCell().textContent = t;
        return tr;
      }));
      status.textContent = data.length ? '' : 'Belum ada riwayat.';
    } catch { status.textContent = 'Database tidak terhubung. Jalankan: python server.py'; }
  }

  function pantau(host, alat) {
    new MutationObserver((_, obs) => {
      if (!host.shadowRoot) return;
      obs.disconnect();
      const terakhir = new WeakMap();
      new MutationObserver(() => {
        for (const el of host.shadowRoot.querySelectorAll('#res, #res1, #res2')) {
          const kartu = el.querySelectorAll('.card, .stat');
          if (!kartu.length || terakhir.get(el) === el.firstElementChild) continue;
          terakhir.set(el, el.firstElementChild);
          const detail = {};
          kartu.forEach(k => detail[k.querySelector('small').textContent] = k.querySelector('strong').textContent);
          const kesimpulan = [...el.querySelectorAll('.verdict, .verdicts > *')].map(v => v.textContent).join(' ');
          api('POST', { alat, detail, kesimpulan }).then(muat).catch(muat);
        }
      }).observe(host.shadowRoot, { childList: true, subtree: true });
    }).observe(host, { attributes: true });
  }

  pantau(document.getElementById('p-lab'), 'Lab Watermarking');
  pantau(document.getElementById('p-bandingkan'), 'Pembanding Keaslian');
  document.getElementById('hapus').onclick = () => {
    const b = document.getElementById('hapus');
    if (b.dataset.yakin) { delete b.dataset.yakin; b.textContent = 'Hapus semua'; api('DELETE').then(muat).catch(muat); }
    else { b.dataset.yakin = 1; b.textContent = 'Klik lagi untuk menghapus'; }
  };
  muat();
})();
