import {
  formatDateForForm,
  mapBloodGroupFromBackend,
  mapEducationFromBackend,
  mapMaritalStatusFromBackend,
} from "./dataMappers";
import { OnboardingData } from "../context/OnboardingContext";
import { Href, useRouter } from "expo-router";

export const startEditingApplication = (
  profile: any,
  updateData: (newData: Partial<OnboardingData>) => void,
  router: ReturnType<typeof useRouter>,
) => {
  updateData({
    isEditMode: true,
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
    existingDocuments: profile.documents?.map((d: any) => d.type) || [],
  });

  router.push("/(onboarding)/new-guard/employee-details" as Href);
};