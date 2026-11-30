import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowsClockwise, CaretRight, DownloadSimple, Info, MagnifyingGlass } from "@phosphor-icons/react";
import { PageHeader } from "@/component/shared/PageHeader";
import { EmptyState } from "@/component/shared/EmptyState";
import { Badge } from "@/component/ui/badge";
import { Button } from "@/component/ui/button";
import { Card } from "@/component/ui/card";
import { Input } from "@/component/ui/input";
import { Skeleton } from "@/component/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/component/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/component/ui/table";
import { AILogDetailDrawer } from "./AILogDetailDrawer";
import { aiLogsService, exportAILogsCsv, filterAILogs } from "@/services/aiLogsService";
import type { AIActivityLog, AILogFilters, AILogKind, AILogOutcome, AILogScenario } from "@/types/aiLogs";
import { formatNumber } from "@/utils/format";

const STATUSES: AILogOutcome[] = ["OK", "FORBIDDEN", "ERROR"];
const PAGE_SIZE = 6;
function timestamp(value: string) {
  return new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date(value));
}
function Outcome({ status, trip = false }: { status: AILogOutcome; trip?: boolean }) {
  return <Badge variant={status === "OK" ? "success" : status === "ERROR" ? "destructive" : "warning"}>{trip ? status === "OK" ? "Thành công" : "Thất bại" : status}</Badge>;
}
function FilterSelect({ label, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return <label className="flex min-h-10 items-center gap-2 rounded-lg border border-input bg-card px-3 text-xs text-muted-foreground"><span>{label}</span><select aria-label={label} className="min-w-0 bg-card py-2 text-sm text-foreground outline-none" {...props}>{children}</select></label>;
}

export default function TechnicalActivityPage() {
  const [params] = useSearchParams();
  const initialKind: AILogKind = params.get("tab") === "trips" || params.get("status") === "failed" ? "trips" : "tools";
  const [kind, setKind] = React.useState<AILogKind>(initialKind);
  const [filtersByKind, setFiltersByKind] = React.useState<Record<AILogKind, AILogFilters>>(() => ({
    tools: { kind: "tools", query: "", hours: 24, userId: "", tool: "", statuses: params.get("status") === "success" && initialKind === "tools" ? ["OK"] : ["FORBIDDEN", "ERROR"] },
    trips: { kind: "trips", query: params.get("trip") ?? "", hours: 168, userId: "", tool: "", statuses: params.get("status") === "success" ? ["OK"] : ["ERROR"] },
  }));
  const filters = filtersByKind[kind];
  const tripTab = React.useRef<HTMLButtonElement>(null);
  const [rows, setRows] = React.useState<AIActivityLog[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [scenario, setScenario] = React.useState<AILogScenario>("normal");
  const [reload, setReload] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState<AIActivityLog | null>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  React.useEffect(() => {
    let active = true;
    aiLogsService.list(scenario).then((data) => { if (active) setRows(data); }).catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : "Không tải được nhật ký."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [scenario, reload]);
  function update(patch: Partial<AILogFilters>) { setFiltersByKind((old) => ({ ...old, [kind]: { ...old[kind], ...patch } })); setPage(1); }
  function resetFilters() { update({ query: "", hours: kind === "trips" ? 168 : 24, userId: "", tool: "", statuses: kind === "trips" ? ["OK", "ERROR"] : STATUSES }); }
  function beginLoad(nextScenario = scenario) {
    setLoading(true);
    setError(null);
    setScenario(nextScenario);
    setReload((n) => n + 1);
  }
  function retry() { beginLoad("normal"); }
  const base = filterAILogs(rows, filters, false);
  const filtered = filterAILogs(rows, filters);
  const maxPage = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, maxPage);
  const start = (safePage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);
  const failures = filtered.filter((row) => row.status !== "OK");
  const toolCounts = failures.reduce<Record<string, number>>((counts, row) => ({ ...counts, [row.tool]: (counts[row.tool] ?? 0) + 1 }), {});
  const topTool = Object.entries(toolCounts).sort((a, b) => b[1] - a[1])[0];
  const users = [...new Map(rows.map((row) => [row.userId, row.userLabel])).entries()];
  const tools = [...new Set(rows.filter((row) => row.kind === filters.kind).map((row) => row.tool))];
  function exportCsv() {
    const url = URL.createObjectURL(new Blob([exportAILogsCsv(filtered)], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `ai-${filters.kind}-filtered.csv`;
    link.click();
    const revokeUrl = URL.revokeObjectURL.bind(URL);
    window.setTimeout(() => revokeUrl(url), 1000);
    toast.success(`Đã xuất ${filtered.length} dòng theo bộ lọc (tất cả các trang).`);
  }
  return <div className="min-w-0 space-y-5">
    <PageHeader title="Nhật ký & Chuyến đi lỗi" description="Dữ liệu mẫu · Chỉ hiển thị bí danh; không lưu token, email hay nội dung riêng tư." actions={<><Button variant="outline" size="sm" disabled={loading} onClick={() => beginLoad()}><ArrowsClockwise size={16} />Làm mới</Button><Button variant="outline" size="sm" disabled={loading || Boolean(error) || filtered.length === 0} onClick={exportCsv}><DownloadSimple size={16} />Xuất CSV</Button></>} />
    <Tabs value={filters.kind} onValueChange={(value) => { setKind(value as AILogKind); setPage(1); setSelected(null); }}>
      <TabsList aria-label="Loại nhật ký" className="h-auto flex-wrap justify-start gap-2 rounded-none border-b border-border bg-transparent p-0 pb-2">
        {([ ["tools", "Nhật ký gọi công cụ"], ["trips", "Nhật ký tạo lịch trình"] ] as const).map(([kind, label]) => <TabsTrigger ref={kind === "trips" ? tripTab : undefined} key={kind} value={kind} className="gap-2 data-[state=active]:bg-accent data-[state=active]:text-primary">{label}<span className="rounded bg-muted px-1.5 text-xs tabular-nums">{formatNumber(filterAILogs(rows, { ...filtersByKind[kind], tool: "" }, false).length)}</span></TabsTrigger>)}
      </TabsList>
    <TabsContent value={filters.kind} className="space-y-5">
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-0 flex-[1_1_220px] sm:max-w-xs"><MagnifyingGlass size={16} className="absolute left-3 top-3 text-muted-foreground" /><Input aria-label="Tìm request ID, người dùng hoặc chuyến đi" placeholder={kind === "trips" ? "Tìm mã chuyến đi, người dùng…" : "Tìm request ID, người dùng…"} value={filters.query} onChange={(event) => update({ query: event.target.value })} className="pl-9" /></div>
      <FilterSelect label="Thời gian" value={filters.hours} onChange={(event) => update({ hours: Number(event.target.value) })}><option value={24}>24 giờ qua</option><option value={48}>48 giờ qua</option><option value={168}>7 ngày qua</option></FilterSelect>
      <FilterSelect label="Người dùng" value={filters.userId} onChange={(event) => update({ userId: event.target.value })}><option value="">Tất cả</option>{users.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</FilterSelect>
      <FilterSelect label="Công cụ" value={filters.tool} onChange={(event) => update({ tool: event.target.value })}><option value="">Tất cả</option>{tools.map((tool) => <option key={tool} value={tool}>{tool}</option>)}</FilterSelect>
      <span className="text-xs text-muted-foreground">Trạng thái</span>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Trạng thái nhật ký">{(kind === "trips" ? (["OK", "ERROR"] as AILogOutcome[]) : STATUSES).map((status) => <Button key={status} variant={filters.statuses.includes(status) ? "default" : "outline"} size="sm" aria-pressed={filters.statuses.includes(status)} onClick={() => update({ statuses: filters.statuses.includes(status) ? filters.statuses.filter((s) => s !== status) : [...filters.statuses, status] })}>{kind === "trips" ? status === "OK" ? "Thành công" : "Thất bại" : status} <span className="tabular-nums">{formatNumber(base.filter((row) => row.status === status).length)}</span></Button>)}</div>
      <Button variant="ghost" size="sm" onClick={resetFilters}>Xóa bộ lọc</Button>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
      <span>Mốc dữ liệu mẫu: {timestamp(aiLogsService.snapshot)} · 2026 · giờ Việt Nam. Khoảng thời gian tính từ mốc này.</span>
      <FilterSelect label="Trạng thái demo" value={scenario} onChange={(event) => { beginLoad(event.target.value as AILogScenario); setPage(1); }}><option value="normal">Bình thường</option><option value="empty">Kho rỗng</option><option value="error">Lỗi tải dữ liệu</option></FilterSelect>
    </div>
    {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"><span>{error} {rows.length > 0 && "Đang giữ dữ liệu cũ; chưa được cập nhật."}</span><Button variant="outline" size="sm" onClick={retry}>Thử lại</Button></div>}
    <div role="status" className="flex items-start gap-2 rounded-lg bg-accent px-4 py-3 text-sm text-accent-foreground"><Info className="mt-0.5 shrink-0" size={16} /><p>{loading ? "Đang tải nhật ký…" : `Đang hiển thị ${formatNumber(filtered.length)} bản ghi · ${formatNumber(failures.length)} lượt lỗi/từ chối trong ${filters.hours} giờ theo bộ lọc.`}{!loading && topTool && <> Công cụ lỗi/từ chối nhiều nhất: <code>{topTool[0]}</code> ({topTool[1]}).</>}</p></div>
    <Card className="min-w-0 overflow-hidden" aria-busy={loading}>
      {loading && rows.length === 0 ? <div className="space-y-3 p-4">{Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div> : rows.length === 0 ? <div className="p-4"><EmptyState title={error ? "Chưa tải được nhật ký" : "Chưa có nhật ký"} description={error ? "Thử lại để lấy dữ liệu mẫu. Bộ lọc vẫn được giữ nguyên." : "Kho dữ liệu mẫu đang rỗng. Chọn trạng thái demo Bình thường để khôi phục fixture."} /></div> : filtered.length === 0 ? <div className="p-4"><EmptyState title="Không tìm thấy nhật ký" description="Thử đổi từ khóa, thời gian hoặc trạng thái đã chọn." actionLabel="Xóa bộ lọc" onAction={resetFilters} /></div> : <>
        <Table className="min-w-[850px]">
          <TableHeader><TableRow>
            <TableHead>Thời gian (VN)</TableHead>
            <TableHead>{kind === "tools" ? "Request ID" : "Mã chuyến đi"}</TableHead>
            <TableHead>Người dùng</TableHead>
            <TableHead>{kind === "tools" ? "Công cụ" : "Yêu cầu"}</TableHead>
            <TableHead>{kind === "tools" ? "Trạng thái" : "Bước lỗi"}</TableHead>
            <TableHead className={kind === "tools" ? "text-right" : ""}>{kind === "tools" ? "Thời lượng (ms)" : "Trạng thái"}</TableHead>
            <TableHead><span className="sr-only">Chi tiết</span></TableHead>
          </TableRow></TableHeader>
          <TableBody>{visible.map((row) => <TableRow key={row.id} className={selected?.id === row.id ? "bg-accent/60" : ""}>
            <TableCell className="whitespace-nowrap text-xs tabular-nums">{timestamp(row.createdAt)}</TableCell>
            <TableCell><button className="cursor-pointer rounded text-left text-xs text-primary hover:underline" onClick={(event) => { opener.current = event.currentTarget; setSelected(row); }}><span className={kind === "tools" ? "font-mono" : "tabular-nums"}>{kind === "tools" ? row.requestId : row.tripId}</span></button></TableCell>
            <TableCell className="text-sm">{row.userLabel}</TableCell>
            {kind === "tools" ? <>
              <TableCell><code className="text-xs">{row.tool}</code></TableCell>
              <TableCell><Outcome status={row.status} /></TableCell>
              <TableCell className="text-right text-xs tabular-nums">{row.errorCode === "UPSTREAM_TIMEOUT" && <span className="mr-2 text-destructive">Hết thời gian chờ</span>}{formatNumber(row.durationMs)} ms</TableCell>
            </> : <>
              <TableCell className="max-w-xs text-sm">{row.requestSummary}</TableCell>
              <TableCell className="text-xs">{row.failedStep ? <><code>{row.failedStep}</code>: {row.errorCode === "UPSTREAM_TIMEOUT" ? "hết thời gian chờ" : `HTTP ${row.httpStatus}`}</> : "—"}</TableCell>
              <TableCell><Outcome status={row.status} trip /></TableCell>
            </>}
            <TableCell><Button variant="ghost" size="icon" aria-label={`Xem chi tiết ${row.requestId}`} onClick={(event) => { opener.current = event.currentTarget; setSelected(row); }}><CaretRight size={16} /></Button></TableCell>
          </TableRow>)}</TableBody>
        </Table>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3"><p className="text-xs text-muted-foreground tabular-nums">Hiển thị {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} trên {filtered.length}</p><nav aria-label="Phân trang nhật ký" className="flex flex-wrap gap-1"><Button variant="outline" size="sm" disabled={safePage === 1} onClick={() => setPage(safePage - 1)}>Trước</Button>{Array.from({ length: maxPage }, (_, index) => index + 1).filter((n) => n === 1 || n === maxPage || Math.abs(n - safePage) <= 1).map((n, index, pages) => <React.Fragment key={n}>{index > 0 && n - pages[index - 1] > 1 && <span className="self-center px-1">…</span>}<Button variant={safePage === n ? "default" : "outline"} size="sm" aria-current={safePage === n ? "page" : undefined} aria-label={`Trang ${n}`} onClick={() => setPage(n)}>{n}</Button></React.Fragment>)}<Button variant="outline" size="sm" disabled={safePage === maxPage} onClick={() => setPage(safePage + 1)}>Sau</Button></nav></div>
      </>}
    </Card>
    {kind === "trips" && !loading && !error && rows.length > 0 && <p className="text-xs text-muted-foreground">{rows.filter((row) => row.kind === "trips" && row.status !== "OK").length} chuyến lỗi trong fixture cũng thuộc hàng đợi Cần xử lý ở Tổng quan. Bộ lọc có thể chỉ hiển thị một phần.</p>}
    </TabsContent>
    </Tabs>
    <AILogDetailDrawer
      key={selected?.id ?? "closed"}
      log={selected}
      onClose={() => setSelected(null)}
      onReturnFocus={() => (opener.current?.isConnected ? opener.current : tripTab.current)?.focus()}
      onOpenTrip={(id) => {
        const trip = rows.find((row) => row.kind === "trips" && row.tripId === id);
        if (!trip) { toast.error("Chuyến đi liên quan không có trong dữ liệu hiện tại."); return; }
        setKind("trips");
        setFiltersByKind((old) => ({ ...old, trips: { ...old.trips, query: id, hours: 168, statuses: ["OK", "ERROR"] } }));
        setPage(1);
        setSelected(trip);
      }}
    />
  </div>;
}
