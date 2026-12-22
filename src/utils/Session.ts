import AsyncStorage from '@react-native-async-storage/async-storage';

const SESSION_KEY = '@employee_session';
const listeners = new Set<(session: EmployeeSession | null) => void>();
const notify = (session: EmployeeSession | null) => listeners.forEach(listener => listener(session));

export interface EmployeeSession {
  employeeId: string;
  userId: string; // Updated from mobile to userId
  token: string;
}

export const Session = {
  subscribe(listener: (session: EmployeeSession | null) => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  saveEmployeeSession: async (session: EmployeeSession) => {
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
    notify(session);
  },
  getEmployeeSession: async (): Promise<EmployeeSession | null> => {
    const data = await AsyncStorage.getItem(SESSION_KEY);
    return data ? JSON.parse(data) : null;
  },
  clearEmployeeSession: async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    notify(null);
  }
};