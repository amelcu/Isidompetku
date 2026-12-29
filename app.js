// =========================================================
// IsiDompetku — Tahap 2: catat transaksi + LocalStorage
// =========================================================

const KUNCI_STORAGE = "isidompetku_transaksi";

// Ambil semua    transaksi dari LocalStorage (atau array kosong)
function ambilTransaksi() {
  const mentah = localStorage.getItem(KUNCI_STORAGE);
  if (!mentah) return [];
  try {
    return JSON.parse(mentah);
  } catch (e) {
    return [];
  }
}

// Simpan array transaksi ke LocalStorage
function simpanTransaksi(daftar) {
  localStorage.setItem(KUNCI_STORAGE, JSON.stringify(daftar));
}

// Format angka jadi "Rp 1.234"
function formatRupiah(angka) {
  return "Rp " + Number(angka).toLocaleString("id-ID");
}

// Hitung total per kategori dari daftar transaksi
function hitungTotal(daftar) {
  const total = { KAS: 0, PRIBADI: 0, TITIPAN: 0 };
  for (const t of daftar) {
    if (t.tipe === "MASUK") total[t.kategori] += t.jumlah;
    else if (t.tipe === "KELUAR") total[t.kategori] -= t.jumlah;
  }
  return total;
}

// Render semua: total dompet, total kategori, daftar transaksi
function render() {
  const daftar = ambilTransaksi();
  const total = hitungTotal(daftar);

  // Total dompet = jumlah semua kategori
  const totalDompet = total.KAS + total.PRIBADI + total.TITIPAN;

  document.getElementById("total-dompet").textContent = formatRupiah(totalDompet);
  document.getElementById("total-kas").textContent = formatRupiah(total.KAS);
  document.getElementById("total-pribadi").textContent = formatRupiah(total.PRIBADI);
  document.getElementById("total-titipan").textContent = formatRupiah(total.TITIPAN);

  // Daftar transaksi (terbaru di atas)
  const ul = document.getElementById("riwayat");
  if (daftar.length === 0) {
    ul.innerHTML = '<li class="kosong">Belum ada transaksi.</li>';
    return;
  }

  ul.innerHTML = "";
  for (let i = daftar.length - 1; i >= 0; i--) {
    const t = daftar[i];
    const li = document.createElement("li");
    const tanda = t.tipe === "MASUK" ? "+" : "−";
    const warna = t.tipe === "MASUK" ? "green" : "red";
    li.innerHTML = `
      <span>${t.kategori}</span>
      <span style="color:${warna}; font-weight:600;">
        ${tanda} ${formatRupiah(t.jumlah)}
      </span>
    `;
    ul.appendChild(li);
  }
}

// Tangani submit form
function tanganiSubmit(e) {
  e.preventDefault();

  const jumlah = Number(document.getElementById("jumlah").value);
  const kategori = document.getElementById("kategori").value;

  // Tombol yang diklik (MASUK atau KELUAR)
  const tombol = e.submitter;
  const tipe = tombol ? tombol.value : null;

  if (!jumlah || jumlah <= 0 || !kategori || !tipe) return;

  const daftar = ambilTransaksi();
  daftar.push({
    id: Date.now(),
    jumlah,
    kategori,
    tipe,
    tanggal: new Date().toISOString(),
  });
  simpanTransaksi(daftar);

  // Reset form
  document.getElementById("form-transaksi").reset();

  render();
}

// =========================================================
// Inisialisasi saat halaman dibuka
// =========================================================
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("form-transaksi").addEventListener("submit", tanganiSubmit);
  render();
});