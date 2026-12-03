// ============================================================
// RWCONNECT - Type Definitions
// ============================================================

// User & Auth
export type UserRole = 'admin' | 'ketua_rw' | 'ketua_rt' | 'warga'
export type Jabatan = 'ketua' | 'sekretaris' | 'bendahara'
export type UserStatus = 'pending' | 'active' | 'rejected'

export interface User {
  id: string
  email: string
  full_name: string
  phone?: string
  address?: string
  rt_number?: string
  role: UserRole
  /** Jabatan pengurus; hanya label, kecuali bendahara yang boleh mencatat kas RT-nya */
  jabatan?: Jabatan | null
  status?: UserStatus
  email_notifications?: boolean
  avatar_url?: string
  created_at: string
  updated_at: string
}

// Announcement
export type AnnouncementCategory =
  | 'penting'
  | 'kegiatan'
  | 'kesehatan'
  | 'keamanan'
  | 'sosial'
  | 'umum'

export type AnnouncementPriority = 'tinggi' | 'sedang' | 'rendah'

export interface Announcement {
  id: string
  title: string
  content: string
  category: AnnouncementCategory
  priority: AnnouncementPriority
  author_id: string
  author?: User
  image_url?: string
  /** RT tujuan ('03'); kosong/null = semua RT */
  target_rt?: string | null
  is_pinned: boolean
  is_published: boolean
  published_at?: string
  expires_at?: string
  view_count: number
  created_at: string
  updated_at: string
}

export interface CreateAnnouncementPayload {
  title: string
  content: string
  category: AnnouncementCategory
  priority: AnnouncementPriority
  image_url?: string
  target_rt?: string | null
  is_pinned?: boolean
  expires_at?: string
}

// Calendar / Event
export type EventCategory =
  | 'rapat'
  | 'kerja_bakti'
  | 'posyandu'
  | 'arisan'
  | 'keamanan'
  | 'sosial'
  | 'lainnya'

export interface CalendarEvent {
  id: string
  title: string
  description?: string
  category: EventCategory
  location?: string
  start_date: string
  end_date?: string
  is_all_day: boolean
  organizer_id: string
  organizer?: User
  max_participants?: number
  /** RT tujuan ('03'); kosong/null = semua RT */
  target_rt?: string | null
  created_at: string
  updated_at: string
}

export interface CreateEventPayload {
  title: string
  description?: string
  category: EventCategory
  location?: string
  /** ISO 8601 dengan offset, mis. 2026-12-01T09:00:00+07:00 */
  start_date: string
  end_date?: string
  is_all_day: boolean
  target_rt?: string | null
}

// Aspiration / Laporan
export type AspirationStatus = 'baru' | 'diproses' | 'selesai' | 'ditolak'
export type AspirationCategory =
  | 'infrastruktur'
  | 'keamanan'
  | 'kebersihan'
  | 'sosial'
  | 'administrasi'
  | 'lainnya'

export interface Aspiration {
  id: string
  title: string
  content: string
  category: AspirationCategory
  status: AspirationStatus
  author_id: string
  author?: User
  is_anonymous: boolean
  image_url?: string
  admin_response?: string
  admin_response_at?: string
  upvote_count: number
  /** RT penulis ('03'); null untuk aspirasi anonim bagi non-staf */
  rt_number?: string | null
  resolved_at?: string | null
  /** Saran AI — hanya terisi untuk pengurus (migration 010) */
  ai_summary?: string | null
  ai_category?: AspirationCategory | null
  ai_urgency?: 'rendah' | 'sedang' | 'tinggi' | null
  ai_flags?: string[] | null
  /** Diteruskan Ketua RT ke pengurus RW (migration 012) */
  escalated_at?: string | null
  escalation_note?: string | null
  created_at: string
  updated_at: string
}

export interface CreateAspirationPayload {
  title: string
  content: string
  category: AspirationCategory
  is_anonymous: boolean
  image_url?: string
}

// Polling, kas, laporan kejadian (migration 013)
interface PollOption {
  id: string
  label: string
  position: number
  votes: number
}

export interface Poll {
  id: string
  title: string
  description?: string | null
  /** '03'; null = seluruh RW */
  rt_number?: string | null
  closes_at: string
  is_closed: boolean
  created_at: string
  options: PollOption[]
  /** Pilihan yang sudah dipilih pengguna ini, bila ada */
  my_option_id?: string | null
}

export interface CashEntry {
  id: string
  /** '03'; null = kas RW */
  rt_number?: string | null
  entry_date: string
  kind: 'masuk' | 'keluar'
  amount: number
  description: string
  created_at: string
}

type IncidentKind = 'kelahiran' | 'kematian' | 'pendatang' | 'pindah'

export interface IncidentReport {
  id: string
  kind: IncidentKind
  person_name: string
  event_date: string
  rt_number: string
  note?: string | null
  reported_by: string
  reporter?: { full_name: string } | null
  handled_at?: string | null
  created_at: string
}

// Notification
export type NotificationType = 'announcement' | 'event' | 'aspiration_update' | 'account' | 'incident'

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  message: string
  is_read: boolean
  reference_id?: string | null
  created_at: string
}

// Server Action result
export interface ActionResult<T = void> {
  success: boolean
  data?: T
  error?: string
  fieldErrors?: Record<string, string>
}

// UI State
export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: string
  type: ToastType
  title: string
  message?: string
  duration?: number
}

