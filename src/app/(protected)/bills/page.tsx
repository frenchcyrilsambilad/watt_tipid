"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Loader2, ScanText } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { FormError } from "@/shared/ui/FormError";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { useSystemStatus } from "@/features/system";
import {
  BillExtraction,
  BillFileError,
  BillHistory,
  BillReviewForm,
  BillUploader,
  prepareBillFile,
  useBills,
} from "@/features/bills";

type Step = "upload" | "reading" | "review";

const PREVIEWABLE = ["image/jpeg", "image/png", "image/webp"];

export default function BillsPage() {
  const {
    bills,
    isLoading,
    error,
    extract,
    saveBill,
    isSaving,
    saveError,
    resetSave,
    deleteBill,
  } = useBills();
  const { status } = useSystemStatus();
  const aiOff = status?.ai_features_enabled === false;

  const [step, setStep] = useState<Step>("upload");
  const [extraction, setExtraction] = useState<BillExtraction | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const historyRef = useRef<HTMLElement>(null);

  // Release the local preview when it is replaced or the page closes
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const startOver = () => {
    setStep("upload");
    setExtraction(null);
    setPreviewUrl(null);
    setFileName(null);
    resetSave();
  };

  const handleFile = async (file: File) => {
    setUploadError(null);
    let prepared: File;
    try {
      prepared = await prepareBillFile(file);
    } catch (err) {
      setUploadError(err instanceof BillFileError ? err.message : "Couldn't open that file. Try another one.");
      return;
    }
    setFileName(file.name);
    setPreviewUrl(PREVIEWABLE.includes(prepared.type) ? URL.createObjectURL(prepared) : null);
    setStep("reading");
    extract(prepared, {
      onSuccess: (result) => {
        setExtraction(result);
        setStep("review");
      },
      onError: (err) => {
        const message = getAxiosErrorMessage(err);
        setUploadError(typeof message === "string" ? message : "Couldn't read the bill. Try again.");
        setPreviewUrl(null);
        setStep("upload");
      },
    });
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col gap-1 border-b border-border/40 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">My Bills</h1>
        <p className="text-sm text-muted-foreground">
          Scan your electricity bill and WattTipid reads the billing period, kWh, amount due and
          due date for you. Check the details, then save.
        </p>
      </div>

      <section aria-labelledby="scan-heading" className="space-y-4">
        <h2 id="scan-heading" className="flex items-center gap-2 text-xl font-bold tracking-tight">
          <ScanText className="h-5 w-5 text-primary" />
          {step === "review" ? (extraction ? "Check what we read" : "Enter your bill") : "Add a bill"}
        </h2>

        {step === "upload" && (
          <>
            {aiOff && (
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
                Bill scanning is turned off for now. You can still enter your bill&apos;s details yourself.
              </p>
            )}
            <FormError message={uploadError} />
            <BillUploader
              disabled={aiOff}
              onFile={handleFile}
              onEnterManually={() => {
                setUploadError(null);
                setExtraction(null);
                setStep("review");
              }}
            />
          </>
        )}

        {step === "reading" && (
          <div
            role="status"
            className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center"
          >
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="font-semibold">Reading your bill…</p>
            <p className="text-sm text-muted-foreground">
              Finding the billing period, kWh, amount due and due date. This usually takes 5–20 seconds.
            </p>
          </div>
        )}

        {step === "review" && (
          <BillReviewForm
            key={extraction ? "scanned" : "manual"}
            extraction={extraction}
            previewUrl={previewUrl}
            fileName={fileName}
            isSaving={isSaving}
            saveError={saveError}
            onCancel={startOver}
            onSave={(data) =>
              saveBill(data, {
                onSuccess: () => {
                  startOver();
                  historyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                },
              })
            }
          />
        )}
      </section>

      <section ref={historyRef} aria-labelledby="history-heading" className="space-y-3 scroll-mt-24">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="history-heading" className="text-xl font-bold tracking-tight">
            Saved bills
          </h2>
          {bills.length >= 2 && (
            <Link
              href="/report"
              className="text-sm font-semibold text-primary hover:underline"
            >
              Compare them in your Savings Report
            </Link>
          )}
        </div>
        {error ? (
          <ErrorScreen title="Couldn't load your bills" />
        ) : isLoading ? (
          <Skeleton className="h-40 rounded-2xl" />
        ) : (
          <BillHistory bills={bills} onDelete={deleteBill} />
        )}
      </section>
    </div>
  );
}
