import type { PlaceCategory, PlaceCoordinates, PlaceItem } from "@/types/places";

export const MAX_CSV_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_CSV_DATA_ROWS = 2000;

export const VALID_PLACE_CATEGORIES: PlaceCategory[] = [
  "Chợ & mua sắm",
  "Danh lam",
  "Di sản",
  "Khu vui chơi",
  "Ẩm thực",
  "Bãi biển",
];

/** Standard Vietnam provinces/cities for strict validation (no silent fuzzy auto-correction). */
export const VALID_VIETNAM_PROVINCES: string[] = [
  "An Giang",
  "Bà Rịa - Vũng Tàu",
  "Bắc Giang",
  "Bắc Kạn",
  "Bạc Liêu",
  "Bắc Ninh",
  "Bến Tre",
  "Bình Định",
  "Bình Dương",
  "Bình Phước",
  "Bình Thuận",
  "Cà Mau",
  "Cần Thơ",
  "Cao Bằng",
  "Đà Nẵng",
  "Đắk Lắk",
  "Đắk Nông",
  "Điện Biên",
  "Đồng Nai",
  "Đồng Tháp",
  "Gia Lai",
  "Hà Giang",
  "Hà Nam",
  "Hà Nội",
  "Hà Tĩnh",
  "Hải Dương",
  "Hải Phòng",
  "Hậu Giang",
  "Hòa Bình",
  "Hưng Yên",
  "Khánh Hòa",
  "Kiên Giang",
  "Kon Tum",
  "Lai Châu",
  "Lâm Đồng",
  "Lạng Sơn",
  "Lào Cai",
  "Long An",
  "Nam Định",
  "Nghệ An",
  "Ninh Bình",
  "Ninh Thuận",
  "Phú Thọ",
  "Phú Yên",
  "Quảng Bình",
  "Quảng Nam",
  "Quảng Ngãi",
  "Quảng Ninh",
  "Quảng Trị",
  "Sóc Trăng",
  "Sơn La",
  "Tây Ninh",
  "Thái Bình",
  "Thái Nguyên",
  "Thanh Hóa",
  "Thừa Thiên Huế",
  "Tiền Giang",
  "TP. Hồ Chí Minh",
  "Trà Vinh",
  "Tuyên Quang",
  "Vĩnh Long",
  "Vĩnh Phúc",
  "Yên Bái",
];

const PROVINCE_LOOKUP = new Map(
  VALID_VIETNAM_PROVINCES.map((p) => [normalizeMatchKey(p), p])
);

export const REQUIRED_CSV_HEADERS = [
  "name",
  "category",
  "province",
  "location",
  "address",
] as const;

export const SAMPLE_CSV_CONTENT = `\uFEFFname,category,province,location,address,lat,lng,opening_hours,ticket_price,description
"Dinh Độc Lập",Di sản,"TP. Hồ Chí Minh","Quận 1, TP. Hồ Chí Minh","135 Nam Kỳ Khởi Nghĩa, Phường Bến Thành, Quận 1",10.7769,106.6953,"08:00 – 16:30",40000,"Di tích lịch sử quốc gia đặc biệt tại trung tâm TP.HCM"
"Nhà thờ Đức Bà",Danh lam,"TP. Hồ Chí Minh","Quận 1, TP. Hồ Chí Minh","01 Công xã Paris, Bến Nghé, Quận 1",10.7798,106.699,"08:00 – 17:00",0,"Công trình kiến trúc Pháp cổ nổi tiếng"
"Điểm mẫu Xích Đạo",Danh lam,"Kiên Giang","Phú Quốc, Kiên Giang","Khu vực tham chiếu 0 độ, Phú Quốc",0,103.984,"Cả ngày",0,"Ví dụ kiểm tra tọa độ 0 và giá vé miễn phí"
`;

export interface ParsedImportRow {
  rowNumber: number; // Original 1-based row number in CSV (header is row 1)
  raw: {
    name: string;
    category: string;
    province: string;
    location: string;
    address: string;
    lat: string;
    lng: string;
    openingHours: string;
    ticketPrice: string;
    description: string;
  };
  normalized?: {
    name: string;
    category: PlaceCategory;
    province: string;
    location: string;
    address: string;
    coordinates: PlaceCoordinates | null;
    openingHours: string | null;
    ticketPriceVND: number | null;
    description: string;
  };
  status: "valid" | "error" | "duplicate";
  errors: string[];
  warnings: string[];
  duplicateKind?: "existing" | "in_file";
  duplicateReason?: string;
}

export interface ParsedImportResult {
  totalDataRows: number;
  rows: ParsedImportRow[];
  validCount: number;
  errorCount: number;
  duplicateCount: number;
  fatalError?: string;
}

/** Normalize text for exact-accent matching (trim, collapse spaces, lowercase, NFC). */
export function normalizeMatchKey(value: string): string {
  return value.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
}

export function buildDuplicateKey(name: string, address: string): string {
  return `${normalizeMatchKey(name)}|${normalizeMatchKey(address)}`;
}

/** RFC-4180 compliant CSV parser supporting UTF-8 BOM, quoted commas, and escaped quotes. */
export function parseCsvMatrix(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField);
      currentField = "";
    } else if (ch === "\r") {
      if (text[i + 1] === "\n") {
        i += 1;
      }
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
    } else if (ch === "\n") {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
    } else {
      currentField += ch;
    }
  }

  if (currentField !== "" || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  while (
    rows.length > 0 &&
    rows[rows.length - 1].every((cell) => cell.trim() === "")
  ) {
    rows.pop();
  }

  return rows;
}

export function validateRawImportRecords(
  records: Array<{ rowNumber: number; data: Record<string, string> }>,
  existingPlaces: PlaceItem[]
): ParsedImportResult {
  if (records.length === 0) {
    return {
      totalDataRows: 0,
      rows: [],
      validCount: 0,
      errorCount: 0,
      duplicateCount: 0,
      fatalError: "Tệp không có dòng dữ liệu nào.",
    };
  }

  if (records.length > MAX_CSV_DATA_ROWS) {
    return {
      totalDataRows: records.length,
      rows: [],
      validCount: 0,
      errorCount: 0,
      duplicateCount: 0,
      fatalError: `Vượt quá giới hạn ${MAX_CSV_DATA_ROWS.toLocaleString("vi-VN")} dòng dữ liệu (tệp có ${records.length.toLocaleString("vi-VN")} dòng).`,
    };
  }

  const existingByKey = new Map<string, PlaceItem>();
  for (const place of existingPlaces) {
    existingByKey.set(buildDuplicateKey(place.name, place.address), place);
  }
  const seenRowByKey = new Map<string, number>();

  const rows: ParsedImportRow[] = [];
  let validCount = 0;
  let errorCount = 0;
  let duplicateCount = 0;

  for (const rec of records) {
    const raw = {
      name: (rec.data.name ?? "").trim(),
      category: (rec.data.category ?? "").trim(),
      province: (rec.data.province ?? "").trim(),
      location: (rec.data.location ?? "").trim(),
      address: (rec.data.address ?? "").trim(),
      lat: (rec.data.lat ?? "").trim(),
      lng: (rec.data.lng ?? "").trim(),
      openingHours: (rec.data.opening_hours ?? rec.data.openingHours ?? "").trim(),
      ticketPrice: (rec.data.ticket_price ?? rec.data.ticketPrice ?? "").trim(),
      description: (rec.data.description ?? "").trim(),
    };

    const errors: string[] = [];
    const warnings: string[] = [];

    if (!raw.name) errors.push("Thiếu tên địa điểm");
    if (!raw.location) errors.push("Thiếu vị trí");
    if (!raw.address) errors.push("Thiếu địa chỉ");

    let canonicalProvince = raw.province;
    if (!raw.province) {
      errors.push("Thiếu tỉnh/thành");
    } else {
      const matchedProv = PROVINCE_LOOKUP.get(normalizeMatchKey(raw.province));
      if (!matchedProv) {
        errors.push(`Tỉnh/thành "${raw.province}" không hợp lệ`);
      } else {
        canonicalProvince = matchedProv;
      }
    }

    if (!raw.category) {
      errors.push("Thiếu loại địa điểm");
    } else if (!VALID_PLACE_CATEGORIES.includes(raw.category as PlaceCategory)) {
      errors.push(`Loại "${raw.category}" không hợp lệ`);
    }

    // Coordinates are optional in PlaceItem (PlaceCoordinates | null); missing pair is a non-blocking warning.
    let coordinates: PlaceCoordinates | null = null;
    const hasLat = raw.lat !== "";
    const hasLng = raw.lng !== "";
    if (!hasLat && !hasLng) {
      warnings.push("Thiếu tọa độ (cho phép nhập ở trạng thái Nháp)");
    } else if (hasLat !== hasLng) {
      errors.push("Cần nhập đủ cả vĩ độ (lat) và kinh độ (lng)");
    } else {
      const latNum = Number(raw.lat);
      const lngNum = Number(raw.lng);
      if (Number.isNaN(latNum) || !Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
        errors.push("Vĩ độ (lat) phải từ -90 đến 90");
      }
      if (Number.isNaN(lngNum) || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
        errors.push("Kinh độ (lng) phải từ -180 đến 180");
      }
      if (
        !Number.isNaN(latNum) &&
        !Number.isNaN(lngNum) &&
        latNum >= -90 &&
        latNum <= 90 &&
        lngNum >= -180 &&
        lngNum <= 180
      ) {
        coordinates = { lat: latNum, lng: lngNum };
      }
    }

    let ticketPriceVND: number | null = null;
    if (raw.ticketPrice !== "") {
      const parsedPrice = Number(raw.ticketPrice);
      if (Number.isNaN(parsedPrice) || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
        errors.push("Giá vé phải là số không âm");
      } else {
        ticketPriceVND = parsedPrice;
      }
    }

    if (errors.length > 0) {
      errorCount += 1;
      rows.push({
        rowNumber: rec.rowNumber,
        raw,
        status: "error",
        errors,
        warnings,
      });
      continue;
    }

    const dupKey = buildDuplicateKey(raw.name, raw.address);
    const existingMatch = existingByKey.get(dupKey);
    const inFileRow = seenRowByKey.get(dupKey);

    let duplicateKind: "existing" | "in_file" | undefined;
    let duplicateReason: string | undefined;

    if (existingMatch) {
      duplicateKind = "existing";
      duplicateReason = `Trùng địa điểm có sẵn: ${existingMatch.name} (${existingMatch.id})`;
    } else if (inFileRow !== undefined) {
      duplicateKind = "in_file";
      duplicateReason = `Trùng với dòng ${inFileRow} trong cùng tệp`;
    } else {
      seenRowByKey.set(dupKey, rec.rowNumber);
    }

    const normalized = {
      name: raw.name,
      category: raw.category as PlaceCategory,
      province: canonicalProvince,
      location: raw.location,
      address: raw.address,
      coordinates,
      openingHours: raw.openingHours || null,
      ticketPriceVND,
      description: raw.description,
    };

    if (duplicateKind && duplicateReason) {
      duplicateCount += 1;
      rows.push({
        rowNumber: rec.rowNumber,
        raw,
        normalized,
        status: "duplicate",
        errors: [],
        warnings,
        duplicateKind,
        duplicateReason,
      });
    } else {
      validCount += 1;
      rows.push({
        rowNumber: rec.rowNumber,
        raw,
        normalized,
        status: "valid",
        errors: [],
        warnings,
      });
    }
  }

  return {
    totalDataRows: records.length,
    rows,
    validCount,
    errorCount,
    duplicateCount,
  };
}

export function parseAndValidateCsv(
  csvText: string,
  existingPlaces: PlaceItem[]
): ParsedImportResult {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length === 0) {
    return {
      totalDataRows: 0,
      rows: [],
      validCount: 0,
      errorCount: 0,
      duplicateCount: 0,
      fatalError: "Tệp CSV rỗng.",
    };
  }

  const headers = matrix[0].map((h) => h.trim().toLowerCase());
  const missingHeaders = REQUIRED_CSV_HEADERS.filter((req) => !headers.includes(req));
  if (missingHeaders.length > 0) {
    return {
      totalDataRows: 0,
      rows: [],
      validCount: 0,
      errorCount: 0,
      duplicateCount: 0,
      fatalError: `Thiếu cột bắt buộc trong header CSV: ${missingHeaders.join(", ")}.`,
    };
  }

  const dataRows = matrix.slice(1);
  const records = dataRows.map((cells, idx) => {
    const data: Record<string, string> = {};
    headers.forEach((header, colIdx) => {
      data[header] = cells[colIdx] ?? "";
    });
    return {
      rowNumber: idx + 2,
      data,
    };
  });

  return validateRawImportRecords(records, existingPlaces);
}

function escapeCsvCell(value: string): string {
  const needsQuotes = /[",\r\n]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

/** Build UTF-8 BOM CSV error & duplicate report from parsed preview rows. */
export function buildErrorReportCsv(rows: ParsedImportRow[]): string {
  const problemRows = rows.filter((r) => r.status === "error" || r.status === "duplicate");
  const header = "Dòng gốc,Tên,Tỉnh/thành,Loại,Tọa độ,Kết quả,Lý do chi tiết";

  const lines = problemRows.map((row) => {
    const coords =
      row.raw.lat !== "" || row.raw.lng !== "" ? `${row.raw.lat}, ${row.raw.lng}` : "";
    const resultLabel =
      row.status === "error"
        ? "Lỗi"
        : row.duplicateKind === "in_file"
        ? "Trùng trong tệp"
        : "Trùng địa điểm có sẵn";
    const reason =
      row.status === "error" ? row.errors.join("; ") : row.duplicateReason ?? "";

    return [
      String(row.rowNumber),
      row.raw.name,
      row.raw.province,
      row.raw.category,
      coords,
      resultLabel,
      reason,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return `\uFEFF${[header, ...lines].join("\r\n")}`;
}
