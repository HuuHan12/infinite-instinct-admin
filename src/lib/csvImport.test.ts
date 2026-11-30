import { describe, expect, it } from "vitest";
import { buildErrorReportCsv, parseAndValidateCsv } from "@/lib/csvImport";
import { MOCK_PLACES } from "@/mocks/places";

describe("parseAndValidateCsv", () => {
  it("parses UTF-8 BOM, Vietnamese accents, quoted commas, and accepts coordinate 0", () => {
    const csv = `\uFEFFname,category,province,location,address,lat,lng,opening_hours,ticket_price,description
"Dinh Độc Lập",Di sản,"TP. Hồ Chí Minh","Quận 1, TP. Hồ Chí Minh","135 Nam Kỳ Khởi Nghĩa, Phường Bến Thành, Quận 1",0,106.6953,"08:00 – 16:30",0,"Có dấu phẩy, trong mô tả"`;

    const res = parseAndValidateCsv(csv, MOCK_PLACES);
    expect(res.fatalError).toBeUndefined();
    expect(res.validCount).toBe(1);
    expect(res.errorCount).toBe(0);
    expect(res.duplicateCount).toBe(0);

    const row = res.rows[0];
    expect(row.rowNumber).toBe(2);
    expect(row.normalized?.address).toBe(
      "135 Nam Kỳ Khởi Nghĩa, Phường Bến Thành, Quận 1"
    );
    expect(row.normalized?.coordinates).toEqual({ lat: 0, lng: 106.6953 });
    expect(row.normalized?.ticketPriceVND).toBe(0);
  });

  it("allows missing coordinates as non-blocking warning matching PlaceItem model", () => {
    const csv = `name,category,province,location,address
"Rừng dừa Bảy Mẫu",Danh lam,"Quảng Nam","Hội An, Quảng Nam","Cẩm Thanh, Hội An"`;

    const res = parseAndValidateCsv(csv, MOCK_PLACES);
    expect(res.validCount).toBe(1);
    expect(res.errorCount).toBe(0);
    expect(res.rows[0].normalized?.coordinates).toBeNull();
    expect(res.rows[0].warnings[0]).toMatch(/Thiếu tọa độ/i);
  });

  it("rejects misspelled province without silent auto-correction", () => {
    const csv = `name,category,province,location,address
"Bãi biển An Bàng",Bãi biển,"Quảng Nạm","Hội An","Cẩm An, Hội An"`;

    const res = parseAndValidateCsv(csv, MOCK_PLACES);
    expect(res.errorCount).toBe(1);
    expect(res.rows[0].errors[0]).toMatch(/Tỉnh\/thành "Quảng Nạm" không hợp lệ/);
  });

  it("detects missing required header columns", () => {
    const csv = `name,category,province\n"A",Danh lam,"Hà Nội"`;
    const res = parseAndValidateCsv(csv, MOCK_PLACES);
    expect(res.fatalError).toMatch(/Thiếu cột bắt buộc/i);
  });

  it("flags invalid coordinates and negative ticket prices while keeping original row numbers", () => {
    const csv = `name,category,province,location,address,lat,lng,ticket_price
"Điểm lỗi",Danh lam,"Hà Nội","Ba Đình","12 Hoàng Diệu",95,105.8,-1000`;

    const res = parseAndValidateCsv(csv, MOCK_PLACES);
    expect(res.errorCount).toBe(1);
    expect(res.rows[0].rowNumber).toBe(2);
    expect(res.rows[0].errors.join(" ")).toMatch(/Vĩ độ/);
    expect(res.rows[0].errors.join(" ")).toMatch(/không âm/);
  });

  it("distinguishes existing duplicate vs in-file duplicate using normalized name + address", () => {
    const csv = `name,category,province,location,address
"  chợ bến thành ",Chợ & mua sắm,"TP. Hồ Chí Minh","Quận 1","đường lê lợi, phường bến thành, quận 1, tp. hồ chí minh"
"Chợ Bến Thành",Chợ & mua sắm,"TP. Hồ Chí Minh","Quận 2","99 Đường Mới, Quận 2"
"Chợ Bến Thành",Chợ & mua sắm,"TP. Hồ Chí Minh","Quận 2","99 Đường Mới, Quận 2"`;

    const res = parseAndValidateCsv(csv, MOCK_PLACES);
    expect(res.duplicateCount).toBe(2);
    expect(res.validCount).toBe(1);
    expect(res.rows[0].duplicateKind).toBe("existing");
    expect(res.rows[1].status).toBe("valid");
    expect(res.rows[2].duplicateKind).toBe("in_file");
    expect(res.rows[2].duplicateReason).toMatch(/dòng 3/);
  });

  it("escapes Vietnamese text, commas, and quotes in error report CSV", () => {
    const csv = `name,category,province,location,address
"Điểm ""A"", mới",Loại Sai,"Quảng Nm","Hội An","Số 1, Đường 2"`;

    const res = parseAndValidateCsv(csv, MOCK_PLACES);
    const report = buildErrorReportCsv(res.rows);

    expect(report.startsWith("\uFEFF")).toBe(true);
    expect(report).toContain(`"Điểm ""A"", mới"`);
    expect(report).toContain("Lỗi");
  });

  it("rejects files exceeding 2000 data rows", () => {
    const header = "name,category,province,location,address\n";
    const row = `"Điểm A",Danh lam,"Hà Nội","Ba Đình","Số 1"\n`;
    const csv = header + row.repeat(2001);

    const res = parseAndValidateCsv(csv, MOCK_PLACES);
    expect(res.fatalError).toMatch(/2\.000/);
  });
});
