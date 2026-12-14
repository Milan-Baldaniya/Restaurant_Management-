// The error every service call throws (kept in its own file so the guest bundle can use it without pulling in the browser Supabase client).
export class ServiceError extends Error {
  readonly code: string | null;
  constructor(message: string, code: string | null = null) {
    super(message);
    this.name = 'ServiceError';
    this.code = code;
  }
}
