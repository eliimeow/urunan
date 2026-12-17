export function Footer() {
  return (
    <footer className="border-t-4 border-border bg-secondary-background py-8 text-center text-sm">
      <div className="mx-auto flex max-w-6xl flex-col items-center px-4">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-base border-2 border-border bg-main font-heading">
            U
          </span>
          <p className="font-heading">Urunan — Platform Crowdfunding Mahasiswa</p>
        </div>
        <p className="mt-3">
          Transparan, terverifikasi KTM, dan terintegrasi pembayaran aman melalui Midtrans.
        </p>
      </div>
    </footer>
  );
}
