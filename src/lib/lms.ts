import { supabase } from "@/integrations/supabase/client";

export type LoanStatus = "borrowed" | "returned" | "overdue";
export type ReservationStatus = "waiting" | "fulfilled" | "cancelled";
export type BookRequestStatus = "pending" | "approved" | "rejected" | "fulfilled";

export interface BookLoan {
  id: string;
  user_id: string;
  book_id: string;
  book_title?: string;
  book_author?: string;
  book_cover?: string | null;
  borrower_name?: string;
  borrower_email?: string;
  status: LoanStatus;
  borrowed_at: string;
  due_date: string;
  returned_at?: string | null;
  renew_count: number;
  fine_amount: number;
}

export interface BookReservation {
  id: string;
  user_id: string;
  book_id: string;
  status: ReservationStatus;
  created_at: string;
}

export interface BookReview {
  id: string;
  user_id: string;
  book_id: string;
  reviewer_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface BookRequest {
  id: string;
  user_id: string;
  requester_name: string;
  title: string;
  author: string;
  isbn?: string | null;
  notes?: string | null;
  status: BookRequestStatus;
  admin_note?: string | null;
  created_at: string;
}

export interface ReadingProgress {
  book_id: string;
  current_page: number;
  total_pages: number;
  updated_at: string;
}

const DAILY_FINE_RATE = 0.5;
const LS_LOANS = "libracore_lms_loans_v1";
const LS_RESERVATIONS = "libracore_lms_reservations_v1";
const LS_REVIEWS = "libracore_lms_reviews_v1";
const LS_REQUESTS = "libracore_lms_requests_v1";
const LS_PROGRESS = "libracore_lms_progress_v1";

function readLocal<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocal<T>(key: string, items: T[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {}
}

/** Calculate live overdue fine ($0.50/day past due_date) */
export function computeLoanFine(dueDateIso: string, status: LoanStatus, storedFine = 0): number {
  if (status === "returned") return Number(storedFine) || 0;
  const dueMs = new Date(dueDateIso).getTime();
  const nowMs = Date.now();
  if (Number.isNaN(dueMs) || nowMs <= dueMs) return Number(storedFine) || 0;
  const overdueDays = Math.ceil((nowMs - dueMs) / (1000 * 60 * 60 * 24));
  return Number((overdueDays * DAILY_FINE_RATE).toFixed(2));
}

export function isLoanOverdue(dueDateIso: string, status: LoanStatus): boolean {
  if (status === "returned") return false;
  const dueMs = new Date(dueDateIso).getTime();
  return !Number.isNaN(dueMs) && Date.now() > dueMs;
}

// ============================================================================
// 1. LOANS (Borrow / Return / Renew / Overdue / Fine)
// ============================================================================

export async function fetchUserLoans(userId: string): Promise<BookLoan[]> {
  try {
    const { data, error } = await (supabase.from("loans") as any)
      .select("*, books(title, author, cover_url)")
      .eq("user_id", userId)
      .order("borrowed_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      return data.map((row: any) => {
        const status: LoanStatus =
          row.status === "returned"
            ? "returned"
            : isLoanOverdue(row.due_date, row.status)
            ? "overdue"
            : "borrowed";
        return {
          id: row.id,
          user_id: row.user_id,
          book_id: row.book_id,
          book_title: row.books?.title || "Book",
          book_author: row.books?.author || "",
          book_cover: row.books?.cover_url || null,
          status,
          borrowed_at: row.borrowed_at,
          due_date: row.due_date,
          returned_at: row.returned_at,
          renew_count: row.renew_count || 0,
          fine_amount: computeLoanFine(row.due_date, status, row.fine_amount),
        };
      });
    }
  } catch {}

  return readLocal<BookLoan>(LS_LOANS)
    .filter((l) => l.user_id === userId)
    .map((l) => {
      const status: LoanStatus =
        l.status === "returned"
          ? "returned"
          : isLoanOverdue(l.due_date, l.status)
          ? "overdue"
          : "borrowed";
      return { ...l, status, fine_amount: computeLoanFine(l.due_date, status, l.fine_amount) };
    });
}

export async function fetchAllLoans(): Promise<BookLoan[]> {
  try {
    const { data, error } = await (supabase.from("loans") as any)
      .select("*, books(title, author, cover_url), profiles:user_id(full_name, name, email)")
      .order("borrowed_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      return data.map((row: any) => {
        const status: LoanStatus =
          row.status === "returned"
            ? "returned"
            : isLoanOverdue(row.due_date, row.status)
            ? "overdue"
            : "borrowed";
        return {
          id: row.id,
          user_id: row.user_id,
          book_id: row.book_id,
          book_title: row.books?.title || "Book",
          book_author: row.books?.author || "",
          book_cover: row.books?.cover_url || null,
          borrower_name: row.profiles?.full_name || row.profiles?.name || "Library Member",
          borrower_email: row.profiles?.email || "",
          status,
          borrowed_at: row.borrowed_at,
          due_date: row.due_date,
          returned_at: row.returned_at,
          renew_count: row.renew_count || 0,
          fine_amount: computeLoanFine(row.due_date, status, row.fine_amount),
        };
      });
    }
  } catch {}

  return readLocal<BookLoan>(LS_LOANS).map((l) => {
    const status: LoanStatus =
      l.status === "returned"
        ? "returned"
        : isLoanOverdue(l.due_date, l.status)
        ? "overdue"
        : "borrowed";
    return { ...l, status, fine_amount: computeLoanFine(l.due_date, status, l.fine_amount) };
  });
}

export async function borrowBook(params: {
  userId: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookCover?: string | null;
  borrowerName?: string;
  borrowerEmail?: string;
  availableCopies?: number;
}): Promise<BookLoan> {
  const borrowedAt = new Date().toISOString();
  const dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

  try {
    const { data, error } = await (supabase.from("loans") as any)
      .insert({
        user_id: params.userId,
        book_id: params.bookId,
        status: "borrowed",
        borrowed_at: borrowedAt,
        due_date: dueDate,
        renew_count: 0,
        fine_amount: 0,
      })
      .select("*")
      .single();

    if (!error && data) {
      if (typeof params.availableCopies === "number" && params.availableCopies > 0) {
        await (supabase.from("books") as any)
          .update({ available_copies: Math.max(0, params.availableCopies - 1) })
          .eq("id", params.bookId);
      }
      return {
        id: data.id,
        user_id: data.user_id,
        book_id: data.book_id,
        book_title: params.bookTitle,
        book_author: params.bookAuthor,
        book_cover: params.bookCover,
        borrower_name: params.borrowerName,
        borrower_email: params.borrowerEmail,
        status: "borrowed",
        borrowed_at: data.borrowed_at,
        due_date: data.due_date,
        renew_count: 0,
        fine_amount: 0,
      };
    }
  } catch {}

  const localLoan: BookLoan = {
    id: `loan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    user_id: params.userId,
    book_id: params.bookId,
    book_title: params.bookTitle,
    book_author: params.bookAuthor,
    book_cover: params.bookCover,
    borrower_name: params.borrowerName || "Library Member",
    borrower_email: params.borrowerEmail || "",
    status: "borrowed",
    borrowed_at: borrowedAt,
    due_date: dueDate,
    renew_count: 0,
    fine_amount: 0,
  };
  const existing = readLocal<BookLoan>(LS_LOANS);
  writeLocal(LS_LOANS, [localLoan, ...existing]);
  return localLoan;
}

export async function returnBookLoan(loan: BookLoan, currentAvailableCopies?: number): Promise<void> {
  const returnedAt = new Date().toISOString();
  const finalFine = computeLoanFine(loan.due_date, loan.status, loan.fine_amount);

  try {
    const { error } = await (supabase.from("loans") as any)
      .update({
        status: "returned",
        returned_at: returnedAt,
        fine_amount: finalFine,
      })
      .eq("id", loan.id);

    if (!error && typeof currentAvailableCopies === "number") {
      await (supabase.from("books") as any)
        .update({ available_copies: currentAvailableCopies + 1 })
        .eq("id", loan.book_id);
      return;
    }
  } catch {}

  const existing = readLocal<BookLoan>(LS_LOANS);
  writeLocal(
    LS_LOANS,
    existing.map((l) =>
      l.id === loan.id
        ? { ...l, status: "returned", returned_at: returnedAt, fine_amount: finalFine }
        : l
    )
  );
}

export async function renewBookLoan(loan: BookLoan): Promise<BookLoan> {
  const nextDue = new Date(
    Math.max(Date.now(), new Date(loan.due_date).getTime()) + 7 * 24 * 60 * 60 * 1000
  ).toISOString();
  const nextCount = (loan.renew_count || 0) + 1;

  try {
    const { error } = await (supabase.from("loans") as any)
      .update({
        due_date: nextDue,
        renew_count: nextCount,
        status: "borrowed",
      })
      .eq("id", loan.id);

    if (!error) {
      return { ...loan, due_date: nextDue, renew_count: nextCount, status: "borrowed" };
    }
  } catch {}

  const existing = readLocal<BookLoan>(LS_LOANS);
  writeLocal(
    LS_LOANS,
    existing.map((l) =>
      l.id === loan.id ? { ...l, due_date: nextDue, renew_count: nextCount, status: "borrowed" } : l
    )
  );
  return { ...loan, due_date: nextDue, renew_count: nextCount, status: "borrowed" };
}

// ============================================================================
// 2. RESERVATIONS / WAITLIST
// ============================================================================

export async function fetchUserReservationForBook(
  userId: string,
  bookId: string
): Promise<BookReservation | null> {
  try {
    const { data, error } = await (supabase.from("reservations") as any)
      .select("*")
      .eq("user_id", userId)
      .eq("book_id", bookId)
      .eq("status", "waiting")
      .maybeSingle();

    if (!error && data) return data as BookReservation;
  } catch {}

  return (
    readLocal<BookReservation>(LS_RESERVATIONS).find(
      (r) => r.user_id === userId && r.book_id === bookId && r.status === "waiting"
    ) || null
  );
}

export async function reserveBook(userId: string, bookId: string): Promise<BookReservation> {
  try {
    const { data, error } = await (supabase.from("reservations") as any)
      .insert({ user_id: userId, book_id: bookId, status: "waiting" })
      .select("*")
      .single();

    if (!error && data) return data as BookReservation;
  } catch {}

  const localRes: BookReservation = {
    id: `res-${Date.now()}`,
    user_id: userId,
    book_id: bookId,
    status: "waiting",
    created_at: new Date().toISOString(),
  };
  writeLocal(LS_RESERVATIONS, [localRes, ...readLocal<BookReservation>(LS_RESERVATIONS)]);
  return localRes;
}

export async function cancelReservation(reservationId: string): Promise<void> {
  try {
    const { error } = await (supabase.from("reservations") as any)
      .update({ status: "cancelled" })
      .eq("id", reservationId);
    if (!error) return;
  } catch {}

  writeLocal(
    LS_RESERVATIONS,
    readLocal<BookReservation>(LS_RESERVATIONS).map((r) =>
      r.id === reservationId ? { ...r, status: "cancelled" } : r
    )
  );
}

// ============================================================================
// 3. REAL BOOK REVIEWS & RATINGS
// ============================================================================

export async function fetchBookReviews(bookId: string): Promise<BookReview[]> {
  try {
    const { data, error } = await (supabase.from("book_reviews") as any)
      .select("*")
      .eq("book_id", bookId)
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      return data as BookReview[];
    }
  } catch {}

  return readLocal<BookReview>(LS_REVIEWS).filter((r) => r.book_id === bookId);
}

export async function upsertBookReview(params: {
  userId: string;
  bookId: string;
  reviewerName: string;
  rating: number;
  comment: string;
}): Promise<BookReview> {
  try {
    const { data, error } = await (supabase.from("book_reviews") as any)
      .upsert(
        {
          user_id: params.userId,
          book_id: params.bookId,
          reviewer_name: params.reviewerName,
          rating: params.rating,
          comment: params.comment.trim(),
        },
        { onConflict: "user_id,book_id" }
      )
      .select("*")
      .single();

    if (!error && data) return data as BookReview;
  } catch {}

  const existing = readLocal<BookReview>(LS_REVIEWS).filter(
    (r) => !(r.user_id === params.userId && r.book_id === params.bookId)
  );
  const localReview: BookReview = {
    id: `rev-${Date.now()}`,
    user_id: params.userId,
    book_id: params.bookId,
    reviewer_name: params.reviewerName,
    rating: params.rating,
    comment: params.comment.trim(),
    created_at: new Date().toISOString(),
  };
  writeLocal(LS_REVIEWS, [localReview, ...existing]);
  return localReview;
}

// ============================================================================
// 4. CLOUD READING PROGRESS
// ============================================================================

export async function fetchReadingProgress(
  userId: string,
  bookId: string
): Promise<ReadingProgress | null> {
  try {
    const { data, error } = await (supabase.from("reading_progress") as any)
      .select("*")
      .eq("user_id", userId)
      .eq("book_id", bookId)
      .maybeSingle();

    if (!error && data) return data as ReadingProgress;
  } catch {}

  return (
    readLocal<ReadingProgress & { user_id: string }>(LS_PROGRESS).find(
      (p) => p.user_id === userId && p.book_id === bookId
    ) || null
  );
}

export async function saveReadingProgress(params: {
  userId: string;
  bookId: string;
  currentPage: number;
  totalPages: number;
}): Promise<void> {
  const updatedAt = new Date().toISOString();
  try {
    const { error } = await (supabase.from("reading_progress") as any).upsert(
      {
        user_id: params.userId,
        book_id: params.bookId,
        current_page: Math.max(1, params.currentPage),
        total_pages: Math.max(1, params.totalPages),
        updated_at: updatedAt,
      },
      { onConflict: "user_id,book_id" }
    );
    if (!error) return;
  } catch {}

  const existing = readLocal<ReadingProgress & { user_id: string }>(LS_PROGRESS).filter(
    (p) => !(p.user_id === params.userId && p.book_id === params.bookId)
  );
  writeLocal(LS_PROGRESS, [
    {
      user_id: params.userId,
      book_id: params.bookId,
      current_page: Math.max(1, params.currentPage),
      total_pages: Math.max(1, params.totalPages),
      updated_at: updatedAt,
    },
    ...existing,
  ]);
}

// ============================================================================
// 5. BOOK REQUESTS (Member Acquisition Requests)
// ============================================================================

export async function fetchBookRequests(userId?: string): Promise<BookRequest[]> {
  try {
    let query = (supabase.from("book_requests") as any)
      .select("*")
      .order("created_at", { ascending: false });
    if (userId) query = query.eq("user_id", userId);

    const { data, error } = await query;
    if (!error && Array.isArray(data)) return data as BookRequest[];
  } catch {}

  const all = readLocal<BookRequest>(LS_REQUESTS);
  return userId ? all.filter((r) => r.user_id === userId) : all;
}

export async function createBookRequest(params: {
  userId: string;
  requesterName: string;
  title: string;
  author: string;
  isbn?: string;
  notes?: string;
}): Promise<BookRequest> {
  try {
    const { data, error } = await (supabase.from("book_requests") as any)
      .insert({
        user_id: params.userId,
        requester_name: params.requesterName,
        title: params.title.trim(),
        author: params.author.trim(),
        isbn: params.isbn?.trim() || null,
        notes: params.notes?.trim() || null,
        status: "pending",
      })
      .select("*")
      .single();

    if (!error && data) return data as BookRequest;
  } catch {}

  const localReq: BookRequest = {
    id: `req-${Date.now()}`,
    user_id: params.userId,
    requester_name: params.requesterName,
    title: params.title.trim(),
    author: params.author.trim(),
    isbn: params.isbn?.trim() || null,
    notes: params.notes?.trim() || null,
    status: "pending",
    created_at: new Date().toISOString(),
  };
  writeLocal(LS_REQUESTS, [localReq, ...readLocal<BookRequest>(LS_REQUESTS)]);
  return localReq;
}

export async function updateBookRequestStatus(
  requestId: string,
  status: BookRequestStatus
): Promise<void> {
  try {
    const { error } = await (supabase.from("book_requests") as any)
      .update({ status })
      .eq("id", requestId);
    if (!error) return;
  } catch {}

  writeLocal(
    LS_REQUESTS,
    readLocal<BookRequest>(LS_REQUESTS).map((r) => (r.id === requestId ? { ...r, status } : r))
  );
}
