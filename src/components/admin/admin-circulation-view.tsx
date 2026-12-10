"use client";

import { useState, useEffect, useCallback } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Loader2,
  BookMarked,
  Clock,
  Check,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  fetchAllLoans,
  returnBookLoan,
  fetchBookRequests,
  updateBookRequestStatus,
  type BookLoan,
  type BookRequest,
  type BookRequestStatus,
} from "@/lib/lms";
import { useCurrency } from "@/lib/currency";

export function AdminCirculationView() {
  const { format, dailyFineLabel } = useCurrency();
  const [loans, setLoans] = useState<BookLoan[]>([]);
  const [requests, setRequests] = useState<BookRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [allLoans, allReqs] = await Promise.all([
        fetchAllLoans(),
        fetchBookRequests(),
      ]);
      setLoans(allLoans);
      setRequests(allReqs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeLoans = loans.filter((l) => l.status !== "returned");
  const overdueLoans = activeLoans.filter((l) => l.status === "overdue");
  const totalFines = activeLoans.reduce((sum, l) => sum + (l.fine_amount || 0), 0);
  const pendingRequests = requests.filter((r) => r.status === "pending");

  const handleMarkReturned = async (loan: BookLoan) => {
    setBusyId(loan.id);
    try {
      await returnBookLoan(loan);
      await loadData();
      toast.success(`Marked "${loan.book_title}" as returned.`);
    } catch {
      toast.error("Could not update loan status.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRequestStatus = async (req: BookRequest, status: BookRequestStatus) => {
    setBusyId(req.id);
    try {
      await updateBookRequestStatus(req.id, status);
      setRequests((prev) => prev.map((r) => (r.id === req.id ? { ...r, status } : r)));
      toast.success(`Request "${req.title}" marked as ${status}.`);
    } catch {
      toast.error("Could not update request status.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-3.5 border-b border-border/60">
        <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground">
          Circulation, Fines &amp; Book Requests
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
          Manage borrowed books, overdue returns ({dailyFineLabel}/day late fee), fines, and member acquisition requests.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border/70 bg-card p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Active Loans</span>
            <BookMarked className="h-3.5 w-3.5 text-primary" />
          </div>
          <p className="text-2xl font-semibold tabular-nums mt-1">{activeLoans.length}</p>
        </div>
        <div className="rounded-xl border border-border/70 bg-card p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Overdue</span>
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <p className="text-2xl font-semibold tabular-nums mt-1 text-amber-600 dark:text-amber-400">
            {overdueLoans.length}
          </p>
        </div>
        <div className="rounded-xl border border-border/70 bg-card p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Accrued Fines</span>
            <Clock className="h-3.5 w-3.5 text-destructive" />
          </div>
          <p className="text-2xl font-semibold tabular-nums mt-1">{format(totalFines)}</p>
        </div>
        <div className="rounded-xl border border-border/70 bg-card p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Pending Requests</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          </div>
          <p className="text-2xl font-semibold tabular-nums mt-1">{pendingRequests.length}</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-xs text-muted-foreground gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-primary" /> Loading circulation records...
        </div>
      ) : (
        <>
          {/* Active Loans Table */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Active &amp; Overdue Loans ({activeLoans.length})
            </h2>
            <div className="rounded-2xl border border-border/80 bg-card overflow-hidden shadow-2xs">
              <Table className="min-w-[680px]">
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="text-[11px] font-semibold uppercase">Book</TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase">Member</TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase">Due Date</TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase">Status / Fine</TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeLoans.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-xs text-muted-foreground">
                        No active loans at this time.
                      </TableCell>
                    </TableRow>
                  ) : (
                    activeLoans.map((loan) => (
                      <TableRow key={loan.id}>
                        <TableCell className="text-xs font-semibold">{loan.book_title}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {loan.borrower_name || "Member"}
                        </TableCell>
                        <TableCell className="text-xs tabular-nums">
                          {new Date(loan.due_date).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={loan.status === "overdue" ? "destructive" : "secondary"}
                            className="text-[10px] tabular-nums"
                          >
                            {loan.status === "overdue"
                              ? `Overdue (${format(loan.fine_amount)})`
                              : "Borrowed"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === loan.id}
                            onClick={() => handleMarkReturned(loan)}
                            className="text-xs"
                          >
                            {busyId === loan.id && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
                            Mark Returned
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Book Requests Table */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Member Book Requests ({requests.length})
            </h2>
            <div className="rounded-2xl border border-border/80 bg-card overflow-hidden shadow-2xs">
              <Table className="min-w-[680px]">
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="text-[11px] font-semibold uppercase">Title &amp; Author</TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase">Requested By</TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase">Status</TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-10 text-center text-xs text-muted-foreground">
                        No book acquisition requests submitted yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    requests.map((req) => (
                      <TableRow key={req.id}>
                        <TableCell>
                          <div className="text-xs font-semibold text-foreground">{req.title}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {req.author} {req.isbn ? `· ISBN ${req.isbn}` : ""}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {req.requester_name}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              req.status === "fulfilled" || req.status === "approved"
                                ? "default"
                                : req.status === "rejected"
                                ? "destructive"
                                : "secondary"
                            }
                            className="capitalize text-[10px]"
                          >
                            {req.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {req.status === "pending" && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={busyId === req.id}
                                  onClick={() => handleRequestStatus(req, "approved")}
                                  className="text-xs gap-1"
                                >
                                  <Check className="h-3 w-3 text-emerald-500" /> Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={busyId === req.id}
                                  onClick={() => handleRequestStatus(req, "rejected")}
                                  className="text-xs text-destructive hover:bg-destructive/10 gap-1"
                                >
                                  <X className="h-3 w-3" /> Reject
                                </Button>
                              </>
                            )}
                            {req.status === "approved" && (
                              <Button
                                size="sm"
                                disabled={busyId === req.id}
                                onClick={() => handleRequestStatus(req, "fulfilled")}
                                className="text-xs"
                              >
                                Mark Fulfilled
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
