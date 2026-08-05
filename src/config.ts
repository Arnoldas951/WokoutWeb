// Plain HTTP by default: the API no longer redirects to HTTPS in Development,
// so the http profile on 5048 is the one both the browser and the phone use.
// Override with VITE_API_BASE_URL - see .env.example.
export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5048';
