import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import {
  Bell,
  Check,
  Copy,
  Download,
  Loader2,
  LogOut,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { PILLARS } from '@/src/data/eventContent';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '@/src/lib/firebase';
import { formatLagosTimestamp } from '@/src/lib/notifications';

interface StoredRegistration {
  id: string;
  fullName: string;
  email: string;
  whatsapp: string;
  country: string;
  topicsOfInterest: string[];
  goals: string;
  emailConsent: boolean;
  whatsappConsent: boolean;
  portalActive: boolean;
  accessTokenHash: string;
  createdAt?: Timestamp | null;
}

interface StoredNotification {
  id: string;
  registrationId: string;
  fullName: string;
  email: string;
  whatsapp: string;
  trigger: string;
  day: string;
  label: string;
  scheduledFor: string;
  emailConsent: boolean;
  whatsappConsent: boolean;
  emailStatus: string;
  whatsappStatus: string;
  emailError: string;
  whatsappError: string;
  attempts: number;
  lastAttemptAt: string;
}

interface AdminMeetingEntry {
  title: string;
  dateLabel: string;
  timeLabel: string;
  platform: string;
  meetingId: string;
  passcode: string;
  joinUrl: string;
  startIso: string;
  endIso: string;
}

interface AdminMeetingsConfig {
  portalAccessEnabled: boolean;
  day1: AdminMeetingEntry;
  day2: AdminMeetingEntry;
  updatedAtIso?: string;
}

interface ProviderReadiness {
  emailConfigured: boolean;
  whatsappConfigured: boolean;
  cronSecretConfigured: boolean;
  emailProvider: string;
  whatsappProvider: string;
}

interface OrganizerModalProps {
  open: boolean;
  onClose: () => void;
}

function escapeCsvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function buildDirectWhatsAppUrl(
  whatsapp: string,
  fullName: string,
  config: AdminMeetingsConfig | null,
  label?: string
): string {
  const digits = whatsapp.replace(/[^0-9]/g, '');
  const d1 = config?.day1;
  const d2 = config?.day2;
  const lines = [
    `Hello ${fullName},`,
    '',
    label ? `HEARTCODE 2026 Reminder — ${label}` : 'Your HEARTCODE 2026 Zoom access details:',
  ];
  if (d1) {
    lines.push(
      '',
      `DAY 1 (${d1.dateLabel}, ${d1.timeLabel})`,
      `Meeting ID: ${d1.meetingId}`,
      `Passcode: ${d1.passcode}`,
      `Join: ${d1.joinUrl}`
    );
  }
  if (d2) {
    lines.push(
      '',
      `DAY 2 (${d2.dateLabel}, ${d2.timeLabel})`,
      `Meeting ID: ${d2.meetingId}`,
      `Passcode: ${d2.passcode}`,
      `Join: ${d2.joinUrl}`
    );
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function buildDirectMailtoUrl(
  email: string,
  fullName: string,
  config: AdminMeetingsConfig | null,
  label?: string
): string {
  const subject = label
    ? `HEARTCODE 2026 — ${label}`
    : 'HEARTCODE 2026 — Your Official Zoom Links';
  const d1 = config?.day1;
  const d2 = config?.day2;
  const lines = [
    `Hello ${fullName},`,
    '',
    'Here are your official Zoom meeting details for HEARTCODE 2026:',
  ];
  if (d1) {
    lines.push(
      '',
      `DAY 1 — ${d1.dateLabel} (${d1.timeLabel})`,
      `Meeting ID: ${d1.meetingId}`,
      `Passcode: ${d1.passcode}`,
      `Join URL: ${d1.joinUrl}`
    );
  }
  if (d2) {
    lines.push(
      '',
      `DAY 2 — ${d2.dateLabel} (${d2.timeLabel})`,
      `Meeting ID: ${d2.meetingId}`,
      `Passcode: ${d2.passcode}`,
      `Join URL: ${d2.joinUrl}`
    );
  }
  lines.push('', 'See you live — Ambassador Heartcode');
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(lines.join('\n'))}`;
}

function statusTextColor(status: string): string {
  switch (status) {
    case 'sent':
      return 'text-[#0052E5] font-semibold';
    case 'failed':
      return 'text-[#C4006B] font-semibold';
    case 'not_configured':
      return 'text-[#8A5A00] font-medium';
    case 'skipped_no_consent':
      return 'text-[#556282] italic';
    default:
      return 'text-[#334166]';
  }
}

export function OrganizerModal({ open, onClose }: OrganizerModalProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState<'participants' | 'meetings' | 'reminders'>(
    'participants'
  );

  // Participants state
  const [registrations, setRegistrations] = useState<StoredRegistration[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [pillarFilter, setPillarFilter] = useState('all');

  // Meetings state
  const [meetingsConfig, setMeetingsConfig] = useState<AdminMeetingsConfig | null>(null);
  const [providers, setProviders] = useState<ProviderReadiness | null>(null);
  const [savingMeetings, setSavingMeetings] = useState(false);
  const [meetingNotice, setMeetingNotice] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Reminders state
  const [notifications, setNotifications] = useState<StoredNotification[]>([]);
  const [notifFilter, setNotifFilter] = useState('all');
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [resendNotice, setResendNotice] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const isAuthorizedAdmin =
    Boolean(user) &&
    user?.emailVerified === true &&
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const loadAllAdminData = useCallback(async () => {
    if (!authReady || !user) return;
    setLoading(true);
    setErrorMessage('');
    try {
      // 1. Registrations
      const regCol = collection(db, 'registrations');
      const countSnap = await getCountFromServer(regCol);
      setTotalCount(countSnap.data().count);

      const regSnap = await getDocs(query(regCol, orderBy('createdAt', 'desc'), limit(150)));
      const regItems: StoredRegistration[] = regSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          fullName: String(data.fullName ?? ''),
          email: String(data.email ?? ''),
          whatsapp: String(data.whatsapp ?? ''),
          country: String(data.country ?? ''),
          topicsOfInterest: Array.isArray(data.topicsOfInterest)
            ? data.topicsOfInterest.filter((x): x is string => typeof x === 'string')
            : [],
          goals: String(data.goals ?? ''),
          emailConsent: data.emailConsent !== false,
          whatsappConsent: data.whatsappConsent !== false,
          portalActive: data.portalActive !== false,
          accessTokenHash: String(data.accessTokenHash ?? ''),
          createdAt: data.createdAt ?? null,
        };
      });
      setRegistrations(regItems);

      // 2. Notifications
      const notifCol = collection(db, 'event_notifications');
      const notifSnap = await getDocs(query(notifCol, orderBy('createdAt', 'desc'), limit(200)));
      setNotifications(
        notifSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            registrationId: String(data.registrationId ?? ''),
            fullName: String(data.fullName ?? ''),
            email: String(data.email ?? ''),
            whatsapp: String(data.whatsapp ?? ''),
            trigger: String(data.trigger ?? ''),
            day: String(data.day ?? ''),
            label: String(data.label ?? ''),
            scheduledFor: String(data.scheduledFor ?? ''),
            emailConsent: data.emailConsent === true,
            whatsappConsent: data.whatsappConsent === true,
            emailStatus: String(data.emailStatus ?? 'pending'),
            whatsappStatus: String(data.whatsappStatus ?? 'pending'),
            emailError: String(data.emailError ?? ''),
            whatsappError: String(data.whatsappError ?? ''),
            attempts: Number(data.attempts ?? 0),
            lastAttemptAt: String(data.lastAttemptAt ?? ''),
          };
        })
      );

      // 3. Server-verified meeting settings + provider readiness
      const idToken = await user.getIdToken();
      const apiRes = await fetch('/api/admin/meetings', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (apiRes.ok) {
        const apiData = (await apiRes.json()) as {
          config: AdminMeetingsConfig;
          providers: ProviderReadiness;
        };
        setMeetingsConfig(apiData.config);
        setProviders(apiData.providers);
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'registrations');
      } catch {
        setErrorMessage(
          'Access denied or unable to load organizer data. Ensure you are signed in with your verified organizer Google account.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    if (open && authReady && user) {
      void loadAllAdminData();
    }
  }, [open, authReady, user, loadAllAdminData]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredRegistrations = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return registrations.filter((reg) => {
      const matchesPillar =
        pillarFilter === 'all' || reg.topicsOfInterest.includes(pillarFilter);
      if (!matchesPillar) return false;
      if (!term) return true;
      return (
        reg.fullName.toLowerCase().includes(term) ||
        reg.email.toLowerCase().includes(term) ||
        reg.country.toLowerCase().includes(term)
      );
    });
  }, [registrations, searchTerm, pillarFilter]);

  const filteredNotifications = useMemo(() => {
    if (notifFilter === 'all') return notifications;
    return notifications.filter((n) => n.trigger === notifFilter);
  }, [notifications, notifFilter]);

  const handleToggleParticipantAccess = async (reg: StoredRegistration) => {
    const nextActive = !reg.portalActive;
    try {
      await updateDoc(doc(db, 'registrations', reg.id), { portalActive: nextActive });
      if (reg.accessTokenHash) {
        await updateDoc(doc(db, 'portal_tokens', reg.accessTokenHash), { active: nextActive });
      }
      setRegistrations((prev) =>
        prev.map((r) => (r.id === reg.id ? { ...r, portalActive: nextActive } : r))
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `registrations/${reg.id}`);
      } catch {
        setErrorMessage('Could not update participant portal access.');
      }
    }
  };

  const handleSaveMeetings = async () => {
    if (!user || !meetingsConfig) return;
    setSavingMeetings(true);
    setMeetingNotice('');
    setErrorMessage('');
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/meetings', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(meetingsConfig),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        config?: AdminMeetingsConfig;
        providers?: ProviderReadiness;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMessage(data.error || 'Failed to save meeting settings.');
        return;
      }
      if (data.config) setMeetingsConfig(data.config);
      if (data.providers) setProviders(data.providers);
      setMeetingNotice('Meeting details and portal access toggle saved to Firestore.');
    } catch {
      setErrorMessage('Network error while saving meeting settings.');
    } finally {
      setSavingMeetings(false);
    }
  };

  const handleManualResend = async (
    notif: StoredNotification,
    channel: 'email' | 'whatsapp' | 'both'
  ) => {
    if (!user) return;
    setResendingId(`${notif.id}-${channel}`);
    setResendNotice('');
    setErrorMessage('');
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/notifications/resend', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName: notif.fullName,
          email: notif.email,
          whatsapp: notif.whatsapp,
          emailConsent: notif.emailConsent,
          whatsappConsent: notif.whatsappConsent,
          trigger: notif.trigger,
          channel,
        }),
      });
      const data = (await res.json()) as {
        attemptedAt?: string;
        email?: { status: string; error: string } | null;
        whatsapp?: { status: string; error: string } | null;
        error?: string;
      };
      if (!res.ok) {
        setErrorMessage(data.error || 'Resend request failed.');
        return;
      }

      const nextEmailStatus = data.email?.status ?? notif.emailStatus;
      const nextWhatsappStatus = data.whatsapp?.status ?? notif.whatsappStatus;
      const nextEmailError = data.email ? data.email.error : notif.emailError;
      const nextWhatsappError = data.whatsapp ? data.whatsapp.error : notif.whatsappError;
      const nextAttempts = notif.attempts + 1;
      const lastAttemptAt = data.attemptedAt || new Date().toISOString();

      await updateDoc(doc(db, 'event_notifications', notif.id), {
        emailStatus: nextEmailStatus,
        whatsappStatus: nextWhatsappStatus,
        emailError: nextEmailError.slice(0, 500),
        whatsappError: nextWhatsappError.slice(0, 500),
        attempts: nextAttempts,
        lastAttemptAt,
      });

      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notif.id
            ? {
                ...n,
                emailStatus: nextEmailStatus,
                whatsappStatus: nextWhatsappStatus,
                emailError: nextEmailError,
                whatsappError: nextWhatsappError,
                attempts: nextAttempts,
                lastAttemptAt,
              }
            : n
        )
      );

      setResendNotice(
        `Attempt recorded for ${notif.fullName} (${notif.label}) — Email: ${nextEmailStatus}, WhatsApp: ${nextWhatsappStatus}.`
      );
    } catch {
      setErrorMessage('Could not complete resend request.');
    } finally {
      setResendingId(null);
    }
  };

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const handleSignIn = async () => {
    setErrorMessage('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Sign-in was cancelled.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setRegistrations([]);
    setNotifications([]);
    setMeetingsConfig(null);
    setTotalCount(null);
    setErrorMessage('');
  };

  const exportCsv = () => {
    const header = [
      'Full Name',
      'Email',
      'WhatsApp',
      'Country',
      'Topics',
      'Goals',
      'Email Consent',
      'WhatsApp Consent',
      'Portal Access',
      'Submitted',
    ];
    const rows = filteredRegistrations.map((reg) => [
      reg.fullName,
      reg.email,
      reg.whatsapp,
      reg.country,
      reg.topicsOfInterest.join('; '),
      reg.goals,
      reg.emailConsent ? 'Yes' : 'No',
      reg.whatsappConsent ? 'Yes' : 'No',
      reg.portalActive ? 'Active' : 'Disabled',
      reg.createdAt ? reg.createdAt.toDate().toISOString() : '',
    ]);
    const csv = [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'heartcode-2026-registrations.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Organizer Admin Dashboard"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060D2E]/85 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden border border-[#E2E8F2] bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E8F2] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#0052E5]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-bold text-[#0A1448]">
                HEARTCODE 2026 · Admin Dashboard
              </h2>
              <p className="text-xs text-[#556282]">
                Registrations, Zoom meeting management, and reminder delivery monitor
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin dashboard"
            className="inline-flex h-10 w-10 items-center justify-center border border-[#E2E8F2] text-[#0A1448] hover:border-[#0A1448]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {!authReady ? (
            <div className="flex items-center justify-center py-16 text-sm text-[#556282]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Checking session...
            </div>
          ) : !user ? (
            <div className="mx-auto max-w-md py-12 text-center">
              <p className="text-sm leading-relaxed text-[#334166]">
                Attendee records, Zoom settings, and reminder logs are protected. Sign in with your
                authorized Google account to manage HEARTCODE 2026.
              </p>
              {errorMessage && (
                <p className="mt-4 text-xs font-medium text-[#C4006B]">{errorMessage}</p>
              )}
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center bg-[#0A1448] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0052E5]"
              >
                Sign in with Google
              </button>
            </div>
          ) : (
            <div>
              {/* Top Control Bar */}
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F2] pb-4">
                <div className="text-xs text-[#556282]">
                  Signed in as <span className="font-semibold text-[#0A1448]">{user.email}</span>
                  {totalCount !== null && (
                    <>
                      <span className="mx-2">·</span>
                      <span className="font-semibold tabular-nums text-[#0A1448]">
                        {totalCount} {totalCount === 1 ? 'participant' : 'participants'}
                      </span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void loadAllAdminData()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#E2E8F2] px-3 text-xs font-semibold text-[#0A1448] hover:border-[#0052E5]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#E2E8F2] px-3 text-xs font-semibold text-[#334166] hover:text-[#0A1448]"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign out
                  </button>
                </div>
              </div>

              {/* Section Tabs */}
              <div
                role="tablist"
                aria-label="Admin sections"
                className="mb-6 flex flex-wrap gap-1 border border-[#E2E8F2] bg-[#F7F9FC] p-1"
              >
                {[
                  { id: 'participants' as const, label: 'Participants', icon: Users },
                  { id: 'meetings' as const, label: 'Zoom Meetings', icon: Video },
                  { id: 'reminders' as const, label: 'Reminders', icon: Bell },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex min-h-[38px] items-center gap-2 px-4 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#0A1448] text-white'
                          : 'text-[#334166] hover:text-[#0A1448]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {errorMessage && (
                <div className="mb-5 border border-[#E6007E]/30 bg-[#FDF2F8] px-4 py-3 text-sm text-[#0A1448]">
                  {errorMessage}
                  {!isAuthorizedAdmin && (
                    <p className="mt-1 text-xs text-[#556282]">
                      Authorized organizer email required.
                    </p>
                  )}
                </div>
              )}

              {loading ? (
                <div className="flex items-center justify-center py-14 text-sm text-[#556282]">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading organizer workspace...
                </div>
              ) : activeTab === 'participants' ? (
                <div>
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="grid flex-1 gap-3 sm:grid-cols-3">
                      <div className="relative sm:col-span-2">
                        <Search
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#556282]"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          placeholder="Search by name, email, or country"
                          className="min-h-[40px] w-full border border-[#CFD7E6] bg-white pl-9 pr-3 text-sm text-[#0A1448] focus:border-[#0052E5] focus:outline-none"
                        />
                      </div>
                      <select
                        value={pillarFilter}
                        onChange={(e) => setPillarFilter(e.target.value)}
                        aria-label="Filter by pillar"
                        className="min-h-[40px] border border-[#CFD7E6] bg-white px-3 text-sm text-[#0A1448] focus:border-[#0052E5] focus:outline-none"
                      >
                        <option value="all">All Pillars</option>
                        {PILLARS.map((p) => (
                          <option key={p.number} value={p.title}>
                            {p.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    {filteredRegistrations.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(
                              'all-emails',
                              filteredRegistrations.map((r) => r.email).join(', ')
                            )
                          }
                          className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E2E8F2] bg-white px-4 text-xs font-semibold text-[#0A1448] hover:border-[#0052E5]"
                        >
                          {copiedId === 'all-emails' ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#0052E5]" /> Emails Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy All Emails
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={exportCsv}
                          className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#0052E5] px-4 text-xs font-semibold text-white hover:bg-[#0040B8]"
                        >
                          <Download className="h-3.5 w-3.5" /> Export CSV
                        </button>
                      </div>
                    )}
                  </div>

                  {filteredRegistrations.length === 0 ? (
                    <p className="border border-[#E2E8F2] py-12 text-center text-sm text-[#556282]">
                      No registered participants match the current view.
                    </p>
                  ) : (
                    <div className="overflow-x-auto border border-[#E2E8F2]">
                      <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                        <thead className="border-b border-[#E2E8F2] bg-[#F7F9FC] text-[#556282]">
                          <tr>
                            <th className="px-4 py-3 font-semibold">Attendee</th>
                            <th className="px-4 py-3 font-semibold">WhatsApp</th>
                            <th className="px-4 py-3 font-semibold">Country</th>
                            <th className="px-4 py-3 font-semibold">Quick Send (No API)</th>
                            <th className="px-4 py-3 font-semibold">Portal Access</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F2]">
                          {filteredRegistrations.map((reg) => (
                            <tr key={reg.id} className="align-top hover:bg-[#F7F9FC]/60">
                              <td className="px-4 py-3">
                                <p className="font-semibold text-[#0A1448]">{reg.fullName}</p>
                                <p className="text-[#556282]">{reg.email}</p>
                                <p className="mt-1 text-[11px] text-[#556282]">
                                  {reg.topicsOfInterest.join(' · ')}
                                </p>
                              </td>
                              <td className="px-4 py-3 tabular-nums text-[#334166]">
                                {reg.whatsapp}
                              </td>
                              <td className="px-4 py-3 text-[#334166]">{reg.country}</td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap gap-1.5">
                                  <a
                                    href={buildDirectWhatsAppUrl(
                                      reg.whatsapp,
                                      reg.fullName,
                                      meetingsConfig
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[30px] items-center border border-[#0052E5]/30 bg-[#F0F5FF] px-2.5 text-[11px] font-semibold text-[#0052E5] hover:bg-[#0052E5] hover:text-white"
                                  >
                                    WhatsApp
                                  </a>
                                  <a
                                    href={buildDirectMailtoUrl(
                                      reg.email,
                                      reg.fullName,
                                      meetingsConfig
                                    )}
                                    className="inline-flex min-h-[30px] items-center border border-[#E2E8F2] bg-white px-2.5 text-[11px] font-semibold text-[#0A1448] hover:border-[#0A1448]"
                                  >
                                    Email
                                  </a>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => void handleToggleParticipantAccess(reg)}
                                  className={`min-h-[32px] border px-3 text-xs font-semibold transition-colors ${
                                    reg.portalActive
                                      ? 'border-[#0052E5] bg-[#F0F5FF] text-[#0052E5] hover:bg-[#0052E5] hover:text-white'
                                      : 'border-[#E6007E]/40 bg-[#FDF2F8] text-[#C4006B]'
                                  }`}
                                >
                                  {reg.portalActive ? 'Enabled' : 'Disabled'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : activeTab === 'meetings' && meetingsConfig ? (
                <div className="space-y-6">
                  {meetingNotice && (
                    <div className="border border-[#0052E5]/30 bg-[#F0F5FF] px-4 py-3 text-sm text-[#0A1448]">
                      {meetingNotice}
                    </div>
                  )}

                  {/* Global Portal Access Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border border-[#E2E8F2] bg-[#F7F9FC] p-5">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#0A1448]">
                        Participant Event Portal Access
                      </h3>
                      <p className="mt-1 text-xs text-[#556282]">
                        When disabled, all registered participants receive a 403 closed notice from
                        the server.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setMeetingsConfig((prev) =>
                          prev
                            ? { ...prev, portalAccessEnabled: !prev.portalAccessEnabled }
                            : prev
                        )
                      }
                      className={`min-h-[40px] px-5 text-xs font-bold transition-colors ${
                        meetingsConfig.portalAccessEnabled
                          ? 'bg-[#0052E5] text-white'
                          : 'border border-[#E6007E] bg-white text-[#C4006B]'
                      }`}
                    >
                      {meetingsConfig.portalAccessEnabled
                        ? 'Portal Access: ENABLED'
                        : 'Portal Access: DISABLED'}
                    </button>
                  </div>

                  {/* Day 1 & Day 2 Forms */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    {(['day1', 'day2'] as const).map((dayKey) => {
                      const entry = meetingsConfig[dayKey];
                      const updateField = (field: keyof AdminMeetingEntry, value: string) => {
                        setMeetingsConfig((prev) =>
                          prev
                            ? {
                                ...prev,
                                [dayKey]: { ...prev[dayKey], [field]: value },
                              }
                            : prev
                        );
                      };
                      return (
                        <div key={dayKey} className="border border-[#E2E8F2] bg-white p-5 space-y-3.5">
                          <div className="flex items-center justify-between">
                            <h3 className="font-display text-base font-bold text-[#0A1448]">
                              {dayKey === 'day1'
                                ? 'Day 1 — 29 December 2026'
                                : 'Day 2 — 30 December 2026'}
                            </h3>
                            <button
                              type="button"
                              onClick={() => void handleCopy(`${dayKey}-admin`, entry.joinUrl)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052E5] hover:underline"
                            >
                              {copiedId === `${dayKey}-admin` ? (
                                <>
                                  <Check className="h-3.5 w-3.5" /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" /> Copy Link
                                </>
                              )}
                            </button>
                          </div>

                          {(
                            [
                              ['title', 'Meeting Title'],
                              ['dateLabel', 'Date Label'],
                              ['timeLabel', 'Time Label (WAT)'],
                              ['meetingId', 'Zoom Meeting ID'],
                              ['passcode', 'Passcode'],
                              ['joinUrl', 'Official Zoom Join URL'],
                            ] as const
                          ).map(([field, label]) => (
                            <div key={field}>
                              <label className="block text-xs font-semibold text-[#334166]">
                                {label}
                              </label>
                              <input
                                type="text"
                                value={entry[field]}
                                onChange={(e) => updateField(field, e.target.value)}
                                className="mt-1 block min-h-[38px] w-full border border-[#CFD7E6] bg-white px-3 text-xs text-[#0A1448] focus:border-[#0052E5] focus:outline-none"
                              />
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={savingMeetings}
                    onClick={() => void handleSaveMeetings()}
                    className="inline-flex min-h-[46px] items-center gap-2 bg-[#0052E5] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0040B8] disabled:opacity-70"
                  >
                    {savingMeetings ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save Meeting Settings
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Calm Sending Summary */}
                  <div className="border border-[#E2E8F2] bg-[#F7F9FC] p-4 text-xs text-[#334166]">
                    <p className="font-semibold text-[#0A1448]">
                      No API keys needed to send reminders right now
                    </p>
                    <p className="mt-1">
                      Use <strong className="text-[#0A1448]">Open WhatsApp</strong> or{' '}
                      <strong className="text-[#0A1448]">Open Email</strong> below to send any
                      pre-filled Zoom reminder directly from your phone or computer.{' '}
                      {providers &&
                      (providers.emailConfigured || providers.whatsappConfigured)
                        ? 'Automated API sending is also active for configured channels.'
                        : 'Optional automated sending (Resend / WhatsApp Cloud API) can be added later anytime.'}
                    </p>
                  </div>

                  {resendNotice && (
                    <div className="border border-[#E2E8F2] bg-[#F7F9FC] px-4 py-3 text-xs text-[#0A1448]">
                      {resendNotice}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <select
                      value={notifFilter}
                      onChange={(e) => setNotifFilter(e.target.value)}
                      aria-label="Filter notifications by trigger"
                      className="min-h-[38px] border border-[#CFD7E6] bg-white px-3 text-xs text-[#0A1448]"
                    >
                      <option value="all">All Triggers</option>
                      <option value="immediate">Immediate Welcome</option>
                      <option value="day1_48h">Day 1 — 48h Before</option>
                      <option value="day1_24h">Day 1 — 24h Before</option>
                      <option value="day1_1h">Day 1 — 1h Before</option>
                      <option value="day1_15m">Day 1 — 15m Before</option>
                      <option value="day2_48h">Day 2 — 48h Before</option>
                      <option value="day2_24h">Day 2 — 24h Before</option>
                      <option value="day2_1h">Day 2 — 1h Before</option>
                      <option value="day2_15m">Day 2 — 15m Before</option>
                    </select>
                    <p className="text-xs text-[#556282] tabular-nums">
                      {filteredNotifications.length} scheduled items
                    </p>
                  </div>

                  {filteredNotifications.length === 0 ? (
                    <p className="border border-[#E2E8F2] py-12 text-center text-sm text-[#556282]">
                      No reminder jobs scheduled yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto border border-[#E2E8F2]">
                      <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                        <thead className="border-b border-[#E2E8F2] bg-[#F7F9FC] text-[#556282]">
                          <tr>
                            <th className="px-4 py-3 font-semibold">Recipient</th>
                            <th className="px-4 py-3 font-semibold">Trigger &amp; Time (WAT)</th>
                            <th className="px-4 py-3 font-semibold">Email Status</th>
                            <th className="px-4 py-3 font-semibold">WhatsApp Status</th>
                            <th className="px-4 py-3 font-semibold">Send Reminder</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F2]">
                          {filteredNotifications.map((notif) => (
                            <tr key={notif.id} className="align-top hover:bg-[#F7F9FC]/60">
                              <td className="px-4 py-3">
                                <p className="font-semibold text-[#0A1448]">{notif.fullName}</p>
                                <p className="text-[#556282]">{notif.email}</p>
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-medium text-[#0A1448]">{notif.label}</p>
                                <p className="tabular-nums text-[#556282]">
                                  {formatLagosTimestamp(notif.scheduledFor)}
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <span className={statusTextColor(notif.emailStatus)}>
                                  {notif.emailStatus}
                                </span>
                                {notif.emailError && (
                                  <p className="mt-0.5 max-w-[180px] text-[11px] text-[#556282]">
                                    {notif.emailError}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <span className={statusTextColor(notif.whatsappStatus)}>
                                  {notif.whatsappStatus}
                                </span>
                                {notif.whatsappError && (
                                  <p className="mt-0.5 max-w-[180px] text-[11px] text-[#556282]">
                                    {notif.whatsappError}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap gap-1.5">
                                  <a
                                    href={buildDirectWhatsAppUrl(
                                      notif.whatsapp,
                                      notif.fullName,
                                      meetingsConfig,
                                      notif.label
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[30px] items-center border border-[#0052E5]/30 bg-[#F0F5FF] px-2.5 text-[11px] font-semibold text-[#0052E5] hover:bg-[#0052E5] hover:text-white"
                                  >
                                    Open WhatsApp
                                  </a>
                                  <a
                                    href={buildDirectMailtoUrl(
                                      notif.email,
                                      notif.fullName,
                                      meetingsConfig,
                                      notif.label
                                    )}
                                    className="inline-flex min-h-[30px] items-center border border-[#E2E8F2] bg-white px-2.5 text-[11px] font-semibold text-[#0A1448] hover:border-[#0A1448]"
                                  >
                                    Open Email
                                  </a>
                                  {(providers?.emailConfigured ||
                                    providers?.whatsappConfigured) && (
                                    <button
                                      type="button"
                                      disabled={resendingId !== null}
                                      onClick={() => void handleManualResend(notif, 'both')}
                                      className="inline-flex min-h-[30px] items-center gap-1 border border-[#E2E8F2] px-2.5 text-[11px] font-semibold text-[#0A1448] hover:border-[#0052E5] disabled:opacity-50"
                                    >
                                      <Send className="h-3 w-3" /> API Send
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
