<?php

namespace Database\Seeders;

use App\Models\Campaign;
use App\Models\CampaignUpdate;
use App\Models\Category;
use App\Models\Donation;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(CategorySeeder::class);

        $admin = User::updateOrCreate(
            ['email' => 'admin@urunan.id'],
            [
                'name' => 'Admin Urunan',
                'password' => Hash::make('password123'),
                'role' => 'admin',
                'email_verified_at' => now(),
                'is_active' => true,
            ]
        );

        $student = User::updateOrCreate(
            ['email' => 'mahasiswa@urunan.id'],
            [
                'name' => 'Budi Santoso',
                'password' => Hash::make('password123'),
                'phone' => '081234567890',
                'role' => 'student',
                'email_verified_at' => now(),
                'is_active' => true,
            ]
        );

        StudentProfile::updateOrCreate(
            ['user_id' => $student->id],
            [
                'nim' => '210411100042',
                'university' => 'Universitas Trunojoyo Madura',
                'faculty' => 'Teknik',
                'major' => 'Teknik Informatika',
                'entry_year' => 2021,
                'campus_email' => '210411100042@student.trunojoyo.ac.id',
                'ktm_path' => 'private/demo-ktm.jpg',
                'selfie_path' => 'private/demo-selfie.jpg',
                'bank_name' => 'BCA',
                'account_number' => '1234567890',
                'account_holder' => 'Budi Santoso',
                'verification_status' => 'approved',
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
            ]
        );

        $donor = User::updateOrCreate(
            ['email' => 'donatur@urunan.id'],
            [
                'name' => 'Siti Aminah',
                'password' => Hash::make('password123'),
                'role' => 'donor',
                'email_verified_at' => now(),
                'is_active' => true,
            ]
        );

        $catFood = Category::where('slug', 'makanan-kebutuhan-harian')->first();
        $catHealth = Category::where('slug', 'kesehatan-pengobatan')->first();
        $catEdu = Category::where('slug', 'biaya-kuliah-pendidikan')->first();

        $c1 = Campaign::updateOrCreate(
            ['slug' => 'bantu-biaya-pengobatan-dbd-mahasiswa-rantau'],
            [
                'user_id' => $student->id,
                'category_id' => $catHealth->id,
                'title' => 'Bantu Biaya Pengobatan DBD Mahasiswa Rantau',
                'short_description' => 'Saya mahasiswa perantauan yang sedang dirawat karena demam berdarah dan membutuhkan bantuan biaya obat serta rawat inap.',
                'story' => "Halo teman-teman dan para donatur yang baik hati.\n\nSaya Budi, mahasiswa semester 7 yang sedang merantau jauh dari keluarga. Sejak 4 hari lalu saya mengalami demam tinggi dan didiagnosis Demam Berdarah Dengue (DBD) dengan trombosit yang terus turun.\n\nDana yang terkumpul akan digunakan untuk:\n1. Biaya rawat inap dan obat-obatan yang tidak sepenuhnya tercover\n2. Kebutuhan makan dan pemulihan selama masa istirahat\n\nSetiap bantuan, sekecil apa pun, sangat berarti bagi saya untuk bisa segera pulih dan kembali berkuliah. Terima kasih!",
                'target_amount' => 3500000,
                'collected_amount' => 1250000,
                'donors_count' => 2,
                'deadline_at' => now()->addDays(21),
                'status' => 'active',
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
                'published_at' => now()->subDays(2),
                'is_featured' => true,
            ]
        );

        $c2 = Campaign::updateOrCreate(
            ['slug' => 'dukungan-makan-harian-mahasiswa-terdampak-musibah'],
            [
                'user_id' => $student->id,
                'category_id' => $catFood->id,
                'title' => 'Dukungan Makan Harian Mahasiswa Terdampak Musibah',
                'short_description' => 'Bantuan kebutuhan pangan pokok untuk bertahan sampai akhir bulan setelah kiriman keluarga tertunda akibat musibah.',
                'story' => "Orang tua saya baru saja mengalami musibah di kampung halaman sehingga kiriman bulanan untuk kebutuhan makan dan kos tertunda.\n\nSaat ini saya membutuhkan bantuan sementara untuk membeli bahan makanan pokok dan kebutuhan sehari-hari selama 3 minggu ke depan sambil mencari pekerjaan paruh waktu di sekitar kampus.",
                'target_amount' => 1500000,
                'collected_amount' => 500000,
                'donors_count' => 1,
                'deadline_at' => now()->addDays(14),
                'status' => 'active',
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
                'published_at' => now()->subDay(),
                'is_featured' => true,
            ]
        );

        Campaign::updateOrCreate(
            ['slug' => 'bantuan-darurat-skripsi-dan-alat-praktikum'],
            [
                'user_id' => $student->id,
                'category_id' => $catEdu->id,
                'title' => 'Bantuan Darurat Biaya Penelitian Tugas Akhir',
                'short_description' => 'Kebutuhan mendesak pembelian komponen tugas akhir agar bisa lulus tepat waktu semester ini.',
                'story' => "Tinggal selangkah lagi menuju sidang tugas akhir, namun komponen alat praktikum yang saya gunakan mengalami kerusakan mendadak dan harus segera diganti sebelum tenggat pengujian lab.",
                'target_amount' => 2000000,
                'collected_amount' => 0,
                'donors_count' => 0,
                'deadline_at' => now()->addDays(30),
                'status' => 'active',
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
                'published_at' => now(),
                'is_featured' => false,
            ]
        );

        Donation::updateOrCreate(
            ['order_id' => 'URN-SEED-0001'],
            [
                'campaign_id' => $c1->id,
                'user_id' => $donor->id,
                'is_anonymous' => false,
                'message' => 'Semoga lekas sembuh dan bisa kembali kuliah!',
                'amount' => 750000,
                'status' => 'paid',
                'payment_type' => 'qris',
                'midtrans_transaction_status' => 'settlement',
                'paid_at' => now()->subDay(),
            ]
        );

        Donation::updateOrCreate(
            ['order_id' => 'URN-SEED-0002'],
            [
                'campaign_id' => $c1->id,
                'user_id' => $donor->id,
                'is_anonymous' => true,
                'message' => 'Tetap semangat ya!',
                'amount' => 500000,
                'status' => 'paid',
                'payment_type' => 'bank_transfer',
                'midtrans_transaction_status' => 'settlement',
                'paid_at' => now()->subHours(10),
            ]
        );

        Donation::updateOrCreate(
            ['order_id' => 'URN-SEED-0003'],
            [
                'campaign_id' => $c2->id,
                'user_id' => $donor->id,
                'is_anonymous' => false,
                'message' => 'Semoga membantu untuk makan minggu ini.',
                'amount' => 500000,
                'status' => 'paid',
                'payment_type' => 'gopay',
                'midtrans_transaction_status' => 'settlement',
                'paid_at' => now()->subHours(5),
            ]
        );

        CampaignUpdate::updateOrCreate(
            ['campaign_id' => $c1->id, 'title' => 'Kondisi Hari Ke-4: Trombosit Mulai Membaik'],
            [
                'content' => 'Terima kasih banyak untuk para donatur. Hari ini hasil lab menunjukkan trombosit mulai naik dari 42.000 menjadi 68.000. Mohon doanya agar segera diperbolehkan pulang.',
            ]
        );

        $this->call(HeroSlideSeeder::class);
    }
}
