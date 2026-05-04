export enum UserRole {
  owner = 'owner',
  manager = 'manager',
  staff = 'staff',
  accountant = 'accountant'
}

export enum PaymentMethod {
  cash = 'cash',
  momo_mtn = 'momo_mtn',
  momo_orange = 'momo_orange',
  bank_transfer = 'bank_transfer'
}

export enum StockMovementType {
  in = 'in',
  out = 'out',
  adjust = 'adjust',
  return = 'return'
}

export enum Language {
  en = 'en',
  fr = 'fr'
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
