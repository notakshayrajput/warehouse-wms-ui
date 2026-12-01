// Client-side validation mirroring the API rules in SPEC.md. The API stays the source of truth;
// this only gives faster, field-level feedback.
import type { LoadRequest } from './types';

export interface LoadForm {
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: string;
  location: string;
}

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

const PALLET_NUMBER_RE = /^[A-Za-z0-9_-]+$/;
const BARCODE_RE = /^[A-Za-z0-9-]+$/;
const MAX_QUANTITY = 100000;

export function validateLoadForm(form: LoadForm): FieldErrors<LoadForm> {
  const errors: FieldErrors<LoadForm> = {};

  const palletNumber = form.pallet_number.trim();
  if (!palletNumber) errors.pallet_number = 'Pallet number is required.';
  else if (palletNumber.length > 32) errors.pallet_number = 'At most 32 characters.';
  else if (!PALLET_NUMBER_RE.test(palletNumber)) errors.pallet_number = 'Use letters, digits, "-" or "_" only.';

  const barcode = form.barcode.trim();
  if (!barcode) errors.barcode = 'Barcode is required.';
  else if (barcode.length < 4 || barcode.length > 64) errors.barcode = 'Barcode must be 4-64 characters.';
  else if (!BARCODE_RE.test(barcode)) errors.barcode = 'Use letters, digits or "-" only.';

  const product = form.product_name.trim();
  if (!product) errors.product_name = 'Product name is required.';
  else if (product.length > 100) errors.product_name = 'At most 100 characters.';

  const quantity = form.quantity.trim();
  const quantityValue = Number(quantity);
  if (!quantity) errors.quantity = 'Quantity is required.';
  else if (!/^\d+$/.test(quantity) || quantityValue < 1 || quantityValue > MAX_QUANTITY)
    errors.quantity = `Quantity must be a whole number between 1 and ${MAX_QUANTITY}.`;

  if (!form.location) errors.location = 'Choose a destination location.';
  else if (form.location.toUpperCase() === 'A1') errors.location = 'A1 is the transfer point and cannot store pallets.';

  return errors;
}

export function toLoadRequest(form: LoadForm): LoadRequest {
  return {
    pallet_number: form.pallet_number.trim().toUpperCase(),
    barcode: form.barcode.trim(),
    product_name: form.product_name.trim(),
    quantity: Number(form.quantity.trim()),
    location: form.location.toUpperCase(),
  };
}

export function validateUsername(username: string): string | undefined {
  const value = username.trim();
  if (!value) return 'Username is required.';
  if (value.length > 150) return 'At most 150 characters.';
  if (!/^[\w.@+-]+$/.test(value)) return 'Use letters, digits and @ . + - _ only.';
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (password.length < 12) return 'Password must be at least 12 characters.';
  if (password.length > 128) return 'Password must be at most 128 characters.';
  if (/\s/.test(password)) return 'Password must not contain whitespace.';
  return undefined;
}
