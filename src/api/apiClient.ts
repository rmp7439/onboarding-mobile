import { Session } from "../utils/Session";
import { File } from "expo-file-system";

import { resolveApiUrl } from "./apiEnvironment";
import { abortable } from "./abortable";

export class ApiRequestError extends Error {
  constructor(message: string, public status: number) { super(message); }
  get retryable() { return this.status === 0 || this.status === 429 || this.status >= 500; }
}
export type SubmissionStatus = { id: string; state: "ACTIVE" | "COMPLETED" | "DISCARDING" | "DISCARDED"; slots: string[]; received: string[]; correctionEmployeeId?: string };
export type CorrectionInfo = {revision: string; employeeUpdatedAt: string; existingSlots: string[]; blockedSlots: string[]; uncertainTypes: string[]; legacyAadhaarComplete: boolean; current: SubmissionStatus | null};
async function safeRequest(endpoint: string, options: RequestInit = {}, owner?: string) {
  const controller = owner ? new AbortController() : undefined;
  const timeout = controller ? setTimeout(() => controller.abort(), endpoint.includes("/files/") ? 90000 : endpoint.endsWith("/current") ? 5000 : 15000) : undefined;
  try {
    let apiUrl: string;
    try { apiUrl = resolveApiUrl(__DEV__, process.env.EXPO_PUBLIC_APP_MODE, process.env.EXPO_PUBLIC_API_URL); }
    catch (error) { throw new ApiRequestError(error instanceof Error ? error.message : "API configuration invalid.", 400); }
    const session = await Session.getEmployeeSession();
    if (controller?.signal.aborted) throw new ApiRequestError("Request timed out. Please retry.", 0);
    if (owner && session?.employeeId !== owner) throw new ApiRequestError("Session changed. Sign in again.", 401);
    const headers = new Headers(options.headers || {});

    if (session?.token) {
      headers.set("Authorization", `Bearer ${session.token}`);
    }

    const isFormData = options.body && typeof (options.body as any).append === 'function';

    if (!headers.has("Content-Type") && !isFormData) {
      headers.set("Content-Type", "application/json");
    }

    let response: Response;
    try {
      response = await abortable(fetch(`${apiUrl}${endpoint}`, {
        ...options,
        ...(controller ? {signal: controller.signal} : {}),
        headers,
      }), controller?.signal);
    } catch {
      // React Native can reject with non-Error values or platform-specific messages.
      // Only failures from fetch itself are classified as transport failures.
      throw new ApiRequestError(controller?.signal.aborted ? "Request timed out. Please retry." : "Network unavailable. Please check your connection.", 0);
    }

    let result;
    const contentType = response.headers.get("content-type");

    if (contentType && contentType.includes("application/json")) {
      try {
        result = await abortable(response.json(), controller?.signal);
      } catch {
        throw new ApiRequestError("Invalid response from server. Please try again.", 503);
      }
    } else {
      if (response.status === 401) throw new ApiRequestError("401_UNAUTHORIZED", 401);
      if (response.status === 404) throw new ApiRequestError("404_NOT_FOUND", 404);
      if (!response.ok) throw new ApiRequestError(`Server error: ${response.status}`, response.status);

      throw new ApiRequestError("Invalid response format from server.", 503);
    }

    if (!response.ok) {
      if (response.status === 401) throw new ApiRequestError("401_UNAUTHORIZED", 401);
      if (response.status === 404) throw new ApiRequestError("404_NOT_FOUND", 404);

      throw new ApiRequestError(result.error || "An unexpected error occurred.", response.status);
    }

    return result.data;
  } catch (error: unknown) {
    if (controller?.signal.aborted) throw new ApiRequestError("Request timed out. Please retry.", 0);
    throw error;
  } finally { if (timeout) clearTimeout(timeout); }
}

export const api = {
  correctionInfo: (owner: string, employeeId: string): Promise<CorrectionInfo> =>
    safeRequest(`/employee/${encodeURIComponent(employeeId)}/correction-submission`, {}, owner),
  startCorrection: (owner: string, employeeId: string, id: string, revision: string, form: unknown, slots: string[]): Promise<SubmissionStatus> =>
    safeRequest(`/employee/${encodeURIComponent(employeeId)}/correction-submission`, {method: "POST", body: JSON.stringify({id, revision, form, slots})}, owner),

  currentSubmission: (owner: string): Promise<SubmissionStatus | null> => safeRequest("/registration-submissions/current", {}, owner),
  getSubmission: (owner: string, id: string): Promise<SubmissionStatus> => safeRequest(`/registration-submissions/${id}`, {}, owner),
  startSubmission: (owner: string, id: string, form: unknown, slots: string[]): Promise<SubmissionStatus> =>
    safeRequest("/registration-submissions", {method: "POST", body: JSON.stringify({id, form, slots})}, owner),
  uploadSubmissionFile: async (owner: string, id: string, slot: string, uri: string): Promise<SubmissionStatus> => {
    const file = new File(uri);
    if (!file.exists) throw new ApiRequestError("File is no longer available. Select it again.", 400);
    const body = new FormData();
    body.append("file", file, file.name || "image.jpg");
    return safeRequest(`/registration-submissions/${id}/files/${slot}`, {method: "POST", body}, owner);
  },
  completeSubmission: (owner: string, id: string): Promise<SubmissionStatus> =>
    safeRequest(`/registration-submissions/${id}/complete`, {method: "POST"}, owner),
  discardSubmission: (owner: string, id: string): Promise<SubmissionStatus> =>
    safeRequest(`/registration-submissions/${id}`, {method: "DELETE"}, owner),

  userLogin: (userId: string, password: string) => {
    return safeRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ userId, password }),
    });
  },

  registerEmployee: (employeeData: any) => {
    return safeRequest("/employee/register", {
      method: "POST",
      body: JSON.stringify(employeeData),
    });
  },

  updateEmployee: (id: string, employeeData: any) => {
    return safeRequest(`/employee/${id}`, {
      method: "PUT",
      body: JSON.stringify(employeeData),
    });
  },

  uploadSelfie: async (employeeId: string, photoUri: string) => {
    const filename = String(photoUri.split("/").pop() || "selfie.jpg");

    const file = new File(photoUri);

    if (!file) {
      throw new Error("Unable to read selfie file.");
    }

    const formData = new FormData();
    formData.append("selfie", file, filename);

    return safeRequest(`/employee/${employeeId}/selfie`, {
      method: "POST",
      body: formData,
    });
  },

  employeeLogin: (mobile: string, otp: string) => {
    return safeRequest("/employee/auth/login", {
      method: "POST",
      body: JSON.stringify({ mobile, otp }),
    });
  },

  uploadDocument: async (
    employeeId: string,
    type: string,
    fileUri: string,
    slotId?: string,
  ) => {
    const filename = String(fileUri.split("/").pop() || "document.jpg");

    const file = new File(fileUri);

    if (!file) {
      throw new Error("Unable to read document file.");
    }

    const formData = new FormData();
    formData.append("document", file, filename);
    formData.append("type", String(type));

    if (slotId) {
      formData.append("slotId", String(slotId));
    }

    return safeRequest(`/employee/${employeeId}/document`, {
      method: "POST",
      body: formData,
    });
  },

  searchEmployees: (query: string) => {
    return safeRequest(`/employees/search?q=${encodeURIComponent(query)}`, {
      method: "GET",
    });
  },

  getEmployeeProfile: (employeeId: string) => {
    return safeRequest(`/employee/profile/${employeeId}`, { method: "GET" });
  },

  getMyUnits: () => {
    return safeRequest("/user/my-units", { method: "GET" });
  },

  getMyProfile: () => {
    return safeRequest("/user/me", { method: "GET" });
  },

  getMyApplications: () => {
    return safeRequest("/employee/my-applications", { method: "GET" });
  },

  getUnits: () => {
    return safeRequest("/units", { method: "GET" });
  },

  getBanks: () => {
    return safeRequest("/banks?active=true", { method: "GET" });
  },

  getMyUpdateRequests: () => {
    return safeRequest("/employee/my-update-requests", { method: "GET" });
  },

  registerPushToken: (token: string, platform: string) => {
    return safeRequest("/notifications/token", {
      method: "POST",
      body: JSON.stringify({ token, platform }),
    });
  },

  getUnreadNotificationCount: () => {
    return safeRequest("/notifications/unread", { method: "GET" });
  },

  markNotificationsRead: (employeeId: string) => {
    return safeRequest(`/notifications/read/${employeeId}`, {
      method: "PATCH",
    });
  },

  submitEmployeeUpdate: (updateData: any) => {
    return safeRequest("/employee/update-request", {
      method: "POST",
      body: JSON.stringify(updateData),
    });
  },
};