"use client";

export class AdminApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function plainAdminError(error: unknown) {
  const message = error instanceof Error ? error.message : "Something went wrong.";
  if (/larger than 10\s*MB|over 10\s*MB|10MB/i.test(message)) {
    return "The image could not be uploaded because it is over 10MB. Please choose a smaller file.";
  }
  if (/50\s*MB/i.test(message)) {
    return "The video could not be uploaded because it is over 50MB. Please choose a smaller MP4 or WebM file.";
  }
  if (/Unsupported file type/i.test(message)) {
    return "That file type is not supported. Please use JPG, PNG or WebP (or MP4/WebM for videos).";
  }
  if (/Network error/i.test(message)) {
    return "The network dropped during the upload. Check your connection and try again.";
  }
  if (/Not signed in/i.test(message)) {
    return "Your session ended. Please sign in again, then retry.";
  }
  if (/Not authorised/i.test(message)) {
    return "This account cannot change the site. Sign in with an admin account.";
  }
  return message;
}

export async function adminJson<T>(
  url: string,
  init?: RequestInit & { json?: unknown },
): Promise<T> {
  const headers = new Headers(init?.headers);
  let body = init?.body;
  if (init?.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(init.json);
  }
  const res = await fetch(url, { ...init, headers, body });
  const payload = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new AdminApiError(payload.error ?? "Request failed.", res.status);
  }
  return payload as T;
}

export async function adminForm<T>(
  url: string,
  form: FormData,
  method = "POST",
  onProgress?: (percent: number) => void,
): Promise<T> {
  if (!onProgress) {
    const res = await fetch(url, { method, body: form });
    const payload = (await res.json().catch(() => ({}))) as { error?: string } & T;
    if (!res.ok) {
      throw new AdminApiError(payload.error ?? "Upload failed.", res.status);
    }
    return payload as T;
  }

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      let payload: { error?: string } & T;
      try {
        payload = JSON.parse(xhr.responseText) as { error?: string } & T;
      } catch {
        payload = { error: "Upload failed." } as { error?: string } & T;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(payload as T);
        return;
      }
      reject(new AdminApiError(payload.error ?? "Upload failed.", xhr.status));
    };
    xhr.onerror = () => reject(new AdminApiError("Network error during upload.", 0));
    xhr.send(form);
  });
}
