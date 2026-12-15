/**
 * Real support contacts. Leave a value null until it exists: the Contact
 * Support screen hides any contact that is null instead of showing a fake one.
 */
export const SUPPORT: { readonly phone: string | null; readonly email: string | null } = {
  phone: null, // e.g. '+97798XXXXXXXX'
  email: null, // e.g. 'support@example.com.np'
};
