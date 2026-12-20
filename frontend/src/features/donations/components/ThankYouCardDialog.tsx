import { Gift } from "lucide-react";
import { DetailDialog } from "@/components/common/DetailDialog";
import { ThankYouCardLoader } from "./ThankYouCardLoader";

export function ThankYouCardDialog({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  return (
    <DetailDialog title="Thank You Card" description={orderId} icon={Gift} tone="bg-highlight" onClose={onClose}>
      <ThankYouCardLoader orderId={orderId} />
    </DetailDialog>
  );
}
