export type Role = "PATIENT" | "HOSPITAL" | "PHARMACY" | "PROVIDER" | "ADMIN" | "DOCTOR";
export type VerifyStatus = "PENDING" | "VERIFIED" | "REJECTED";
export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
export type BookingStatus = "PENDING_PAYMENT" | "CONFIRMED" | "IN_CONSULTATION" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type VisitStatus = "REQUESTED" | "ACCEPTED" | "ON_THE_WAY" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "REJECTED";

export interface User { id: string; name: string; email: string; phone: string | null; role: Role }

export interface Schedule { id: string; dayOfWeek: number; startTime: string; endTime: string; maxTokens: number }
export interface Doctor {
  id: string; name: string; specialization: string; qualification: string | null; fee: number;
  avgConsultMinutes: number; delayMinutes: number; isActive: boolean; schedules: Schedule[];
  user?: { email: string; phone: string | null } | null;
}
export interface Hospital {
  id: string; name: string; description: string | null; address: string; city: string; phone: string;
  latitude: number | null; longitude: number | null; status: VerifyStatus; doctors: Doctor[];
}

export interface Estimate { patientsAhead: number; waitMinutes: number; expectedAt: string }
export interface SessionSlot {
  scheduleId: string; startTime: string; endTime: string; maxTokens: number; availableTokens: number;
  currentToken: number; nextToken: number | null; estimate: Estimate | null;
  bookedTokens: number; takenNumbers: number[]; freeNumbers: number[];
}

export interface Booking {
  id: string; code: string; status: BookingStatus; tokenNumber: number; patientName: string; createdAt: string;
  date: string; startTime: string; endTime: string; currentToken: number; fee: number;
  doctor: { id: string; name: string; specialization: string };
  hospital: { id: string; name: string; address: string; city: string; phone: string };
  payment: null | { amount: number; method: string; reference: string; status: "PAID" | "REFUNDED"; paidAt: string; refundedAt: string | null };
  estimate?: Estimate | null;
}

export interface Pharmacy {
  id: string; name: string; address: string; city: string; phone: string; openTime: string; closeTime: string;
  latitude: number | null; longitude: number | null; status: VerifyStatus; isOpen: boolean; distanceKm: number | null;
}
export interface Medicine { id: string; name: string; genericName: string; form: string; strength: string }
export interface StockResult { id: string; status: StockStatus; price: number | null; reportedAt: string; medicine: Medicine; pharmacy: Pharmacy }
export interface MyPharmacy extends Omit<Pharmacy, "isOpen" | "distanceKm"> {
  stock: { id: string; status: StockStatus; price: number | null; updatedAt: string; medicine: Medicine }[];
}

export interface CareProvider { id: string; name: string; description: string | null; city: string; phone: string; services: string[]; status: VerifyStatus }
export interface HomeVisit {
  id: string; code: string; status: VisitStatus; service: string; date: string; time: string; address: string; city: string;
  latitude: number | null; longitude: number | null; notes: string | null;
  history: { status: VisitStatus; at: string }[];
  patient: { name: string; phone: string | null };
  provider: { id: string; name: string; phone: string; city: string };
}

export interface QueueSession {
  id: string; startTime: string; endTime: string; maxTokens: number; currentToken: number;
  doctor: { id: string; name: string; specialization: string };
  bookings: { id: string; code: string; tokenNumber: number; patientName: string; status: BookingStatus }[];
}

export interface Notification { id: string; title: string; body: string; link: string | null; readAt: string | null; createdAt: string }
