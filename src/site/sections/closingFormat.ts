// How the closing band and the footer write a phone number: +91XXXXXXXXXX -> "+91 XXXXX XXXXX" (the number as people write it). Anything else is shown as it is, so a value
// the build did not validate is never reshaped into something it is not. No directive: both the server footer and the client ContactFacts import this.

export function showPhone(phone: string): string {
  const match = /^\+91(\d{5})(\d{5})$/.exec(phone);
  return match ? `+91 ${match[1]} ${match[2]}` : phone;
}
