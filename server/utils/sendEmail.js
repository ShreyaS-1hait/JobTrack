const RESEND_API_URL = 'https://api.resend.com/emails';

export async function sendEmail({ to, subject, text, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'JobTrack <onboarding@resend.dev>';

  if (!apiKey) {
    console.log('\n[JobTrack Email — Local Dev Fallback]');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`${text}\n`);
    return { mocked: true };
  }

  const response = await fetch(RESEND_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    throw new Error(
      `Resend API error (${response.status}): ${errorBody || 'Failed to send email'}`
    );
  }

  return response.json().catch(() => ({ sent: true }));
}
