// The settings page's building blocks, drawn after BB's own settings: a short
// section title over a bordered card, and rows with the label on the left and
// the control on the right.
import type { ComponentProps, ReactNode } from "react";
import { Icon } from "../components/ui/icon";
import { cn } from "../lib/utils";

export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-2 text-sm font-medium text-foreground">{title}</h2>
      <div className="rounded-lg border border-border bg-card py-1.5">{children}</div>
    </section>
  );
}

export function SettingRow({
  title,
  description,
  control,
}: {
  title: ReactNode;
  description?: ReactNode;
  control?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2.5">
      <div className="min-w-0 flex-1 basis-48">
        <p className="text-sm text-foreground">{title}</p>
        {description ? (
          <p className="mt-0.5 break-words text-xs leading-5 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {control ? <div className="flex shrink-0 items-center gap-2">{control}</div> : null}
    </div>
  );
}

/** A native select, kept for its keyboard and screen-reader behaviour, styled like BB's dropdown buttons. */
export function SettingsSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <span className={cn("relative inline-flex w-44", className)}>
      <select
        {...props}
        className="h-8 w-full appearance-none truncate rounded-md border border-border bg-background pl-2.5 pr-7 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
      />
      <Icon
        name="ChevronDown"
        aria-hidden
        className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
      />
    </span>
  );
}

export const inputClass =
  "h-8 rounded-md border border-border bg-background px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50";

export const buttonClass =
  "h-8 rounded-md border border-border px-3 text-sm text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

export function ErrorText({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="px-4 pb-1.5 text-xs text-destructive">
      {message}
    </p>
  ) : null;
}
