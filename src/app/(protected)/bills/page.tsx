"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AxiosError } from "axios";
import { useQueryClient } from "@tanstack/react-query";
import { ScanText } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { useSystemStatus } from "@/features/system";
import {
  BillExtraction,
  BillFileError,
  BillHistory,
  BillReading,
  BillReviewForm,
  BillScanError,
  BillSteps,
  BillUploader,
  BILL_KEYS,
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
  const queryClient = useQueryClient();
  const aiOff = status?.ai_features_enabled === false;

  const [step, setStep] = useState<Step>("upload");
  const [extraction, setExtraction] = useState<BillExtraction | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  // Kept only after a temporary failure, so the same photo can be read again
  const [retryFile, setRetryFile] = useState<File | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const historyRef = useRef<HTMLElement>(null);
  // Bumped on every new scan or cancel, so a late answer from an old scan is ignored
  const attemptRef = useRef(0);

  // Release the local preview when it is replaced or the page closes
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const startOver = () => {
    attemptRef.current += 1;
    setStep("upload");
    setExtraction(null);
    setPreviewUrl(null);
    setFileName(null);
    resetSave();
  };

  const cancelScan = () => {
    startOver();
    setNotice("Scan cancelled. Nothing was saved.");
  };

  const handleFile = async (file: File) => {
    setUploadError(null);
    setRetryFile(null);
    setNotice(null);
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
    const attempt = ++attemptRef.current;
    extract(prepared, {
      onSuccess: (result) => {
        if (attempt !== attemptRef.current) return;
        setExtraction(result);
        setStep("review");
      },
      onError: (err) => {
        if (attempt !== attemptRef.current) return;
        const status = (err as AxiosError)?.response?.status;
        // AI outage, rate limit or connection: the same photo may work next time
        const isTemporary = status === undefined || status === 429 || status >= 500;
        setRetryFile(isTemporary ? prepared : null);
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
        {!aiOff && !(step === "review" && !extraction) && (
          <BillSteps current={step === "upload" ? 0 : step === "reading" ? 1 : 2} />
        )}

        {step === "upload" && (
          <>
            {aiOff && (
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
                Bill scanning is turned off for now. You can still enter your bill&apos;s details yourself.
              </p>
            )}
            {notice && !uploadError && (
              <p role="status" className="rounded-xl border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                {notice}
              </p>
            )}
            {uploadError && (
              <BillScanError
                message={uploadError}
                onRetrySame={retryFile ? () => handleFile(retryFile) : undefined}
                onEnterManually={() => {
                  setUploadError(null);
                  setExtraction(null);
                  setStep("review");
                }}
              />
            )}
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
          <BillReading previewUrl={previewUrl} fileName={fileName} onCancel={cancelScan} />
        )}

        {step === "review" && (
          <BillReviewForm
            key={extraction ? "scanned" : "manual"}
            onReloadBills={() => queryClient.invalidateQueries({ queryKey: BILL_KEYS.BILLS })}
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
