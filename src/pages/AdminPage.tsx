import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Eye,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Split,
  Trash2,
  X,
} from 'lucide-react';
import type { AreaAvailability, AreaRecord, TehsilName } from '../data/areasData';
import {
  AREA_COUNTS,
  BASE_AREAS,
  searchAreas,
  slugifyAreaId,
  TEHSIL_LIST,
} from '../data/areasData';
import type {
  AdminAllowlistEntry,
  AreaNotificationRecord,
  BookingStatus,
  ComplaintRecord,
  ComplaintStatus,
  DriverDocumentRecord,
  DriverPrivate,
  DriverProfile,
  Language,
  RideRequestContact,
  RideRequestRecord,
  SeatRequestRecord,
  SharedTripRecord,
  UserProfile,
} from '../types';
import {
  addAdminEmail,
  adminFetchDashboard,
  adminFetchDriverDocuments,
  adminSetDriverStatus,
  adminUpdateComplaint,
  deleteAreaInFirestore,
  removeAdminEmail,
  saveAreaOverride,
  seedAllBaseAreasToFirestore,
  splitMergedAreaInFirestore,
  updateRideRequestStatus,
  updateSharedTripStatus,
} from '../lib/dbService';
import { formatReadableError, SUPERADMIN_EMAIL } from '../lib/firebase';
import { isValidEmail } from '../lib/validation';
import { formatFileSize } from '../lib/imageCompress';
import { StatusText } from '../components/StatusText';

type AdminTab =
  | 'overview'
  | 'drivers'
  | 'users'
  | 'rides'
  | 'areas'
  | 'complaints'
  | 'admins';

interface Props {
  lang: Language;
  user: User | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  areas: AreaRecord[];
  onRefreshAreas: () => Promise<void>;
  onSignIn: () => void;
  onToast: (msg: string, tone?: 'ok' | 'err') => void;
}

export function AdminPage({
  lang,
  user,
  isAdmin,
  isSuperAdmin,
  areas,
  onRefreshAreas,
  onSignIn,
  onToast,
}: Props) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [drivers, setDrivers] = useState<DriverProfile[]>([]);
  const [driverPrivMap, setDriverPrivMap] = useState<Record<string, DriverPrivate>>({});
  const [rides, setRides] = useState<RideRequestRecord[]>([]);
  const [rideContactMap, setRideContactMap] = useState<Record<string, RideRequestContact>>({});
  const [trips, setTrips] = useState<SharedTripRecord[]>([]);
  const [seatReqs, setSeatReqs] = useState<SeatRequestRecord[]>([]);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [notifs, setNotifs] = useState<AreaNotificationRecord[]>([]);
  const [adminList, setAdminList] = useState<AdminAllowlistEntry[]>([]);

  // Driver inspection state
  const [selectedDriverUid, setSelectedDriverUid] = useState<string | null>(null);
  const [driverDocs, setDriverDocs] = useState<DriverDocumentRecord[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [driverNoteInput, setDriverNoteInput] = useState('');
  const [zoomDocUrl, setZoomDocUrl] = useState<string | null>(null);

  // Areas editor state
  const [areaSearch, setAreaSearch] = useState('');
  const [areaFilterMerged, setAreaFilterMerged] = useState(false);
  const [editingArea, setEditingArea] = useState<AreaRecord | null>(null);
  const [editAliasesText, setEditAliasesText] = useState('');
  const [newAreaName, setNewAreaName] = useState('');
  const [newAreaTehsil, setNewAreaTehsil] = useState<TehsilName>('Mansehra');
  const [seeding, setSeeding] = useState(false);

  // Complaint note drafts
  const [complaintNotes, setComplaintNotes] = useState<Record<string, string>>({});

  // Superadmin add admin
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    setError('');
    try {
      const data = await adminFetchDashboard();
      setUsers(data.users);
      setDrivers(data.driverProfiles);
      setDriverPrivMap(data.driverPrivateMap);
      setRides(data.rideRequests);
      setRideContactMap(data.rideContactMap);
      setTrips(data.sharedTrips);
      setSeatReqs(data.seatRequests);
      setComplaints(data.complaints);
      setNotifs(data.areaNotifications);
      setAdminList(data.adminAllowlist);
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const filteredAreas = useMemo(() => {
    const base = searchAreas(areas, areaSearch);
    return (areaFilterMerged ? base.filter((a) => a.splitOrigins.length > 1) : base).slice(0, 120);
  }, [areas, areaSearch, areaFilterMerged]);

  const notifCountsByArea = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const n of notifs) {
      counts[n.areaId] = (counts[n.areaId] || 0) + 1;
    }
    return counts;
  }, [notifs]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <Shield className="w-10 h-10 mx-auto text-[#0B0B0C]" aria-hidden="true" />
        <h1 className="font-display text-3xl font-bold text-[#0B0B0C]">Admin panel</h1>
        <p className="text-sm text-[#5A5D66]">
          Sign in with an authorized Google account to access BARQ administration.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-6 py-3 rounded-xl bg-[#0B0B0C] text-white text-sm font-semibold"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <Shield className="w-10 h-10 mx-auto text-[#C81E1E]" aria-hidden="true" />
        <h1 className="font-display text-3xl font-bold text-[#0B0B0C]">Access restricted</h1>
        <p className="text-sm text-[#5A5D66]">
          Your account ({user.email}) is not authorized as an admin. Only Superadmin ({SUPERADMIN_EMAIL}) can add or remove admins.
        </p>
      </div>
    );
  }

  const openDriverDocs = async (uid: string) => {
    setSelectedDriverUid(uid);
    setDriverNoteInput(driverPrivMap[uid]?.adminNote || '');
    setDocsLoading(true);
    setDriverDocs([]);
    try {
      const docs = await adminFetchDriverDocuments(uid);
      setDriverDocs(docs);
    } catch (err) {
      onToast(formatReadableError(err), 'err');
    } finally {
      setDocsLoading(false);
    }
  };

  const handleDriverDecision = async (
    uid: string,
    status: 'pending' | 'verified' | 'rejected'
  ) => {
    try {
      await adminSetDriverStatus(uid, status, driverNoteInput);
      onToast(`Driver marked as ${status}.`);
      await loadDashboard();
    } catch (err) {
      onToast(formatReadableError(err), 'err');
    }
  };

  const handleSaveAreaEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArea) return;
    if (!editingArea.name.trim()) return;
    try {
      const aliases = editAliasesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await saveAreaOverride({
        ...editingArea,
        aliases,
      });
      setEditingArea(null);
      await onRefreshAreas();
      onToast('Area updated.');
    } catch (err) {
      onToast(formatReadableError(err), 'err');
    }
  };

  const handleSplitArea = async (area: AreaRecord) => {
    try {
      const created = await splitMergedAreaInFirestore(area);
      await onRefreshAreas();
      onToast(`Split "${area.name}" into ${created.length} separate areas.`);
    } catch (err) {
      onToast(formatReadableError(err), 'err');
    }
  };

  const handleAddArea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAreaName.trim().length < 2) return;
    const rec: AreaRecord = {
      id: `${slugifyAreaId(newAreaName, newAreaTehsil)}-${Date.now().toString(36).slice(-4)}`,
      name: newAreaName.trim(),
      tehsil: newAreaTehsil,
      tehsilStatus: 'verified',
      alternateTehsils: [],
      aliases: [],
      splitOrigins: [`${newAreaName.trim()}|${newAreaTehsil}`],
      availability: 'coming_soon',
    };
    try {
      await saveAreaOverride(rec);
      setNewAreaName('');
      await onRefreshAreas();
      onToast(`Added "${rec.name}".`);
    } catch (err) {
      onToast(formatReadableError(err), 'err');
    }
  };

  const handleSeedAreas = async () => {
    setSeeding(true);
    try {
      const count = await seedAllBaseAreasToFirestore();
      await onRefreshAreas();
      onToast(`Synced ${count} canonical Mansehra areas to Firestore.`);
    } catch (err) {
      onToast(formatReadableError(err), 'err');
    } finally {
      setSeeding(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    const clean = newAdminEmail.trim().toLowerCase();
    if (!isValidEmail(clean)) {
      onToast('Enter a valid Google email address.', 'err');
      return;
    }
    try {
      await addAdminEmail(clean, newAdminName, user.email || SUPERADMIN_EMAIL);
      setNewAdminEmail('');
      setNewAdminName('');
      await loadDashboard();
      onToast(`Added ${clean} as admin.`);
    } catch (err) {
      onToast(formatReadableError(err), 'err');
    }
  };

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'drivers', label: `Drivers (${drivers.length})` },
    { id: 'users', label: `Users (${users.length})` },
    { id: 'rides', label: `Rides (${rides.length + trips.length})` },
    { id: 'areas', label: `Areas (${areas.length})` },
    { id: 'complaints', label: `Complaints (${complaints.length})` },
    { id: 'admins', label: 'Admins' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#E81D00]">
            {isSuperAdmin ? 'Superadmin' : 'Admin'} · {user.email}
          </div>
          <h1 className="font-display text-3xl font-bold text-[#0B0B0C]">
            {lang === 'ur' ? 'ایڈمن پینل' : 'BARQ Admin Panel'}
          </h1>
        </div>
        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E4E6EA] text-sm font-semibold text-[#0B0B0C] hover:bg-[#F5F6F7]"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 border-b border-[#E4E6EA]">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
              tab === item.id
                ? 'bg-[#0B0B0C] text-white'
                : 'text-[#5A5D66] hover:bg-[#F5F6F7] hover:text-[#0B0B0C]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Registered Users', val: users.length },
              {
                label: 'Pending Drivers',
                val: drivers.filter((d) => d.status === 'pending').length,
              },
              {
                label: 'Verified Drivers',
                val: drivers.filter((d) => d.status === 'verified').length,
              },
              { label: 'Ride Requests', val: rides.length },
              { label: 'Shared Trips', val: trips.length },
              { label: 'Seat Requests', val: seatReqs.length },
              {
                label: 'Open Complaints',
                val: complaints.filter((c) => c.status !== 'Resolved').length,
              },
              { label: 'Notify-me Signups', val: notifs.length },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-2xl border border-[#E4E6EA] p-5 bg-white">
                <p className="text-xs font-medium text-[#5A5D66]">{kpi.label}</p>
                <p className="font-display text-3xl font-bold text-[#0B0B0C] mt-1 tabular-nums">
                  {kpi.val}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#E4E6EA] bg-[#F5F6F7] p-6 text-sm text-[#5A5D66] space-y-1">
            <p className="font-semibold text-[#0B0B0C]">District Mansehra Import Summary</p>
            <p className="tabular-nums">
              {AREA_COUNTS.rawTotal} raw entries → {AREA_COUNTS.canonicalTotal} canonical unique
              places · {AREA_COUNTS.mergedGroupsCount} merged groups (all split-able in Areas tab) ·{' '}
              {AREA_COUNTS.crossTehsilOverlapsCount} cross-tehsil overlaps marked unverified ·{' '}
              {AREA_COUNTS.availableNowCount} Available now.
            </p>
          </div>
        </div>
      )}

      {/* DRIVERS */}
      {tab === 'drivers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-3">
            {drivers.length === 0 ? (
              <div className="rounded-2xl border border-[#E4E6EA] p-8 text-sm text-[#5A5D66] text-center">
                No driver applications submitted yet.
              </div>
            ) : (
              drivers.map((d) => {
                const priv = driverPrivMap[d.driverUid];
                return (
                  <div
                    key={d.driverUid}
                    className={`rounded-2xl border p-5 space-y-2 bg-white ${
                      selectedDriverUid === d.driverUid ? 'border-[#0B0B0C]' : 'border-[#E4E6EA]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-[#0B0B0C]">{d.displayName}</h3>
                        <p className="text-xs text-[#5A5D66]">
                          {d.vehicleType} · {d.vehicleColor} {d.vehicleModel}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold capitalize ${
                          d.status === 'verified'
                            ? 'text-emerald-700'
                            : d.status === 'rejected'
                              ? 'text-[#C81E1E]'
                              : 'text-[#B45309]'
                        }`}
                      >
                        {d.status}
                      </span>
                    </div>
                    {priv && (
                      <p className="text-xs text-[#5A5D66] tabular-nums">
                        CNIC: {priv.cnic} · Plate: {priv.vehiclePlate} · Mobile: {priv.mobile}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => openDriverDocs(d.driverUid)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E81D00] hover:underline"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      Inspect details & documents
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div className="lg:col-span-6">
            {!selectedDriverUid ? (
              <div className="rounded-2xl border border-[#E4E6EA] p-8 text-sm text-[#5A5D66] text-center">
                Select a driver on the left to review private CNIC, license, and uploaded document images.
              </div>
            ) : (
              <div className="rounded-2xl border border-[#E4E6EA] p-6 bg-white space-y-5">
                {driverPrivMap[selectedDriverUid] && (
                  <div className="space-y-1 text-sm">
                    <h3 className="font-display text-xl font-bold text-[#0B0B0C]">
                      {driverPrivMap[selectedDriverUid].fullName}
                    </h3>
                    <p className="text-xs text-[#5A5D66] tabular-nums">
                      CNIC: {driverPrivMap[selectedDriverUid].cnic} · License:{' '}
                      {driverPrivMap[selectedDriverUid].licenseNumber} (Exp:{' '}
                      {driverPrivMap[selectedDriverUid].licenseExpiry})
                    </p>
                    <p className="text-xs text-[#5A5D66] tabular-nums">
                      Mobile: {driverPrivMap[selectedDriverUid].mobile} · Plate:{' '}
                      {driverPrivMap[selectedDriverUid].vehiclePlate}
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-[#0B0B0C]">Admin review note</label>
                  <textarea
                    rows={2}
                    value={driverNoteInput}
                    onChange={(e) => setDriverNoteInput(e.target.value)}
                    placeholder="Reason for approval or missing info..."
                    className="w-full p-3 rounded-xl border border-[#E4E6EA] text-sm"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleDriverDecision(selectedDriverUid, 'verified')}
                    className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Verify & activate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDriverDecision(selectedDriverUid, 'rejected')}
                    className="px-4 py-2 rounded-xl bg-[#C81E1E] text-white text-xs font-semibold"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDriverDecision(selectedDriverUid, 'pending')}
                    className="px-4 py-2 rounded-xl border border-[#E4E6EA] text-[#0B0B0C] text-xs font-semibold"
                  >
                    Mark pending
                  </button>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#E4E6EA]">
                  <h4 className="text-sm font-semibold text-[#0B0B0C]">
                    Private uploaded documents
                  </h4>
                  {docsLoading ? (
                    <p className="text-xs text-[#5A5D66]">Loading documents...</p>
                  ) : driverDocs.length === 0 ? (
                    <p className="text-xs text-[#5A5D66]">No images found for this driver.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {driverDocs.map((docItem) => (
                        <div key={docItem.id} className="space-y-1">
                          <button
                            type="button"
                            onClick={() => setZoomDocUrl(docItem.dataUrl)}
                            className="w-full overflow-hidden rounded-xl border border-[#E4E6EA] block hover:opacity-90"
                          >
                            <img
                              src={docItem.dataUrl}
                              alt={docItem.docType}
                              referrerPolicy="no-referrer"
                              className="w-full h-36 object-cover bg-[#F5F6F7]"
                            />
                          </button>
                          <p className="text-xs text-[#5A5D66] tabular-nums">
                            {docItem.docType} · {docItem.width}×{docItem.height} ·{' '}
                            {formatFileSize(docItem.sizeBytes)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* USERS */}
      {tab === 'users' && (
        <div className="space-y-3">
          <p className="text-xs text-[#5A5D66]">
            Admin permissions are controlled exclusively through the <strong className="text-[#0B0B0C]">Admins</strong> tab (Superadmin allowlist), not the <code className="font-mono text-[#0B0B0C]">users.role</code> field.
          </p>
          <div className="rounded-2xl border border-[#E4E6EA] overflow-x-auto bg-white">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#F5F6F7] text-xs text-[#5A5D66]">
                <tr>
                  <th className="py-3 px-4 text-start font-semibold">Name</th>
                  <th className="py-3 px-4 text-start font-semibold">Email</th>
                  <th className="py-3 px-4 text-start font-semibold">Role</th>
                  <th className="py-3 px-4 text-start font-semibold">Lang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F2F4]">
                {users.map((u) => (
                  <tr key={u.uid}>
                    <td className="py-3 px-4 font-medium text-[#0B0B0C]">{u.displayName}</td>
                    <td className="py-3 px-4 text-[#5A5D66]">{u.email}</td>
                    <td className="py-3 px-4 text-[#0B0B0C]">
                      {u.email === SUPERADMIN_EMAIL ? 'superadmin' : u.role}
                    </td>
                    <td className="py-3 px-4 text-[#5A5D66] uppercase">{u.language}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RIDES & SHARED TRIPS */}
      {tab === 'rides' && (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#0B0B0C]">Ride Requests</h2>
            {rides.length === 0 ? (
              <p className="text-sm text-[#5A5D66]">No ride requests yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {rides.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-[#E4E6EA] p-4 bg-white space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-sm text-[#0B0B0C]">
                        {r.pickupLabel} → {r.dropoffLabel}
                      </span>
                      <StatusText status={r.status} lang={lang} size="xs" />
                    </div>
                    <p className="text-xs text-[#5A5D66] tabular-nums">
                      {r.riderName} · {rideContactMap[r.id]?.riderMobile || 'no mobile'} ·{' '}
                      {r.vehicleType} · {r.rideDate} {r.rideTime}
                    </p>
                    <select
                      value={r.status}
                      onChange={async (e) => {
                        try {
                          await updateRideRequestStatus(r.id, e.target.value as BookingStatus);
                          await loadDashboard();
                          onToast('Ride status updated.');
                        } catch (err) {
                          onToast(formatReadableError(err), 'err');
                        }
                      }}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#E4E6EA] text-xs bg-white"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Accepted">Accepted</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#0B0B0C]">Shared Trips</h2>
            {trips.length === 0 ? (
              <p className="text-sm text-[#5A5D66]">No shared trips yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {trips.map((tr) => (
                  <div
                    key={tr.id}
                    className="rounded-xl border border-[#E4E6EA] p-4 bg-white space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-sm text-[#0B0B0C]">
                        {tr.originLabel} → {tr.destinationLabel}
                      </span>
                      <StatusText status={tr.status} lang={lang} size="xs" />
                    </div>
                    <p className="text-xs text-[#5A5D66] tabular-nums">
                      {tr.ownerDisplayName} · {tr.departureDate} {tr.departureTime} ·{' '}
                      {tr.remainingSeats}/{tr.totalSeats} seats free
                    </p>
                    <select
                      value={tr.status}
                      onChange={async (e) => {
                        try {
                          await updateSharedTripStatus(tr.id, e.target.value as BookingStatus);
                          await loadDashboard();
                          onToast('Trip status updated.');
                        } catch (err) {
                          onToast(formatReadableError(err), 'err');
                        }
                      }}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#E4E6EA] text-xs bg-white"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Accepted">Accepted</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* AREAS */}
      {tab === 'areas' && (
        <div className="space-y-6">
          {/* Add Area & Seed */}
          <div className="rounded-2xl border border-[#E4E6EA] bg-[#F5F6F7] p-5 flex flex-col lg:flex-row gap-4 lg:items-end justify-between">
            <form onSubmit={handleAddArea} className="flex flex-wrap gap-2 items-end flex-1">
              <div className="space-y-1 flex-1 min-w-[180px]">
                <label className="text-xs font-semibold text-[#0B0B0C]">Add new place</label>
                <input
                  type="text"
                  value={newAreaName}
                  onChange={(e) => setNewAreaName(e.target.value)}
                  placeholder="Area name..."
                  className="w-full min-h-[40px] px-3 rounded-lg border border-[#E4E6EA] bg-white text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0B0B0C]">Tehsil</label>
                <select
                  value={newAreaTehsil}
                  onChange={(e) => setNewAreaTehsil(e.target.value as TehsilName)}
                  className="min-h-[40px] px-3 rounded-lg border border-[#E4E6EA] bg-white text-sm"
                >
                  {TEHSIL_LIST.map((th) => (
                    <option key={th} value={th}>
                      {th}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="min-h-[40px] px-4 rounded-lg bg-[#0B0B0C] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Add
              </button>
            </form>

            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedAreas}
              className="min-h-[40px] px-4 rounded-lg border border-[#0B0B0C] text-[#0B0B0C] bg-white text-xs font-semibold whitespace-nowrap disabled:opacity-50"
            >
              {seeding ? 'Syncing...' : `Sync all ${AREA_COUNTS.canonicalTotal} base areas to Firestore`}
            </button>
          </div>

          {/* Search & filter */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-[#5A5D66] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={areaSearch}
                onChange={(e) => setAreaSearch(e.target.value)}
                placeholder="Search area or alias..."
                className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-[#E4E6EA] text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => setAreaFilterMerged((v) => !v)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
                areaFilterMerged
                  ? 'bg-[#0B0B0C] text-white border-[#0B0B0C]'
                  : 'bg-white text-[#5A5D66] border-[#E4E6EA]'
              }`}
            >
              Merged places only ({areas.filter((a) => a.splitOrigins.length > 1).length})
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredAreas.map((area) => {
              const isMerged = area.splitOrigins.length > 1;
              const waitCount = notifCountsByArea[area.id] || 0;
              return (
                <div
                  key={area.id}
                  className="rounded-xl border border-[#E4E6EA] p-4 bg-white space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#0B0B0C] truncate">{area.name}</h3>
                      <p className="text-xs text-[#5A5D66]">
                        {area.tehsil} · {area.tehsilStatus}
                        {waitCount > 0 ? ` · ${waitCount} notify` : ''}
                      </p>
                      {area.aliases.length > 0 && (
                        <p className="text-xs text-[#5A5D66] truncate">
                          aka {area.aliases.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await saveAreaOverride({
                            ...area,
                            availability:
                              area.availability === 'available' ? 'coming_soon' : 'available',
                          });
                          await onRefreshAreas();
                          onToast(`Updated ${area.name} availability.`);
                        } catch (err) {
                          onToast(formatReadableError(err), 'err');
                        }
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                        area.availability === 'available'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-[#F5F6F7] text-[#5A5D66]'
                      }`}
                    >
                      {area.availability === 'available' ? 'Available now' : 'Coming soon'}
                    </button>

                    {area.tehsilStatus !== 'verified' && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await saveAreaOverride({ ...area, tehsilStatus: 'verified' });
                            await onRefreshAreas();
                            onToast(`Confirmed tehsil for ${area.name}.`);
                          } catch (err) {
                            onToast(formatReadableError(err), 'err');
                          }
                        }}
                        className="px-2.5 py-1 rounded-md text-xs font-semibold border border-[#E4E6EA] text-[#0B0B0C] inline-flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" aria-hidden="true" />
                        Confirm tehsil
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setEditingArea(area);
                        setEditAliasesText(area.aliases.join(', '));
                      }}
                      className="px-2.5 py-1 rounded-md text-xs font-semibold border border-[#E4E6EA] text-[#0B0B0C]"
                    >
                      Edit
                    </button>

                    {isMerged && (
                      <button
                        type="button"
                        onClick={() => handleSplitArea(area)}
                        className="px-2.5 py-1 rounded-md text-xs font-semibold border border-[#FF7A00] text-[#E81D00] inline-flex items-center gap-1"
                      >
                        <Split className="w-3 h-3" aria-hidden="true" />
                        Split ({area.splitOrigins.length})
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* COMPLAINTS */}
      {tab === 'complaints' && (
        <div className="space-y-3">
          {complaints.length === 0 ? (
            <div className="rounded-2xl border border-[#E4E6EA] p-8 text-center text-sm text-[#5A5D66]">
              No complaints or contact messages yet.
            </div>
          ) : (
            complaints.map((c) => (
              <div key={c.id} className="rounded-2xl border border-[#E4E6EA] p-5 bg-white space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-[#0B0B0C]">{c.subject}</h3>
                    <p className="text-xs text-[#5A5D66]">
                      {c.category} · {c.submitterName} · {c.submitterEmail}
                      {c.submitterMobile ? ` · ${c.submitterMobile}` : ''}
                      {c.bookingRef ? ` · Ref: ${c.bookingRef}` : ''}
                    </p>
                  </div>
                  <select
                    value={c.status}
                    onChange={async (e) => {
                      try {
                        await adminUpdateComplaint(
                          c.id,
                          e.target.value as ComplaintStatus,
                          complaintNotes[c.id] ?? c.adminNote
                        );
                        await loadDashboard();
                        onToast('Complaint status updated.');
                      } catch (err) {
                        onToast(formatReadableError(err), 'err');
                      }
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg border border-[#E4E6EA] text-xs bg-white"
                  >
                    <option value="Open">Open</option>
                    <option value="In Review">In Review</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
                <p className="text-sm text-[#141518]">{c.message}</p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={complaintNotes[c.id] ?? c.adminNote}
                    onChange={(e) =>
                      setComplaintNotes((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    placeholder="Admin response note..."
                    className="flex-1 min-w-[200px] min-h-[38px] px-3 rounded-lg border border-[#E4E6EA] text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminUpdateComplaint(
                          c.id,
                          c.status,
                          complaintNotes[c.id] ?? c.adminNote
                        );
                        await loadDashboard();
                        onToast('Reply saved.');
                      } catch (err) {
                        onToast(formatReadableError(err), 'err');
                      }
                    }}
                    className="px-4 py-2 rounded-lg bg-[#0B0B0C] text-white text-xs font-semibold"
                  >
                    Save note
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ADMINS (Superadmin ONLY writes) */}
      {tab === 'admins' && (
        <div className="max-w-2xl space-y-6">
          <div className="rounded-2xl border border-[#E4E6EA] p-5 bg-[#F5F6F7] space-y-1">
            <p className="text-xs font-semibold text-[#E81D00]">Primary Superadmin (Fixed in Security Rules)</p>
            <p className="text-sm font-bold text-[#0B0B0C]">{SUPERADMIN_EMAIL}</p>
            <p className="text-xs text-[#5A5D66]">
              Only this verified Google account can add or remove additional admins.
            </p>
          </div>

          {isSuperAdmin && (
            <form
              onSubmit={handleAddAdmin}
              className="rounded-2xl border border-[#E4E6EA] p-5 bg-white space-y-3"
            >
              <h3 className="font-semibold text-[#0B0B0C] text-sm">Add admin by Google email</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="min-h-[42px] px-3 rounded-xl border border-[#E4E6EA] text-sm"
                />
                <input
                  type="text"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Label / Name (optional)"
                  className="min-h-[42px] px-3 rounded-xl border border-[#E4E6EA] text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-barq-gradient text-white text-sm font-semibold"
              >
                Add admin
              </button>
            </form>
          )}

          <div className="rounded-2xl border border-[#E4E6EA] bg-white divide-y divide-[#F1F2F4]">
            {adminList.length === 0 ? (
              <p className="p-5 text-sm text-[#5A5D66]">
                No additional admins added yet. Only Superadmin has access.
              </p>
            ) : (
              adminList.map((entry) => (
                <div key={entry.email} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0B0B0C]">{entry.email}</p>
                    {entry.displayName && (
                      <p className="text-xs text-[#5A5D66]">{entry.displayName}</p>
                    )}
                  </div>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await removeAdminEmail(entry.email);
                          await loadDashboard();
                          onToast(`Removed ${entry.email} from admins.`);
                        } catch (err) {
                          onToast(formatReadableError(err), 'err');
                        }
                      }}
                      className="p-2 rounded-lg text-[#C81E1E] hover:bg-[#FEF2F2]"
                      aria-label={`Remove ${entry.email}`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Edit Area Modal */}
      {editingArea && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAreaEdit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#0B0B0C]">Edit area</h2>
              <button type="button" onClick={() => setEditingArea(null)}>
                <X className="w-5 h-5 text-[#5A5D66]" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0B0B0C]">Canonical name</label>
              <input
                type="text"
                value={editingArea.name}
                onChange={(e) => setEditingArea({ ...editingArea, name: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E4E6EA] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0B0B0C]">Tehsil</label>
                <select
                  value={editingArea.tehsil}
                  onChange={(e) =>
                    setEditingArea({ ...editingArea, tehsil: e.target.value as TehsilName })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E4E6EA] text-sm bg-white"
                >
                  {TEHSIL_LIST.map((th) => (
                    <option key={th} value={th}>
                      {th}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0B0B0C]">Availability</label>
                <select
                  value={editingArea.availability}
                  onChange={(e) =>
                    setEditingArea({
                      ...editingArea,
                      availability: e.target.value as AreaAvailability,
                    })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#E4E6EA] text-sm bg-white"
                >
                  <option value="available">Available now</option>
                  <option value="coming_soon">Coming soon</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0B0B0C]">
                Aliases (comma-separated)
              </label>
              <input
                type="text"
                value={editAliasesText}
                onChange={(e) => setEditAliasesText(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#E4E6EA] text-sm"
              />
            </div>
            <div className="flex justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    const isBaseArea = BASE_AREAS.some((b) => b.id === editingArea.id);
                    await deleteAreaInFirestore(editingArea.id, isBaseArea);
                    setEditingArea(null);
                    await onRefreshAreas();
                    onToast('Area removed.');
                  } catch (err) {
                    onToast(formatReadableError(err), 'err');
                  }
                }}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-[#C81E1E] hover:bg-[#FEF2F2]"
              >
                Delete
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingArea(null)}
                  className="px-4 py-2 rounded-xl border border-[#E4E6EA] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-barq-gradient text-white text-xs font-semibold"
                >
                  Save
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Full-Resolution Document Preview Modal */}
      {zoomDocUrl && (
        <div
          onClick={() => setZoomDocUrl(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <img
            src={zoomDocUrl}
            alt="Document preview"
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[90vh] rounded-xl bg-white object-contain"
          />
        </div>
      )}
    </div>
  );
}
