// Admin users proxy.
// Validates that the caller is an app admin, then talks to /api/auth/users
// with the server-side API key. The admin key never reaches the browser.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export default async function (req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const action = url.searchParams.get("action") || "list";

    const authHeader = req.headers.get("Authorization");
    const userToken = authHeader ? authHeader.replace("Bearer ", "") : null;
    if (!userToken) return json({ error: "Unauthorized" }, 401);

    const baseUrl = Deno.env.get("INSFORGE_BASE_URL");
    const client = createClient({ baseUrl, accessToken: userToken });

    const { data: userData } = await client.auth.getCurrentUser();
    const user = userData?.user || userData;
    if (!user) return json({ error: "Unauthorized" }, 401);

    const { data: profileData } = await client.auth.getProfile(user.id);
    const profile = profileData?.profile || profileData;
    if (profile?.rol !== "admin") {
      return json({ error: "Admin role required" }, 403);
    }

    const apiKey = Deno.env.get("API_KEY");
    if (!apiKey) return json({ error: "API_KEY not configured" }, 500);

    const headers = {
      Authorization: `Bearer ${apiKey}`,
      apikey: apiKey,
      "Content-Type": "application/json",
    };

    let target: string;
    let init: RequestInit = { method: "GET", headers };

    if (action === "list") {
      const params = new URLSearchParams();
      for (const key of ["offset", "limit", "search"]) {
        const value = url.searchParams.get(key);
        if (value !== null) params.set(key, value);
      }
      target = `${baseUrl}/api/auth/users${params.toString() ? `?${params}` : ""}`;
    } else if (action === "get") {
      const id = url.searchParams.get("id");
      if (!id) return json({ error: "id is required" }, 400);
      target = `${baseUrl}/api/auth/users/${encodeURIComponent(id)}`;
    } else if (action === "delete") {
      const body = await req.text();
      target = `${baseUrl}/api/auth/users`;
      init = { method: "DELETE", headers, body };
    } else {
      return json({ error: "Unknown action" }, 400);
    }

    const response = await fetch(target, init);
    const text = await response.text();
    return new Response(text, {
      status: response.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return json({ error: (err as Error).message }, 500);
  }
}
