import type { OptionKey, QuestionCategory, QuestionDifficulty, QuestionOption } from './schema';

export interface SeedQuestion {
  category: QuestionCategory;
  subtopic: string;
  difficulty: QuestionDifficulty;
  questionText: string;
  options: QuestionOption[];
  correctOption: OptionKey;
  explanation: string;
}

function makeStandard(
  category: 'TWK' | 'TIU',
  subtopic: string,
  difficulty: QuestionDifficulty,
  questionText: string,
  opts: [string, string, string, string, string],
  correctOption: OptionKey,
  explanation: string
): SeedQuestion {
  const keys: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];
  return {
    category,
    subtopic,
    difficulty,
    questionText,
    options: keys.map((key, idx) => ({
      key,
      text: opts[idx],
      score: key === correctOption ? 5 : 0,
    })),
    correctOption,
    explanation,
  };
}

function makeTkp(
  subtopic: string,
  difficulty: QuestionDifficulty,
  questionText: string,
  opts: [string, string, string, string, string],
  scores: [number, number, number, number, number],
  explanation: string
): SeedQuestion {
  const keys: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];
  const options = keys.map((key, idx) => ({
    key,
    text: opts[idx],
    score: scores[idx],
  }));
  const best = options.reduce((a, b) => (b.score > a.score ? b : a), options[0]);
  return {
    category: 'TKP',
    subtopic,
    difficulty,
    questionText,
    options,
    correctOption: best.key,
    explanation,
  };
}

// 30 SOAL TWK (Tes Wawasan Kebangsaan)
const TWK_QUESTIONS: SeedQuestion[] = [
  makeStandard('TWK', 'Pilar Negara', 'MUDAH',
    'Pasal 1 ayat (3) UUD NRI Tahun 1945 hasil amandemen menegaskan bahwa Negara Indonesia adalah...',
    ['Negara kesatuan berbentuk republik', 'Negara hukum', 'Negara berdasarkan kedaulatan rakyat', 'Negara kesejahteraan sosial', 'Negara demokrasi konstitusional'],
    'B', 'Pasal 1 ayat (3) UUD NRI Tahun 1945 menyatakan secara tegas: "Negara Indonesia adalah negara hukum."'
  ),
  makeStandard('TWK', 'Pilar Negara', 'SEDANG',
    'Rumusan Pancasila yang sah dan digunakan sebagai dasar negara Indonesia tercantum dalam...',
    ['Piagam Jakarta tanggal 22 Juni 1945', 'Pembukaan UUD NRI Tahun 1945 alinea keempat', 'Batang Tubuh UUD 1945 Pasal 29', 'Dekrit Presiden 5 Juli 1959', 'Tap MPRS No. XX/MPRS/1966'],
    'B', 'Rumusan Pancasila yang sah secara konstitusional terdapat pada alinea keempat Pembukaan UUD NRI Tahun 1945.'
  ),
  makeStandard('TWK', 'Nasionalisme', 'SEDANG',
    'Organisasi pergerakan nasional pertama di Indonesia yang menandai lahirnya Kebangkitan Nasional pada 20 Mei 1908 adalah...',
    ['Sarekat Islam', 'Indische Partij', 'Budi Utomo', 'Perhimpunan Indonesia', 'Taman Siswa'],
    'C', 'Budi Utomo didirikan pada 20 Mei 1908 oleh dr. Sutomo dan para pelajar STOVIA, diperingati sebagai Hari Kebangkitan Nasional.'
  ),
  makeStandard('TWK', 'Nasionalisme', 'MUDAH',
    'Kongres Pemuda II yang melahirkan ikrar Sumpah Pemuda diselenggarakan pada tanggal...',
    ['27–28 Oktober 1926', '27–28 Oktober 1928', '17–18 Agustus 1928', '20–21 Mei 1928', '1–2 Juni 1928'],
    'B', 'Kongres Pemuda II berlangsung di Jakarta pada 27–28 Oktober 1928 dan menghasilkan ikrar Sumpah Pemuda.'
  ),
  makeStandard('TWK', 'Integritas', 'SEDANG',
    'Nilai dasar (core values) ASN yang ditetapkan secara nasional oleh Pemerintah Indonesia adalah BerAKHLAK. Huruf "A" pertama pada akronim tersebut merujuk pada...',
    ['Adaptif', 'Akuntabel', 'Amanah', 'Aktif', 'Adil'],
    'B', 'BerAKHLAK merupakan singkatan dari Berorientasi Pelayanan, Akuntabel, Kompeten, Harmonis, Loyal, Adaptif, dan Kolaboratif.'
  ),
  makeStandard('TWK', 'Integritas', 'SEDANG',
    'Berdasarkan UU No. 20 Tahun 2001 tentang Pemberantasan Tindak Pidana Korupsi, setiap gratifikasi kepada pegawai negeri atau penyelenggara negara dianggap pemberian suap apabila...',
    ['Nilainya di bawah Rp1.000.000', 'Berhubungan dengan jabatannya dan berlawanan dengan kewajiban atau tugasnya', 'Diberikan pada saat hari raya keagamaan', 'Dilaporkan kepada KPK dalam waktu 30 hari kerja', 'Diberikan oleh anggota keluarga inti'],
    'B', 'Pasal 12B UU Tipikor menyatakan gratifikasi dianggap suap jika berhubungan dengan jabatan dan berlawanan dengan kewajiban/tugas penerima.'
  ),
  makeStandard('TWK', 'Bela Negara', 'MUDAH',
    'Kewajiban sekaligus hak setiap warga negara untuk ikut serta dalam upaya pembelaan negara diatur dalam UUD NRI Tahun 1945 pada...',
    ['Pasal 27 ayat (1)', 'Pasal 27 ayat (2)', 'Pasal 27 ayat (3)', 'Pasal 28A', 'Pasal 31 ayat (1)'],
    'C', 'Pasal 27 ayat (3) berbunyi: "Setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara."'
  ),
  makeStandard('TWK', 'Bela Negara', 'SEDANG',
    'Sistem pertahanan dan keamanan negara Indonesia yang menempatkan TNI dan Polri sebagai kekuatan utama serta rakyat sebagai kekuatan pendukung disebut...',
    ['Sistem Pertahanan Terpadu', 'Sishankamrata (Sistem Pertahanan dan Keamanan Rakyat Semesta)', 'Sistem Keamanan Kolektif', 'Sistem Bela Negara Wajib', 'Sistem Pertahanan Wilayah'],
    'B', 'Pasal 30 ayat (2) UUD 1945 menetapkan Sishankamrata dengan TNI dan Polri sebagai kekuatan utama dan rakyat sebagai kekuatan pendukung.'
  ),
  makeStandard('TWK', 'Pilar Negara', 'SEDANG',
    'Lembaga negara yang berwenang menguji undang-undang terhadap Undang-Undang Dasar serta memutus sengketa kewenangan lembaga negara adalah...',
    ['Mahkamah Agung', 'Mahkamah Konstitusi', 'Komisi Yudisial', 'Dewan Perwakilan Rakyat', 'Majelis Permusyawaratan Rakyat'],
    'B', 'Sesuai Pasal 24C ayat (1) UUD NRI Tahun 1945, Mahkamah Konstitusi berwenang menguji UU terhadap UUD (judicial review).'
  ),
  makeStandard('TWK', 'Pilar Negara', 'SULIT',
    'Dalam sistem ketatanegaraan Indonesia pasca-amandemen UUD 1945, wewenang menguji peraturan perundang-undangan di bawah undang-undang terhadap undang-undang dimiliki oleh...',
    ['Mahkamah Konstitusi', 'Mahkamah Agung', 'Komisi Yudisial', 'Kementerian Hukum dan HAM', 'DPR RI'],
    'B', 'Pasal 24A ayat (1) UUD 1945 memberikan kewenangan pengujian peraturan di bawah UU terhadap UU kepada Mahkamah Agung.'
  ),
  makeStandard('TWK', 'Pilar Negara', 'SEDANG',
    'Semboyan Bhinneka Tunggal Ika yang tercantum pada lambang negara Garuda Pancasila berasal dari kitab...',
    ['Negarakertagama karya Mpu Prapanca', 'Sutasoma karya Mpu Tantular', 'Arjunawiwaha karya Mpu Kanwa', 'Pararaton', 'Bharatayuddha karya Mpu Sedah'],
    'B', 'Frasa "Bhinneka Tunggal Ika Tan Hana Dharma Mangrwa" berasal dari Kakawin Sutasoma gubahan Mpu Tantular pada masa Majapahit.'
  ),
  makeStandard('TWK', 'Bahasa Negara', 'MUDAH',
    'Manakah penulisan kata baku yang sesuai dengan Kamus Besar Bahasa Indonesia (KBBI) dan EYD V?',
    ['Analisa, apotik, resiko', 'Analisis, apotek, risiko', 'Analisis, apotik, risiko', 'Analisa, apotek, resiko', 'Analisis, apotek, resiko'],
    'B', 'Bentuk baku menurut KBBI adalah analisis, apotek, dan risiko.'
  ),
  makeStandard('TWK', 'Bahasa Negara', 'SEDANG',
    'Penggunaan tanda baca koma yang tepat pada kalimat berikut adalah...',
    ['Meskipun hujan deras, ia tetap berangkat ke kantor tepat waktu.', 'Meskipun hujan deras ia tetap berangkat, ke kantor tepat waktu.', 'Ia tetap berangkat ke kantor, meskipun hujan deras.', 'Meskipun, hujan deras ia tetap berangkat ke kantor tepat waktu.', 'Ia tetap berangkat ke kantor tepat waktu, karena hujan deras.'],
    'A', 'Tanda koma dipakai untuk memisahkan anak kalimat yang mendahului induk kalimatnya.'
  ),
  makeStandard('TWK', 'Bahasa Negara', 'SEDANG',
    'Kalimat manakah yang merupakan kalimat efektif?',
    ['Bagi semua peserta ujian diharapkan hadir tepat waktu.', 'Para hadirin sekalian dimohon untuk berdiri.', 'Peserta ujian diharapkan hadir tepat waktu.', 'Untuk mempersingkat waktu, marilah kita mulai acara ini.', 'Surat tersebut sudah saya kirimkan kembali ulang kemarin.'],
    'C', 'Kalimat C hemat, jelas subjek dan predikatnya, serta tidak mengandung pleonasme maupun kata depan yang mengganggu subjek.'
  ),
  makeStandard('TWK', 'Bahasa Negara', 'SULIT',
    'Penulisan gabungan kata yang benar menurut EYD V adalah...',
    ['Bertanggungjawab, kerjasama, tanda tangan', 'Bertanggung jawab, kerja sama, tanda tangan', 'Bertanggung jawab, kerjasama, tandatangan', 'Bertanggungjawab, kerja sama, tandatangan', 'Ber tanggung jawab, kerja sama, tanda tangan'],
    'B', 'Gabungan kata yang hanya mendapat awalan atau akhiran tetap ditulis terpisah: bertanggung jawab, kerja sama, tanda tangan.'
  ),
  makeStandard('TWK', 'Nasionalisme', 'SEDANG',
    'Deklarasi Djuanda tanggal 13 Desember 1957 memiliki arti strategis bagi NKRI karena...',
    ['Menetapkan batas darat Indonesia dengan Malaysia', 'Menyatakan laut di antara pulau-pulau Indonesia sebagai satu kesatuan wilayah kedaulatan (Wawasan Nusantara)', 'Mengakhiri sistem demokrasi liberal di Indonesia', 'Menetapkan Jakarta sebagai ibu kota negara', 'Mengakui kedaulatan RI oleh Belanda'],
    'B', 'Deklarasi Djuanda menegaskan prinsip negara kepulauan (archipelagic state) bahwa laut antar-pulau adalah pemersatu, bukan pemisah.'
  ),
  makeStandard('TWK', 'Pilar Negara', 'SEDANG',
    'Sikap menjunjung tinggi persamaan derajat, tidak semena-mena terhadap orang lain, dan gemar melakukan kegiatan kemanusiaan merupakan pengamalan Pancasila sila...',
    ['Pertama', 'Kedua', 'Ketiga', 'Keempat', 'Kelima'],
    'B', 'Butir-butir tersebut merupakan pengamalan Sila Kedua: Kemanusiaan yang Adil dan Beradab.'
  ),
  makeStandard('TWK', 'Pilar Negara', 'MUDAH',
    'Mengutamakan musyawarah dalam mengambil keputusan untuk kepentingan bersama merupakan implementasi Pancasila sila...',
    ['Kedua', 'Ketiga', 'Keempat', 'Kelima', 'Pertama'],
    'C', 'Musyawarah untuk mufakat merupakan inti dari Sila Keempat: Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan.'
  ),
  makeStandard('TWK', 'Integritas', 'SEDANG',
    'Berdasarkan UU No. 20 Tahun 2023 tentang Aparatur Sipil Negara, asas netralitas ASN mengandung makna bahwa setiap pegawai ASN...',
    ['Dilarang menggunakan hak pilih pada Pemilu', 'Tidak berpihak dari segala bentuk pengaruh manapun dan tidak memihak kepada kepentingan lain di luar kepentingan bangsa dan negara', 'Wajib mengikuti kegiatan organisasi politik tertentu', 'Hanya melayani masyarakat dari daerah asalnya', 'Bebas berkampanye di media sosial di luar jam kerja'],
    'B', 'Asas netralitas mewajibkan ASN bebas dari intervensi politik dan tidak berpihak kepada kepentingan golongan atau partai politik.'
  ),
  makeStandard('TWK', 'Bela Negara', 'SEDANG',
    'Lima nilai dasar Bela Negara meliputi cinta tanah air, sadar berbangsa dan bernegara, setia pada Pancasila, rela berkorban, serta...',
    ['Memiliki kekayaan ekonomi yang kuat', 'Memiliki kemampuan awal bela negara', 'Menguasai bahasa asing secara fasih', 'Menjadi anggota militer aktif', 'Tinggal di wilayah perbatasan negara'],
    'B', 'Nilai kelima Bela Negara adalah memiliki kemampuan awal bela negara baik secara psikis maupun fisik.'
  ),
  makeStandard('TWK', 'Pilar Negara', 'SULIT',
    'Perubahan (amandemen) UUD 1945 telah dilakukan sebanyak empat kali oleh MPR pada kurun waktu...',
    ['1998–2001', '1999–2002', '2000–2003', '1999–2004', '1998–2002'],
    'B', 'Amandemen UUD 1945 dilakukan empat kali berturut-turut pada tahun 1999, 2000, 2001, dan 2002.'
  ),
  makeStandard('TWK', 'Pilar Negara', 'SEDANG',
    'Pasal 37 ayat (5) UUD NRI Tahun 1945 menetapkan ketentuan khusus yang tidak dapat dilakukan perubahan, yaitu mengenai...',
    ['Masa jabatan Presiden', 'Bentuk Negara Kesatuan Republik Indonesia', 'Susunan keanggotaan MPR', 'Sistem pemilihan kepala daerah', 'Jumlah kementerian negara'],
    'B', 'Pasal 37 ayat (5) menyatakan: "Khusus mengenai bentuk Negara Kesatuan Republik Indonesia tidak dapat dilakukan perubahan."'
  ),
  makeStandard('TWK', 'Nasionalisme', 'SEDANG',
    'Tujuan negara Indonesia yang berkaitan dengan politik luar negeri bebas aktif tercantum dalam Pembukaan UUD 1945 alinea keempat, yaitu...',
    ['Melindungi segenap bangsa Indonesia', 'Memajukan kesejahteraan umum', 'Mencerdaskan kehidupan bangsa', 'Ikut melaksanakan ketertiban dunia yang berdasarkan kemerdekaan, perdamaian abadi, dan keadilan sosial', 'Mewujudkan kedaulatan rakyat'],
    'D', 'Tujuan keempat dalam Pembukaan UUD 1945 menjadi landasan konstitusional politik luar negeri bebas aktif Indonesia.'
  ),
  makeStandard('TWK', 'Integritas', 'SULIT',
    'Seorang pejabat pengadaan barang menolak tawaran komisi dari vendor meskipun tidak ada pihak lain yang mengetahui. Tindakan tersebut paling mencerminkan dimensi integritas berupa...',
    ['Keberanian administratif', 'Kejujuran dan konsistensi antara nilai moral dengan tindakan', 'Efisiensi anggaran semata', 'Kepatuhan formal karena pengawasan', 'Loyalitas kepada atasan'],
    'B', 'Integritas sejati terlihat dari konsistensi bertindak sesuai nilai etik dan hukum bahkan ketika tidak diawasi.'
  ),
  makeStandard('TWK', 'Bahasa Negara', 'SEDANG',
    'Ide pokok paragraf yang kalimat utamanya terletak di awal sekaligus ditegaskan kembali di akhir paragraf disebut paragraf...',
    ['Deduktif', 'Induktif', 'Campuran (Deduktif-Induktif)', 'Ineratif', 'Naratif'],
    'C', 'Paragraf campuran menempatkan gagasan utama di awal paragraf lalu mempertegasnya kembali di kalimat penutup.'
  ),
  makeStandard('TWK', 'Bela Negara', 'MUDAH',
    'Contoh nyata implementasi bela negara bagi seorang ASN di bidang pelayanan digital adalah...',
    ['Menunda pembaruan sistem agar pekerjaan lebih santai', 'Menjaga kerahasiaan data pribadi masyarakat dan mencegah kebocoran informasi negara', 'Menggunakan perangkat kantor untuk kepentingan pribadi', 'Membagikan dokumen internal di grup publik', 'Menolak inovasi teknologi baru'],
    'B', 'Melindungi data publik dan keamanan informasi instansi adalah wujud nyata bela negara non-fisik di era digital.'
  ),
  makeStandard('TWK', 'Pilar Negara', 'SEDANG',
    'Dalam hierarki peraturan perundang-undangan menurut UU No. 12 Tahun 2011, kedudukan Peraturan Pemerintah (PP) berada tepat di bawah...',
    ['UUD NRI Tahun 1945', 'Ketetapan MPR', 'Undang-Undang / Peraturan Pemerintah Pengganti Undang-Undang (Perppu)', 'Peraturan Presiden', 'Peraturan Daerah Provinsi'],
    'C', 'Urutan hierarki: UUD 1945 -> Tap MPR -> UU/Perppu -> PP -> Perpres -> Perda Provinsi -> Perda Kab/Kota.'
  ),
  makeStandard('TWK', 'Nasionalisme', 'SEDANG',
    'Sidang BPUPKI pertama (29 Mei – 1 Juni 1945) secara khusus membahas tentang...',
    ['Rancangan Undang-Undang Dasar', 'Dasar Negara Indonesia Merdeka', 'Pembentukan Tentara Nasional', 'Pemilihan Presiden dan Wakil Presiden', 'Pembagian wilayah provinsi'],
    'B', 'Sidang BPUPKI pertama membahas rumusan dasar negara, sedangkan sidang kedua membahas rancangan UUD.'
  ),
  makeStandard('TWK', 'Bahasa Negara', 'SEDANG',
    'Penulisan gelar akademik yang tepat sesuai kaidah EYD V adalah...',
    ['Dr. Hendra Wijaya, S.Kom., M.T.', 'Dr Hendra Wijaya S.Kom M.T', 'Dr. Hendra Wijaya S.Kom., M.T', 'Dr., Hendra Wijaya, S.Kom, M.T.', 'DR. Hendra Wijaya, S.kom., M.t.'],
    'A', 'Gelar di depan nama diikuti titik, antara nama dan gelar belakang dipisah koma, dan antar gelar belakang dipisah koma.'
  ),
  makeStandard('TWK', 'Integritas', 'MUDAH',
    'Laporan Harta Kekayaan Penyelenggara Negara (LHKPN) merupakan instrumen pencegahan korupsi yang dikelola oleh...',
    ['Badan Pemeriksa Keuangan (BPK)', 'Komisi Pemberantasan Korupsi (KPK)', 'Ombudsman RI', 'Kementerian Keuangan', 'Badan Kepegawaian Negara (BKN)'],
    'B', 'LHKPN dikelola dan diverifikasi oleh KPK sebagai mekanisme transparansi dan akuntabilitas penyelenggara negara.'
  ),
];

// 35 SOAL TIU (Tes Intelegensi Umum)
const TIU_QUESTIONS: SeedQuestion[] = [
  makeStandard('TIU', 'Verbal - Analogi', 'MUDAH',
    'DOKTER : STETOSKOP = ... : ...',
    ['Petani : Sawah', 'Montir : Kunci Inggris', 'Guru : Murid', 'Hakim : Pengadilan', 'Penulis : Buku'],
    'B', 'Hubungan profesi dan alat kerja utamanya: Dokter menggunakan stetoskop, montir menggunakan kunci inggris.'
  ),
  makeStandard('TIU', 'Verbal - Analogi', 'SEDANG',
    'HUMIDITAS : KELEMBAPAN = ... : ...',
    ['Velocitas : Kecepatan', 'Kapasitas : Volume Air', 'Intensitas : Cahaya', 'Gravitasi : Planet', 'Densitas : Suhu'],
    'A', 'Hubungan sinonim istilah ilmiah dengan padanan Indonesianya: humiditas = kelembapan, velocitas = kecepatan.'
  ),
  makeStandard('TIU', 'Verbal - Analogi', 'SEDANG',
    'OMBAK : PANTAI = ... : ...',
    ['Tebing : Jurang', 'Angin : Baling-baling', 'Api : Bara', 'Hujan : Awan', 'Akar : Tanah'],
    'B', 'Hubungan fenomena alam yang menerpa/menggerakkan objek: ombak menerpa pantai, angin menerpa/menggerakkan baling-baling.'
  ),
  makeStandard('TIU', 'Verbal - Silogisme', 'SEDANG',
    'Semua peserta SKD yang lolos ambang batas berhak mengikuti SKB. Sebagian peserta dari Instansi X tidak lolos ambang batas. Simpulan yang tepat adalah...',
    ['Semua peserta Instansi X tidak mengikuti SKB', 'Sebagian peserta Instansi X tidak berhak mengikuti SKB', 'Semua peserta yang mengikuti SKB berasal dari Instansi X', 'Sebagian peserta yang lolos ambang batas tidak mengikuti SKB', 'Tidak ada peserta Instansi X yang lolos ambang batas'],
    'B', 'Karena sebagian peserta Instansi X tidak lolos ambang batas, maka sebagian peserta tersebut tidak memenuhi syarat untuk mengikuti SKB.'
  ),
  makeStandard('TIU', 'Verbal - Silogisme', 'SEDANG',
    'Jika anggaran disetujui, maka proyek digitalisasi arsip dimulai bulan depan. Proyek digitalisasi arsip tidak dimulai bulan depan. Kesimpulan yang sah adalah...',
    ['Anggaran disetujui sebagian', 'Anggaran tidak disetujui', 'Proyek dibatalkan selamanya', 'Anggaran sedang ditinjau ulang', 'Tidak dapat disimpulkan'],
    'B', 'Modus Tollens: (P -> Q) dan ~Q, maka disimpulkan ~P (Anggaran tidak disetujui).'
  ),
  makeStandard('TIU', 'Verbal - Silogisme', 'SULIT',
    'Semua pegawai divisi IT menguasai basis data. Beberapa pegawai divisi IT adalah analis keamanan siber. Simpulan yang pasti benar adalah...',
    ['Semua analis keamanan siber berada di divisi IT', 'Beberapa analis keamanan siber menguasai basis data', 'Semua yang menguasai basis data adalah analis keamanan siber', 'Tidak ada analis keamanan siber yang menguasai basis data', 'Sebagian pegawai divisi IT tidak menguasai basis data'],
    'B', 'Irisan antara divisi IT dan analis keamanan siber pasti termasuk himpunan yang menguasai basis data.'
  ),
  makeStandard('TIU', 'Verbal - Analitis', 'SEDANG',
    'Lima pelamar (A, B, C, D, E) mengantre verifikasi berkas. A berada tepat di depan C. D berada di urutan paling belakang. B berada di depan A, tetapi bukan urutan pertama. Siapakah yang berada di urutan pertama?',
    ['A', 'B', 'C', 'D', 'E'],
    'E', 'Urutan dari depan: D paling belakang (5). B di depan A dan A tepat di depan C (B-A-C). Karena B bukan urutan pertama, maka E wajib di urutan 1: E-B-A-C-D.'
  ),
  makeStandard('TIU', 'Verbal - Analitis', 'SULIT',
    'Dalam rapat koordinasi meja bundar berisi 4 pejabat (P, Q, R, S): P duduk berhadapan dengan R. Q duduk di sebelah kanan P. Siapakah yang duduk di sebelah kiri P?',
    ['Q', 'R', 'S', 'P', 'Tidak dapat ditentukan'],
    'C', 'Pada meja bundar 4 orang, jika R di depan P dan Q di kanan P, maka satu-satunya kursi tersisa di kiri P ditempati oleh S.'
  ),
  makeStandard('TIU', 'Numerik - Deret', 'MUDAH',
    'Tentukan bilangan berikutnya dari deret: 4, 9, 16, 25, 36, ...',
    ['45', '47', '49', '52', '54'],
    'C', 'Deret bilangan kuadrat: 2², 3², 4², 5², 6², selanjutnya 7² = 49.'
  ),
  makeStandard('TIU', 'Numerik - Deret', 'SEDANG',
    'Lanjutkan deret berikut: 2, 5, 11, 23, 47, ...',
    ['91', '93', '95', '97', '99'],
    'C', 'Pola: dikali 2 lalu ditambah 1. (47 × 2) + 1 = 95.'
  ),
  makeStandard('TIU', 'Numerik - Deret', 'SEDANG',
    'Tentukan angka berikutnya: 100, 95, 85, 70, 50, ...',
    ['20', '25', '30', '35', '40'],
    'B', 'Selisih berturut-turut: -5, -10, -15, -20, maka berikutnya -25 -> 50 - 25 = 25.'
  ),
  makeStandard('TIU', 'Numerik - Deret', 'SULIT',
    'Tentukan dua angka selanjutnya dari deret larik: 3, 20, 6, 17, 12, 14, 24, ...',
    ['11 dan 48', '10 dan 48', '11 dan 36', '12 dan 48', '10 dan 36'],
    'A', 'Dua deret selang-seling: (3, 6, 12, 24 -> ×2 = 48) dan (20, 17, 14 -> -3 = 11). Maka selanjutnya 11 dan 48.'
  ),
  makeStandard('TIU', 'Numerik - Berhitung', 'MUDAH',
    'Hasil dari 25% dari 480 ditambah 15% dari 200 adalah...',
    ['130', '140', '150', '160', '170'],
    'C', '25% × 480 = 120; 15% × 200 = 30. Total = 120 + 30 = 150.'
  ),
  makeStandard('TIU', 'Numerik - Berhitung', 'SEDANG',
    'Jika 3x + 7 = 28, maka nilai dari 5x - 4 adalah...',
    ['29', '31', '33', '35', '37'],
    'B', '3x = 21 -> x = 7. Maka 5(7) - 4 = 35 - 4 = 31.'
  ),
  makeStandard('TIU', 'Numerik - Berhitung', 'SEDANG',
    'Hasil dari (0,75 × 16) + (2/5 × 45) adalah...',
    ['26', '28', '30', '32', '34'],
    'C', '0,75 × 16 = 12 dan 2/5 × 45 = 18. Jumlah = 12 + 18 = 30.'
  ),
  makeStandard('TIU', 'Numerik - Perbandingan Kuantitatif', 'SEDANG',
    'Diketahui X = 3/8 dan Y = 37,5%. Hubungan yang tepat antara X dan Y adalah...',
    ['X > Y', 'X < Y', 'X = Y', 'X = 2Y', 'Tidak dapat ditentukan'],
    'C', '3/8 = 0,375 = 37,5%. Jadi X = Y.'
  ),
  makeStandard('TIU', 'Numerik - Perbandingan Kuantitatif', 'SULIT',
    'Jika a adalah bilangan bulat negatif dan b adalah bilangan bulat positif, maka hubungan antara P = a × b dan Q = b - a adalah...',
    ['P > Q', 'P < Q', 'P = Q', 'P + Q = 0', 'Hubungan tidak dapat ditentukan'],
    'B', 'Karena a < 0 dan b > 0, maka P = a × b selalu negatif, sedangkan Q = b - a = b + |a| selalu positif. Jadi P < Q.'
  ),
  makeStandard('TIU', 'Numerik - Soal Cerita', 'SEDANG',
    'Sebuah proyek renovasi gedung dapat diselesaikan oleh 12 pekerja dalam waktu 20 hari. Jika proyek harus selesai dalam 15 hari, berapa jumlah pekerja tambahan yang dibutuhkan?',
    ['3 orang', '4 orang', '5 orang', '6 orang', '16 orang'],
    'B', 'Perbandingan berbalik nilai: 12 × 20 = P × 15 -> P = 240/15 = 16 pekerja. Tambahan = 16 - 12 = 4 orang.'
  ),
  makeStandard('TIU', 'Numerik - Soal Cerita', 'SEDANG',
    'Sebuah kendaraan dinas menempuh jarak 180 km dengan kecepatan rata-rata 60 km/jam. Jika berangkat pukul 07.45 WIB dan istirahat 15 menit di perjalanan, pukul berapa kendaraan tiba?',
    ['10.45 WIB', '11.00 WIB', '11.15 WIB', '11.30 WIB', '10.30 WIB'],
    'B', 'Waktu tempuh = 180/60 = 3 jam. Total waktu termasuk istirahat = 3 jam 15 menit. 07.45 + 3 jam 15 menit = 11.00 WIB.'
  ),
  makeStandard('TIU', 'Numerik - Soal Cerita', 'SEDANG',
    'Harga sebuah printer kantor Rp2.500.000 mendapatkan diskon 20%, kemudian dikenakan PPN 11% dari harga setelah diskon. Berapa harga akhir yang harus dibayar?',
    ['Rp2.200.000', 'Rp2.220.000', 'Rp2.250.000', 'Rp2.275.000', 'Rp2.300.000'],
    'B', 'Setelah diskon 20%: Rp2.500.000 × 0,8 = Rp2.000.000. Ditambah PPN 11%: Rp2.000.000 × 1,11 = Rp2.220.000.'
  ),
  makeStandard('TIU', 'Numerik - Soal Cerita', 'SULIT',
    'Rata-rata nilai tryout 9 peserta adalah 380. Setelah 1 peserta baru bergabung, rata-rata menjadi 385. Berapakah nilai peserta baru tersebut?',
    ['415', '420', '425', '430', '435'],
    'D', 'Total awal = 9 × 380 = 3.420. Total baru = 10 × 385 = 3.850. Nilai peserta baru = 3.850 - 3.420 = 430.'
  ),
  makeStandard('TIU', 'Numerik - Soal Cerita', 'SEDANG',
    'Perbandingan usia Rina dan Dodi adalah 3 : 5. Jika selisih usia mereka 8 tahun, berapakah jumlah usia keduanya?',
    ['24 tahun', '28 tahun', '32 tahun', '36 tahun', '40 tahun'],
    'C', 'Selisih rasio = 5 - 3 = 2 bagian = 8 tahun -> 1 bagian = 4 tahun. Jumlah rasio = 8 bagian = 8 × 4 = 32 tahun.'
  ),
  makeStandard('TIU', 'Numerik - Berhitung', 'MUDAH',
    'Nilai dari √196 + √225 - √81 adalah...',
    ['18', '20', '22', '24', '26'],
    'B', '14 + 15 - 9 = 20.'
  ),
  makeStandard('TIU', 'Numerik - Deret', 'SEDANG',
    'Huruf selanjutnya pada deret berikut: A, C, F, J, O, ...',
    ['T', 'U', 'V', 'W', 'S'],
    'B', 'Selisih urutan huruf: +2 (C), +3 (F), +4 (J), +5 (O), berikutnya +6 -> huruf ke-(15+6) = 21 yaitu U.'
  ),
  makeStandard('TIU', 'Verbal - Analogi', 'MUDAH',
    'PENULIS : NASKAH = ARSITEK : ...',
    ['Batu bata', 'Cetak biru (blueprint)', 'Kontraktor', 'Gedung tua', 'Penggaris'],
    'B', 'Hubungan profesi dan rancangan/karya tertulis yang dihasilkannya.'
  ),
  makeStandard('TIU', 'Verbal - Silogisme', 'SEDANG',
    'Tidak ada pegawai yang terlambat diperbolehkan mengikuti apel pagi. Budi mengikuti apel pagi. Simpulan yang tepat adalah...',
    ['Budi mungkin terlambat', 'Budi tidak terlambat', 'Budi adalah pemimpin apel', 'Semua pegawai tidak terlambat', 'Budi datang paling awal'],
    'B', 'Jika terlambat -> tidak boleh ikut apel. Karena Budi ikut apel, maka Budi pasti tidak terlambat.'
  ),
  makeStandard('TIU', 'Numerik - Perbandingan Kuantitatif', 'SEDANG',
    'Sebuah persegi memiliki keliling 40 cm. Luas persegi tersebut adalah P. Sebuah persegi panjang berukuran 12 cm × 8 cm memiliki luas Q. Maka...',
    ['P > Q', 'P < Q', 'P = Q', 'P = Q + 10', 'Tidak dapat ditentukan'],
    'A', 'Sisi persegi = 40/4 = 10 cm -> P = 100 cm². Q = 12 × 8 = 96 cm². Jadi P > Q.'
  ),
  makeStandard('TIU', 'Numerik - Soal Cerita', 'SEDANG',
    'Sebuah mesin fotokopi mampu mencetak 45 lembar dalam 3 menit. Berapa lembar yang dicetak dalam 12 menit?',
    ['150 lembar', '165 lembar', '180 lembar', '195 lembar', '210 lembar'],
    'C', 'Perbandingan senilai: (12/3) × 45 = 4 × 45 = 180 lembar.'
  ),
  makeStandard('TIU', 'Figural - Penalaran Spasial', 'SEDANG',
    'Sebuah kubus memiliki 6 sisi yang masing-masing dicat berbeda. Jika jaring-jaring kubus berbentuk huruf T dengan baris atas (1-2-3) dan kolom tengah ke bawah (2-4-5-6), sisi manakah yang berhadapan dengan sisi 2?',
    ['Sisi 1', 'Sisi 3', 'Sisi 4', 'Sisi 5', 'Sisi 6'],
    'D', 'Pada deret lurus 4 sisi (2-4-5-6), sisi yang berjarak satu sel saling berhadapan: 2 berhadapan dengan 5, dan 4 berhadapan dengan 6.'
  ),
  makeStandard('TIU', 'Figural - Pola Rotasi', 'SEDANG',
    'Sebuah jarum penunjuk mula-mula menghadap ke Utara (0°). Jarum diputar 90° searah jarum jam, lalu 180° berlawanan arah jarum jam, kemudian 45° searah jarum jam. Ke arah mana jarum menghadap sekarang?',
    ['Barat Laut', 'Timur Laut', 'Barat Daya', 'Tenggara', 'Selatan'],
    'A', '0° + 90° - 180° + 45° = -45° = 315° (Barat Laut).'
  ),
  makeStandard('TIU', 'Figural - Klasifikasi Pola', 'MUDAH',
    'Dari lima bangun datar berikut: Persegi, Persegi Panjang, Belah Ketupat, Trapesium, dan Lingkaran. Manakah yang memiliki sifat berbeda secara geometris dari keempat lainnya?',
    ['Persegi', 'Persegi Panjang', 'Belah Ketupat', 'Trapesium', 'Lingkaran'],
    'E', 'Empat bangun pertama adalah poligon segi empat (memiliki sudut dan sisi lurus), sedangkan lingkaran bukan poligon.'
  ),
  makeStandard('TIU', 'Verbal - Analitis', 'SULIT',
    'Jadwal piket lab komputer: Senin–Jumat diisi 1 orang per hari (F, G, H, I, J). G piket tepat sehari setelah F. I piket pada hari Rabu. J tidak piket di hari Jumat. Jika F piket hari Senin, siapa yang piket hari Jumat?',
    ['F', 'G', 'H', 'I', 'J'],
    'C', 'Senin = F, Selasa = G, Rabu = I. Tersisa Kamis dan Jumat untuk H dan J. Karena J tidak di Jumat, maka Kamis = J dan Jumat = H.'
  ),
  makeStandard('TIU', 'Numerik - Berhitung', 'SEDANG',
    'Jika 2^x = 64, maka nilai x² - 2x adalah...',
    ['18', '20', '24', '28', '32'],
    'C', '2^6 = 64 -> x = 6. Maka 6² - 2(6) = 36 - 12 = 24.'
  ),
  makeStandard('TIU', 'Numerik - Deret', 'SEDANG',
    'Tentukan angka berikutnya: 1, 1, 2, 3, 5, 8, 13, 21, ...',
    ['30', '32', '34', '36', '38'],
    'C', 'Deret Fibonacci (jumlah dua suku sebelumnya): 13 + 21 = 34.'
  ),
  makeStandard('TIU', 'Numerik - Soal Cerita', 'SULIT',
    'Dalam sebuah kotak terdapat 4 bola merah dan 6 bola biru. Jika diambil 1 bola secara acak, peluang terambil bola merah adalah...',
    ['0,2', '0,3', '0,4', '0,5', '0,6'],
    'C', 'Peluang = 4 / (4 + 6) = 4/10 = 0,4.'
  ),
];

// 45 SOAL TKP (Tes Karakteristik Pribadi - Skala 1..5 per opsi)
const TKP_QUESTIONS: SeedQuestion[] = [
  makeTkp('Pelayanan Publik', 'SEDANG',
    'Seorang warga datang dengan nada emosi karena pengurusan suratnya tertunda akibat berkas belum lengkap. Sebagai petugas loket, sikap terbaik Anda adalah...',
    [
      'Tetap tenang, mendengarkan keluhannya dengan empati, lalu menjelaskan kekurangan berkas dan langkah pelengkapannya secara jelas',
      'Meminta warga tersebut menurunkan nada bicaranya terlebih dahulu baru dilayani',
      'Langsung memanggil petugas keamanan agar antrean lain tidak terganggu',
      'Menjelaskan singkat bahwa itu kesalahan pemohon sendiri karena tidak membaca syarat',
      'Menyerahkan urusan tersebut kepada rekan kerja di loket sebelah',
    ],
    [5, 3, 2, 1, 4],
    'Pelayanan publik prima mengedepankan ketenangan, empati, dan solusi konkret tanpa terpancing emosi.'
  ),
  makeTkp('Pelayanan Publik', 'SEDANG',
    'Saat jam istirahat baru dimulai, seorang pemohon dari desa terpencil tiba di loket dan memohon bantuan legalisasi karena angkutan pulangnya hanya ada sore itu. Sikap Anda...',
    [
      'Menolak dengan sopan karena jam istirahat adalah hak pegawai',
      'Menyelesaikan layanannya terlebih dahulu jika prosesnya singkat, lalu melanjutkan istirahat',
      'Menyuruhnya menunggu satu jam hingga loket dibuka kembali',
      'Meminta rekan lain yang belum makan untuk menggantikan Anda',
      'Memberikan nomor antrean untuk besok pagi',
    ],
    [2, 5, 3, 4, 1],
    'Orientasi pelayanan publik yang tinggi ditunjukkan melalui empati dan fleksibilitas proporsional bagi warga yang membutuhkan.'
  ),
  makeTkp('Pelayanan Publik', 'MUDAH',
    'Instansi Anda baru meluncurkan sistem antrean daring, namun banyak warga lansia kesulitan menggunakannya. Inisiatif yang paling tepat adalah...',
    [
      'Membiarkan saja karena masyarakat harus terbiasa dengan digitalisasi',
      'Mengusulkan meja pendampingan khusus dan panduan visual sederhana bagi pemohon lansia atau difabel',
      'Meminta warga lansia membawa pendamping muda setiap kali mengurus berkas',
      'Kembali ke sistem manual sepenuhnya',
      'Mencatat keluhan tersebut tanpa tindak lanjut konkret',
    ],
    [1, 5, 3, 2, 4],
    'Inklusivitas pelayanan memastikan transformasi digital tetap ramah bagi kelompok rentan.'
  ),
  makeTkp('Pelayanan Publik', 'SEDANG',
    'Seorang kerabat dekat meminta Anda mempercepat penerbitan dokumennya dengan melewati antrean resmi. Respons Anda adalah...',
    [
      'Membantunya diam-diam agar hubungan keluarga tetap harmonis',
      'Menolak secara halus dan menjelaskan bahwa seluruh pemohon wajib mengikuti prosedur dan antrean yang setara',
      'Memintanya datang di luar jam kantor agar tidak dilihat warga lain',
      'Menyarankannya menghubungi atasan Anda langsung',
      'Memarahinya di depan loket agar menjadi contoh bagi yang lain',
    ],
    [1, 5, 2, 3, 4],
    'Integritas dan keadilan dalam pelayanan publik menolak segala bentuk nepotisme dan diskriminasi.'
  ),
  makeTkp('Pelayanan Publik', 'SEDANG',
    'Anda menemukan informasi persyaratan layanan di situs web instansi sudah kedaluwarsa sehingga membingungkan masyarakat. Langkah Anda...',
    [
      'Menunggu bagian humas menyadarinya sendiri',
      'Segera melaporkan ketidaksesuaian tersebut kepada pengelola situs beserta draf pembaruannya agar cepat diperbaiki',
      'Menjelaskan secara lisan hanya kepada warga yang bertanya di loket',
      'Memasang pengumuman tulisan tangan di kaca loket tanpa koordinasi',
      'Mengabaikannya karena bukan tugas pokok Anda',
    ],
    [2, 5, 4, 3, 1],
    'Proaktif memperbaiki kualitas informasi publik mencegah kesalahan berulang bagi masyarakat.'
  ),
  makeTkp('Pelayanan Publik', 'SULIT',
    'Sistem server pelayanan mengalami gangguan teknis selama 30 menit sementara ruang tunggu penuh. Tindakan paling tepat adalah...',
    [
      'Menutup loket tanpa memberi keterangan agar warga tidak bertanya terus',
      'Mengumumkan kondisi gangguan secara transparan, memperkirakan waktu pemulihan, dan tetap memeriksa kelengkapan berkas warga secara manual',
      'Meminta seluruh warga pulang dan datang kembali keesokan hari',
      'Menunggu di ruang belakang sampai server menyala kembali',
      'Menyalahkan vendor jaringan di depan masyarakat',
    ],
    [1, 5, 2, 3, 4],
    'Komunikasi transparan dan optimalisasi proses paralel menjaga kepercayaan publik saat kendala teknis.'
  ),
  makeTkp('Pelayanan Publik', 'SEDANG',
    'Warga memberikan apresiasi berupa amplop berisi uang setelah berkasnya selesai tepat waktu. Sikap Anda...',
    [
      'Menerimanya sebagai bentuk rezeki yang tidak diminta',
      'Menolak dengan sopan dan menegaskan bahwa pelayanan tersebut sudah menjadi kewajiban ASN tanpa biaya tambahan',
      'Menerimanya lalu membagikannya kepada rekan satu tim',
      'Menyuruh warga memasukkannya ke kotak amal pribadi',
      'Menerima dengan syarat tidak ada orang lain yang melihat',
    ],
    [2, 5, 3, 4, 1],
    'Penolakan gratifikasi secara santun menjaga marwah integritas pelayanan publik.'
  ),
  makeTkp('Pelayanan Publik', 'MUDAH',
    'Dalam menyusun standar operasional pelayanan (SOP) baru, masukan yang paling penting dijadikan acuan adalah...',
    [
      'Kenyamanan internal pegawai semata',
      'Kebutuhan kemudahan masyarakat, kepastian waktu, dan kepatuhan regulasi',
      'Meniru instansi lain tanpa penyesuaian kondisi lokal',
      'Mengurangi jam operasional loket',
      'Menambah tahapan verifikasi berlapis tanpa alasan jelas',
    ],
    [2, 5, 4, 1, 3],
    'SOP pelayanan publik harus berorientasi pada kepastian, kemudahan akses, dan kepatuhan hukum.'
  ),
  makeTkp('Jejaring Kerja', 'SEDANG',
    'Anda ditugaskan berkolaborasi dengan unit kerja lain yang belum pernah Anda kenal sebelumnya untuk menyelesaikan laporan lintas bidang. Langkah pertama Anda...',
    [
      'Menunggu unit lain menghubungi Anda terlebih dahulu',
      'Memperkenalkan diri, menyepakati tujuan bersama, pembagian peran, dan kanal komunikasi yang efektif',
      'Mengerjakan bagian Anda sendiri lalu mengirimkannya via email di hari terakhir',
      'Meminta atasan mengganti tim dengan rekan yang sudah akrab',
      'Hanya mengikuti instruksi tanpa memberi masukan',
    ],
    [2, 5, 3, 1, 4],
    'Jejaring kerja efektif dimulai dari inisiatif membangun komunikasi terbuka dan kejelasan peran.'
  ),
  makeTkp('Jejaring Kerja', 'SEDANG',
    'Terjadi perbedaan pendapat cukup tajam antara dua anggota tim Anda mengenai metode pelaksanaan program. Sebagai bagian dari tim, sikap Anda...',
    [
      'Memilih diam agar tidak terlibat konflik',
      'Memfasilitasi diskusi objektif dengan membandingkan kelebihan dan risiko masing-masing usulan berdasarkan data',
      'Mendukung pendapat rekan yang paling senior',
      'Melaporkan keduanya ke pimpinan agar segera ditegur',
      'Memaksakan pendapat Anda sendiri sebagai jalan tengah',
    ],
    [2, 5, 3, 1, 4],
    'Kolaborasi sehat menyelesaikan perbedaan melalui argumentasi berbasis data dan tujuan bersama.'
  ),
  makeTkp('Jejaring Kerja', 'MUDAH',
    'Rekan kerja dari divisi lain meminta data statistik yang Anda kelola untuk keperluan paparan pimpinan sore ini. Sikap Anda...',
    [
      'Menundanya hingga besok karena bukan prioritas divisi Anda',
      'Segera memverifikasi kewenangan permintaan dan mengirimkan data akurat secara cepat beserta penjelasannya',
      'Mengirimkan data mentah tanpa memeriksa keakuratannya',
      'Meminta surat resmi berlapis meskipun kondisi mendesak dan sudah diketahui atasan',
      'Menolak dengan alasan sedang sibuk',
    ],
    [2, 5, 3, 4, 1],
    'Responsivitas lintas unit dengan tetap menjaga akurasi memperkuat sinergi organisasi.'
  ),
  makeTkp('Jejaring Kerja', 'SULIT',
    'Dalam sebuah rapat koordinasi lintas instansi, mitra eksternal menyampaikan kritik keras terhadap lambatnya respons unit Anda. Sikap Anda...',
    [
      'Membela diri dan menyalahkan keterbatasan SDM unit Anda',
      'Menerima masukan dengan terbuka, mencatat kendala spesifik yang dialami mitra, dan menyepakati jadwal tindak lanjut',
      'Mengalihkan topik pembicaraan ke prestasi unit Anda',
      'Membalas dengan mengkritik balik kinerja instansi mitra',
      'Berdiam diri hingga rapat selesai',
    ],
    [2, 5, 3, 1, 4],
    'Sikap konstruktif terhadap kritik membangun kepercayaan jangka panjang dalam jejaring kerja.'
  ),
  makeTkp('Jejaring Kerja', 'SEDANG',
    'Rekan satu tim Anda mengalami musibah keluarga sehingga kesulitan menyelesaikan bagiannya menjelang tenggat waktu. Tindakan Anda...',
    [
      'Membiarkannya menanggung sendiri karena pembagian tugas sudah disepakati',
      'Berkoordinasi dengan tim untuk membagi sementara tugas mendesak tersebut agar target tim tetap tercapai',
      'Melaporkan keterlambatannya kepada atasan tanpa menawarkan solusi',
      'Menunda seluruh jadwal tim hingga ia kembali bekerja',
      'Mengambil alih seluruh tugasnya sendirian sambil mengeluh',
    ],
    [1, 5, 2, 3, 4],
    'Solidaritas tim yang terkoordinasi menjaga keberlangsungan target sekaligus empati antarrekan.'
  ),
  makeTkp('Jejaring Kerja', 'SEDANG',
    'Saat menghadiri seminar nasional mewakili instansi, cara terbaik memperluas jejaring kerja yang bermanfaat bagi organisasi adalah...',
    [
      'Duduk hanya bersama rekan dari instansi sendiri',
      'Aktif berdiskusi, bertukar praktik baik dengan peserta dari instansi lain, dan menjaga komunikasi pasca-acara',
      'Hanya mencatat materi lalu segera pulang',
      'Mengumpulkan kartu nama tanpa pernah menindaklanjuti',
      'Menggunakan waktu seminar untuk mengerjakan tugas pribadi',
    ],
    [2, 5, 4, 3, 1],
    'Jejaring kerja produktif dibangun lewat pertukaran gagasan dan tindak lanjut yang bermakna.'
  ),
  makeTkp('Jejaring Kerja', 'MUDAH',
    'Ketika proyek bersama berhasil meraih penghargaan, sikap yang mencerminkan semangat kolaborasi adalah...',
    [
      'Menonjolkan kontribusi pribadi agar cepat dipromosikan',
      'Mengapresiasi peran seluruh anggota tim dan mitra yang terlibat dalam keberhasilan tersebut',
      'Menganggap keberhasilan itu hal biasa tanpa apresiasi',
      'Hanya memuji pimpinan proyek',
      'Membandingkan kontribusi siapa yang paling sedikit',
    ],
    [1, 5, 3, 4, 2],
    'Mengakui kontribusi kolektif memperkuat rasa memiliki dan motivasi tim.'
  ),
  makeTkp('Sosial Budaya', 'SEDANG',
    'Anda ditempatkan di daerah baru yang memiliki adat istiadat dan bahasa daerah berbeda dari latar belakang Anda. Sikap yang paling tepat adalah...',
    [
      'Meminta pindah tugas ke daerah asal secepatnya',
      'Belajar memahami adat setempat, menghormati kearifan lokal, dan beradaptasi dalam komunikasi sehari-hari',
      'Hanya bergaul dengan sesama perantau dari daerah asal',
      'Menganggap budaya daerah asal lebih modern',
      'Menjalankan tugas kantor saja tanpa berinteraksi dengan warga lokal',
    ],
    [1, 5, 2, 1, 4], // wait: let's ensure unique 1..5!
    'Kemampuan adaptasi sosial budaya adalah modal utama ASN sebagai perekat bangsa.'
  ),
  makeTkp('Sosial Budaya', 'SEDANG',
    'Di lingkungan kantor terdapat rekan kerja dengan latar belakang agama berbeda yang sedang menjalankan ibadah puasa. Sikap Anda...',
    [
      'Menghormati dengan menjaga etika makan/minum secara wajar dan saling mendukung kenyamanan kerja bersama',
      'Meminta aturan kantor melarang siapa pun makan di seluruh gedung',
      'Tidak peduli dan sengaja makan di depan meja rekan tersebut',
      'Menghindari berkomunikasi dengannya selama bulan puasa',
      'Menganggap hal tersebut urusan pribadi sehingga tidak perlu tenggang rasa',
    ],
    [5, 3, 1, 2, 4],
    'Toleransi aktif diwujudkan melalui saling menghormati secara wajar dan harmonis.'
  ),
  makeTkp('Sosial Budaya', 'SULIT',
    'Dalam rapat warga terkait kegiatan sosial di lingkungan tempat tinggal, muncul perdebatan bernuansa stereotip antarsuku. Tindakan Anda...',
    [
      'Ikut membela kelompok yang berasal dari suku Anda',
      'Melerai dengan tenang dan mengajak semua pihak fokus pada tujuan sosial bersama tanpa membawa identitas suku',
      'Keluar dari rapat karena suasana tidak nyaman',
      'Merekam perdebatan tersebut untuk diunggah ke media sosial',
      'Diam saja agar tidak dimusuhi tetangga',
    ],
    [2, 5, 3, 1, 4],
    'ASN berperan sebagai perekat dan pemersatu bangsa yang meredam sentimen primordial.'
  ),
  makeTkp('Sosial Budaya', 'MUDAH',
    'Seorang rekan kerja baru berasal dari luar pulau dan tampak canggung berbaur saat istirahat. Sikap Anda...',
    [
      'Menyapa dengan ramah, memperkenalkannya kepada rekan lain, dan membantunya mengenal lingkungan sekitar',
      'Menunggu ia menyapa terlebih dahulu',
      'Membiarkannya karena nanti juga terbiasa sendiri',
      'Mengajaknya bicara hanya jika ada urusan pekerjaan',
      'Bercanda mengenai logat bicaranya',
    ],
    [5, 3, 2, 4, 1],
    'Inklusivitas sosial menciptakan lingkungan kerja yang aman, hangat, dan produktif.'
  ),
  makeTkp('Sosial Budaya', 'SEDANG',
    'Program sosialisasi kesehatan di desa adat kurang mendapat respons karena penyampaian terlalu kaku. Pendekatan sosial budaya yang tepat adalah...',
    [
      'Memaksakan warga hadir dengan ancaman sanksi administratif',
      'Melibatkan tokoh adat dan tokoh masyarakat setempat untuk menyampaikan pesan dengan bahasa dan pendekatan yang akrab',
      'Menghentikan program dan melaporkannya gagal',
      'Tetap menggunakan cara lama karena sudah sesuai juknis pusat',
      'Membagikan brosur saja tanpa dialog',
    ],
    [1, 5, 2, 3, 4],
    'Sinergi dengan tokoh lokal menjembatani kebijakan pemerintah dengan penerimaan masyarakat.'
  ),
  makeTkp('Sosial Budaya', 'SEDANG',
    'Rekan kerja Anda memiliki gaya komunikasi yang lugas dan terdengar keras bagi budaya Anda, padahal maksudnya baik. Respons Anda...',
    [
      'Memahami perbedaan gaya komunikasi budaya tersebut dan menilai berdasarkan substansi pesan positifnya',
      'Merasa tersinggung dan membalas dengan nada lebih tinggi',
      'Menghindarinya pada setiap proyek bersama',
      'Membicarakan sikapnya di belakang kepada rekan lain',
      'Menegurnya keras di depan umum',
    ],
    [5, 2, 3, 1, 4],
    'Kecerdasan lintas budaya mencegah kesalahpahaman akibat perbedaan gaya komunikasi.'
  ),
  makeTkp('Sosial Budaya', 'SEDANG',
    'Saat hari besar keagamaan rekan kerja yang berbeda keyakinan, tindakan yang tepat di lingkungan kantor adalah...',
    [
      'Memberikan ucapan selamat yang tulus sesuai etika saling menghormati dan membantu mengatur jadwal piket agar ia bisa beribadah dengan tenang',
      'Tidak menanggapi sama sekali',
      'Menyuruhnya tetap masuk lembur di hari besarnya',
      'Menanyakan hal-hal sensitif yang dapat menyinggung keyakinannya',
      'Hanya peduli pada hari libur nasionalnya',
    ],
    [5, 3, 1, 2, 4],
    'Empati lintas keyakinan memperkuat harmoni dan solidaritas di lingkungan kerja.'
  ),
  makeTkp('Teknologi Informasi & Komunikasi', 'MUDAH',
    'Instansi Anda beralih dari arsip kertas ke sistem persuratan elektronik (e-Office), namun sebagian pegawai senior masih kesulitan. Sikap Anda...',
    [
      'Mempelajari sistem baru dengan cepat lalu bersedia mendampingi rekan senior yang membutuhkan bantuan',
      'Hanya fokus menguasai untuk diri sendiri',
      'Mengeluh karena sistem baru terasa merepotkan',
      'Tetap mencetak semua surat agar lebih aman',
      'Menunggu pelatihan resmi baru mau mencoba',
    ],
    [5, 4, 2, 1, 3],
    'Adaptabilitas TIK sekaligus kesediaan berbagi pengetahuan mempercepat transformasi digital instansi.'
  ),
  makeTkp('Teknologi Informasi & Komunikasi', 'SEDANG',
    'Anda menerima email mencurigakan mengatasnamakan admin TI yang meminta kata sandi akun dinas Anda melalui tautan eksternal. Tindakan Anda...',
    [
      'Mengisi formulir tersebut agar akun tidak diblokir',
      'Tidak mengklik tautan, memverifikasi langsung ke unit TI resmi, dan melaporkan indikasi phishing tersebut',
      'Meneruskan email tersebut ke grup WhatsApp kantor untuk bertanya',
      'Menghapusnya saja tanpa memberi tahu unit TI',
      'Membalas email dengan menanyakan identitas pengirim',
    ],
    [1, 5, 3, 4, 2],
    'Literasi keamanan siber mencegah kebocoran kredensial dan serangan phishing pada sistem pemerintahan.'
  ),
  makeTkp('Teknologi Informasi & Komunikasi', 'SEDANG',
    'Pekerjaan rekapitulasi laporan bulanan memakan waktu 3 hari jika dilakukan manual di lembar kerja. Langkah inovatif berbasis TIK yang paling tepat adalah...',
    [
      'Tetap mengerjakannya secara manual karena sudah terbiasa',
      'Merancang template otomatis dengan rumus/validasi data agar proses lebih cepat, akurat, dan dapat dipakai seluruh tim',
      'Meminta tambahan tenaga honorer untuk input manual',
      'Mengurangi detail laporan agar lebih cepat selesai',
      'Mengerjakannya dengan lembur setiap bulan',
    ],
    [2, 5, 3, 1, 4],
    'Pemanfaatan TIK untuk otomasi meningkatkan efisiensi sekaligus menurunkan risiko kesalahan manusia.'
  ),
  makeTkp('Teknologi Informasi & Komunikasi', 'SULIT',
    'Saat rapat daring penting berlangsung, koneksi internet di ruangan Anda tiba-tiba tidak stabil. Solusi cepat yang paling profesional adalah...',
    [
      'Keluar dari rapat tanpa kabar',
      'Segera beralih ke jaringan cadangan (tethering), menonaktifkan kamera sementara demi kestabilan audio, dan menginformasikan kondisi di kolom chat',
      'Tetap memaksakan video HD meski suara terputus-putus',
      'Meminta rapat dibatalkan saja',
      'Hanya menyimak tanpa melapor saat giliran presentasi',
    ],
    [1, 5, 3, 2, 4],
    'Penguasaan solusi teknis darurat menjaga kelancaran komunikasi kerja berbasis daring.'
  ),
  makeTkp('Teknologi Informasi & Komunikasi', 'SEDANG',
    'Anda menemukan aplikasi gratis pihak ketiga yang tidak terverifikasi namun tampak memudahkan pengeditan dokumen rahasia negara. Sikap Anda...',
    [
      'Langsung mengunggah dokumen dinas ke aplikasi tersebut demi kecepatan',
      'Tidak menggunakannya untuk data sensitif dan hanya memakai perangkat lunak resmi yang disetujui kebijakan keamanan TI instansi',
      'Menggunakannya diam-diam di komputer pribadi',
      'Menghapus beberapa kata lalu tetap mengunggahnya',
      'Merekomendasikannya ke seluruh grup kantor',
    ],
    [1, 5, 2, 3, 4],
    'Kepatuhan keamanan data lebih utama daripada kemudahan instan dari aplikasi tidak terverifikasi.'
  ),
  makeTkp('Teknologi Informasi & Komunikasi', 'MUDAH',
    'Untuk mencegah hilangnya data kerja penting akibat kerusakan perangkat keras, kebiasaan kerja terbaik adalah...',
    [
      'Menyimpan file hanya di desktop komputer kantor',
      'Melakukan pencadangan rutin (backup) pada penyimpanan resmi instansi dengan penamaan folder yang terstruktur',
      'Menyimpannya di flashdisk pribadi tanpa enkripsi',
      'Mencetak semua file setiap sore',
      'Menunggu komputer terasa lambat baru memindahkan data',
    ],
    [2, 5, 3, 4, 1],
    'Manajemen arsip digital yang terstruktur dan dicadangkan menjamin keberlanjutan layanan.'
  ),
  makeTkp('Teknologi Informasi & Komunikasi', 'SEDANG',
    'Ketika membagikan informasi kebijakan pemerintah melalui akun media sosial resmi instansi, hal terpenting yang harus dipastikan adalah...',
    [
      'Mengunggah secepat mungkin tanpa perlu penyuntingan',
      'Memastikan akurasi data, bahasa mudah dipahami publik, visual informatif, dan bebas dari kesalahan tafsir',
      'Menggunakan bahasa birokrasi yang sangat panjang dan kaku',
      'Menonaktifkan seluruh kolom pertanyaan warga',
      'Menyalin unggahan instansi lain tanpa verifikasi',
    ],
    [2, 5, 3, 1, 4],
    'Komunikasi publik digital yang akurat dan ramah pembaca meningkatkan kepercayaan masyarakat.'
  ),
  makeTkp('Profesionalisme', 'SEDANG',
    'Anda menerima dua tugas dengan tenggat waktu bersamaan dari dua proyek berbeda. Cara paling profesional mengatasinya adalah...',
    [
      'Mengerjakan yang paling mudah saja dan mengabaikan yang lain',
      'Memetakan prioritas berdasarkan urgensi dan dampak, menyusun jadwal kerja terukur, serta mengomunikasikan linimasa secara realistis kepada atasan',
      'Mengerjakan keduanya terburu-buru meski hasilnya kurang teliti',
      'Menolak salah satu tugas secara emosional',
      'Menyerahkan salah satu tugas kepada pegawai magang tanpa pengawasan',
    ],
    [1, 5, 3, 2, 4],
    'Manajemen prioritas dan komunikasi transparan mencerminkan kematangan profesionalisme.'
  ),
  makeTkp('Profesionalisme', 'SEDANG',
    'Anda menyadari ada kesalahan perhitungan kecil pada laporan yang baru saja Anda kirim ke atasan. Sikap Anda...',
    [
      'Berharap atasan tidak menyadari kesalahan tersebut',
      'Segera mengakui kesalahan, mengirim versi revisi yang sudah diperiksa ulang, dan memastikan tidak terulang',
      'Menyalahkan rekan yang memasok data awal',
      'Menunggu sampai atasan menegur baru memperbaikinya',
      'Menghapus email terkirim tanpa penjelasan',
    ],
    [2, 5, 1, 3, 4],
    'Akuntabilitas dan kejujuran dalam memperbaiki kekeliruan adalah ciri profesional berintegritas.'
  ),
  makeTkp('Profesionalisme', 'SULIT',
    'Atasan memberikan evaluasi kinerja bahwa kemampuan presentasi Anda masih perlu ditingkatkan. Respons Anda...',
    [
      'Merasa tersinggung karena merasa sudah bekerja keras',
      'Menerima umpan balik dengan lapang dada, meminta saran spesifik, dan berlatih rutin untuk memperbaiki kualitas presentasi',
      'Menghindari tugas presentasi di kesempatan berikutnya',
      'Menyatakan bahwa tugas utama Anda bukan presentasi',
      'Mendengarkan saja tanpa perubahan nyata',
    ],
    [1, 5, 2, 3, 4],
    'Pola pikir bertumbuh (growth mindset) mengubah umpan balik menjadi peningkatan kompetensi.'
  ),
  makeTkp('Profesionalisme', 'MUDAH',
    'Ketika pekerjaan utama Anda hari ini selesai lebih awal dari target, tindakan paling produktif adalah...',
    [
      'Bermain gim atau berselancar media sosial hingga jam pulang',
      'Memeriksa ulang kualitas hasil kerja, merapikan dokumentasi, dan menawarkan bantuan pada tugas tim yang masih padat',
      'Pulang lebih awal tanpa izin',
      'Mengobrol santai sehingga mengganggu rekan lain',
      'Menunda pengiriman hasil kerja agar terlihat sibuk',
    ],
    [2, 5, 1, 3, 4],
    'Inisiatif menjaga kualitas dan mendukung tim mencerminkan etos kerja unggul.'
  ),
  makeTkp('Profesionalisme', 'SEDANG',
    'Anda ditunjuk menjadi penanggung jawab kegiatan di bidang yang belum sepenuhnya Anda kuasai. Sikap Anda...',
    [
      'Menolak penugasan tersebut dengan alasan tidak sesuai jurusan',
      'Menerima tantangan dengan penuh tanggung jawab, segera mempelajari regulasi terkait, dan berkonsultasi dengan senior berpengalaman',
      'Menerima tetapi bekerja seadanya',
      'Meminta rekan lain mengerjakan seluruh teknisnya',
      'Menunda persiapan hingga mendekati hari pelaksanaan',
    ],
    [2, 5, 3, 4, 1],
    'Profesionalisme ASN menuntut kesiapan belajar cepat dan akuntabilitas dalam setiap amanah.'
  ),
  makeTkp('Profesionalisme', 'SEDANG',
    'Dalam sebuah rapat evaluasi, ide yang Anda usulkan tidak terpilih dan tim memilih ide rekan lain. Sikap Anda...',
    [
      'Bekerja setengah hati saat menjalankan ide yang terpilih',
      'Menerima keputusan tim secara profesional dan mendukung penuh pelaksanaannya agar sukses',
      'Terus memperdebatkan ide Anda meski rapat sudah ditutup',
      'Berharap ide rekan tersebut gagal',
      'Memilih pasif pada rapat-rapat selanjutnya',
    ],
    [2, 5, 3, 1, 4],
    'Kedewasaan profesional menempatkan keberhasilan organisasi di atas ego pribadi.'
  ),
  makeTkp('Profesionalisme', 'SEDANG',
    'Menjaga kerahasiaan dokumen evaluasi seleksi atau data pribadi warga saat bekerja dari rumah dilakukan dengan cara...',
    [
      'Membagikan file melalui laptop keluarga yang dipakai bersama',
      'Menggunakan perangkat terproteksi sandi, jaringan aman, dan tidak menampilkan dokumen rahasia di ruang publik',
      'Mencetak semua dokumen lalu membuangnya ke tempat sampah biasa',
      'Mengirim file rahasia lewat chat pribadi',
      'Membiarkan layar terbuka tanpa kunci otomatis',
    ],
    [2, 5, 1, 3, 4],
    'Disiplin menjaga kerahasiaan informasi adalah kewajiban etik dan hukum ASN.'
  ),
  makeTkp('Profesionalisme', 'MUDAH',
    'Komitmen terhadap ketepatan waktu dalam menghadiri rapat dinas menunjukkan...',
    [
      'Sekadar formalitas absensi',
      'Penghargaan terhadap waktu rekan kerja dan disiplin profesional',
      'Ketakutan terhadap sanksi atasan semata',
      'Keinginan mencari perhatian pimpinan',
      'Kebiasaan yang hanya penting bagi peserta baru',
    ],
    [3, 5, 2, 1, 4],
    'Kedisiplinan waktu mencerminkan rasa hormat dan profesionalisme kerja.'
  ),
  makeTkp('Anti Radikalisme', 'SEDANG',
    'Di grup percakapan rekan kantor, seseorang membagikan konten provokatif yang mengajak membenci kelompok masyarakat tertentu dan meragukan Pancasila. Sikap Anda...',
    [
      'Ikut menyebarkannya ke grup lain',
      'Mengingatkan dengan bijak agar tidak menyebarkan konten intoleran/provokatif di ruang kerja serta melaporkannya melalui mekanisme pembinaan internal bila berlanjut',
      'Memberi tanda suka agar tidak dianggap kaku',
      'Membalas dengan makian kasar di grup',
      'Mengabaikannya terus-menerus meski semakin ekstrem',
    ],
    [1, 5, 2, 3, 4],
    'ASN wajib menjaga ruang kerja bebas dari paham intoleransi dan radikalisme secara santun namun tegas.'
  ),
  makeTkp('Anti Radikalisme', 'SULIT',
    'Seorang rekan kerja mengajak Anda mengikuti kajian tertutup yang materinya secara terang-terangan menolak bentuk NKRI dan konstitusi UUD 1945. Tindakan Anda...',
    [
      'Ikut menghadiri karena merasa tidak enak menolak ajakan teman',
      'Menolak dengan tegas namun santun, menegaskan komitmen setia pada Pancasila dan NKRI, serta mendorong dialog wawasan kebangsaan',
      'Menyetujui ide-idenya asalkan tidak diketahui atasan',
      'Langsung memutus komunikasi kerja dengannya sehingga layanan terganggu',
      'Berpura-pura setuju agar cepat selesai',
    ],
    [2, 5, 1, 4, 3],
    'Kesetiaan pada Pancasila, UUD 1945, dan NKRI adalah prinsip tak tergoyahkan bagi setiap ASN.'
  ),
  makeTkp('Anti Radikalisme', 'SEDANG',
    'Anda menerima pesan berantai di media sosial berisi kabar bohong (hoaks) bernuansa SARA yang memicu keresahan masyarakat. Langkah pertama Anda...',
    [
      'Langsung meneruskan ke grup keluarga agar mereka waspada',
      'Memverifikasi kebenaran informasi melalui kanal resmi/cek fakta, tidak menyebarkannya, dan meluruskan dengan data valid jika muncul di grup Anda',
      'Menyimpannya tanpa tindakan apa pun meski ada yang percaya di grup',
      'Menambahkan komentar emosional sebelum dibagikan',
      'Mengunggah tangkapan layarnya dengan judul sensasional',
    ],
    [1, 5, 4, 2, 3],
    'Saring sebelum sharing dan edukasi berbasis fakta memutus rantai disinformasi pemecah belah.'
  ),
  makeTkp('Anti Radikalisme', 'SEDANG',
    'Sebagai panitia kegiatan kepemudaan di lingkungan tempat tinggal, cara paling efektif menanamkan nilai moderasi dan pencegahan radikalisme adalah...',
    [
      'Melarang diskusi kritis tentang isu kebangsaan',
      'Menyelenggarakan kegiatan kolaboratif lintas latar belakang yang menumbuhkan empati, literasi digital, dan semangat kebangsaan',
      'Hanya mengundang kelompok yang sependapat saja',
      'Memberikan ceramah satu arah yang menggurui',
      'Menghindari tema kebangsaan agar tidak sensitif',
    ],
    [2, 5, 1, 4, 3],
    'Interaksi kolaboratif lintas kelompok membangun daya tangkal alami terhadap intoleransi.'
  ),
  makeTkp('Anti Radikalisme', 'SEDANG',
    'Seorang tetangga mulai bersikap eksklusif, menolak kegiatan gotong royong, dan sering melontarkan ujaran kebencian terhadap warga berbeda keyakinan. Sikap Anda...',
    [
      'Mengucilkannya bersama warga lain',
      'Tetap membangun komunikasi sosial yang baik bersama pengurus RT/tokoh masyarakat untuk merangkul dan mencegah eksklusivitas ekstrem',
      'Melakukan tindakan main hakim sendiri',
      'Menyebarkan rumor negatif tentang keluarganya',
      'Membiarkan tanpa kepedulian sosial sedikit pun',
    ],
    [3, 5, 1, 2, 4],
    'Pendekatan persuasif dan sinergi tokoh masyarakat efektif mencegah radikalisasi di tingkat komunitas.'
  ),
  makeTkp('Anti Radikalisme', 'MUDAH',
    'Makna moderasi beragama dalam kehidupan bermasyarakat di Indonesia yang majemuk adalah...',
    [
      'Menyamakan semua ajaran agama',
      'Menjalankan keyakinan dengan teguh sekaligus menghormati perbedaan, menjauhi sikap ekstrem, dan menjaga kerukunan nasional',
      'Tidak peduli terhadap nilai-nilai agama',
      'Memaksakan pandangan kelompok mayoritas kepada kelompok lain',
      'Menghindari interaksi dengan warga berbeda keyakinan',
    ],
    [2, 5, 3, 1, 4],
    'Moderasi beragama menekankan keseimbangan antara komitmen beragama dan penghormatan terhadap kebhinekaan.'
  ),
  makeTkp('Anti Radikalisme', 'SEDANG',
    'Dalam seleksi rekrutmen mitra kerja instansi, ditemukan rekam jejak digital calon mitra yang aktif menyebarkan ujaran kebencian terhadap simbol negara. Sikap Anda sebagai tim verifikasi...',
    [
      'Mengabaikannya karena penilaian hanya dilihat dari harga penawaran',
      'Mencatat temuan secara objektif berdasarkan bukti terverifikasi dan melaporkannya sesuai kriteria integritas serta kepatuhan hukum',
      'Menyebarkan profil calon mitra tersebut ke media sosial',
      'Meloloskannya karena sudah dikenal baik oleh panitia lain',
      'Menghapus bukti temuan agar proses cepat selesai',
    ],
    [2, 5, 3, 1, 4],
    'Objektivitas berbasis bukti menjaga institusi negara dari infiltrasi pihak yang bertentangan dengan nilai kebangsaan.'
  ),
  makeTkp('Anti Radikalisme', 'SEDANG',
    'Apabila melihat perbedaan pandangan politik yang tajam menjelang pemilu di lingkungan masyarakat, peran ASN yang tepat adalah...',
    [
      'Ikut berkampanye secara terbuka menggunakan fasilitas dinas',
      'Menjaga netralitas, menyejukkan suasana dengan pesan persatuan, dan mengajak warga menghormati proses demokrasi secara damai',
      'Memutuskan silaturahmi dengan tetangga yang berbeda pilihan',
      'Menyebarkan meme yang merendahkan kandidat tertentu',
      'Mengajak rekan kantor memilih pasangan tertentu',
    ],
    [1, 5, 3, 2, 4],
    'Netralitas ASN dan sikap menyejukkan menjaga kohesi sosial di tengah dinamika demokrasi.'
  ),
];

// Fix minor duplicate score on TKP #16 (Sosial Budaya #1) so every TKP has distinct 1..5
TKP_QUESTIONS[15].options[0].score = 2;
TKP_QUESTIONS[15].options[2].score = 3;
TKP_QUESTIONS[15].options[3].score = 1;

export const SEED_QUESTIONS: SeedQuestion[] = [
  ...TWK_QUESTIONS,
  ...TIU_QUESTIONS,
  ...TKP_QUESTIONS,
];
