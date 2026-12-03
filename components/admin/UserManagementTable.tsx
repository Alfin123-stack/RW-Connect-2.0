"use client";

import { useState, useTransition } from "react";

import { ChevronDown, Search } from "lucide-react";

import { useToast } from "../../hooks/useToast";

import { updateUserJabatan, updateUserRole, updateUserStatus } from "../../actions/users";

import { formatDate, formatRT, isRwStaff, jabatanLabel, roleLabel } from "../../utils";

import type { Jabatan, User as UserType, UserRole, UserStatus } from "../../types";
import { cn } from "../../utils";
import { CapStatus, type CapTone } from "../ui/CapStatus";
import { Button } from "../ui/Button";

interface UserManagementTableProps {
  users: UserType[];
  currentUserId: string;
  /** Peran yang sedang melihat tabel. Ketua RT hanya menyetujui atau menolak pendaftar di RT-nya. */
  viewerRole: UserRole;
}

const roleOptions: {
  value: UserRole;
  label: string;
}[] = [
  { value: "warga", label: "Warga" },
  { value: "ketua_rt", label: "Ketua RT" },
  { value: "ketua_rw", label: "Ketua RW" },
  { value: "admin", label: "Admin" },
];

const jabatanOptions: { value: Jabatan | ""; label: string }[] = [
  { value: "", label: "Tanpa jabatan" },
  { value: "ketua", label: "Ketua" },
  { value: "sekretaris", label: "Sekretaris" },
  { value: "bendahara", label: "Bendahara" },
];


type StatusFilter = "semua" | UserStatus;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "pending", label: "Menunggu" },
  { value: "active", label: "Aktif" },
  { value: "rejected", label: "Ditolak" },
  { value: "semua", label: "Semua" },
];

export function UserManagementTable({
  users,
  currentUserId,
  viewerRole,
}: UserManagementTableProps) {
  const canEditRoles = isRwStaff(viewerRole);
  const { showToast } = useToast();

  const [search, setSearch] = useState("");

  const [pendingId, setPendingId] = useState<string | null>(null);

  const statusOf = (u: UserType): UserStatus => u.status ?? "active";
  const pendingCount = users.filter((u) => statusOf(u) === "pending").length;
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(pendingCount > 0 ? "pending" : "semua");

  const [isPending, startTransition] = useTransition();

  const filtered = users.filter(
    (u) =>
      (statusFilter === "semua" || statusOf(u) === statusFilter) &&
      (u.full_name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())),
  );

  const handleStatusChange = (userId: string, status: UserStatus) => {
    setPendingId(userId);
    startTransition(async () => {
      const result = await updateUserStatus(userId, status);
      if (!result.success) {
        showToast("error", "Status belum berubah", result.error ?? "Coba lagi.");
      } else {
        showToast(
          "success",
          status === "active" ? "Warga disetujui" : "Pendaftaran ditolak",
          "Warga yang bersangkutan diberi tahu lewat notifikasi dan email.",
        );
      }
      setPendingId(null);
    });
  };

  const handleJabatanChange = (userId: string, jabatan: Jabatan | "") => {
    setPendingId(userId);
    startTransition(async () => {
      const result = await updateUserJabatan(userId, jabatan || null);
      if (!result.success) showToast("error", "Jabatan belum berubah", result.error ?? "Coba lagi.");
      else showToast("success", "Jabatan diperbarui", jabatan ? `Sekarang tercatat sebagai ${jabatanLabel(jabatan).toLowerCase()}.` : "Jabatan dihapus.");
      setPendingId(null);
    });
  };

  const handleRoleChange = (userId: string, newRole: UserRole) => {
    if (userId === currentUserId) {
      showToast(
        "warning",
        "Tidak bisa",
        "Kamu tidak bisa mengubah peran diri sendiri.",
      );

      return;
    }

    setPendingId(userId);

    startTransition(async () => {
      const result = await updateUserRole(userId, newRole);

      if (!result.success) {
        showToast(
          "error",
          "Peran belum berubah",
          result.error ?? "Coba lagi.",
        );
      } else {
        showToast(
          "success",
          "Peran diperbarui",
          "Peran pengguna sudah diubah.",
        );
      }

      setPendingId(null);
    });
  };

  return (
    <div>
      <label className="relative block max-w-[420px]">
        <span className="text-[15px] text-slate-600">Cari warga</span>
        <span className="relative flex items-center">
          <Search className="pointer-events-none absolute left-0 h-[18px] w-[18px] text-slate-500" aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nama atau email…"
            className="h-12 w-full border-0 border-b-[1.5px] border-slate-300 bg-transparent pl-7 text-[17px] text-slate-900 outline-hidden transition-colors placeholder:text-slate-400 focus:border-slate-900"
          />
        </span>
      </label>

      <div role="tablist" aria-label="Filter status pendaftaran" className="mt-6 flex flex-wrap gap-2">
        {STATUS_TABS.map((t) => {
          const n = t.value === "semua" ? users.length : users.filter((u) => statusOf(u) === t.value).length;
          const on = statusFilter === t.value;
          return (
            <button
              key={t.value}
              role="tab"
              aria-selected={on}
              onClick={() => setStatusFilter(t.value)}
              className={cn(
                "h-9 rounded-full border px-4 text-[15px] transition-colors",
                on ? "border-slate-900 bg-slate-900 text-ink-fg" : "border-slate-300 text-slate-700 hover:border-slate-900",
              )}>
              {t.label} <span className={on ? "opacity-80" : "text-slate-500"}>{n}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-[15px] text-slate-500">{filtered.length} dari {users.length} warga</p>

      <ul className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-surface">
        {filtered.length === 0 && (
          <li className="px-6 py-12 text-center text-[16px] text-slate-500">
            {statusFilter === "pending" ? "Tidak ada pendaftaran yang menunggu persetujuan." : "Tidak ada warga yang cocok dengan pencarianmu."}
          </li>
        )}
        {filtered.map((u) => {
          const isMe = u.id === currentUserId;
          const tone: CapTone = u.role === "admin" ? "penting" : u.role === "ketua_rw" || u.role === "ketua_rt" ? "diproses" : "netral";
          // Ketua RT hanya mengurus pendaftar berperan warga
          const canDecide = canEditRoles || u.role === "warga";
          return (
            <li key={u.id} className="grid items-center gap-x-5 gap-y-3 border-b border-slate-200 px-5 py-4 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_90px_130px_170px] sm:px-6">
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-pandan font-serif text-[20px] text-pandan-ink" aria-hidden>
                  {u.full_name[0]?.toUpperCase()}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[17px] text-slate-900">
                    {u.full_name}
                    {isMe && <span className="ml-2 text-[13px] text-slate-500">(kamu)</span>}
                  </span>
                  <span className="block truncate text-[14px] text-slate-500">{u.email}</span>
                  {statusOf(u) !== "active" && canDecide && (
                    <span className="mt-2 flex flex-wrap items-center gap-2">
                      <span className={cn("rounded px-2 py-0.5 text-[12px]", statusOf(u) === "pending" ? "bg-kunyit text-kunyit-ink" : "bg-genteng text-genteng-ink")}>
                        {statusOf(u) === "pending" ? "Menunggu persetujuan" : "Ditolak"}
                      </span>
                      <Button size="sm" onClick={() => handleStatusChange(u.id, "active")} disabled={isPending && pendingId === u.id}>
                        Setujui
                      </Button>
                      {statusOf(u) === "pending" && (
                        <button
                          onClick={() => handleStatusChange(u.id, "rejected")}
                          disabled={isPending && pendingId === u.id}
                          className="h-8 rounded-full border border-slate-300 px-4 text-[14px] text-slate-700 hover:border-red-600 hover:text-red-700 disabled:opacity-50">
                          Tolak
                        </button>
                      )}
                    </span>
                  )}
                </span>
              </div>
              <span className="text-[15px] text-slate-600 sm:text-center">{formatRT(u.rt_number) || "—"}</span>
              <span className="text-[14px] text-slate-500">
                <CapStatus tone={tone} tilt={false}>{roleLabel(u.role)}</CapStatus>
                {u.jabatan && <span className="mt-1 block">{jabatanLabel(u.jabatan)}</span>}
                <span className="mt-1 block">sejak {formatDate(u.created_at)}</span>
              </span>
              {canEditRoles ? (
                <div className="space-y-2">
                  <label className="relative block">
                    <span className="sr-only">Peran untuk {u.full_name}</span>
                    <select
                      value={u.role}
                      disabled={isMe || (isPending && pendingId === u.id)}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                      className="h-10 w-full cursor-pointer appearance-none rounded-full border border-slate-300 bg-transparent pl-4 pr-9 text-[15px] text-slate-800 outline-hidden hover:border-slate-900 focus:border-slate-900 disabled:cursor-not-allowed disabled:opacity-50">
                      {roleOptions.map((r) => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
                  </label>
                  <label className="relative block">
                    <span className="sr-only">Jabatan untuk {u.full_name}</span>
                    <select
                      value={u.jabatan ?? ""}
                      disabled={isPending && pendingId === u.id}
                      onChange={(e) => handleJabatanChange(u.id, e.target.value as Jabatan | "")}
                      className="h-10 w-full cursor-pointer appearance-none rounded-full border border-slate-300 bg-transparent pl-4 pr-9 text-[15px] text-slate-800 outline-hidden hover:border-slate-900 focus:border-slate-900 disabled:cursor-not-allowed disabled:opacity-50">
                      {jabatanOptions.map((j) => (
                        <option key={j.value} value={j.value}>{j.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
                  </label>
                </div>
              ) : (
                <span aria-hidden />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
