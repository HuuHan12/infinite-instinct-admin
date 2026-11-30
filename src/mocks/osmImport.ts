export type OsmRegionKey = "hanoi" | "hcm" | "danang" | "quangnam";

export interface OsmMockFixture {
  regionKey: OsmRegionKey;
  regionLabel: string;
  fixtureName: string;
  records: Array<{ rowNumber: number; data: Record<string, string> }>;
}

export const OSM_MOCK_FIXTURES: Record<OsmRegionKey, OsmMockFixture> = {
  hanoi: {
    regionKey: "hanoi",
    regionLabel: "Hà Nội",
    fixtureName: "osm-hanoi-poi-sample.osm",
    records: [
      {
        rowNumber: 1,
        data: {
          name: "Văn Miếu - Quốc Tử Giám",
          category: "Di sản",
          province: "Hà Nội",
          location: "Đống Đa, Hà Nội",
          address: "58 Quốc Tử Giám, Văn Miếu, Đống Đa, Hà Nội",
          lat: "21.0285",
          lng: "105.8355",
          opening_hours: "08:00 – 17:00",
          ticket_price: "70000",
          description: "Quần thể di tích trường đại học đầu tiên của Việt Nam.",
        },
      },
      {
        rowNumber: 2,
        data: {
          name: "Hồ Hoàn Kiếm",
          category: "Danh lam",
          province: "Hà Nội",
          location: "Hoàn Kiếm, Hà Nội",
          address: "Phố Đinh Tiên Hoàng, Quận Hoàn Kiếm, Hà Nội",
          lat: "21.0288",
          lng: "105.8525",
          opening_hours: "Cả ngày (24/7)",
          ticket_price: "0",
          description: "Trùng với dữ liệu hiện có để kiểm tra phát hiện nghi trùng.",
        },
      },
      {
        rowNumber: 3,
        data: {
          name: "Hoàng thành Thăng Long",
          category: "Di sản",
          province: "Hà Nội",
          location: "Ba Đình, Hà Nội",
          address: "19C Hoàng Diệu, Điện Biên, Ba Đình, Hà Nội",
          lat: "21.0352",
          lng: "105.8403",
          opening_hours: "08:00 – 17:00",
          ticket_price: "70000",
          description: "Di sản văn hóa thế giới tại trung tâm Hà Nội.",
        },
      },
    ],
  },
  hcm: {
    regionKey: "hcm",
    regionLabel: "TP. Hồ Chí Minh",
    fixtureName: "osm-hcm-poi-sample.osm",
    records: [
      {
        rowNumber: 1,
        data: {
          name: "Bưu điện Trung tâm Sài Gòn",
          category: "Di sản",
          province: "TP. Hồ Chí Minh",
          location: "Quận 1, TP. Hồ Chí Minh",
          address: "02 Công xã Paris, Bến Nghé, Quận 1, TP. Hồ Chí Minh",
          lat: "10.7798",
          lng: "106.6999",
          opening_hours: "07:30 – 18:00",
          ticket_price: "0",
          description: "Công trình kiến trúc cổ điển nổi bật tại Quận 1.",
        },
      },
      {
        rowNumber: 2,
        data: {
          name: "Chợ Bến Thành",
          category: "Chợ & mua sắm",
          province: "TP. Hồ Chí Minh",
          location: "Quận 1, TP. Hồ Chí Minh",
          address: "Đường Lê Lợi, Phường Bến Thành, Quận 1, TP. Hồ Chí Minh",
          lat: "10.7725",
          lng: "106.6980",
          opening_hours: "06:00 – 22:00",
          ticket_price: "0",
          description: "Bản ghi nghi trùng tên + địa chỉ với kho mẫu.",
        },
      },
    ],
  },
  danang: {
    regionKey: "danang",
    regionLabel: "Đà Nẵng",
    fixtureName: "osm-danang-poi-sample.osm",
    records: [
      {
        rowNumber: 1,
        data: {
          name: "Ngũ Hành Sơn",
          category: "Danh lam",
          province: "Đà Nẵng",
          location: "Ngũ Hành Sơn, Đà Nẵng",
          address: "81 Huyền Trân Công Chúa, Hòa Hải, Ngũ Hành Sơn, Đà Nẵng",
          lat: "16.0034",
          lng: "108.2633",
          opening_hours: "07:00 – 17:30",
          ticket_price: "40000",
          description: "Quần thể 5 ngọn núi đá vôi nổi tiếng bên bờ biển Đà Nẵng.",
        },
      },
      {
        rowNumber: 2,
        data: {
          name: "Bãi biển Mỹ Khê",
          category: "Bãi biển",
          province: "Đà Nẵng",
          location: "Sơn Trà, Đà Nẵng",
          address: "Đường Võ Nguyên Giáp, Phước Mỹ, Sơn Trà, Đà Nẵng",
          lat: "16.0595",
          lng: "108.2473",
          opening_hours: "Cả ngày (24/7)",
          ticket_price: "0",
          description: "Bãi biển cát trắng rộng, thích hợp tắm biển và thể thao nước.",
        },
      },
    ],
  },
  quangnam: {
    regionKey: "quangnam",
    regionLabel: "Quảng Nam",
    fixtureName: "osm-quangnam-poi-sample.osm",
    records: [
      {
        rowNumber: 1,
        data: {
          name: "Thánh địa Mỹ Sơn",
          category: "Di sản",
          province: "Quảng Nam",
          location: "Duy Xuyên, Quảng Nam",
          address: "Xã Duy Phú, Huyện Duy Xuyên, Tỉnh Quảng Nam",
          lat: "15.7646",
          lng: "108.1235",
          opening_hours: "06:00 – 17:00",
          ticket_price: "150000",
          description: "Quần thể đền tháp Chăm Pa cổ kính.",
        },
      },
    ],
  },
};
