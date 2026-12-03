import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, EyeOff, ThumbsUp } from "lucide-react";

import { getAspirationById } from "../../../../actions/aspirations";
import { getCurrentUserRole } from "../../../../lib/auth";
import { canManageRt, formatDateFull, formatRT, formatRelativeTime, getStatusLabel } from "../../../../utils";
import { ASPIRATION_CATEGORIES } from "../../../../constants";
import { EscalateControl } from "../../../../components/aspirations/EscalateControl";
import { AspirationAiPanel } from "../../../../components/aspirations/AspirationAiPanel";
import { CapStatus, type CapTone } from "../../../../components/ui/CapStatus";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function AspirationDetailPage({ params: paramsPromise }: Props) {
  const { id } = await paramsPromise;
  const [asp, { role, rt }] = await Promise.all([getAspirationById(id), getCurrentUserRole()]);
  if (!asp) notFound();
  const canManage = canManageRt({ role, rt }, asp.rt_number);

  const category = ASPIRATION_CATEGORIES.find((c) => c.value === asp.category)?.label ?? "Lainnya";
  const authorName = asp.is_anonymous ? "Anonim" : (asp.author?.full_name ?? "Warga");

  return (
    <div className="mx-auto min-w-0 max-w-2xl animate-fade-in space-y-5">
      <Link
        href="/dashboard/aspirations"
        className="group -ml-2 inline-flex min-h-10 items-center gap-2 rounded-full px-2 text-[15px] text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
        Kembali ke aspirasi
      </Link>

      <article className="min-w-0 rounded-2xl border border-slate-200 bg-surface p-5 sm:p-8">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[14px] text-slate-500">
          <CapStatus tone={asp.status as CapTone}>{getStatusLabel(asp.status)}</CapStatus>
          <span>{category}</span>
          {asp.rt_number && (
            <>
              <span aria-hidden>·</span>
              <span>{formatRT(asp.rt_number)}</span>
            </>
          )}
          <span aria-hidden>·</span>
          <span>{formatRelativeTime(asp.created_at)}</span>
        </p>

        <h1 className="mt-3 break-words font-serif text-[28px] font-normal leading-[1.2] text-slate-900 sm:text-[36px]">{asp.title}</h1>

        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px] text-slate-500">
          <span className="flex min-w-0 items-center gap-2">
            {asp.is_anonymous ? (
              <EyeOff className="h-4 w-4 shrink-0" aria-hidden />
            ) : (
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-pandan text-xs text-pandan-ink" aria-hidden>
                {authorName[0]}
              </span>
            )}
            <span className="truncate">{authorName}</span>
          </span>
          <span>{formatDateFull(asp.created_at)}</span>
          <span className="flex items-center gap-1.5">
            <ThumbsUp className="h-4 w-4" aria-hidden />
            {asp.upvote_count} dukungan
          </span>
        </p>

        <p className="mt-6 max-w-[68ch] whitespace-pre-wrap break-words text-[17px] leading-[1.7] text-slate-700">{asp.content}</p>

        {asp.image_url && (
          <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
            <Image
              src={asp.image_url}
              alt={`Foto aspirasi: ${asp.title}`}
              width={1200}
              height={800}
              className="h-auto w-full object-cover"
              sizes="(max-width: 768px) 100vw, 768px"
            />
          </div>
        )}

        {(asp.escalated_at || canManage) && (
          <EscalateControl aspirationId={asp.id} escalatedAt={asp.escalated_at} note={asp.escalation_note} canManage={canManage} viewerRole={role} />
        )}

        {canManage && <AspirationAiPanel asp={asp} />}

        {asp.admin_response && (
          <blockquote className="mt-8 border-l-[3px] border-accent pl-4">
            <p className="text-[14px] text-slate-500">Tanggapan pengurus</p>
            <p className="mt-1 whitespace-pre-wrap break-words text-[17px] leading-[1.6] text-slate-900">{asp.admin_response}</p>
          </blockquote>
        )}
      </article>
    </div>
  );
}
