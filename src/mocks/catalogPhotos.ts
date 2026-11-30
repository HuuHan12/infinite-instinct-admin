import type { CatalogPhoto } from "@/types/media";
// External photo URLs reviewed from source pages. Historical reference photos,
// not evidence of current opening hours, prices or operating status.
function photo(url: string, caption: string, source: string, sourceUrl: string, author?: string, license?: string, licenseUrl?: string): CatalogPhoto {
  return { url, caption, credit: { source, sourceUrl, author, license, licenseUrl } };
}
export const PLACE_PHOTOS: Record<string, CatalogPhoto[]> = {
 "plc-01": [
  photo("https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Ben_Thanh_Market.jpg/960px-Ben_Thanh_Market.jpg", "Chợ Bến Thành", "Wikimedia Commons", "https://commons.wikimedia.org/wiki/File:Ben_Thanh_Market.jpg", "Jean-Marie Hullot", "CC BY 3.0", "https://creativecommons.org/licenses/by/3.0/"),
  photo("https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f5/Inside_Ben_Thanh_market.jpg/960px-Inside_Ben_Thanh_market.jpg", "Bên trong Chợ Bến Thành", "Wikimedia Commons", "https://commons.wikimedia.org/wiki/File:Inside_Ben_Thanh_market.jpg", "Stephan Ridgway", "CC BY 2.0", "https://creativecommons.org/licenses/by/2.0/"),
 ],
 "plc-02": [photo("https://statics.vinpearl.com/hoan-kiem-district-01_1690180638.jpg", "Hồ Hoàn Kiếm nhìn từ trên cao", "Vinpearl", "https://vinpearl.com/en/hoan-kiem-district-hanoi-vietnam")],
 "plc-03": [photo("https://image.vietnamnews.vn/uploadvnnews/Article/2024/2/11/331100_hoian.jpg", "Phố cổ Hội An", "Việt Nam News", "https://vietnamnews.vn/opinion/1650435/viet-nam-active-unesco-member-of-enormous-potentials-valuable-experiences.html")],
 "plc-04": [photo("https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/Golden_Bridge_Da-Nang.jpg/1200px-Golden_Bridge_Da-Nang.jpg", "Cầu Vàng tại Bà Nà Hills", "Wikimedia Commons", "https://commons.wikimedia.org/wiki/File:Golden_Bridge_Da-Nang.jpg", "xiquinhosilva", "CC BY 2.0", "https://creativecommons.org/licenses/by/2.0/")],
 "plc-05": [photo("https://contents-cdn.viewus.co.kr/image/2025/08/CP-2023-0038/image-267cdff7-c780-46d9-8316-027e34028efa.jpeg", "Chợ đêm Đà Lạt", "Nate / Viewus", "https://view.nate.com/travel/view/322069/")],
 "plc-06": [photo("https://www.asiaodysseytravel.com/images/asia-tours/vietnam-tours/halong-bay-700-25.jpg", "Vịnh Hạ Long", "Asia Odyssey Travel", "https://www.asiaodysseytravel.com/southeast-asia-tours/10-days-classic-cambodia-vietnam-tour.html")],
 "plc-07": [photo("https://images.squarespace-cdn.com/content/v1/6321be983796bc30b4aff55b/4cf6bbd3-47ed-4956-9450-7e83a2489d00/Entrance-to-Cafe-Giang-Hanoi-Vietnam.jpg?format=1000w", "Lối vào Cà phê Giảng", "Tom Henty's Travel", "https://www.tomhentystravel.co.uk/asia-1/cafe-giang-hanoi")],
 "plc-08": [photo("https://upload.wikimedia.org/wikipedia/commons/e/ec/Vietnam%2C_Mui_Ne_sand_dunes.jpg", "Đồi cát Mũi Né", "Wikimedia Commons", "https://commons.wikimedia.org/wiki/File:Vietnam,_Mui_Ne_sand_dunes.jpg", "Vyacheslav Argenberg", "CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/")],
 "plc-09": [photo("https://api.sovaba.travel/uploads/tour_dai_noi_lang_tam_hue_03a2891392.jpg", "Đại Nội Huế", "Sovaba Travel", "https://sovaba.travel/blog/bai-viet-tour-dai-noi-lang-tam-hue-hanh-trinh-1-ngay-kham-pha-di-san-co-do")],
 "plc-10": [photo("https://vietnamtrips.com/files/photos/article1181/tan-lap-floating-village-travel.jpg", "Làng nổi Tân Lập", "VietnamTrips", "https://vietnamtrips.com/long-an-province/tan-lap-floating-village")],
 "plc-11": [photo("https://image.geo.de/30141198/t/pR/v3/w1440/r0/-/bai-sao-f-187206784-jpg--80355-.jpg", "Bãi Sao, Phú Quốc", "GEO", "https://www.geo.de/reisen/reiseziele/suedostasien-die-schoensten-straende-vietnam-30177018.html")],
 "plc-12": [photo("https://danielfooddiary.com/wp-content/uploads/2025/12/bunchahuonglien8.jpg", "Không gian Bún chả Hương Liên", "DanielFoodDiary", "https://danielfooddiary.com/2025/12/11/bunchahuonglien/")],
 "plc-13": [photo("https://efjoyycemmanuuim.public.blob.vercel-storage.com/phongnha-boat.jpg", "Thuyền tham quan động Phong Nha", "Chày Lập Farmstay", "https://www.chaylapfarmstay.com/news/phong-nha-cave/")],
 "plc-14": [photo("https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/04052023_Ponagar_Hindu_temples_complex%2C_Nha_Trang_Vietnam_-_27.jpg/960px-04052023_Ponagar_Hindu_temples_complex%2C_Nha_Trang_Vietnam_-_27.jpg", "Tháp Bà Ponagar", "Wikimedia Commons", "https://commons.wikimedia.org/wiki/File:04052023_Ponagar_Hindu_temples_complex,_Nha_Trang_Vietnam_-_27.jpg", "Ms Sarah Welch", "CC0 1.0", "https://creativecommons.org/publicdomain/zero/1.0/")],
 "plc-15": [photo("https://lp-cms-production.imgix.net/2024-03/shutterstockRF300914393.jpg?auto=format%2Ccompress&fit=crop&w=1095&q=72", "Nhà thờ Đức Bà Sài Gòn", "Lonely Planet", "https://www.lonelyplanet.com/points-of-interest/notre-dame-cathedral/403218")],
 "plc-16": [photo("https://suoitien.vn/halink-content/uploads/ZqPoL1721372111.png", "Công viên văn hóa Suối Tiên", "Suối Tiên", "https://suoitien.vn/cong-trinh-van-hoa-lich-su")],
 "plc-17": [photo("https://asianovotours.com/frontend/media/2025/05/Cai-Rang-800x533.jpg", "Chợ nổi Cái Răng", "Asia Novo Tours", "https://asianovotours.com/voyage-au-vietnam-guide-complet-et-parfait/")],
 "plc-18": [photo("https://ak-d.tripcdn.com/images/1mi2a224x8z5ry54pF287_R_600_400_R5_Q90.jpg?proc=source%2Ftrip", "Bánh mì Phượng Hội An", "Trip.com", "https://th.trip.com/moments/detail/hoi-an-668-128961128/")],
 "plc-19": [photo("https://cdn-i.vtcnews.vn/files/quynh.chi/2019/12/09/anh-1-1554463.jpeg", "Bãi Dài Cam Ranh", "VTC News", "https://vtcnews.vn/vi-sao-bai-dai-lai-thuoc-top-10-bai-bien-dep-nhat-the-gioi-ar515110.html")],
 "plc-20": [photo("https://media.loveitopcdn.com/39870/shutterstock-2221853937-1024x683.jpg", "Đỉnh Fansipan", "VietnamBooker", "https://vietnambooker.com/review/sapa.html")],
};
export const HOTEL_PHOTOS: Record<string, CatalogPhoto> = {
 "htl-01": photo("https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Rex_Hotel.jpg/960px-Rex_Hotel.jpg", "Khách sạn Rex Sài Gòn", "Wikimedia Commons", "https://commons.wikimedia.org/wiki/File:Rex_Hotel.jpg", "Ngô Trung", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0/"),
 "htl-02": photo("https://images.trvl-media.com/lodging/67000000/66090000/66081000/66080977/fb2c1933.jpg?impolicy=resizecrop&ra=fill&rh=575&rw=575", "Phòng tại Hanoi La Siesta Central", "Hotels.com", "https://www.hotels.com/ho2115591264/hanoi-la-siesta-central-hotel-spa-hanoi-vietnam/"),
 "htl-03": photo("https://photo.golfasian.com/userpics/10001/Little-Riverside-Overview.jpg", "Little Riverside Hội An bên sông", "Golfasian", "https://www.golfasian.com/hotels-resorts/vietnam/little-riverside-hoi-an-a-luxury-hotel-spa/"),
 "htl-04": photo("https://du-lich.chudu24.com/f/m/2105/19/dalat-wonder-resort-7.jpg?h=500&w=800", "Biệt thự tại Dalat Wonder Resort", "Chudu24", "https://khachsan.chudu24.com/ks.5639.dalat-wonder-resort.html"),
 "htl-05": photo("https://du-lich.chudu24.com/f/m/2105/19/khach-san-muong-thanh-luxury-da-nang-2.jpg?h=800&w=1200", "Mường Thanh Luxury Đà Nẵng", "Chudu24", "https://khachsan.chudu24.com/ks.5074.khach-san-muong-thanh-luxury-da-nang.html"),
 "htl-06": photo("https://www.sapahorizonhotel.com/files/thumb/1600/700/images/homeslide/Sapa-Horizon-hotelhome.jpg", "Phòng nhìn ra núi tại Sapa Horizon", "Sapa Horizon Hotel", "https://sapahorizonhotel.com/"),
 "htl-07": photo("https://www.luxurytraveldiary.com/wp-content/uploads/2024/03/Auction-JW-Marriott-Phu-Quoc-Emerald-Bay.jpg", "JW Marriott Phu Quoc Emerald Bay", "Luxury Travel Diary", "https://www.luxurytraveldiary.com/auction/lot/3-nights-at-jw-marriott-phu-quoc-emerald-bay-resort-spa-vietnam/"),
 "htl-08": photo("https://cdn.audleytravel.com/1050/750/79/221083-twilight-at-the-ana-mandara-villas-dalat.jpg", "Ana Mandara Villas Dalat lúc chiều tối", "Audley Travel", "https://www.audleytravel.com/vietnam/accommodation/ana-mandara-villas"),
};
