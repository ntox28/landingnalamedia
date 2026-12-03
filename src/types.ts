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

export type AppRoute = "home" | "saas" | "track" | "privacy" | "terms";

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



