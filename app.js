// =========================================================
// IsiDompetku — Fitur: Kategori Fleksibel
// =========================================================

const KUNCI_TRANSAKSI = "isidompetku_transaksi";
const KUNCI_KATEGORI = "isidompetku_kategori";

// ---------- Storage helpers ----------
function ambilJSON(kunci, fallback) {
  const mentah = localStorage.getItem(kunci);
  if (!mentah) return fallback;
  try { return JSON.parse(mentah); } catch (e) { return fallback; }
}
function simpanJSON(kunci, nilai) {
  localStorage.setItem(kunci, JSON.stringify(nilai));
}

// ---------- Transaksi ----------
function ambilTransaksi() {
  return ambilJSON(KUNCI_TRANSAKSI, []);
}
function simpanTransaksi(daftar) {
  simpanJSON(KUNCI_TRANSAKSI, daftar);
}

// ---------- Kategori ----------
// Saat pertama kali, jika belum ada daftar kategori, isi dengan kategori
// yang sudah ada di data lama (KAS, PRIBADI, TITIPAN) supaya konsisten.
function ambilKategori() {
  let daftar = ambilJSON(KUNCI_KATEGORI, null);
  if (daftar) return daftar;

  // Inisialisasi dari data lama
  daftar = [
    { id: "pribadi", nama: "Pribadi" },
    { id: "kas", nama: "Kas" },
    { id: "titipan", nama: "Titipan" },
  ];
  simpanJSON(KUNCI_KATEGORI, daftar);
  return daftar;
}
function simpanKategori(daftar) {
  simpanJSON(KUNCI_KATEGORI, daftar);
}

// Nama kategori lama (string di transaksi) dipetakan ke id
function idDariNama(nama) {
  return (nama || "").toString().toLowerCase();
}

// ---------- Utility ----------
function formatRupiah(angka) {
  return "Rp " + Number(angka).toLocaleString("id-ID");
}

// ---------- Hitung total ----------
// Kategori yang masih ada di daftar dihitung. Transaksi dengan kategori
// yang sudah dihapus TIDAK dihitung di total, tapi tetap ada di riwayat.
function hitungTotal(daftar, kategori) {
  const idYangAda = new Set(kategori.map(k => k.id));
  const total = {};
  for (const k of kategori) total[k.id] = 0;

  for (const t of daftar) {
    const id = idDariNama(t.kategori);
    if (!idYangAda.has(id)) continue; // kategori sudah dihapus -> skip
    if (t.tipe === "MASUK") total[id] += t.jumlah;
    else if (t.tipe === "KELUAR") total[id] -= t.jumlah;
  }
  return total;
}

// Warna default bergiliran untuk kategori
const WARNA = ["#10b981", "#3b82f6", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16", "#f97316"];

function render() {
  const daftar = ambilTransaksi();
  const kategori = ambilKategori();
  const total = hitungTotal(daftar, kategori);

  const totalDompet = Object.values(total).reduce((a, b) => a + b, 0);
  document.getElementById("total-dompet").textContent = formatRupiah(totalDompet);

  // Render kotak kategori dinamis
  const grid = document.getElementById("kategori-grid");
  grid.innerHTML = "";
  kategori.forEach((k, i) => {
    const nilai = total[k.id] || 0;
    const persen = totalDompet > 0 ? Math.round((nilai / totalDompet) * 100) : 0;
    const warna = WARNA[i % WARNA.length];

    const div = document.createElement("div");
    div.className = "kategori";
    div.style.background = warna;
    div.innerHTML = `
      <p class="kategori-nama">${k.nama}</p>
      <p class="kategori-angka">${formatRupiah(nilai)}</p>
      <p class="kategori-persen">${persen}%</p>
      <div class="bar"><div class="bar-isi" style="width:${persen}%"></div></div>
    `;
    grid.appendChild(div);
  });

  // Render riwayat
  const ul = document.getElementById("riwayat");
  if (daftar.length === 0) {
    ul.innerHTML = '<li class="kosong">Belum ada transaksi.</li>';
  } else {
    ul.innerHTML = "";
    for (let i = daftar.length - 1; i >= 0; i--) {
      const t = daftar[i];
      const li = document.createElement("li");
      if (t.tipe === "LOG") {
        li.className = "log-kategori";
        li.textContent = t.pesan;
      } else {
        const tanda = t.tipe === "MASUK" ? "+" : "−";
        const warna = t.tipe === "MASUK" ? "green" : "red";
        li.innerHTML = `
          <span>${t.kategori}</span>
          <span style="color:${warna}; font-weight:600;">
            ${tanda} ${formatRupiah(t.jumlah)}
          </span>
        `;
      }
      ul.appendChild(li);
    }
  }
}

// ---------- Form catat transaksi ----------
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
  const kategoriNama = document.getElementById("kategori").value;
  const tombol = e.submitter;
  const tipe = tombol ? tombol.value : null;

  if (!jumlah || jumlah <= 0 || !kategoriNama || !tipe) {
    tampilkanError("Isi jumlah dan kategori dengan benar.");
    return;
  }

  // Validasi saldo kategori untuk KELUAR
  if (tipe === "KELUAR") {
    const kategori = ambilKategori();
    const total = hitungTotal(ambilTransaksi(), kategori);
    const id = idDariNama(kategoriNama);
    if ((total[id] || 0) < jumlah) {
      tampilkanError(`Saldo ${kategoriNama} tidak cukup (sisa ${formatRupiah(total[id] || 0)}).`);
      return;
    }
  }

  const daftar = ambilTransaksi();
  daftar.push({
    id: Date.now(),
    jumlah,
    kategori: kategoriNama,
    tipe,
    tanggal: new Date().toISOString(),
  });
  simpanTransaksi(daftar);
  document.getElementById("form-transaksi").reset();
  render();
}

// ---------- Kelola kategori ----------
function renderKelolaKategori() {
  const kategori = ambilKategori();
  const wadah = document.getElementById("daftar-kategori-kelola");
  wadah.innerHTML = "";
  kategori.forEach((k) => {
    const div = document.createElement("div");
    div.className = "kategori-kelola-item";
    div.innerHTML = `
      <span>${k.nama}</span>
      <span class="aksi">
        <button type="button" class="btn-rename" data-id="${k.id}">Rename</button>
        <button type="button" class="btn-hapus" data-id="${k.id}">Hapus</button>
      </span>
    `;
    wadah.appendChild(div);
  });

  wadah.querySelectorAll(".btn-rename").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const kategori = ambilKategori();
      const target = kategori.find(k => k.id === id);
      if (!target) return;
      const namaBaru = prompt("Nama baru untuk kategori:", target.nama);
      if (!namaBaru || !namaBaru.trim()) return;
      target.nama = namaBaru.trim();
      simpanKategori(kategori);
      renderKelolaKategori();
      render();
    });
  });

  wadah.querySelectorAll(".btn-hapus").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const kategori = ambilKategori();
      const target = kategori.find(k => k.id === id);
      if (!target) return;

      const yakin = confirm(
        `Hapus kategori "${target.nama}"?\n\n` +
        `- Transaksi lama tetap ada di riwayat.\n` +
        `- Uang di kategori ini tidak dihitung di total.\n` +
        `- Akan ada catatan "kategori dihapus" di riwayat.`
      );
      if (!yakin) return;

      // Hapus dari daftar kategori
      const sisa = kategori.filter(k => k.id !== id);
      simpanKategori(sisa);

      // Catat log di riwayat transaksi
      const daftar = ambilTransaksi();
      daftar.push({
        id: Date.now(),
        tipe: "LOG",
        pesan: `Kategori "${target.nama}" dihapus oleh user.`,
        tanggal: new Date().toISOString(),
      });
      simpanTransaksi(daftar);

      renderKelolaKategori();
      render();
    });
  });
}

function tambahKategoriBaru() {
  const input = document.getElementById("nama-kategori-baru");
  const nama = input.value.trim();
  if (!nama) return;

  const kategori = ambilKategori();
  const id = idDariNama(nama);

  if (kategori.some(k => k.id === id)) {
    alert("Kategori dengan nama itu sudah ada.");
    return;
  }

  kategori.push({ id, nama });
  simpanKategori(kategori);
  input.value = "";
  renderKelolaKategori();
  render();
}

// ---------- Inisialisasi ----------
document.addEventListener("DOMContentLoaded", () => {
  // Isi dropdown kategori di form
  const select = document.getElementById("kategori");
  // (dropdown akan diisi ulang setiap render? sederhana: isi sekali + saat kelola)
  function isiSelectKategori() {
    const kategori = ambilKategori();
    select.innerHTML = '<option value="">-- pilih --</option>' +
      kategori.map(k => `<option value="${k.nama}">${k.nama}</option>`).join("");
  }
  isiSelectKategori();

  document.getElementById("form-transaksi").addEventListener("submit", tanganiSubmit);

  // Tombol kelola kategori
  document.getElementById("btn-kelola-kategori").addEventListener("click", () => {
    renderKelolaKategori();
    document.getElementById("modal-kategori").style.display = "flex";
  });
  document.getElementById("btn-tutup-modal").addEventListener("click", () => {
    document.getElementById("modal-kategori").style.display = "none";
    isiSelectKategori(); // refresh dropdown setelah kelola
  });
  document.getElementById("btn-tambah-kategori").addEventListener("click", tambahKategoriBaru);

  // Export / import
  document.getElementById("btn-export").addEventListener("click", exportJSON);
  document.getElementById("btn-import").addEventListener("click", () => {
    document.getElementById("file-import").click();
  });
  document.getElementById("file-import").addEventListener("change", (e) => {
    if (e.target.files[0]) importJSON(e.target.files[0]);
    e.target.value = "";
  });

  render();
});

// ---------- Export / Import ----------
function exportJSON() {
  const data = {
    transaksi: ambilTransaksi(),
    kategori: ambilKategori(),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const tanggal = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `isidompetku-backup-${tanggal}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importJSON(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      // Kompatibel: kalau data lama (array transaksi saja), anggap kategori dari data lama
      if (Array.isArray(data)) {
        simpanTransaksi(data);
        simpanKategori([
          { id: "pribadi", nama: "Pribadi" },
          { id: "kas", nama: "Kas" },
          { id: "titipan", nama: "Titipan" },
        ]);
      } else if (data && Array.isArray(data.transaksi) && Array.isArray(data.kategori)) {
        simpanTransaksi(data.transaksi);
        simpanKategori(data.kategori);
      } else {
        throw new Error("Format tidak dikenali");
      }
      render();
      alert("Import berhasil.");
    } catch (err) {
      alert("Gagal import: " + err.message);
    }
  };
  reader.readAsText(file);
}