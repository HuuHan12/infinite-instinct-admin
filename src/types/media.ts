export interface ImageCredit {
  source: string;
  sourceUrl: string;
  author?: string;
  license?: string;
  licenseUrl?: string;
}
export interface CatalogPhoto {
  url: string;
  caption: string;
  credit: ImageCredit;
}
