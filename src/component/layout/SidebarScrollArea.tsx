import * as React from "react";
import { cn } from "@/lib/utils";
/** Keep the gutter stable; reveal the thumb only during interaction. */
export function SidebarScrollArea({ children, className, ...props }: React.HTMLAttributes<HTMLElement>) {
 const [scrolling,setScrolling]=React.useState(false);
 const timer=React.useRef<ReturnType<typeof setTimeout> | null>(null);
 React.useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 function hide(){if(timer.current)clearTimeout(timer.current);setScrolling(false);}
 return <nav {...props} aria-label="Điều hướng quản trị" tabIndex={0} data-scrolling={scrolling?"true":"false"} onScroll={()=>{setScrolling(true);if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>setScrolling(false),800);}} onPointerLeave={hide} className={cn("sidebar-scroll min-h-0 min-w-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-4",className)}>{children}</nav>;
}
