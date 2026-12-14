// English strings of "signIn". English is the source of truth: hi.ts and gu.ts in this folder must give every key (their type comes from this file).

const en = {
  title: 'Staff sign in',
  lead: 'Use the email or mobile number and password your manager gave you.',
  email: 'Email',
  identifier: 'Email or mobile number',
  password: 'Password',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  submit: 'Sign in',
  submitting: 'Signing in…',
  emailRequired: 'Enter your email',
  emailInvalid: 'Enter a valid email, like name@restaurant.com',
  identifierRequired: 'Enter your email or 10-digit mobile number',
  identifierInvalid: 'Enter a valid email or 10-digit mobile number',
  passwordRequired: 'Enter your password',
  errorInvalid: 'Email, mobile number, or password is incorrect. Check both and try again.',
  errorNotStaff: 'This account has no staff access. Ask your manager to add you.',
  errorRateLimited: 'Too many attempts. Wait a minute, then try again.',
  errorNetwork: "Can't reach the server. Check your connection and try again.",
  errorUnknown: 'Something went wrong. Try again.',
  forgot: 'Forgot your password? Ask your manager to reset it.',
  fillDemo: 'Fill in the demo account',
  panelTitle: 'New orders arrive as tickets on the kitchen screen',
};

export default en;
