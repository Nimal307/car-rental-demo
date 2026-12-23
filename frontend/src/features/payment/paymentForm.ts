import {
  detectCardBrand,
  digitsOnly,
  required,
  validateCardNumber,
  validateCvv,
  validateExpiry,
  type FormErrors,
} from "../../utils/validation";

export interface CardForm {
  cardholder_name: string;
  card_number: string; // formatted "4242 4242 ..."; never sent to the server
  expiry: string; // MM/YY
  cvv: string;
}

export const EMPTY_CARD: CardForm = { cardholder_name: "", card_number: "", expiry: "", cvv: "" };

export function validateCard(form: CardForm): FormErrors<CardForm> {
  const brand = detectCardBrand(form.card_number);
  return {
    cardholder_name: required(form.cardholder_name, "Name on card"),
    card_number: validateCardNumber(form.card_number),
    expiry: validateExpiry(form.expiry),
    cvv: validateCvv(form.cvv, brand),
  };
}

/** The only card data that leaves the browser. */
export function toPaymentDetails(form: CardForm) {
  const digits = digitsOnly(form.card_number);
  return {
    cardholder_name: form.cardholder_name.trim(),
    card_brand: detectCardBrand(digits),
    card_last4: digits.slice(-4),
  };
}
