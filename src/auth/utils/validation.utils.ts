import * as Yup from "yup";
import { VALIDATION_RULES, SECURITY } from "../constants/auth.constants";

const EMAIL_REGEX =
  /^(?=.{1,254}$)(?=.{1,64}@)[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

const createEmailSchema = (requiredMessage: string, invalidMessage: string) =>
  Yup.string()
    .required(requiredMessage)
    .trim()
    .matches(EMAIL_REGEX, invalidMessage);

// Email validation schema
export const emailSchema = createEmailSchema(
  VALIDATION_RULES.EMAIL.REQUIRED,
  VALIDATION_RULES.EMAIL.INVALID,
);

// Password validation schema
export const passwordSchema = Yup.string()
  .required(VALIDATION_RULES.PASSWORD.REQUIRED)
  .min(SECURITY.PASSWORD_MIN_LENGTH, VALIDATION_RULES.PASSWORD.MIN_LENGTH)
  .matches(SECURITY.PASSWORD_REGEX, VALIDATION_RULES.PASSWORD.PATTERN);

// Full name validation schema
export const fullNameSchema = Yup.string()
  .required(VALIDATION_RULES.FULL_NAME.REQUIRED)
  .min(2, VALIDATION_RULES.FULL_NAME.MIN_LENGTH)
  .trim()
  .matches(
    /^[a-zA-Z\s.'-]+$/,
    "Full name can only contain letters, spaces, and valid special characters"
  );
// Company name validation schema
export const companyNameSchema = Yup.string()
  .required(VALIDATION_RULES.COMPANY_NAME.REQUIRED)
  .min(2, VALIDATION_RULES.COMPANY_NAME.MIN_LENGTH)
  .trim();

export const phoneSchema = (requiredMessage: string, invalidMessage: string) =>
  Yup.string()
    .required(requiredMessage)
    .trim()
    .matches(/^[0-9]+$/, {
      message: "Only numbers allowed",
      excludeEmptyString: true,
    })
    .matches(/^\d{10}$/, invalidMessage);

export const addressSchema = Yup.string()
  .required(VALIDATION_RULES.COMPANY_ADDRESS.REQUIRED)
  .min(5, VALIDATION_RULES.COMPANY_ADDRESS.MIN_LENGTH)
  .trim();

// Login validation schema
export const loginValidationSchema = Yup.object().shape({
  email: emailSchema,
  password: Yup.string().required(VALIDATION_RULES.PASSWORD.REQUIRED),
  // rememberMe: Yup.boolean().default(false), // Commented out - not supported by third-party API
});

// Register validation schema
export const registerValidationSchema = Yup.object().shape({
  email: emailSchema,
  password: passwordSchema,
  confirm_password: Yup.string()
    .required(VALIDATION_RULES.CONFIRM_PASSWORD.REQUIRED)
    .oneOf([Yup.ref("password")], VALIDATION_RULES.CONFIRM_PASSWORD.MATCH),
  full_name: fullNameSchema,
  company_name: companyNameSchema,
  company_email: createEmailSchema(
    VALIDATION_RULES.COMPANY_EMAIL.REQUIRED,
    VALIDATION_RULES.COMPANY_EMAIL.INVALID,
  ),
  company_phone: phoneSchema(
    VALIDATION_RULES.COMPANY_PHONE.REQUIRED,
    VALIDATION_RULES.COMPANY_PHONE.INVALID,
  ),
  company_address: addressSchema,
  personal_phone: phoneSchema(
    VALIDATION_RULES.PERSONAL_PHONE.REQUIRED,
    VALIDATION_RULES.PERSONAL_PHONE.INVALID,
  ),
  terms_accepted: Yup.boolean()
    .required(VALIDATION_RULES.TERMS.REQUIRED)
    .oneOf([true], VALIDATION_RULES.TERMS.REQUIRED),
});

export const EditCustomerValidationSchema = Yup.object().shape({
  email: emailSchema,

  full_name: fullNameSchema,
  company_name: companyNameSchema,
  company_email: createEmailSchema(
    VALIDATION_RULES.COMPANY_EMAIL.REQUIRED,
    VALIDATION_RULES.COMPANY_EMAIL.INVALID,
  ),
  company_phone: phoneSchema(
    VALIDATION_RULES.COMPANY_PHONE.REQUIRED,
    VALIDATION_RULES.COMPANY_PHONE.INVALID,
  ),
  company_address: addressSchema,
  personal_phone: phoneSchema(
    VALIDATION_RULES.PERSONAL_PHONE.REQUIRED,
    VALIDATION_RULES.PERSONAL_PHONE.INVALID,
  ),
});
// Forgot password validation schema
export const forgotPasswordValidationSchema = Yup.object().shape({
  email: emailSchema,
});

// Reset password validation schema
export const resetPasswordValidationSchema = Yup.object().shape({
  password: passwordSchema,
  confirmPassword: Yup.string()
    .required(VALIDATION_RULES.CONFIRM_PASSWORD.REQUIRED)
    .oneOf([Yup.ref("password")], VALIDATION_RULES.CONFIRM_PASSWORD.MATCH),
});

// Utility functions for validation
export const validateEmail = (email: string): boolean => {
  return EMAIL_REGEX.test(email.trim());
};

export const validatePassword = (password: string): boolean => {
  return (
    password.length >= SECURITY.PASSWORD_MIN_LENGTH &&
    SECURITY.PASSWORD_REGEX.test(password)
  );
};

export const getPasswordStrength = (
  password: string,
): {
  score: number;
  feedback: string[];
} => {
  const feedback: string[] = [];
  let score = 0;

  if (password.length >= 8) score += 1;
  else feedback.push("Use at least 8 characters");

  if (/[a-z]/.test(password)) score += 1;
  else feedback.push("Include lowercase letters");

  if (/[A-Z]/.test(password)) score += 1;
  else feedback.push("Include uppercase letters");

  if (/\d/.test(password)) score += 1;
  else feedback.push("Include numbers");

  if (/[@$!%*?&]/.test(password)) score += 1;
  else feedback.push("Include special characters");

  return { score, feedback };
};
