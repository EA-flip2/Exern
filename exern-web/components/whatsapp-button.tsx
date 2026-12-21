import { WhatsAppIcon } from "@/components/icons";
import { whatsappLink } from "@/lib/site";

export function WhatsAppButton({ whatsapp }: { whatsapp?: string }) {
  return (
    <a
      className="wa-float"
      href={whatsappLink("Hello Exern Group, I would like to enquire.", whatsapp)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Enquire on WhatsApp"
    >
      <WhatsAppIcon />
    </a>
  );
}
