export interface PortfolioItem {
  id: string;
  title: string;
  category: string; // matches one of the categories
  image: string;
  description: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  iconName: string; // name of Lucide icon to render
  features: string[];
  popular?: boolean;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  text: string;
  rating: number;
  avatar: string;
  date: string;
}

export interface OrderingStep {
  step: number;
  title: string;
  description: string;
  iconName: string;
}

export interface BenefitItem {
  title: string;
  description: string;
  iconName: string;
}

export type AppRoute =
  | "home"
  | "order"
  | "saas"
  | "track"
  | "articles"
  | "article-detail"
  | "dashboard"
  | "privacy"
  | "terms";

export interface DeveloperCmsAccess {
  allowed: boolean;
  full_name: string;
  email: string;
  role: string;
}

export type TrackingScopeMode = "tenant_only" | "all_tenants";

export interface LandingSiteSettings {
  id: string;
  hero_eyebrow: string;
  hero_title: string;
  hero_subtitle: string;
  hero_tagline: string;
  hero_image_url: string;
  hero_badge_title: string;
  hero_badge_subtitle: string;
  workshop_address: string;
  operating_hours: string;
  whatsapp_number: string;
  contact_email: string;
  maps_url: string;
  order_redirect_url: string;
  tracking_scope_mode: TrackingScopeMode;
  tracking_tenant_identifier: string;
}

export interface LandingProduct {
  id: string;
  title: string;
  category_badge: string;
  short_description: string;
  spec_price_text: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
}

export interface LandingTestimonial {
  id: string;
  customer_name: string;
  customer_role: string;
  quote_text: string;
  rating: number;
  time_label: string;
  avatar_url: string;
  sort_order: number;
  is_active: boolean;
}

export interface LandingArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image_url: string;
  is_published: boolean;
  published_at: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export type TrackOrderStatus =
  | "unprocessed"
  | "queue"
  | "printing"
  | "ready_for_pickup"
  | "delivered"
  | "legacy";

export interface TrackOrderItem {
  product_name: string;
  category: string | null;
  unit_type: string | null;
  description: string | null;
  finishing: string | null;
  length: number | null;
  width: number | null;
  qty: number;
}

export interface TrackOrderData {
  invoice_number: string;
  customer_name_masked: string;
  order_date: string;
  delivery_date: string | null;
  status: TrackOrderStatus;
  status_label: string;
  status_description: string;
  status_step: number;
  total_steps: number;
  is_completed: boolean;
  payment_status: "paid" | "unpaid" | string;
  payment_status_label: string;
  summary: string | null;
  item_count: number;
  items: TrackOrderItem[];
}

export interface TrackStoreData {
  slug: string;
  name: string;
  short_title: string | null;
  slogan: string | null;
  logo_url: string | null;
  phone: string | null;
  whatsapp: string | null;
  whatsapp_url: string | null;
  address: string | null;
  open_hours: string | null;
}

export interface TrackOrderSuccessResponse {
  found: true;
  code: "OK";
  order: TrackOrderData;
  store: TrackStoreData;
}

export interface TrackOrderNotFoundResponse {
  found: false;
  code: "ORDER_NOT_FOUND" | "INVALID_INPUT" | string;
  message?: string;
}

export type TrackOrderResponse =
  | TrackOrderSuccessResponse
  | TrackOrderNotFoundResponse;

export interface LiveOrderTickerItem {
  invoice_number: string;
  item_summary: string;
  status: string;
}

export type OnlineOrderPickupMethod = "ambil_workshop" | "kirim_kurir";

export type OnlineOrderPricingCategory = "per_luas" | "per_pcs";

export interface ProductOrderConfig {
  pricingCategory: OnlineOrderPricingCategory;
  materials: string[];
  finishings: string[];
}

export interface OnlineOrderProduct {
  id: string;
  title: string;
  categoryBadge: string;
  primaryCategory: string;
  shortDescription: string;
  specPriceText: string;
  imageUrl: string;
  sortOrder: number;
  fromCms: boolean;
  orderConfig: ProductOrderConfig;
  hasExplicitOrderConfig: boolean;
}

export interface OnlineOrderProfile {
  customerName: string;
  whatsappNumber: string;
  defaultDesignLink: string;
  updatedAt: string;
  email?: string;
  avatarUrl?: string;
  googleSub?: string;
  savedAddress?: string;
  defaultUnit?: "cm" | "m";
}

export type OrderAuthMode = "google" | "guest";

export interface OrderAuthSession {
  mode: OrderAuthMode;
  accountId: string; // "guest" or hashed/sanitized google sub
  googleSub?: string;
  email?: string;
  name?: string;
  avatarUrl?: string;
  loggedInAt: string;
}

export interface OnlineOrderDraftItem {
  draftItemId: string;
  productId: string;
  productTitle: string;
  categoryBadge: string;
  specPriceText: string;
  imageUrl: string;
  pricingCategory: OnlineOrderPricingCategory;
  material: string;
  finishing: string;
  itemName: string;
  widthCm: string;
  heightCm: string;
  qty: number;
}

export interface OnlineOrderDraft {
  items: OnlineOrderDraftItem[];
  designLink: string;
  pickupMethod: OnlineOrderPickupMethod;
  generalNote: string;
  updatedAt: string;
}

export interface OnlineOrderHistoryEntry {
  localOrderRef: string;
  createdAt: string;
  customerName: string;
  whatsappNumber: string;
  pickupMethod: OnlineOrderPickupMethod;
  designLink: string;
  generalNote: string;
  items: OnlineOrderDraftItem[];
  itemCount: number;
  itemsSummary: string;
  formattedText: string;
  channel: "whatsapp" | "copy";
}
