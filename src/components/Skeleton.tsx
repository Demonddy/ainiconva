import { useTranslation } from "react-i18next";

export function Skeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`skeleton ${className}`} />;
}

function LoadingLabel({ label }: { label?: string }) {
  const { t } = useTranslation();
  return <span className="sr-only">{label ?? t("common.loading")}</span>;
}

export function ScreenSkeleton({ label }: { label?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center px-6" aria-busy="true" aria-live="polite">
      <LoadingLabel label={label} />
      <div className="w-full max-w-md space-y-4">
        <Skeleton className="h-10 w-40 rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-3xl" />
        <Skeleton className="h-12 w-full rounded-2xl" />
        <Skeleton className="h-12 w-3/4 rounded-2xl" />
      </div>
    </div>
  );
}

export function FormSkeleton({ label }: { label?: string }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-live="polite">
      <LoadingLabel label={label} />
      <Skeleton className="h-11 w-full rounded-2xl" />
      <Skeleton className="h-11 w-full rounded-2xl" />
      <Skeleton className="h-11 w-2/3 rounded-full" />
    </div>
  );
}

export function LibrarySkeleton({ label }: { label?: string }) {
  return (
    <div className="grid gap-3" aria-busy="true" aria-live="polite">
      <LoadingLabel label={label} />
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="glow-card glow-cyan rounded-[28px] p-4">
          <div className="flex items-start gap-3">
            <Skeleton className="h-12 w-12 shrink-0 rounded-2xl" />
            <div className="min-w-0 flex-1 space-y-2 pt-0.5">
              <Skeleton className="h-5 w-3/4 rounded-lg" />
              <Skeleton className="h-4 w-1/2 rounded-lg" />
              <Skeleton className="h-3 w-2/5 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChatSkeleton({ label }: { label?: string }) {
  return (
    <div className="flex h-full min-h-0 flex-col" aria-busy="true" aria-live="polite">
      <LoadingLabel label={label} />
      <div className="shrink-0 border-b border-white/10 px-3 py-3 md:px-4">
        <Skeleton className="h-6 w-48 rounded-lg" />
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-hidden px-3 py-3 md:px-4">
        <ChatBubbleBones />
      </div>
    </div>
  );
}

export function ChatThreadSkeleton({ label }: { label?: string }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-live="polite">
      <LoadingLabel label={label} />
      <ChatBubbleBones />
    </div>
  );
}

function ChatBubbleBones() {
  return (
    <>
      <div className="flex justify-end">
        <div className="ms-[8%] w-[min(72%,22rem)] space-y-2 rounded-[22px] border border-sky-200/25 bg-sky-400/10 px-4 py-3 md:ms-[28%]">
          <Skeleton className="h-3 w-12 rounded" />
          <Skeleton className="h-3 w-full rounded" />
          <Skeleton className="h-3 w-2/3 rounded" />
        </div>
      </div>
      <div className="flex justify-start">
        <div className="me-[8%] w-[min(72%,24rem)] space-y-2 rounded-[22px] border border-violet-200/25 bg-violet-400/10 px-4 py-3 md:me-[28%]">
          <Skeleton className="h-3 w-16 rounded" />
          <Skeleton className="h-3 w-full rounded" />
          <Skeleton className="h-3 w-5/6 rounded" />
          <Skeleton className="h-3 w-1/2 rounded" />
        </div>
      </div>
      <div className="flex justify-end">
        <div className="ms-[8%] w-[min(60%,16rem)] space-y-2 rounded-[22px] border border-sky-200/25 bg-sky-400/10 px-4 py-3 md:ms-[28%]">
          <Skeleton className="h-3 w-12 rounded" />
          <Skeleton className="h-3 w-full rounded" />
        </div>
      </div>
    </>
  );
}

export function PendingReplySkeleton() {
  return (
    <div className="flex w-full justify-start" aria-busy="true">
      <div className="me-[8%] w-[min(72%,22rem)] space-y-2 rounded-[22px] border border-violet-200/40 bg-violet-400/10 px-4 py-3 md:me-[28%]">
        <Skeleton className="h-3 w-14 rounded" />
        <Skeleton className="h-3 w-full rounded" />
        <Skeleton className="h-3 w-4/5 rounded" />
      </div>
    </div>
  );
}

export function SidebarListSkeleton({ label }: { label?: string }) {
  return (
    <div className="space-y-1.5 px-1 py-1" aria-busy="true" aria-live="polite">
      <LoadingLabel label={label} />
      {Array.from({ length: 8 }, (_, index) => (
        <Skeleton key={index} className="h-9 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function AdminSkeleton({ label }: { label?: string }) {
  return (
    <div className="space-y-4 pb-4" aria-busy="true" aria-live="polite">
      <LoadingLabel label={label} />
      <div className="space-y-2">
        <Skeleton className="h-7 w-40 rounded-lg" />
        <Skeleton className="h-4 w-64 rounded-lg" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="glass rounded-3xl p-4">
            <Skeleton className="h-3 w-16 rounded" />
            <Skeleton className="mt-3 h-8 w-20 rounded-lg" />
            <Skeleton className="mt-2 h-3 w-24 rounded" />
          </div>
        ))}
      </div>
      <div className="glass rounded-3xl p-4 sm:p-5">
        <Skeleton className="mb-4 h-4 w-36 rounded" />
        <div className="flex h-36 items-end gap-2">
          {["h-16", "h-24", "h-20", "h-32", "h-14", "h-28", "h-20", "h-24"].map((height, index) => (
            <Skeleton key={index} className={`${height} min-w-0 flex-1 rounded-t-md`} />
          ))}
        </div>
      </div>
    </div>
  );
}
