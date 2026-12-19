import { Banknote, ImageIcon, Landmark, Megaphone, StickyNote } from "lucide-react";
import Link from "next/link";
import { DetailDialog, Info, InfoGrid, Section, TextBlock } from "@/components/common/DetailDialog";
import { buttonVariants } from "@/components/ui/button";
import { resolveAssetUrl } from "@/lib/assets";
import { formatDateTime, formatRupiah } from "@/lib/format";
import type { Disbursement, MyDisbursement } from "@/types";

interface DisbursementDetailDialogProps {
  disbursement: Disbursement | MyDisbursement;
  /** Halaman kelola kampanye asalnya, untuk pemilik. */
  manageHref?: string;
  onClose: () => void;
}

/**
 * Info satu pencairan untuk admin dan pemilik kampanye. Nomor rekening, dana terkumpul, dan data
 * pemilik hanya dikirim backend ke admin, jadi hanya tampil bila ada.
 */
export function DisbursementDetailDialog({ disbursement, manageHref, onClose }: DisbursementDetailDialogProps) {
  const campaign: Partial<NonNullable<Disbursement["campaign"]>> | undefined = disbursement.campaign;
  const accountNumber = disbursement.account_number_masked;
  const proofUrl = resolveAssetUrl(disbursement.proof_path);

  return (
    <DetailDialog
      title={formatRupiah(disbursement.amount)}
      description={`Detail pencairan #${disbursement.id}`}
      icon={Banknote}
      tone="bg-info"
      status={disbursement.status}
      onClose={onClose}
      actions={
        manageHref && (
          <Link href={manageHref} className={buttonVariants({ variant: "neutral" })}>
            Kelola Kampanye
          </Link>
        )
      }
    >
      {proofUrl && (
        <Section title="Bukti pencairan" icon={ImageIcon} tone="bg-main">
          <a href={proofUrl} target="_blank" rel="noopener" className="block p-4 text-center text-sm underline underline-offset-4">
            <img
              src={proofUrl}
              alt="Foto bukti pencairan dana"
              className="mx-auto mb-2 max-h-80 max-w-full rounded-base border-2 border-border object-contain"
            />
            Buka ukuran penuh
          </a>
        </Section>
      )}
      <Section title="Rekening tujuan" icon={Landmark} tone="bg-warning">
        <InfoGrid>
          <Info label="Bank">{disbursement.bank_name}</Info>
          {accountNumber && <Info label="Nomor rekening">{accountNumber}</Info>}
          <Info label="Atas nama">{disbursement.account_holder}</Info>
          <Info label="Biaya platform">{formatRupiah(disbursement.platform_fee)}</Info>
          <Info label="Diajukan">{formatDateTime(disbursement.created_at)}</Info>
          <Info label="Diproses" wide={!accountNumber}>
            {disbursement.processed_at ? formatDateTime(disbursement.processed_at) : "Belum"}
          </Info>
        </InfoGrid>
      </Section>
      {campaign && (
        <Section title="Kampanye" icon={Megaphone}>
          <InfoGrid>
            <Info label="Judul" wide>
              {campaign.title}
            </Info>
            {campaign.collected_amount !== undefined && (
              <Info label="Dana terkumpul" wide>
                {formatRupiah(campaign.collected_amount)}
              </Info>
            )}
            {campaign.user && (
              <>
                <Info label="Pemilik">{campaign.user.name}</Info>
                <Info label="Email">{campaign.user.email}</Info>
              </>
            )}
          </InfoGrid>
        </Section>
      )}
      <Section title="Catatan" icon={StickyNote} tone="bg-highlight">
        <TextBlock>{disbursement.note || "Tidak ada catatan."}</TextBlock>
      </Section>
    </DetailDialog>
  );
}
