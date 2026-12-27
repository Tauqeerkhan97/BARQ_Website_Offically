export function isValidPakMobile(raw: string): boolean {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  return /^(\+92|92|0)?3\d{9}$/.test(cleaned);
}

export function normalizePakMobile(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+92')) return `0${cleaned.slice(3)}`;
  if (cleaned.startsWith('92') && cleaned.length === 12) return `0${cleaned.slice(2)}`;
  if (cleaned.startsWith('3') && cleaned.length === 10) return `0${cleaned}`;
  return cleaned;
}

export function isValidCNIC(raw: string): boolean {
  return /^\d{5}-\d{7}-\d$/.test(raw.trim());
}

export function formatCNICInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function isValidEmail(raw: string): boolean {
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(raw.trim());
}

export function getTodayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDefaultTimeInput(addMinutes = 30): string {
  const now = new Date(Date.now() + addMinutes * 60_000);
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(Math.ceil(now.getMinutes() / 5) * 5 % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function isDateTimeInPast(dateStr: string, timeStr: string): boolean {
  if (!dateStr || !timeStr) return false;
  const candidate = new Date(`${dateStr}T${timeStr}:00`);
  if (Number.isNaN(candidate.getTime())) return false;
  // Allow 5-minute grace window for immediate pickups
  return candidate.getTime() < Date.now() - 5 * 60_000;
}

export function safeIdSegment(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
