import * as React from "react";
import { Info } from "@phosphor-icons/react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/component/ui/tooltip";

export interface MetricHelpContent {
  title: string;
  description: string;
  direction: string;
}

export function MetricHelp({ label, content }: { label: string; content: MetricHelpContent }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Tooltip open={open} onOpenChange={setOpen} delayDuration={150}>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`Giải thích chỉ số ${label}`}
          onClick={(event) => { event.preventDefault(); setOpen(true); }}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Info size={15} aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent
        side="bottom"
        align="start"
        collisionPadding={16}
        className="max-w-[min(20rem,calc(100vw-2rem))] space-y-2 border-foreground/10 bg-foreground p-3 text-background shadow-xl"
      >
        <p className="font-semibold">{content.title}</p>
        <p className="text-xs leading-relaxed">{content.description}</p>
        <p className="border-t border-background/20 pt-2 text-xs font-medium">{content.direction}</p>
      </TooltipContent>
    </Tooltip>
  );
}
