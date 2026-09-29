import { Session } from "../utils/Session";
import { File } from "expo-file-system";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  "https://onboarding-backend-9uf0.onrender.com/api";

async function safeRequest(endpoint: string, options: RequestInit = {}) {
  try {
    const session = await Session.getEmployeeSession();
    const headers = new Headers(options.headers || {});

    if (session?.token) {
      headers.set("Authorization", `Bearer ${session.token}`);
    }

    const isFormData = options.body && typeof (options.body as any).append === 'function';

    if (!headers.has("Content-Type") && !isFormData) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    let result;
    const contentType = response.headers.get("content-type");

    if (contentType && contentType.includes("application/json")) {
      try {
        result = await response.json();
      } catch {
        throw new Error("Invalid response from server. Please try again.");
      }
    } else {
      if (response.status === 401) throw new Error("401_UNAUTHORIZED");
      if (response.status === 404) throw new Error("404_NOT_FOUND");
      if (!response.ok) throw new Error(`Server error: ${response.status}`);

      throw new Error("Invalid response format from server.");
    }

    if (!response.ok) {
      if (response.status === 401) throw new Error("401_UNAUTHORIZED");
      if (response.status === 404) throw new Error("404_NOT_FOUND");

      throw new Error(result.error || "An unexpected error occurred.");
    }

    return result.data;
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      (error.message === "Network request failed" || error.name === "TypeError")
    ) {
      throw new Error("Network unavailable. Please check your connection.");
    }
    throw error;
  }
}

// Safely convert local file URIs to genuine React Native Blobs using Expo's modern File API
async function uriToBlob(uri: string, mimeType: string): Promise<Blob> {
  try {
    const file = new File(uri);
    const arrayBuffer = await file.arrayBuffer();
    return new Blob([arrayBuffer], { type: mimeType });
  } catch (error: any) {
    throw new Error(`Unable to read local file: ${error.message || uri}`);
  }
}

export const api = {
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

    const ext = filename.split(".").pop()?.toLowerCase();
    let mimeType = "image/jpeg";
    if (ext === "png") {
      mimeType = "image/png";
    }

    const blob = await uriToBlob(photoUri, mimeType);

    const formData = new FormData();
    formData.append("selfie", blob, filename);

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

    const ext = filename.split(".").pop()?.toLowerCase();
    let mimeType = "image/jpeg";
    if (ext === "png") {
      mimeType = "image/png";
    } else if (ext === "pdf") {
      mimeType = "application/pdf";
    }

    const blob = await uriToBlob(fileUri, mimeType);

    const formData = new FormData();
    formData.append("document", blob, filename);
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
};