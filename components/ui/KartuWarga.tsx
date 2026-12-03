import { KawungBand } from "./KawungBand";
import { CapStatus } from "./CapStatus";
import { cn, formatRT, roleLabel } from "../../utils";

interface KartuWargaProps {
  name?: string;
  rt?: string;
  address?: string;
  phone?: string;
  role?: string;
  /** Tampilkan cap "WARGA" (mis. saat kartu terbit) */
  stamped?: boolean;
  className?: string;
}

const dots = (text: string | undefined, placeholder: string) =>
  text && text.trim() ? (
    <span className="text-slate-900">{text}</span>
  ) : (
    <span className="text-slate-400">{placeholder}</span>
  );

/**
 * Kartu Warga: kartu identitas RWConnect. Dipakai di register (terisi langsung saat mengetik),
 * profil, dan kelola warga.
 */
export function KartuWarga({
  name,
  rt,
  address,
  phone,
  role = "warga",
  stamped,
  className,
}: KartuWargaProps) {
  const initial = (name?.trim()[0] ?? "?").toUpperCase();
  return (
    <div
      className={cn(
        "relative w-full max-w-[400px] overflow-hidden rounded-2xl border border-slate-300 bg-paper text-left shadow-floating",
        className,
      )}>
      <div className="flex items-center justify-between px-6 pt-5 text-[12px] uppercase tracking-[0.14em] text-slate-600">
        <span>Kartu Warga</span>
        <span>RWConnect</span>
      </div>
      <KawungBand className="mt-3" />
      <div className="flex gap-5 px-6 pb-6 pt-5">
        <div
          className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-xl bg-pandan font-serif text-[34px] text-pandan-ink"
          aria-hidden>
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-[26px] leading-tight">
            {dots(name, "Nama lengkap")}
          </p>
          <p className="mt-2 flex items-center gap-2 text-[15px]">
            <CapStatus tone="netral" tilt={false}>
              {formatRT(rt) || "RT —"}
            </CapStatus>
            <span className="text-slate-500">{roleLabel(role)}</span>
          </p>
          <p className="mt-3 line-clamp-2 text-[15px] leading-snug">{dots(address, "Alamat rumah")}</p>
          {phone !== undefined && (
            <p className="mt-1 text-[14px] text-slate-600">{dots(phone, "Nomor HP (opsional)")}</p>
          )}
        </div>
      </div>
      {stamped && (
        <span
          aria-hidden
          className="stamp-in pointer-events-none absolute bottom-4 right-5 rounded-md border-[3px] border-accent px-3 py-1 font-serif text-[22px] tracking-[0.12em] text-accent">
          WARGA
        </span>
      )}
    </div>
  );
}
