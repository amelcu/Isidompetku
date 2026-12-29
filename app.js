// =========================================================
// IsiDompetku — Tahap 3: rinci per kategori + persentase + validasi
// =========================================================

const KUNCI_STORAGE = "isidompetku_transaksi";

function ambilTransaksi() {
  const mentah = localStorage.getItem(KUNCI_STORAGE);
  if (!mentah) return [];
  try { return JSON.parse(mentah); } catch (e) { return []; }
}

function simpanTransaksi(daftar) {
  localStorage.setItem(KUNCI_STORAGE, JSON.stringify(daftar));
}

function formatRupiah(angka) {
  return "Rp " + Number(angka).toLocaleString("id-ID");
}

function hitungTotal(daftar) {
  const total = { KAS: 0, PRIBADI: 0, TITIPAN: 0 };
  for (const t of daftar) {
    if (t.tipe === "MASUK") total[t.kategori] += t.jumlah;
    else if (t.tipe === "KELUAR") total[t.kategori] -= t.jumlah;
  }
  return total;
}

function render() {
  const daftar = ambilTransaksi();
  const total = hitungTotal(daftar);
  const totalDompet = total.KAS + total.PRIBADI + total.TITIPAN;

  document.getElementById("total-dompet").textContent = formatRupiah(totalDompet);
  document.getElementById("total-kas").textContent = formatRupiah(total.KAS);
  document.getElementById("total-pribadi").textContent = formatRupiah(total.PRIBADI);
  document.getElementById("total-titipan").textContent = formatRupiah(total.TITIPAN);

  // Persentase & bar (hanya kalau total > 0)
  const kategoriList = [
    { kode: "KAS", persenId: "persen-kas", barId: "bar-kas" },
    { kode: "PRIBADI", persenId: "persen-pribadi", barId: "bar-pribadi" },
    { kode: "TITIPAN", persenId: "persen-titipan", barId: "bar-titipan" },
  ];
  for (const k of kategoriList) {
    const nilai = total[k.kode];
    const persen = totalDompet > 0 ? Math.round((nilai / totalDompet) * 100) : 0;
    document.getElementById(k.persenId).textContent = persen + "%";
    document.getElementById(k.barId).style.width = persen + "%";
  }

  // Daftar transaksi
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

function tampilkanError(pesan) {
  let el = document.getElementById("pesan-error");
  if (!el) {
    el = document.createElement("div");
    el.id = "pesan-error";
    el.className = "pesan-error";
    const form = document.getElementById("form-transaksi");
    form.parentNode.insertBefore(el, form);
  }
  el.textContent = pesan;
  el.classList.add("tampil");
  setTimeout(() => el.classList.remove("tampil"), 3000);
}

function tanganiSubmit(e) {
  e.preventDefault();

  const jumlah = Number(document.getElementById("jumlah").value);
  const kategori = document.getElementById("kategori").value;
  const tombol = e.submitter;
  const tipe = tombol ? tombol.value : null;

  if (!jumlah || jumlah <= 0 || !kategori || !tipe) {
    tampilkanError("Isi jumlah dan kategori dengan benar.");
    return;
  }

  // Validasi: kalau KELUAR, saldo kategori harus cukup
  if (tipe === "KELUAR") {
    const total = hitungTotal(ambilTransaksi());
    if (total[kategori] < jumlah) {
      tampilkanError(`Saldo ${kategori} tidak cukup (sisa ${formatRupiah(total[kategori])}).`);
      return;
    }
  }

  const daftar = ambilTransaksi();
  daftar.push({
    id: Date.now(),
    jumlah,
    kategori,
    tipe,
    tanggal: new Date().toISOString(),
  });
  simpanTransaksi(daftar);

  document.getElementById("form-transaksi").reset();
  render();
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("form-transaksi").addEventListener("submit", tanganiSubmit);
  render();
});