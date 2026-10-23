"use client";

import { DragEvent, useRef, useState } from "react";
import { Camera, FileUp, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ACCEPTED_BILL_TYPES } from "../utils/prepareBillFile";

interface BillUploaderProps {
  disabled?: boolean;
  onFile: (file: File) => void;
  onEnterManually: () => void;
}

/** Drop or pick a photo or PDF of a bill */
export function BillUploader({ disabled, onFile, onEnterManually }: Readonly<BillUploaderProps>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file && !disabled) onFile(file);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors",
          isDragging ? "border-primary bg-primary/5" : "border-border bg-muted/20",
          disabled && "opacity-60",
        )}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Camera className="h-7 w-7" />
        </div>
        <div className="space-y-1">
          <p className="font-semibold">Take a photo of your bill or upload it</p>
          <p className="text-sm text-muted-foreground">
            Make sure the whole bill is flat, well lit and readable. JPG, PNG, WEBP, HEIC or PDF.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="gap-2 rounded-xl font-semibold"
        >
          <FileUp className="h-4 w-4" />
          Choose photo or PDF
        </Button>
        <input
          ref={inputRef}
          id="bill-file"
          type="file"
          accept={ACCEPTED_BILL_TYPES}
          disabled={disabled}
          className="sr-only"
          aria-label="Bill photo or PDF"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) onFile(file);
          }}
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          Your file is sent to Google Gemini to read the bill. WattTipid saves only the details you confirm, not the uploaded file.
        </p>
        <Button
          type="button"
          variant="link"
          onClick={onEnterManually}
          className="self-start sm:self-auto px-0 text-sm"
        >
          Enter the details yourself
        </Button>
      </div>
    </div>
  );
}
