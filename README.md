# BALLORIA

**Run Beyond Glory**

BALLORIA memadukan kata *Ball* dan *Gloria*. Di game **endless runner 2D** bertema sepak bola fantasi ini, kamu berlari di Royal Stadium, melompati rintangan, meluncur di bawah banner, dan mengumpulkan bola untuk mengejar rekor.

Simple Gameplay, Premium Visuals, Character-Driven Music.

Proyek ini dibuat untuk tugas Pengantar Pemrograman. Simulasi gerak, benturan, skor, dan menu menggunakan HTML, CSS, JavaScript murni, serta Canvas 2D. Seluruh gambar dan font tersimpan di dalam folder game.

## Menjalankan game

1. Ekstrak ZIP BALLORIA.
2. Buka folder `BALLORIA`, lalu buka `index.html` di browser modern.
3. Pilih satu dari lima kartu di menu utama. Ilustrasi, gelar, skill, dan lagu mengikuti pilihanmu. Tekan **Play Now** untuk berlari atau buka **Characters** untuk membaca detail skill.

Pada browser yang memblokir alamat `file://`, jalankan server lokal dari folder yang berisi `index.html`. Python 3 menjalankan server ini secara lokal dan game tetap bisa dimainkan secara offline.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Buka `http://127.0.0.1:8000` di browser. Tekan Ctrl+C di terminal untuk menghentikan server.

## Cara bermain

**Play** dan **Retry** membuka hitung mundur **3 → 2 → 1 → GO!** dengan nada pendek. Arena mulai bergerak saat **GO!** muncul. Esc menjeda dan melanjutkan hitung mundur. Kembali ke menu membatalkannya.

| Kontrol | Aksi |
| --- | --- |
| Spasi atau ↑ | Lompat di atas cone latihan, peti, balok batu, dan pemain lawan |
| Shift kiri, Shift kanan, atau ↓ | Slide di bawah banner gantung. Tahan untuk terus meluncur |
| E | Aktifkan skill saat energi mencapai 100 |
| Esc | Jeda atau lanjutkan permainan |
| Enter | Mulai atau ulangi permainan |
| Tombol Jump, Slide, Skill | Kontrol sentuh di ponsel. Putar ke landscape untuk arena yang lebih besar |

Kecepatan naik seiring durasi permainan. Setiap 32 piksel Canvas yang ditempuh menambah satu meter permainan dan satu poin dasar. Bola biasa memberi **10 poin dan 10 energi**. Bola emas yang lebih jarang memberi **50 poin dan 25 energi**. Aktivasi skill menghabiskan 100 energi. HUD memperlihatkan nama skill saat mengisi energi, **E — READY** saat penuh, dan status atau hitung mundur saat aktif.

Input jump dapat disimpan selama 130 ms dan input slide selama 150 ms. Ketukan slide berlangsung minimal 0,95 detik. Saat slide sudah dimulai dan banner menyusul di atas karakter, karakter tetap merunduk sampai ujung banner terlewati. **Sliding Tackler** merendahkan badan sebelum meluncur. **Marking Defender** membuka posisi bertahan. Keduanya bisa dilewati dengan lompatan biasa.

Karakter memiliki **3 hati**. Satu benturan mengurangi satu hati dan memberi masa kebal 1,5 detik, ditandai lingkaran biru di kaki dan garis biru pada HUD. Game Over menampilkan portrait, skor akhir, rekor karakter, rekor global, jumlah bola, dan jarak. Jika kedua rekor terpecahkan, pesan **New high score!** mendapat prioritas. **Retry** mengulang dengan karakter yang sama. Rekor, karakter pilihan, volume, dan status mute tersimpan di browser melalui `localStorage`.

Saat dibuka di browser dan alamat yang sama, BALLORIA menyalin rekor serta pengaturan dari versi sebelumnya ke penyimpanan baru.

Ikon speaker mematikan atau mengaktifkan suara. Slider mengatur volume musik dan efek suara. Ikon layar penuh tersedia pada browser yang mendukung Fullscreen API. Menu, pilihan karakter, dan permainan menggunakan panggung yang sama. Pada ponsel portrait, kelima kartu menu utama tampil dalam satu baris. Di halaman Characters, deretan kartu yang lebih besar dapat digeser mendatar.

## Lima karakter

| Karakter | Skill | Efek |
| --- | --- | --- |
| **Mbappé**, The General | Royal Sprint | Berlari 36% lebih cepat dan kebal terhadap rintangan selama 3 detik |
| **Ronaldo**, The Royal Finisher | Perfect Strike | Menendang satu bola energi untuk menonaktifkan rintangan berikutnya |
| **Messi**, The GOAT | GOAT Dribble | Otomatis menghindari satu rintangan dalam 5 detik |
| **Haaland**, The Viking | Viking Guard | Melindungi seluruh hati dari benturan selama 5 detik |
| **Lamine Yamal**, The Street Dancer | Rhythm Flow | Memberi skor 1,25× dan tambahan kecepatan sebesar 8% dari kecepatan saat aktivasi, selama 5 detik |

Atlas WebP standar memuat 4 pose idle, 6 run, 3 jump, 1 fall, 1 landing, 3 slide, dan 2 hurt. Ronaldo memiliki tiga pose tendangan tambahan. Atlas Messi memuat 36 pose, dengan 4 idle, 8 run, 4 jump, 3 fall, 3 landing, 5 slide, 3 hurt, dan 6 dodge. Semua pose memakai jangkar kaki yang sama. Transisi landing berlangsung 85 ms dan tetap menerima input jump atau slide.

**Messi — The GOAT** memakai jersey Argentina nomor 10, laurel emas, dan jubah biru-putih dengan motif matahari. GOAT Dribble menampilkan cincin biru dan emas saat diaktifkan, aura selama menunggu benturan, lalu dua bayangan gerak, bola energi, dan siluet kambing ketika penghindaran berhasil. Bola dan siluet digambar sebagai efek visual. Aturan skill tetap membutuhkan 100 energi untuk menghindari satu rintangan dalam lima detik.

Di menu utama, **Global high score** menampilkan rekor semua karakter. **Personal best** di samping ilustrasi hero dan di halaman Characters mengikuti karakter yang dipilih. Rekor karakter baru mulai dari nol. Browser menyimpan kelima nilai dalam objek JSON di `balloria:character-bests` dan menyimpan rekor global di kunci yang sudah digunakan sebelumnya.

**Now Playing** menampilkan nama dan gelar pemilik soundtrack di kedua menu. Empat batang dekoratif bergerak saat musik diputar dengan suara aktif. Status **Paused** dan **Muted** menghentikan animasi. Preferensi gerakan terbatas juga membuat batang tetap diam. Tekan indikator di homepage atau tombol musik di Characters untuk memutar atau menjeda.

Memilih karakter memulai preview musik setelah interaksi pertama. Saat berganti lagu, satu pemutar meredupkan lagu lama selama 140 ms dan menaikkan volume lagu baru selama 160 ms. **Play** melanjutkan lagu dari posisi preview. Lagu berulang sepanjang permainan dan mempertahankan posisinya saat Pause dan Resume. Game Over menurunkan volume secara bertahap sebelum menghentikan lagu.

## Struktur folder

| File atau folder | Isi |
| --- | --- |
| `index.html` | Canvas 1280 × 720, navigasi, pemilihan karakter, HUD, serta layar jeda, bantuan, dan hasil |
| `style.css` | Kartu karakter, HUD, panel hasil, dan tata letak desktop serta ponsel |
| `game.js` | State, kontrol, simulasi, penjadwalan rintangan, skor, serta penyimpanan rekor |
| `scene.js` | Pemuatan gambar, penggambaran arena, pose, efek, dan kotak debug |
| `audio.js` | Pemutar HTML Audio yang dipakai bersama oleh lima soundtrack dan efek pendek berbasis Web Audio |
| `data/config.js` | Ukuran arena, fisika, toleransi hitbox, jarak rintangan, tema waktu, dan nilai bola |
| `data/characters.js` | Data lima karakter dan urutan pose di atlas masing-masing |
| `assets/` | Ilustrasi, atlas, lapisan stadion, objek, ikon, font, dan MP3 lokal |

## Membaca kode untuk presentasi

1. **Mulai dari `startGame()` di `game.js`.** Fungsi ini membuat objek `run` yang menyimpan skor, waktu, energi, posisi pemain, serta array rintangan dan bola.
2. **Ikuti `frame()` dan `updateGame(dt)`.** Setiap callback `requestAnimationFrame` mengukur waktu yang lewat. Simulasi memakai langkah fisika 1/120 detik, lalu Canvas menggambar hasilnya. Jeda menghentikan simulasi sampai pemain memilih Resume.
3. **Lihat `jump()`, `slide()`, dan `updatePlayer()`.** Lompatan memberi kecepatan vertikal ke atas. Gravitasi mengubah kecepatan itu sampai kaki kembali ke ground. Slide mengganti tinggi hitbox agar pemain bisa melewati banner.
4. **Buka `scheduleNextObstacle()`, `overlaps()`, dan `collectFootball()`.** Jarak berikutnya memakai lebar rintangan, kecepatan, waktu untuk menyelesaikan jump atau slide, dan laju pemain lawan. Program membandingkan empat sisi hitbox inti. Bola memiliki jangkauan pengambilan yang sedikit lebih lebar.
5. **Bandingkan `activateSkill()` dengan daftar di `data/characters.js`.** Fungsi memeriksa energi, memulai durasi skill, dan menerapkan efek sesuai karakter.
6. **Ikuti `drawBackground()` dan `drawPlayer()` di `scene.js`.** Awan, atap belakang, tribun depan, lapangan, dan ground bergerak dengan rasio 0,05, 0,20, 0,35, 0,60, dan 1. Lapangan terbuka memberi jarak antara kerumunan dan jalur lari. Tema Day, Sunset, dan Night mulai berganti setiap 30 detik dengan pudar silang. Untuk karakter, program memilih pose dari atlas dan menempatkan sprite pada jangkar kaki yang sama.
7. **Lihat `playSoundtrack()` di `audio.js`.** ID karakter menentukan path MP3. Program mengganti `src` satu elemen audio saat karakter berubah. Tombol Play dan Resume memanggil `play()` sambil mempertahankan posisi lagu yang dipilih. Ketika Game Over, `fadeSoundtrack()` mengurangi volume selama sekitar 650 milidetik.

| Materi dasar | Contoh di BALLORIA |
| --- | --- |
| Variabel, tipe data, operator | `run.energy` menyimpan angka dan dihitung dengan `Math.min()` supaya maksimum 100 |
| Array dan objek | `CHARACTERS` berisi lima objek. `run.footballs` berisi bola yang masih aktif |
| Percabangan | `hitObstacle()` memeriksa kekebalan sebelum mengurangi hati |
| Perulangan | `updateWorld()` menggerakkan dan memeriksa setiap bola dan rintangan |
| Fungsi | `spawnObstacle()` membuat satu rintangan beserta jalur bolanya |
| Event dan state | Tombol dan keyboard memicu aksi. `setState()` mengatur MENU, CHARACTER_SELECT, PLAYING, PAUSED, dan GAME_OVER |

## Penyempurnaan akhir

| Pengaturan | Sebelum | Sesudah |
| --- | --- | --- |
| Hitbox berdiri dan lari | 45 × 100 px | 37 × 90 px |
| Hitbox di udara | 45 × 100 px | 38 × 81 px |
| Hitbox slide | 72 × 37 px | 62 × 36 px |
| Buffer slide | 180 ms | 150 ms |
| Tampilan ketika mendarat | Langsung kembali ke run | Pose landing 85 ms |
| Batas delta per frame | 50 ms | 120 ms |

- Hitbox yang lebih rapat mengurangi benturan di tepi sprite. Ketika banner bergerak masuk pada tick yang sama dengan berakhirnya slide, pemain tetap merunduk hingga lintasan bebas. Setiap rintangan hanya diproses sekali.
- Fase langkah lari kini bertambah sesuai waktu simulasi. Perubahan laju seperti Royal Sprint tetap mempercepat ritme pose tanpa lonjakan indeks frame. Kaki memakai satu jangkar di semua pose.
- Jadwal spawn memberi ruang untuk menyelesaikan gerakan sebelumnya dan memberi waktu lebih longgar di awal. Rintangan lawan mendapat jarak tambahan karena mereka mendekat lebih cepat.
- Keluar ke pilihan karakter atau menu membuang state run. Retry membuat run baru dan melanjutkan soundtrack yang masih berjalan. Game Over membedakan rekor baru dari skor yang seri.
- Efek dibatasi hingga 96 partikel dan objek yang belum masuk sisi kanan layar dilewati saat menggambar. Aktivasi skill dan soundtrack tetap memakai konfigurasi yang sama.

Aktifkan `debugHitboxes` di `data/config.js` untuk melihat hitbox pemain, titik jangkar kaki, dan kotak rintangan. Kotak abu-abu menandai rintangan yang sudah diproses. Nilai defaultnya `false`.

## Hasil playtesting

**Menu utama.** Pengujian Chromium mencakup delapan viewport dari 320 × 568 hingga 1920 × 1080, termasuk ponsel landscape. Kelima pilihan diuji dari menu, lalu dicocokkan dengan gelar, skill, lagu, ilustrasi, dan pilihan tersimpan. Alur Characters → Home → Play Now → Pause → Home, pengaturan volume, mute, bantuan, fullscreen, dan preferensi gerakan terbatas juga diuji. Pengujian audio memeriksa status dan posisi pemutaran elemen audio. Perangkat fisik serta Safari dan Firefox belum diuji untuk pembaruan ini.

**Simulasi spawn.** Lima karakter × tiga kecepatan awal (350, 540, dan 735 piksel/detik) × sepuluh seed menghasilkan 150 run. Semua run simulasi 48 detik selesai dengan tiga hati tanpa mengaktifkan skill. Jeda terpendek antar-rintangan yang tercatat di posisi pemain adalah 1,68 detik.

Uji tambahan dengan Royal Sprint dan Rhythm Flow aktif mencatat 420 aktivasi dalam 60 run. Semua run selesai dengan tiga hati, dengan jeda terpendek 1,28 detik.

**Perbandingan skill.** Setiap karakter menghadapi urutan rintangan dan pola bola yang sama, selama maksimal 45 detik. Beberapa aksi sengaja dilewatkan untuk menguji perlindungan. Angka di tiap sel mengikuti urutan kecepatan awal 350 / 540 / 735 piksel per detik. Lolos mencakup rintangan yang disingkirkan oleh Perfect Strike.

| Karakter | Waktu (detik) | Skor | Bola | Rintangan lolos | Benturan dicegah / rintangan disingkirkan | Aktivasi |
| --- | --- | --- | --- | --- | --- | --- |
| Mbappé | 45 / 45 / 45 | 1.987 / 2.011 / 1.952 | 101 / 77 / 61 | 28 / 28 / 23 | 4 / 5 / 4 dicegah | 10 / 7 / 6 |
| Ronaldo | 31,5 / 21,3 / 45 | 1.082 / 800 / 1.743 | 63 / 41 / 59 | 13 / 8 / 21 | 6 / 3 / 5 disingkirkan | 6 / 3 / 5 |
| Messi | 45 / 45 / 45 | 1.801 / 1.778 / 1.723 | 101 / 72 / 57 | 24 / 24 / 20 | 6 / 6 / 3 dicegah | 9 / 7 / 5 |
| Haaland | 45 / 45 / 45 | 1.791 / 1.798 / 1.743 | 100 / 74 / 59 | 24 / 22 / 21 | 6 / 4 / 4 dicegah | 8 / 7 / 5 |
| Yamal | 22,01 / 20,43 / 20,8 | 898 / 876 / 879 | 47 / 37 / 29 | 8 / 8 / 8 | 0 / 0 / 0 | 4 / 3 / 2 |

Yamal mengambil risiko lebih besar ketika sengaja melewatkan rintangan, sementara Ronaldo bergantung pada waktu peluncuran agar bola mengenai target sebelum benturan. Hasil simulasi ini mendukung mempertahankan durasi, pengali skor, bonus kecepatan, perlindungan, dan biaya energi versi sebelumnya.

**Chromium.** Uji desktop dan emulasi ponsel mencakup input keyboard/sentuh, buffer, slide di bawah banner, berbagai hitbox, 30 lompatan terhadap kedua lawan, semua skill, 23 pose Ronaldo, Game Over, rekor, fullscreen, dan lima soundtrack. Playtest 94 detik melewati Day, Sunset, Night, lalu kembali ke Day. Simulasi 15, 30, 60, dan 120 Hz menghasilkan waktu, jarak, dan fase langkah yang sama. Permainan dan aset berjalan dari server lokal dengan permintaan internet diblokir. Konsol browser bebas dari error selama pengujian ini.

**Performa.** Pengukuran Chromium headless pada viewport 1440 × 900 selama lima detik per tema mencatat sekitar 60 gambar per detik pada Day dan Night, baik sebelum maupun sesudah perubahan. Angka ini mengukur laju penggambaran Canvas di lingkungan uji.

## Sumber aset

- `62dashhh.zip` digunakan sebagai referensi teknis untuk rancangan atlas, parallax, penempatan hitbox, dan pemuatan file lokal.
- Ilustrasi menu, lapisan Royal Stadium, atlas pose, rintangan, dan bola dibuat untuk proyek ini dengan bantuan ImageGen. Lima ilustrasi tiga-perempat untuk menu utama dan halaman Characters disimpan di `assets/champions/`. Kartu memakai portrait lokal, stadion menu memakai `assets/backgrounds/cover.webp`, dan animasi permainan mengambil atlas dari `assets/characters/`. Ilustrasi dan screenshot pengguna menjadi acuan kostum, komposisi stadion, serta pose lawan. Atlas lawan ada di `assets/obstacles/defenders/`.
- Kostum The Royal Finisher mengikuti ilustrasi acuan Ronaldo dengan jersey putih nomor 7 dan jubah pendek. Tiga frame tendangan berada di baris kelima atlas Ronaldo dan menggunakan jangkar kaki yang sama dengan pose lain.
- Portrait dan atlas Messi mengikuti ilustrasi The GOAT. Atlas menyatukan pose kostum terpisah dengan beberapa ekspresi wajah. Siluet GOAT disimpan sebagai WebP transparan di `assets/effects/goat-spirit.webp`.
- Efek suara disintesis di `audio.js`. Ikon dan lambang BALLORIA dibuat untuk proyek ini.
- DM Sans diambil dari paket referensi. Barlow Condensed berasal dari Google Fonts. Lisensi kedua font tersedia di `assets/fonts/`.

### Soundtrack karakter

Kelima soundtrack berasal dari unggahan pengguna untuk proyek tugas ini. Volume diratakan mendekati −18 LUFS. Ujung audio memakai fade pendek, dan ruang senyap di tepi track Messi dan Ronaldo dipangkas agar loop lebih rapat.

| File sumber | File lokal dalam `assets/audio/characters/` |
| --- | --- |
| Kylian Mbappe Audio.mp3 | `mbappe.mp3` |
| Cristiano Ronaldo Audio.mp3 | `ronaldo.mp3` |
| Lionel Messi Audio.mp3 | `messi.mp3` |
| Haaland Audio.mp3 | `haaland.mp3` |
| Lamine Yamal Audio.mp3 | `yamal.mp3` |

Informasi lisensi untuk kelima unggahan belum disertakan. Untuk rilis publik, gunakan trek dengan izin yang bisa diverifikasi. Untuk mengganti lagu, letakkan MP3 berlisensi pada path dan nama file lokal yang sama.

## Batasan dan pengembangan berikutnya

- Permainan berfokus pada satu stadion dan satu pemain. Desain arena menggunakan format landscape 16:9, termasuk pada layar ponsel.
- Rekor tersimpan pada browser dan alamat yang sedang dipakai. Mode privat atau pemblokiran penyimpanan dapat membatasi penyimpanan rekor.
- Uji ponsel memakai emulasi Chromium. Kinerja dan kebijakan audio dapat berbeda pada browser dan perangkat fisik.
- Rambut dan jubah Messi mengikuti pose pada atlas. Detail ekspresi dan bordir paling jelas pada preview dan portrait.
- Ritme permainan memakai batas delta 120 ms agar satu frame yang macet tidak menumpuk terlalu banyak langkah simulasi. Saat layar kehilangan visibilitas, run dijeda.
- Pengembangan berikutnya berfokus pada animasi, balancing skill, pembacaan benturan, dan UI/UX.
- Untuk penggunaan publik di luar tugas, periksa izin penggunaan nama dan kemiripan pemain sepak bola.
