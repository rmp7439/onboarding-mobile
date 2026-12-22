import { createContext, useContext, useState, ReactNode } from "react";

export interface EmergencyContact {
  name: string;
  relation: string;
  mobile: string;
}

export interface NomineeData {
  name: string;
  relation: string;
  mobile: string;
}

export interface DocumentSlotState {
  id: string;
  label: string;
  uri: string | null;
  filename: string | null;
}

export interface DocumentGroupState {
  id: string;
  title: string;
  required: boolean;
  slots: DocumentSlotState[];
}

export type UpdateForOption = "Bank Details" | "Mobile Number" | "Aadhar Details" | "Other Updates" | "";

export interface UpdationData {
  employeeCode: string;
  firstName: string;
  surname: string;
  fatherName: string;
  updateFor: UpdateForOption;
  bank: {
    accountHolderName: string;
    bankName: string;
    accountNumber: string;
    ifsc: string;
    micr: string;
  };
  bankDocumentUri: string | null;
  bankDocumentFilename: string | null;
  mobile: {
    mobile: string;
  };
  aadhaar: {
    aadhaar: string;
    nameAsPerAadhaar: string;
    dob: string;
    address: string;
    frontUri: string | null;
    frontFilename: string | null;
    backUri: string | null;
    backFilename: string | null;
  };
  other: {
    description: string;
    documents: {
      uri: string | null;
      filename: string | null;
    }[];
  };
}

export interface OnboardingData {
  registrationSubmissionId?: string;
  isEditMode: boolean;
  editEmployeeId: string | null;
  existingDocuments: string[];
  correctionRevision?: string;
  blockedCorrectionSlots?: string[];
  uncertainCorrectionTypes?: string[];
  legacyAadhaarComplete?: boolean;
  unitConfig: { requiredFields: string[] };

  employment: { joiningDate: string; unit: string };
  personal: {
    firstName: string;
    surname: string;
    fatherName: string;
    motherName: string;
    husbandName: string;
    gender: string;
    dob: string;
    mobile: string;
    bloodGroup: string;
    maritalStatus: string;
    highestEducation: string;
  };
  identity: {
    aadhaar: string;
    pan: string;
    uan: string;
    esic: string;
    drivingLicence: string;
  };
  address: {
    permanent: string;
    current: string;
    city: string;
    state: string;
    pinCode: string;
    permanentPoliceStation: string;
    currentCity: string;
    currentState: string;
    currentPinCode: string;
  };
  bank: {
    accountHolderName: string;
    bankName: string;
    accountNumber: string;
    ifsc: string;
    micr: string;
  };
  emergencyContact: EmergencyContact;
  nominee: NomineeData;

  selfieUri: string | null;
  uploadedDocuments: string[];
  documentsState: DocumentGroupState[];
  
  // Isolated state for "Register for Updation" flow
  updationData: UpdationData;
}

interface OnboardingContextType {
  data: OnboardingData;
  ownerId: string;
  updateData: (newData: Partial<OnboardingData>) => void;
  resetData: () => void;
}

const INITIAL_DATA: OnboardingData = {
  isEditMode: false,
  editEmployeeId: null,
  existingDocuments: [],
  unitConfig: { requiredFields: [] },

  employment: { joiningDate: "", unit: "" },
  personal: {
    firstName: "",
    surname: "",
    fatherName: "",
    motherName: "",
    husbandName: "",
    gender: "",
    dob: "",
    mobile: "",
    bloodGroup: "",
    maritalStatus: "",
    highestEducation: "",
  },
  identity: { aadhaar: "", pan: "", uan: "", esic: "", drivingLicence: "" },
  address: {
    permanent: "",
    current: "",
    city: "",
    state: "",
    pinCode: "",
    permanentPoliceStation: "",
    currentCity: "",
    currentState: "",
    currentPinCode: "",
  },
  bank: {
    accountHolderName: "",
    bankName: "",
    accountNumber: "",
    ifsc: "",
    micr: "",
  },
  emergencyContact: { name: "", relation: "", mobile: "" },
  nominee: { name: "", relation: "", mobile: "" },

  selfieUri: null,
  uploadedDocuments: [],
  documentsState: [],

  updationData: {
    employeeCode: "",
    firstName: "",
    surname: "",
    fatherName: "",
    updateFor: "",
    bank: {
      accountHolderName: "",
      bankName: "",
      accountNumber: "",
      ifsc: "",
      micr: "",
    },
    bankDocumentUri: null,
    bankDocumentFilename: null,
    mobile: { mobile: "" },
    aadhaar: { aadhaar: "", nameAsPerAadhaar: "", dob: "", address: "", frontUri: null, frontFilename: null, backUri: null, backFilename: null },
    other: { description: "", documents: Array(5).fill({ uri: null, filename: null }) },
  }
};

const OnboardingContext = createContext<OnboardingContextType | undefined>(
  undefined,
);

export function OnboardingProvider({ children, ownerId }: { children: ReactNode; ownerId: string }) {
  const [data, setData] = useState<OnboardingData>(INITIAL_DATA);

  const updateData = (newData: Partial<OnboardingData>) => {
    setData((prev) => ({ ...prev, ...newData }));
  };

  const resetData = () => {
    setData(INITIAL_DATA);
  };

  return (
    <OnboardingContext.Provider value={{ data, ownerId, updateData, resetData }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (context === undefined) {
    throw new Error("useOnboarding must be used within an OnboardingProvider");
  }
  return context;
}