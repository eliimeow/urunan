<?php

namespace Database\Seeders;

use App\Models\Campaign;
use App\Models\CampaignAppeal;
use App\Models\CampaignDocument;
use App\Models\CampaignSuspension;
use App\Models\CampaignUpdate;
use App\Models\Category;
use App\Models\Donation;
use App\Models\StoredFile;
use App\Models\SuspensionAppeal;
use App\Models\User;
use App\Models\UserSuspension;
use App\Services\Support\FileStorage;
use Carbon\CarbonInterface;
use Illuminate\Database\Seeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Data contoh untuk akun mahasiswa@urunan.id: donasi 3 bulan terakhir (grafik) dan kampanye di tiap status.
 * Butuh DatabaseSeeder lebih dulu. Aman dijalankan ulang; tanggalnya mengikuti hari ini.
 *
 * Pasang:  php artisan db:seed --class=DemoSeeder
 * Hapus:   php artisan db:seed --class=DemoCleanupSeeder
 */
class DemoSeeder extends Seeder
{
    private const DONOR_DOMAIN = '@donatur-demo.invalid';
    private const SLUG_PREFIX = 'demo-';
    private const ORDER_PREFIX = 'URN-DEMO-';
    private const FILE_DIRECTORY = 'demo';

    /** Kampanye dari DatabaseSeeder => [jumlah donasi, rentang hari, total donasi, jarak published_at asli (hari)] */
    private const EXISTING = [
        'bantu-biaya-pengobatan-dbd-mahasiswa-rantau' => [36, 88, 2100000, 2],
        'dukungan-makan-harian-mahasiswa-terdampak-musibah' => [12, 20, 750000, 1],
        'bantuan-darurat-skripsi-dan-alat-praktikum' => [6, 6, 450000, 0],
    ];

    /** Donasi dari DatabaseSeeder => [hari yang lalu untuk contoh, jarak paid_at asli (jam)]; disebar agar grafik tidak menumpuk di satu hari */
    private const EXISTING_DONATIONS = [
        'URN-SEED-0001' => [72, 24],
        'URN-SEED-0002' => [45, 10],
        'URN-SEED-0003' => [18, 5],
    ];

    private const DONORS = [
        'Andi Pratama', 'Dewi Lestari', 'Rizky Ramadhan', 'Putri Maharani', 'Fajar Nugroho', 'Nadia Safitri',
        'Bayu Setiawan', 'Intan Permata', 'Galih Saputra', 'Maya Anggraini', 'Yoga Firmansyah', 'Rina Wulandari',
    ];

    private const MESSAGES = ['Semangat terus!', 'Semoga dilancarkan.', 'Sedikit bantuan dari saya.', 'Semoga bermanfaat ya.', null, null];

    private const UPDATES = [
        ['Sudah Boleh Pulang', 'Dokter mengizinkan rawat jalan. Dana dipakai untuk melunasi rawat inap dan obat satu minggu.', 60],
        ['Kontrol Pertama Lancar', 'Trombosit sudah normal. Sisa dana dipakai untuk kontrol dan vitamin.', 35],
        ['Kembali Kuliah', 'Mulai minggu ini saya sudah masuk kelas lagi. Terima kasih untuk semua donatur!', 8],
    ];

    /** @var int[] */
    private array $donorIds = [];
    private int $order = 0;

    public function run(): void
    {
        $student = User::where('email', 'mahasiswa@urunan.id')->first();
        $admin = User::where('email', 'admin@urunan.id')->first();
        if (app()->environment('production') || !$student || !$admin) {
            throw new RuntimeException('DemoSeeder hanya untuk lokal dan butuh akun dari DatabaseSeeder.');
        }

        DB::transaction(function () use ($student, $admin) {
            $this->clean();
            mt_srand(7); // Angka acak yang sama tiap kali dijalankan

            foreach (self::DONORS as $i => $name) {
                $this->donorIds[] = User::create([
                    'name' => $name,
                    'email' => 'donatur' . ($i + 1) . self::DONOR_DOMAIN,
                    'password' => Hash::make(Str::random(40)),
                    'role' => 'donor',
                    'is_active' => true,
                ])->id;
            }

            foreach (self::EXISTING as $slug => [$count, $days, $total]) {
                $campaign = Campaign::where('slug', $slug)->first();
                if ($campaign) {
                    $this->donate($campaign, $count, $days, 0, $total);
                    $this->setPublished($campaign, now()->subDays($days + 2), now()->subDays($days + 2));
                }
            }
            foreach (self::EXISTING_DONATIONS as $orderId => [$daysAgo]) {
                Donation::where('order_id', $orderId)->toBase()->update(['paid_at' => now()->subDays($daysAgo)]);
            }
            $this->progress(Campaign::where('slug', array_key_first(self::EXISTING))->first());
            $this->historyCampaigns($student, $admin);
        });
    }

    /** Hapus semua data contoh dan kembalikan kampanye bawaan seperti hasil DatabaseSeeder. */
    public function clean(): void
    {
        DB::transaction(function () {
            $campaignIds = Campaign::withTrashed()->where('slug', 'like', self::SLUG_PREFIX . '%')->pluck('id');
            $donorIds = User::withTrashed()->where('email', 'like', '%' . self::DONOR_DOMAIN)->pluck('id');
            $fileIds = StoredFile::where('directory', self::FILE_DIRECTORY)->pluck('id');

            Donation::whereIn('campaign_id', $campaignIds)->orWhereIn('user_id', $donorIds)->delete();
            CampaignDocument::whereIn('file_path', $fileIds)->delete();
            StoredFile::whereIn('id', $fileIds)->delete();
            Campaign::withTrashed()->whereIn('id', $campaignIds)->forceDelete();
            User::withTrashed()->whereIn('id', $donorIds)->forceDelete();

            foreach (Donation::whereIn('order_id', array_keys(self::EXISTING_DONATIONS))->get() as $donation) {
                $paidAt = $donation->created_at->copy()->subHours(self::EXISTING_DONATIONS[$donation->order_id][1]);
                Donation::whereKey($donation->id)->toBase()->update(['paid_at' => $paidAt]);
            }
            $seededAt = Donation::where('order_id', 'URN-SEED-0001')->first()?->created_at;
            foreach (Campaign::whereIn('slug', array_keys(self::EXISTING))->get() as $campaign) {
                CampaignUpdate::withTrashed()->where('campaign_id', $campaign->id)
                    ->whereIn('title', array_column(self::UPDATES, 0))->forceDelete();
                $this->syncTotals($campaign);
                if ($seededAt) {
                    $this->setPublished($campaign, $seededAt, $seededAt->copy()->subDays(self::EXISTING[$campaign->slug][3]));
                }
            }
        });
    }

    private function historyCampaigns(User $student, User $admin): void
    {
        $suspended = $this->campaign($student, $admin, 'Bantuan Sewa Kos Dua Bulan', 'tempat-tinggal', 'suspended', 1800000, 40, -2);
        $this->donate($suspended, 8, 25, 12, 620000);
        $this->suspend($suspended, $admin, UserSuspension::TAG_OTHER, 'Bukti tagihan kos belum jelas. Mohon lampirkan kuitansi dari pemilik kos.', 9);

        $permanent = $this->campaign($student, $admin, 'Penggantian Laptop Rusak', 'lainnya', 'suspended', 5000000, 55, -5);
        $this->donate($permanent, 6, 20, 30, 480000);
        $suspension = $this->suspend($permanent, $admin, UserSuspension::TAG_SCAM, 'Foto laptop yang dilampirkan diambil dari internet.', 28, true);
        $this->at(CampaignAppeal::create([
            'suspension_id' => $suspension->id,
            'user_id' => $student->id,
            'message' => 'Mohon ditinjau ulang, saya bisa mengirim foto baru.',
            'status' => SuspensionAppeal::STATUS_PERMANENT,
            'admin_response' => 'Bukti baru tidak sesuai dengan data perangkat.',
            'reviewed_by' => $admin->id,
            'reviewed_at' => now()->subDays(24),
        ]), now()->subDays(26));

        $internship = $this->campaign($student, $admin, 'Biaya Transportasi Magang', 'lainnya', 'completed', 1200000, 70, -15);
        $this->donate($internship, 7, 35, 30, 540000);

        $completed = $this->campaign($student, $admin, 'Pelunasan UKT Semester Ganjil', 'biaya-kuliah-pendidikan', 'completed', 2500000, 85, -20);
        $this->donate($completed, 18, 55, 25, 2500000);

        $this->campaign($student, $admin, 'Buku Referensi Skripsi', 'biaya-kuliah-pendidikan', 'pending_review', 600000, 1, 30);
        $this->campaign($student, $admin, 'Dana Darurat Banjir Kos', 'darurat-bencana', 'rejected', 1500000, 4, 25);
    }

    private function campaign(User $owner, User $admin, string $title, string $category, string $status, int $target, int $ageDays, int $deadlineDays): Campaign
    {
        $reviewed = $status !== Campaign::STATUS_PENDING_REVIEW;
        $published = $reviewed && $status !== Campaign::STATUS_REJECTED;
        $createdAt = now()->subDays($ageDays);

        return $this->at(Campaign::create([
            'user_id' => $owner->id,
            'category_id' => Category::where('slug', $category)->value('id'),
            'title' => $title,
            'slug' => self::SLUG_PREFIX . Str::slug($title),
            'short_description' => "Data contoh untuk melihat tampilan kampanye: {$title}.",
            'story' => 'Kampanye ini adalah data contoh dari DemoSeeder, bukan penggalangan dana sungguhan.',
            'target_amount' => $target,
            'deadline_at' => now()->addDays($deadlineDays),
            'status' => $status,
            'rejection_reason' => $status === Campaign::STATUS_REJECTED ? 'Rincian kebutuhan dana belum lengkap.' : null,
            'reviewed_by' => $reviewed ? $admin->id : null,
            'reviewed_at' => $reviewed ? $createdAt : null,
            'published_at' => $published ? $createdAt : null,
        ]), $createdAt);
    }

    private function suspend(Campaign $campaign, User $admin, string $tag, string $reason, int $daysAgo, bool $permanent = false): CampaignSuspension
    {
        return $this->at(CampaignSuspension::create([
            'campaign_id' => $campaign->id,
            'suspended_by' => $admin->id,
            'tag' => $tag,
            'reason' => $reason,
            'is_permanent' => $permanent,
        ]), now()->subDays($daysAgo));
    }

    /** Sebar $count donasi berjumlah tepat $total dalam $days hari yang berakhir $endDaysAgo hari lalu. */
    private function donate(Campaign $campaign, int $count, int $days, int $endDaysAgo, int $total): void
    {
        $weights = array_map(fn () => mt_rand(2, 14), range(1, $count));
        $amounts = array_map(fn (int $weight) => intdiv($total * $weight, array_sum($weights) * 5000) * 5000, $weights);
        $amounts[0] += $total - array_sum($amounts);

        foreach ($amounts as $i => $amount) {
            // Donasi pertama selalu di hari terakhir; sisanya acak
            $paidAt = now()->subDays($endDaysAgo + ($i === 0 ? 0 : mt_rand(0, $days)))->subMinutes(mt_rand(1, 240));
            $this->at(Donation::create([
                'order_id' => self::ORDER_PREFIX . str_pad((string) ++$this->order, 4, '0', STR_PAD_LEFT),
                'campaign_id' => $campaign->id,
                // Kuadrat acak: beberapa donatur lebih sering muncul sehingga peringkatnya terlihat
                'user_id' => $this->donorIds[(int) (((mt_rand(0, 999) / 1000) ** 2) * count($this->donorIds))],
                'is_anonymous' => mt_rand(1, 5) <= 2,
                'message' => self::MESSAGES[array_rand(self::MESSAGES)],
                'amount' => $amount,
                'status' => Donation::STATUS_PAID,
                'payment_type' => ['qris', 'gopay', 'bank_transfer'][mt_rand(0, 2)],
                'midtrans_transaction_status' => 'settlement',
                'paid_at' => $paidAt,
            ]), $paidAt);
        }
        $this->syncTotals($campaign);
    }

    private function progress(?Campaign $campaign): void
    {
        if (!$campaign) {
            return;
        }
        foreach (self::UPDATES as [$title, $content, $daysAgo]) {
            $this->at(CampaignUpdate::create(['campaign_id' => $campaign->id, 'title' => $title, 'content' => $content]), now()->subDays($daysAgo));
        }
        foreach (['receipt' => 'Contoh kuitansi rawat inap', 'medical' => 'Contoh hasil laboratorium'] as $type => $title) {
            $path = tempnam(sys_get_temp_dir(), 'demo');
            file_put_contents($path, $this->pdf($title));
            $file = new UploadedFile($path, 'contoh.pdf', 'application/pdf', null, true);
            CampaignDocument::create([
                'campaign_id' => $campaign->id,
                'type' => $type,
                'title' => $title,
                'file_path' => app(FileStorage::class)->storePrivate($file, self::FILE_DIRECTORY),
                'mime_type' => 'application/pdf',
                'file_size' => filesize($path),
            ]);
            unlink($path);
        }
    }

    /** PDF satu halaman yang jelas bertuliskan data contoh. */
    private function pdf(string $title): string
    {
        $text = "BT /F1 22 Tf 60 740 Td ({$title}) Tj 0 -36 Td /F1 14 Tf (DATA CONTOH - bukan dokumen asli) Tj ET";
        $objects = [
            '<< /Type /Catalog /Pages 2 0 R >>',
            '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
            '<< /Length ' . strlen($text) . " >>\nstream\n{$text}\nendstream",
            '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        ];
        $pdf = "%PDF-1.4\n";
        $xref = "0000000000 65535 f \n";
        foreach ($objects as $i => $object) {
            $xref .= sprintf("%010d 00000 n \n", strlen($pdf));
            $pdf .= ($i + 1) . " 0 obj\n{$object}\nendobj\n";
        }
        $start = strlen($pdf);

        return "{$pdf}xref\n0 6\n{$xref}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n{$start}\n%%EOF\n";
    }

    private function syncTotals(Campaign $campaign): void
    {
        $paid = Donation::where('campaign_id', $campaign->id)->where('status', Donation::STATUS_PAID);
        // toBase(): updated_at kampanye tidak ikut berubah
        Campaign::whereKey($campaign->id)->toBase()->update([
            'collected_amount' => (int) $paid->sum('amount'),
            'donors_count' => $paid->count(),
        ]);
    }

    private function setPublished(Campaign $campaign, CarbonInterface $createdAt, CarbonInterface $publishedAt): void
    {
        Campaign::whereKey($campaign->id)->toBase()->update(['created_at' => $createdAt, 'published_at' => $publishedAt]);
    }

    /** Mundurkan tanggal pembuatan sebuah baris. */
    private function at($model, CarbonInterface $time)
    {
        $model->timestamps = false;
        $model->forceFill(['created_at' => $time, 'updated_at' => $time])->save();
        $model->timestamps = true;

        return $model;
    }
}
