import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { AreaRecord, TehsilName } from '../data/areasData';
import { BASE_AREAS, splitAreaRecord } from '../data/areasData';
import type {
  AdminAllowlistEntry,
  AreaNotificationRecord,
  BookingStatus,
  ComplaintCategory,
  ComplaintRecord,
  ComplaintStatus,
  DriverDocType,
  DriverDocumentRecord,
  DriverPrivate,
  DriverProfile,
  Language,
  RideRequestContact,
  RideRequestRecord,
  SeatRequestRecord,
  SelectedLocation,
  SharedTripRecord,
  UserProfile,
  VehicleType,
} from '../types';
import {
  db,
  handleFirestoreError,
  OperationType,
  SUPERADMIN_EMAIL,
} from './firebase';
import type { CompressedDocImage } from './imageCompress';
import { safeIdSegment } from './validation';

// -----------------------------------------------------------------------------
// Auth Role & User Profile
// -----------------------------------------------------------------------------
export async function checkIsAdminEmail(email: string | null | undefined): Promise<{
  isAdmin: boolean;
  isSuperAdmin: boolean;
}> {
  if (!email) return { isAdmin: false, isSuperAdmin: false };
  const normalized = email.trim().toLowerCase();
  if (normalized === SUPERADMIN_EMAIL) {
    return { isAdmin: true, isSuperAdmin: true };
  }
  const path = `adminAllowlist/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'adminAllowlist', normalized));
    return { isAdmin: snap.exists(), isSuperAdmin: false };
  } catch {
    return { isAdmin: false, isSuperAdmin: false };
  }
}

export async function ensureUserProfile(params: {
  uid: string;
  displayName: string;
  email: string;
  language: Language;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  try {
    const ref = doc(db, 'users', params.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const newProfile: UserProfile = {
      uid: params.uid,
      displayName: (params.displayName || 'BARQ User').slice(0, 100),
      email: params.email.trim().toLowerCase(),
      mobile: '',
      role: 'rider', // Never auto-grant admin on login!
      language: params.language,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileFields(
  uid: string,
  fields: { displayName?: string; mobile?: string; language?: Language }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const current = snap.data() as UserProfile;
    await updateDoc(ref, {
      displayName: (fields.displayName ?? current.displayName).slice(0, 100),
      mobile: (fields.mobile ?? current.mobile).slice(0, 20),
      language: fields.language ?? current.language,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// -----------------------------------------------------------------------------
// Admin Allowlist (Superadmin ONLY writes)
// -----------------------------------------------------------------------------
export async function listAdminAllowlist(): Promise<AdminAllowlistEntry[]> {
  const path = 'adminAllowlist';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => d.data() as AdminAllowlistEntry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminEmail(
  email: string,
  displayName: string,
  addedBy: string
): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const path = `adminAllowlist/${normalized}`;
  try {
    await setDoc(doc(db, 'adminAllowlist', normalized), {
      email: normalized,
      displayName: displayName.trim().slice(0, 100),
      addedBy: addedBy.trim().toLowerCase(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminEmail(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const path = `adminAllowlist/${normalized}`;
  try {
    await deleteDoc(doc(db, 'adminAllowlist', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// Areas Directory (Overrides, Verification, Editing, Splitting)
// -----------------------------------------------------------------------------
export async function fetchAreaOverrides(): Promise<AreaRecord[]> {
  const path = 'areas';
  try {
    const snap = await getDocs(query(collection(db, path), limit(500)));
    return snap.docs.map((d) => {
      const data = d.data() as Partial<AreaRecord>;
      return {
        id: d.id,
        name: data.name || d.id,
        tehsil: (data.tehsil || 'Mansehra') as TehsilName,
        tehsilStatus: data.tehsilStatus || 'unverified',
        alternateTehsils: Array.isArray(data.alternateTehsils) ? data.alternateTehsils : [],
        aliases: Array.isArray(data.aliases) ? data.aliases : [],
        splitOrigins: Array.isArray(data.splitOrigins) ? data.splitOrigins : [],
        availability: data.availability || 'coming_soon',
      };
    });
  } catch (error) {
    // Gracefully fall back to bundled base list on offline/transient errors
    console.warn('Could not load area overrides from Firestore, using bundled list.', error);
    return [];
  }
}

export async function saveAreaOverride(area: AreaRecord): Promise<void> {
  const path = `areas/${area.id}`;
  try {
    await setDoc(doc(db, 'areas', area.id), {
      id: area.id,
      name: area.name.trim().slice(0, 120),
      tehsil: area.tehsil,
      tehsilStatus: area.tehsilStatus,
      alternateTehsils: area.alternateTehsils.slice(0, 5),
      aliases: area.aliases.map((a) => a.trim().slice(0, 120)).filter(Boolean).slice(0, 12),
      splitOrigins: area.splitOrigins.slice(0, 10),
      availability: area.availability,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function splitMergedAreaInFirestore(area: AreaRecord): Promise<AreaRecord[]> {
  const parts = splitAreaRecord(area);
  const path = `areas/${area.id}`;
  try {
    const batch = writeBatch(db);
    // Mark canonical parent as tombstone so client merges remove the old combined entry cleanly
    batch.set(doc(db, 'areas', area.id), {
      id: area.id,
      name: '__DELETED__',
      tehsil: area.tehsil,
      tehsilStatus: area.tehsilStatus,
      alternateTehsils: [],
      aliases: [],
      splitOrigins: [],
      availability: area.availability,
      updatedAt: serverTimestamp(),
    });
    for (const part of parts) {
      batch.set(doc(db, 'areas', part.id), {
        id: part.id,
        name: part.name.trim().slice(0, 120),
        tehsil: part.tehsil,
        tehsilStatus: part.tehsilStatus,
        alternateTehsils: [],
        aliases: [],
        splitOrigins: part.splitOrigins.slice(0, 10),
        availability: part.availability,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return parts;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAreaInFirestore(areaId: string, isBaseArea: boolean): Promise<void> {
  const path = `areas/${areaId}`;
  try {
    if (isBaseArea) {
      await setDoc(doc(db, 'areas', areaId), {
        id: areaId,
        name: '__DELETED__',
        tehsil: 'Mansehra',
        tehsilStatus: 'unverified',
        alternateTehsils: [],
        aliases: [],
        splitOrigins: [],
        availability: 'coming_soon',
        updatedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'areas', areaId));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedAllBaseAreasToFirestore(): Promise<number> {
  const chunkSize = 250;
  let total = 0;
  for (let i = 0; i < BASE_AREAS.length; i += chunkSize) {
    const chunk = BASE_AREAS.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const area of chunk) {
      batch.set(doc(db, 'areas', area.id), {
        id: area.id,
        name: area.name,
        tehsil: area.tehsil,
        tehsilStatus: area.tehsilStatus,
        alternateTehsils: area.alternateTehsils,
        aliases: area.aliases,
        splitOrigins: area.splitOrigins,
        availability: area.availability,
        updatedAt: serverTimestamp(),
      });
      total += 1;
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'areas');
    }
  }
  return total;
}

// -----------------------------------------------------------------------------
// Driver Registration & Private Document Vault
// -----------------------------------------------------------------------------
export async function fetchMyDriverData(uid: string): Promise<{
  profile: DriverProfile | null;
  privateInfo: DriverPrivate | null;
  documents: DriverDocumentRecord[];
}> {
  try {
    const [profSnap, privSnap, docsSnap] = await Promise.all([
      getDoc(doc(db, 'driverProfiles', uid)),
      getDoc(doc(db, 'driverPrivate', uid)),
      getDocs(query(collection(db, 'driverDocuments'), where('driverUid', '==', uid), limit(10))),
    ]);
    return {
      profile: profSnap.exists() ? (profSnap.data() as DriverProfile) : null,
      privateInfo: privSnap.exists() ? (privSnap.data() as DriverPrivate) : null,
      documents: docsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DriverDocumentRecord, 'id'>),
      })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `driverProfiles/${uid}`);
  }
}

export async function submitDriverRegistration(params: {
  uid: string;
  fullName: string;
  mobile: string;
  cnic: string;
  licenseNumber: string;
  licenseExpiry: string;
  vehicleType: VehicleType;
  vehicleModel: string;
  vehicleColor: string;
  vehiclePlate: string;
  newDocs: Partial<Record<DriverDocType, CompressedDocImage>>;
  existingDocCount: number;
}): Promise<void> {
  const uid = params.uid;
  const profRef = doc(db, 'driverProfiles', uid);
  const privRef = doc(db, 'driverPrivate', uid);
  try {
    const [profSnap, privSnap] = await Promise.all([getDoc(profRef), getDoc(privRef)]);
    const docTypes = Object.keys(params.newDocs) as DriverDocType[];

    // Upload each compressed image as its own Firestore document (strictly < 1MB)
    let uploadedCount = params.existingDocCount;
    for (const docType of docTypes) {
      const img = params.newDocs[docType];
      if (!img) continue;
      const docId = `${uid}_${docType}`;
      await setDoc(doc(db, 'driverDocuments', docId), {
        driverUid: uid,
        docType,
        mimeType: img.mimeType,
        dataUrl: img.dataUrl,
        width: img.width,
        height: img.height,
        sizeBytes: img.sizeBytes,
        uploadedAt: serverTimestamp(),
      });
    }

    const totalDocsSnap = await getDocs(
      query(collection(db, 'driverDocuments'), where('driverUid', '==', uid), limit(10))
    );
    uploadedCount = totalDocsSnap.size;

    if (profSnap.exists()) {
      await updateDoc(profRef, {
        displayName: params.fullName.trim().slice(0, 100),
        vehicleType: params.vehicleType,
        vehicleModel: params.vehicleModel.trim().slice(0, 100),
        vehicleColor: params.vehicleColor.trim().slice(0, 40),
        status: 'pending',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(profRef, {
        driverUid: uid,
        displayName: params.fullName.trim().slice(0, 100),
        vehicleType: params.vehicleType,
        vehicleModel: params.vehicleModel.trim().slice(0, 100),
        vehicleColor: params.vehicleColor.trim().slice(0, 40),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (privSnap.exists()) {
      await updateDoc(privRef, {
        fullName: params.fullName.trim().slice(0, 100),
        mobile: params.mobile.trim().slice(0, 20),
        cnic: params.cnic.trim(),
        licenseNumber: params.licenseNumber.trim().slice(0, 40),
        licenseExpiry: params.licenseExpiry.trim().slice(0, 20),
        vehiclePlate: params.vehiclePlate.trim().slice(0, 24),
        documentCount: uploadedCount,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(privRef, {
        driverUid: uid,
        fullName: params.fullName.trim().slice(0, 100),
        mobile: params.mobile.trim().slice(0, 20),
        cnic: params.cnic.trim(),
        licenseNumber: params.licenseNumber.trim().slice(0, 40),
        licenseExpiry: params.licenseExpiry.trim().slice(0, 20),
        vehiclePlate: params.vehiclePlate.trim().slice(0, 24),
        documentCount: uploadedCount,
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `driverProfiles/${uid}`);
  }
}

// -----------------------------------------------------------------------------
// Ride Requests (with Private Mobile Vault)
// -----------------------------------------------------------------------------
export async function createRideRequest(params: {
  riderUid: string;
  riderName: string;
  riderMobile: string;
  pickup: SelectedLocation;
  dropoff: SelectedLocation;
  vehicleType: VehicleType;
  rideDate: string;
  rideTime: string;
}): Promise<string> {
  const id = safeIdSegment('ride');
  const path = `rideRequests/${id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'rideRequests', id), {
      riderUid: params.riderUid,
      riderName: params.riderName.trim().slice(0, 100),
      pickupLabel: params.pickup.label.trim().slice(0, 160),
      pickupAreaId: params.pickup.areaId.slice(0, 128),
      pickupLandmark: params.pickup.landmark.trim().slice(0, 200),
      pickupLat: params.pickup.lat,
      pickupLng: params.pickup.lng,
      dropoffLabel: params.dropoff.label.trim().slice(0, 160),
      dropoffAreaId: params.dropoff.areaId.slice(0, 128),
      dropoffLandmark: params.dropoff.landmark.trim().slice(0, 200),
      dropoffLat: params.dropoff.lat,
      dropoffLng: params.dropoff.lng,
      vehicleType: params.vehicleType,
      rideDate: params.rideDate,
      rideTime: params.rideTime,
      status: 'Pending',
      assignedDriverUid: '',
      assignedDriverName: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'rideRequestContacts', id), {
      riderUid: params.riderUid,
      riderMobile: params.riderMobile.trim().slice(0, 20),
      assignedDriverUid: '',
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyRideRequests(uid: string): Promise<RideRequestRecord[]> {
  const path = 'rideRequests';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('riderUid', '==', uid), limit(50))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RideRequestRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchDriverRideQueues(uid: string): Promise<{
  openPending: RideRequestRecord[];
  assignedToMe: RideRequestRecord[];
  contacts: Record<string, RideRequestContact>;
}> {
  try {
    const [pendingSnap, assignedSnap, contactsSnap] = await Promise.all([
      getDocs(query(collection(db, 'rideRequests'), where('status', '==', 'Pending'), limit(40))),
      getDocs(
        query(collection(db, 'rideRequests'), where('assignedDriverUid', '==', uid), limit(40))
      ),
      getDocs(
        query(collection(db, 'rideRequestContacts'), where('assignedDriverUid', '==', uid), limit(40))
      ),
    ]);
    const contacts: Record<string, RideRequestContact> = {};
    contactsSnap.docs.forEach((d) => {
      contacts[d.id] = d.data() as RideRequestContact;
    });
    return {
      openPending: pendingSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<RideRequestRecord, 'id'>) }))
        .filter((r) => r.riderUid !== uid),
      assignedToMe: assignedSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<RideRequestRecord, 'id'>),
      })),
      contacts,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'rideRequests');
  }
}

export async function acceptRideRequestAsDriver(
  requestId: string,
  driverUid: string,
  driverName: string
): Promise<void> {
  const path = `rideRequests/${requestId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'rideRequests', requestId), {
      status: 'Accepted',
      assignedDriverUid: driverUid,
      assignedDriverName: driverName.trim().slice(0, 100),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'rideRequestContacts', requestId), {
      assignedDriverUid: driverUid,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateRideRequestStatus(
  requestId: string,
  status: BookingStatus
): Promise<void> {
  const path = `rideRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'rideRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// -----------------------------------------------------------------------------
// Shared Trips & Seat Requests (Atomic Seat Updates)
// -----------------------------------------------------------------------------
export async function createSharedTrip(params: {
  ownerUid: string;
  ownerDisplayName: string;
  vehicleSummary: string;
  origin: SelectedLocation;
  destination: SelectedLocation;
  departureDate: string;
  departureTime: string;
  totalSeats: number;
  notes: string;
}): Promise<string> {
  const id = safeIdSegment('trip');
  const path = `sharedTrips/${id}`;
  const seats = Math.max(1, Math.min(4, Math.round(params.totalSeats)));
  try {
    await setDoc(doc(db, 'sharedTrips', id), {
      ownerUid: params.ownerUid,
      ownerDisplayName: params.ownerDisplayName.trim().slice(0, 100),
      vehicleSummary: params.vehicleSummary.trim().slice(0, 120),
      originLabel: params.origin.label.trim().slice(0, 160),
      originAreaId: params.origin.areaId.slice(0, 128),
      originLandmark: params.origin.landmark.trim().slice(0, 200),
      originLat: params.origin.lat,
      originLng: params.origin.lng,
      destinationLabel: params.destination.label.trim().slice(0, 160),
      destinationAreaId: params.destination.areaId.slice(0, 128),
      destinationLandmark: params.destination.landmark.trim().slice(0, 200),
      destinationLat: params.destination.lat,
      destinationLng: params.destination.lng,
      departureDate: params.departureDate,
      departureTime: params.departureTime,
      totalSeats: seats,
      remainingSeats: seats,
      notes: params.notes.trim().slice(0, 300),
      status: 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchActiveSharedTrips(): Promise<SharedTripRecord[]> {
  const path = 'sharedTrips';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('status', 'in', ['Pending', 'Accepted']), limit(60))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SharedTripRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyOfferedTrips(uid: string): Promise<SharedTripRecord[]> {
  const path = 'sharedTrips';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('ownerUid', '==', uid), limit(50))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SharedTripRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateSharedTripStatus(
  tripId: string,
  status: BookingStatus
): Promise<void> {
  const path = `sharedTrips/${tripId}`;
  try {
    await updateDoc(doc(db, 'sharedTrips', tripId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function requestSeatsOnTrip(params: {
  trip: SharedTripRecord;
  passengerUid: string;
  passengerName: string;
  passengerMobile: string;
  seatsRequested: number;
  note: string;
}): Promise<string> {
  const id = safeIdSegment('seat');
  const path = `seatRequests/${id}`;
  const seats = Math.max(1, Math.min(4, Math.round(params.seatsRequested)));
  try {
    await setDoc(doc(db, 'seatRequests', id), {
      tripId: params.trip.id,
      tripOwnerUid: params.trip.ownerUid,
      routeSummary: `${params.trip.originLabel} → ${params.trip.destinationLabel}`.slice(0, 240),
      departureDate: params.trip.departureDate,
      departureTime: params.trip.departureTime,
      passengerUid: params.passengerUid,
      passengerName: params.passengerName.trim().slice(0, 100),
      passengerMobile: params.passengerMobile.trim().slice(0, 20),
      seatsRequested: seats,
      note: params.note.trim().slice(0, 240),
      status: 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMySeatRequests(uid: string): Promise<SeatRequestRecord[]> {
  const path = 'seatRequests';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('passengerUid', '==', uid), limit(50))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SeatRequestRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchIncomingSeatRequests(ownerUid: string): Promise<SeatRequestRecord[]> {
  const path = 'seatRequests';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('tripOwnerUid', '==', ownerUid), limit(60))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SeatRequestRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function respondToSeatRequestAtomic(
  seatRequest: SeatRequestRecord,
  nextStatus: BookingStatus,
  actorUid: string
): Promise<{ seatRestored: boolean }> {
  const reqRef = doc(db, 'seatRequests', seatRequest.id);
  const tripRef = doc(db, 'sharedTrips', seatRequest.tripId);
  const isTripOwner = actorUid === seatRequest.tripOwnerUid;
  try {
    let seatRestored = false;
    await runTransaction(db, async (tx) => {
      const reqSnap = await tx.get(reqRef);
      if (!reqSnap.exists()) throw new Error('Seat request no longer exists.');
      const currentReq = reqSnap.data() as SeatRequestRecord;
      if (currentReq.status === nextStatus) return;

      if (isTripOwner && currentReq.status === 'Pending' && nextStatus === 'Accepted') {
        const tripSnap = await tx.get(tripRef);
        if (!tripSnap.exists()) throw new Error('Shared trip no longer exists.');
        const trip = tripSnap.data() as SharedTripRecord;
        if (trip.remainingSeats < currentReq.seatsRequested) {
          throw new Error('Not enough seats left on this trip.');
        }
        tx.update(reqRef, {
          status: 'Accepted',
          updatedAt: serverTimestamp(),
        });
        tx.update(tripRef, {
          remainingSeats: trip.remainingSeats - currentReq.seatsRequested,
          status: 'Accepted',
          updatedAt: serverTimestamp(),
        });
      } else if (isTripOwner && currentReq.status === 'Accepted' && nextStatus === 'Cancelled') {
        const tripSnap = await tx.get(tripRef);
        tx.update(reqRef, {
          status: 'Cancelled',
          updatedAt: serverTimestamp(),
        });
        if (tripSnap.exists()) {
          const trip = tripSnap.data() as SharedTripRecord;
          if (trip.status !== 'Completed' && trip.status !== 'Cancelled') {
            tx.update(tripRef, {
              remainingSeats: Math.min(
                trip.totalSeats,
                trip.remainingSeats + currentReq.seatsRequested
              ),
              updatedAt: serverTimestamp(),
            });
            seatRestored = true;
          }
        }
      } else {
        // Passenger cancelling/completing own request or owner marking completed
        tx.update(reqRef, {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      }
    });
    return { seatRestored };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `seatRequests/${seatRequest.id}`);
  }
}

export async function adjustSharedTripSeats(
  tripId: string,
  delta: number
): Promise<void> {
  const tripRef = doc(db, 'sharedTrips', tripId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(tripRef);
      if (!snap.exists()) throw new Error('Shared trip no longer exists.');
      const trip = snap.data() as SharedTripRecord;
      const nextRemaining = Math.max(0, Math.min(trip.totalSeats, trip.remainingSeats + delta));
      tx.update(tripRef, {
        remainingSeats: nextRemaining,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `sharedTrips/${tripId}`);
  }
}

// -----------------------------------------------------------------------------
// Area Waitlist / Notify Me
// -----------------------------------------------------------------------------
export async function submitAreaNotification(params: {
  uid: string;
  areaId: string;
  areaName: string;
  tehsil: TehsilName | string;
  email: string;
  mobile: string;
}): Promise<void> {
  const id = `${params.uid}_${params.areaId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  const path = `areaNotifications/${id}`;
  try {
    await setDoc(doc(db, 'areaNotifications', id), {
      uid: params.uid,
      areaId: params.areaId.slice(0, 128),
      areaName: params.areaName.slice(0, 120),
      tehsil: String(params.tehsil).slice(0, 40),
      email: params.email.trim().slice(0, 160),
      mobile: params.mobile.trim().slice(0, 20),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchMyAreaNotifications(uid: string): Promise<string[]> {
  const path = 'areaNotifications';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('uid', '==', uid), limit(100))
    );
    return snap.docs.map((d) => (d.data() as AreaNotificationRecord).areaId);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// -----------------------------------------------------------------------------
// Complaints & Contact Inquiries
// -----------------------------------------------------------------------------
export async function submitComplaint(params: {
  submitterUid: string;
  submitterName: string;
  submitterEmail: string;
  submitterMobile: string;
  category: ComplaintCategory;
  subject: string;
  bookingRef: string;
  message: string;
}): Promise<string> {
  const id = safeIdSegment('cmp');
  const path = `complaints/${id}`;
  try {
    await setDoc(doc(db, 'complaints', id), {
      submitterUid: params.submitterUid,
      submitterName: params.submitterName.trim().slice(0, 100),
      submitterEmail: params.submitterEmail.trim().toLowerCase().slice(0, 160),
      submitterMobile: params.submitterMobile.trim().slice(0, 20),
      category: params.category,
      subject: params.subject.trim().slice(0, 140),
      bookingRef: params.bookingRef.trim().slice(0, 80),
      message: params.message.trim().slice(0, 1500),
      status: 'Open',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyComplaints(uid: string): Promise<ComplaintRecord[]> {
  const path = 'complaints';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('submitterUid', '==', uid), limit(30))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ComplaintRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// -----------------------------------------------------------------------------
// Admin Queries & Moderation Actions
// -----------------------------------------------------------------------------
export async function adminFetchDashboard() {
  try {
    const [
      usersSnap,
      driverProfSnap,
      driverPrivSnap,
      ridesSnap,
      contactsSnap,
      tripsSnap,
      seatsSnap,
      complaintsSnap,
      notifsSnap,
      adminsSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(150))),
      getDocs(query(collection(db, 'driverProfiles'), limit(150))),
      getDocs(query(collection(db, 'driverPrivate'), limit(150))),
      getDocs(query(collection(db, 'rideRequests'), limit(150))),
      getDocs(query(collection(db, 'rideRequestContacts'), limit(150))),
      getDocs(query(collection(db, 'sharedTrips'), limit(150))),
      getDocs(query(collection(db, 'seatRequests'), limit(150))),
      getDocs(query(collection(db, 'complaints'), limit(150))),
      getDocs(query(collection(db, 'areaNotifications'), limit(200))),
      getDocs(query(collection(db, 'adminAllowlist'), limit(50))),
    ]);

    const privateMap: Record<string, DriverPrivate> = {};
    driverPrivSnap.docs.forEach((d) => {
      privateMap[d.id] = d.data() as DriverPrivate;
    });

    const rideContactMap: Record<string, RideRequestContact> = {};
    contactsSnap.docs.forEach((d) => {
      rideContactMap[d.id] = d.data() as RideRequestContact;
    });

    return {
      users: usersSnap.docs.map((d) => d.data() as UserProfile),
      driverProfiles: driverProfSnap.docs.map((d) => d.data() as DriverProfile),
      driverPrivateMap: privateMap,
      rideRequests: ridesSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<RideRequestRecord, 'id'>),
      })),
      rideContactMap,
      sharedTrips: tripsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SharedTripRecord, 'id'>),
      })),
      seatRequests: seatsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SeatRequestRecord, 'id'>),
      })),
      complaints: complaintsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ComplaintRecord, 'id'>),
      })),
      areaNotifications: notifsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AreaNotificationRecord, 'id'>),
      })),
      adminAllowlist: adminsSnap.docs.map((d) => d.data() as AdminAllowlistEntry),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_dashboard');
  }
}

export async function adminFetchDriverDocuments(driverUid: string): Promise<DriverDocumentRecord[]> {
  const path = 'driverDocuments';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('driverUid', '==', driverUid), limit(10))
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<DriverDocumentRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSetDriverStatus(
  driverUid: string,
  status: 'pending' | 'verified' | 'rejected',
  adminNote: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'driverProfiles', driverUid), {
      status,
      updatedAt: serverTimestamp(),
    });
    const privRef = doc(db, 'driverPrivate', driverUid);
    const privSnap = await getDoc(privRef);
    if (privSnap.exists()) {
      await updateDoc(privRef, {
        adminNote: adminNote.trim().slice(0, 400),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `driverProfiles/${driverUid}`);
  }
}

export async function adminUpdateComplaint(
  complaintId: string,
  status: ComplaintStatus,
  adminNote: string
): Promise<void> {
  const path = `complaints/${complaintId}`;
  try {
    await updateDoc(doc(db, 'complaints', complaintId), {
      status,
      adminNote: adminNote.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
