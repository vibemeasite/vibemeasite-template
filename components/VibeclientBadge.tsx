import { badgeHref, badgeLabel } from "../lib/vibeclient-badge";

export default function VibeclientBadge({ locale, badgeRef }: { locale: string; badgeRef: string }) {
  return (
    <div className="vms-vibeclient-badge">
      <a href={badgeHref(badgeRef)} target="_blank" rel="noopener">
        {badgeLabel(locale)}
      </a>
    </div>
  );
}
