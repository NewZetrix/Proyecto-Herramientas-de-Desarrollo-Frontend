import { createClient } from "@insforge/sdk";

// Nombres nuevos para no ser sobrescritos por las variables antiguas del hosting.
const baseUrl =
  import.meta.env.VITE_INSFORGE_API_URL ||
  import.meta.env.VITE_INSFORGE_URL;
const anonKey =
  import.meta.env.VITE_INSFORGE_API_ANON_KEY ||
  import.meta.env.VITE_INSFORGE_ANON_KEY;

const insforge = createClient({ baseUrl, anonKey });

export default insforge;
