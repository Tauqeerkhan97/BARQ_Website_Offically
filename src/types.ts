import type { TehsilName, AreaAvailability, TehsilStatus } from './data/areasData';

export type Language = 'en' | 'ur';

export type BookingStatus = 'Pending' | 'Accepted' | 'Completed' | 'Cancelled';

export type VehicleType = 'car' | 'bike';

export type UserRole = 'rider' | 'driver' | 'admin';

export type DriverDocType =
  | 'cnic_front'
  | 'cnic_back'
  | 'license_front'
  | 'license_back'
  | 'vehicle_reg';

export type PageId =
  | 'home'
  | 'request-ride'
  | 'shared-rides'
  | 'offer-seats'
  | 'my-bookings'
  | 'drive-with-us'
  | 'safety'
  | 'areas'
  | 'about'
  | 'contact'
  | 'admin';

export interface SelectedLocation {
  label: string;
  areaId: string;
  landmark: string;
  lat: number;
  lng: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  mobile: string;
  role: UserRole;
  language: Language;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminAllowlistEntry {
  email: string;
  displayName: string;
  addedBy: string;
  createdAt?: unknown;
}

export interface DriverProfile {
  driverUid: string;
  displayName: string;
  vehicleType: VehicleType;
  vehicleModel: string;
  vehicleColor: string;
  status: 'pending' | 'verified' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DriverPrivate {
  driverUid: string;
  fullName: string;
  mobile: string;
  cnic: string;
  licenseNumber: string;
  licenseExpiry: string;
  vehiclePlate: string;
  documentCount: number;
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DriverDocumentRecord {
  id: string;
  driverUid: string;
  docType: DriverDocType;
  mimeType: 'image/jpeg' | 'image/webp';
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  uploadedAt?: unknown;
}

export interface RideRequestRecord {
  id: string;
  riderUid: string;
  riderName: string;
  pickupLabel: string;
  pickupAreaId: string;
  pickupLandmark: string;
  pickupLat: number;
  pickupLng: number;
  dropoffLabel: string;
  dropoffAreaId: string;
  dropoffLandmark: string;
  dropoffLat: number;
  dropoffLng: number;
  vehicleType: VehicleType;
  rideDate: string;
  rideTime: string;
  status: BookingStatus;
  assignedDriverUid: string;
  assignedDriverName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RideRequestContact {
  riderUid: string;
  riderMobile: string;
  assignedDriverUid: string;
  createdAt?: unknown;
}

export interface SharedTripRecord {
  id: string;
  ownerUid: string;
  ownerDisplayName: string;
  vehicleSummary: string;
  originLabel: string;
  originAreaId: string;
  originLandmark: string;
  originLat: number;
  originLng: number;
  destinationLabel: string;
  destinationAreaId: string;
  destinationLandmark: string;
  destinationLat: number;
  destinationLng: number;
  departureDate: string;
  departureTime: string;
  totalSeats: number;
  remainingSeats: number;
  notes: string;
  status: BookingStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SeatRequestRecord {
  id: string;
  tripId: string;
  tripOwnerUid: string;
  routeSummary: string;
  departureDate: string;
  departureTime: string;
  passengerUid: string;
  passengerName: string;
  passengerMobile: string;
  seatsRequested: number;
  note: string;
  status: BookingStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AreaNotificationRecord {
  id: string;
  uid: string;
  areaId: string;
  areaName: string;
  tehsil: TehsilName | string;
  email: string;
  mobile: string;
  createdAt?: unknown;
}

export type ComplaintCategory = 'complaint' | 'safety' | 'area_request' | 'general';
export type ComplaintStatus = 'Open' | 'In Review' | 'Resolved';

export interface ComplaintRecord {
  id: string;
  submitterUid: string;
  submitterName: string;
  submitterEmail: string;
  submitterMobile: string;
  category: ComplaintCategory;
  subject: string;
  bookingRef: string;
  message: string;
  status: ComplaintStatus;
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FirestoreAreaDoc {
  id: string;
  name: string;
  tehsil: TehsilName;
  tehsilStatus: TehsilStatus;
  alternateTehsils: TehsilName[];
  aliases: string[];
  splitOrigins: string[];
  availability: AreaAvailability;
  updatedAt?: unknown;
}
