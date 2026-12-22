import {
  formatDateForForm,
  mapBloodGroupFromBackend,
  mapEducationFromBackend,
  mapMaritalStatusFromBackend,
} from "./dataMappers";
import { OnboardingData } from "../context/OnboardingContext";
import { api } from "../api/apiClient";
import { Href, useRouter } from "expo-router";

export const startEditingApplication = async (
  profile: any,
  updateData: (newData: Partial<OnboardingData>) => void,
  router: ReturnType<typeof useRouter>,
  ownerId: string,
) => {
  const correction = await api.correctionInfo(ownerId, profile.id);
  if (correction.current) {
    updateData({isEditMode: true, editEmployeeId: profile.id, registrationSubmissionId: correction.current.id, documentsState: [], selfieUri: null});
    router.push({pathname: "/(onboarding)/new-guard/resume", params: {id: correction.current.id, mode: "correction"}});
    return;
  }
  if (profile.updatedAt && new Date(profile.updatedAt).toISOString() !== correction.employeeUpdatedAt) {
    throw new Error("Application changed. Refresh and reopen it.");
  }
  updateData({
    isEditMode: true,
    registrationSubmissionId: undefined,
    documentsState: [],
    correctionRevision: correction.revision,
    blockedCorrectionSlots: correction.blockedSlots,
    uncertainCorrectionTypes: correction.uncertainTypes,
    legacyAadhaarComplete: correction.legacyAadhaarComplete,
    editEmployeeId: profile.id,
    employment: {
      joiningDate: formatDateForForm(profile.joiningDate),
      unit: profile.unit || "",
    },
    personal: {
      firstName: profile.firstName || "",
      surname: profile.surname || "",
      fatherName: profile.fatherName || "",
      motherName: profile.motherName || "",
      husbandName: profile.husbandName || "",
      gender:
        profile.gender === "FEMALE"
          ? "Female"
          : profile.gender === "OTHER"
            ? "Other"
            : "Male",
      dob: formatDateForForm(profile.dateOfBirth || ""),
      mobile: profile.mobile || "",
      bloodGroup: mapBloodGroupFromBackend(profile.bloodGroup),
      maritalStatus: mapMaritalStatusFromBackend(profile.maritalStatus),
      highestEducation: mapEducationFromBackend(profile.education),
    },
    identity: {
      aadhaar: profile.aadhaar || "",
      pan: profile.pan || "",
      uan: profile.uan || "",
      esic: profile.esic || "",
      drivingLicence: profile.drivingLicence || "",
    },
    address: {
      permanent: profile.permanentAddress || "",
      current: profile.currentAddress || "",
      city: profile.city || "",
      state: profile.state || "",
      pinCode: profile.pinCode || "",
      permanentPoliceStation: profile.permanentPoliceStation || "",
      currentCity: profile.currentCity || "",
      currentState: profile.currentState || "",
      currentPinCode: profile.currentPinCode || "",
    },
    bank: {
      accountHolderName: profile.accountHolderName || "",
      bankName: profile.bankName || "",
      accountNumber: profile.accountNumber || "",
      ifsc: profile.ifsc || "",
      micr: profile.micr || "",
    },
    nominee: {
      name: profile.nomineeName || "",
      relation: profile.nomineeRelation || "",
      mobile: profile.nomineeMobile || "",
    },
    emergencyContact: {
      name: profile.emergencyName || "",
      relation: profile.emergencyRelation || "",
      mobile: profile.emergencyPhone || "",
    },
    selfieUri: profile.selfieUrl || profile.selfieFilename ? "EXISTING" : null,
    existingDocuments: correction.existingSlots,
  });

  router.push("/(onboarding)/new-guard/employee-details" as Href);
};