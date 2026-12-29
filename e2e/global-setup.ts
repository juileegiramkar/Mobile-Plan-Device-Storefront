/**
 * Against a protected Vercel preview, a wrong or missing bypass secret sends
 * every test to Vercel's login page. Stop at once and say so, instead of
 * letting each test time out.
 */
export default async function globalSetup() {
  const url = process.env.E2E_BASE_URL;
  if (!url) return;

  const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  const response = await fetch(url, {
    redirect: "manual",
    headers: secret ? { "x-vercel-protection-bypass": secret } : {},
  });
  const askedToLogIn =
    response.status === 401 || response.headers.get("location")?.startsWith("https://vercel.com/");
  if (askedToLogIn) {
    throw new Error(
      `${url} asks to log in to Vercel. Copy the secret from Vercel > Settings > Deployment Protection > ` +
        "Protection Bypass for Automation into the VERCEL_AUTOMATION_BYPASS_SECRET repository secret on GitHub.",
    );
  }
}
