import type { CustomerDetails } from "../../types/booking";
import { required, validateDriverAge, validateEmail, validatePhone, type FormErrors } from "../../utils/validation";

export type CustomerFormErrors = FormErrors<CustomerDetails & { accepted_terms: boolean }>;

export function validateCustomer(form: CustomerDetails, acceptedTerms: boolean, minAge: number): CustomerFormErrors {
  return {
    first_name: required(form.first_name, "First name"),
    last_name: required(form.last_name, "Last name"),
    email: validateEmail(form.email),
    phone: validatePhone(form.phone),
    date_of_birth: validateDriverAge(form.date_of_birth, minAge),
    address: required(form.address, "Address"),
    country: required(form.country, "Country"),
    accepted_terms: acceptedTerms ? "" : "Please accept the terms and conditions",
  };
}

export const EMPTY_CUSTOMER: CustomerDetails = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  date_of_birth: "",
  address: "",
  city: "",
  zip_code: "",
  country: "",
  flight_number: "",
};
