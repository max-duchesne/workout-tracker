"use client";

import { useSwipeToClose } from "@/components/useSwipeToClose";

export function Sheet({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { sheetRef, backdropRef, dragProps } = useSwipeToClose(onClose);
  if (!open) return null;
  return (
    <>
      <div
        ref={backdropRef}
        onClick={onClose}
        className="touch-none fixed inset-0 z-[45] bg-black/60"
        style={{ animation: "fadeIn .18s ease" }}
      />
      <div
        ref={sheetRef}
        {...dragProps}
        className="safe-bottom touch-none select-none fixed inset-x-0 bottom-0 z-50 rounded-t-[28px] bg-surface px-5 pb-6 pt-6 shadow-[0_-20px_50px_-20px_rgba(0,0,0,.7)]"
        style={{ animation: "sheetIn .28s cubic-bezier(.32,.72,0,1)" }}
      >
        <div className="mx-auto mb-5 h-1 w-9 rounded-full bg-thumb" />
        {children}
      </div>
    </>
  );
}
