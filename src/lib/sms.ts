/**
 * Phone verification seam.
 *
 * The MVP ships without an SMS provider: no Egyptian SMS gateway is connected to
 * this deployment, so sign-up uses phone + password and `users.phone_verified`
 * stays false until a code is confirmed. When an SMS gateway is configured
 * (SMS_API_URL + SMS_API_KEY + SMS_ENABLED=1) the same functions below send a
 * 6-digit code and the sign-up form asks for it. Nothing else in the app changes.
 */
export type SmsResult = { ok: boolean; reason?: string };

export function smsEnabled(): boolean {
  return process.env.SMS_ENABLED === '1' && Boolean(process.env.SMS_API_URL) && Boolean(process.env.SMS_API_KEY);
}

export async function sendCode(phone: string, code: string): Promise<SmsResult> {
  if (!smsEnabled()) return { ok: false, reason: 'sms_not_configured' };
  try {
    const res = await fetch(process.env.SMS_API_URL as string, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.SMS_API_KEY}`,
      },
      body: JSON.stringify({ to: phone, message: `كود التحقق: ${code}` }),
    });
    return { ok: res.ok, reason: res.ok ? undefined : `http_${res.status}` };
  } catch (err) {
    return { ok: false, reason: (err as Error).message };
  }
}

export function sixDigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}
