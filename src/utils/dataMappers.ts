import type { OnboardingData } from '../context/OnboardingContext';

export const mapBloodGroup = (bg: string): string => {
  const map: Record<string, string> = {
    "A+": "A_POSITIVE", "A-": "A_NEGATIVE", 
    "B+": "B_POSITIVE", "B-": "B_NEGATIVE",
    "AB+": "AB_POSITIVE", "AB-": "AB_NEGATIVE", 
    "O+": "O_POSITIVE", "O-": "O_NEGATIVE",
    "Unavailable": "UNAVAILABLE"
  };
  return map[bg] || "UNAVAILABLE"; 
};

export const mapBloodGroupFromBackend = (bg: string): string => {
  const map: Record<string, string> = {
    "A_POSITIVE": "A+", "A_NEGATIVE": "A-", 
    "B_POSITIVE": "B+", "B_NEGATIVE": "B-",
    "AB_POSITIVE": "AB+", "AB_NEGATIVE": "AB-", 
    "O_POSITIVE": "O+", "O_NEGATIVE": "O-",
    "UNAVAILABLE": "Unavailable"
  };
  return map[bg] || bg;
};

export const mapEducationToBackend = (edu: string): string => {
  const map: Record<string, string> = {
    "Illiterate": "ILLITERATE", "Primary": "PRIMARY", "Secondary": "SECONDARY",
    "Higher Secondary": "HIGHER_SECONDARY", "ITI": "ITI", "Diploma": "DIPLOMA",
    "Graduate": "GRADUATE", "Post Graduate": "POST_GRADUATE", "Doctorate": "DOCTORATE",
    "Other": "OTHER"
  };
  return map[edu] || "OTHER";
};

export const mapEducationFromBackend = (edu: string): string => {
  const map: Record<string, string> = {
    "ILLITERATE": "Illiterate", "PRIMARY": "Primary", "SECONDARY": "Secondary",
    "HIGHER_SECONDARY": "Higher Secondary", "ITI": "ITI", "DIPLOMA": "Diploma",
    "GRADUATE": "Graduate", "POST_GRADUATE": "Post Graduate", "DOCTORATE": "Doctorate",
    "OTHER": "Other"
  };
  return map[edu] || "Other";
};

export const mapMaritalStatusToBackend = (status: string): string => {
  const map: Record<string, string> = {
    "Single": "SINGLE", 
    "Married": "MARRIED", 
    "Divorced": "DIVORCED",
    "Widowed": "WIDOWED"
  };
  return map[status] || "SINGLE";
};

export const mapMaritalStatusFromBackend = (status: string): string => {
  const map: Record<string, string> = {
    "SINGLE": "Single", 
    "MARRIED": "Married", 
    "DIVORCED": "Divorced",
    "WIDOWED": "Widowed"
  };
  return map[status] || "Single";
};

export const parseDateString = (dateStr: string): string => {
  const [day, month, year] = dateStr.split('/');
  return new Date(`${year}-${month}-${day}T00:00:00.000Z`).toISOString();
};

export const formatDateForForm = (isoString: string): string => {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return isoString;
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

export const mapEmployeeData = (data: Pick<OnboardingData, "employment" | "personal" | "identity" | "address" | "bank" | "nominee" | "emergencyContact">) => {
  return {
    unit: data.employment.unit, 
    firstName: data.personal.firstName.toUpperCase(),
    surname: data.personal.surname.toUpperCase(),
    fatherName: data.personal.fatherName.toUpperCase(),
    motherName: data.personal.motherName ? data.personal.motherName.toUpperCase() : null,
    husbandName: data.personal.husbandName ? data.personal.husbandName.toUpperCase() : null,
    gender: data.personal.gender.toUpperCase(),
    bloodGroup: mapBloodGroup(data.personal.bloodGroup),
    maritalStatus: mapMaritalStatusToBackend(data.personal.maritalStatus),
    education: mapEducationToBackend(data.personal.highestEducation),
    dateOfBirth: parseDateString(data.personal.dob),
    joiningDate: parseDateString(data.employment.joiningDate),
    mobile: data.personal.mobile,
    
    // FIX: Safely trim Aadhaar and ensure empty PANs are strictly null
    aadhaar: data.identity.aadhaar && data.identity.aadhaar.trim() !== '' ? data.identity.aadhaar.trim() : null,
    pan: data.identity.pan && data.identity.pan.trim() !== '' ? data.identity.pan.trim().toUpperCase() : null,
    
    uan: data.identity.uan || null,
    esic: data.identity.esic || null,
    drivingLicence: data.identity.drivingLicence ? data.identity.drivingLicence.toUpperCase() : null,
    permanentAddress: data.address.permanent.toUpperCase(),
    currentAddress: data.address.current.toUpperCase(),
    city: data.address.city.toUpperCase(),
    state: data.address.state.toUpperCase(),
    pinCode: data.address.pinCode,
    permanentPoliceStation: data.address.permanentPoliceStation ? data.address.permanentPoliceStation.toUpperCase() : null, 
    currentCity: data.address.currentCity ? data.address.currentCity.toUpperCase() : null,                       
    currentState: data.address.currentState ? data.address.currentState.toUpperCase() : null,                     
    currentPinCode: data.address.currentPinCode || null,                 
    accountHolderName: data.bank.accountHolderName.toUpperCase(), 
    bankName: data.bank.bankName.toUpperCase(),
    accountNumber: data.bank.accountNumber,
    ifsc: data.bank.ifsc.toUpperCase(),
    branch: null, 
    micr: data.bank.micr || null,
    emergencyName: data.emergencyContact.name.toUpperCase(),
    emergencyRelation: data.emergencyContact.relation.toUpperCase(),
    emergencyPhone: data.emergencyContact.mobile,

    nomineeName: data.nominee.name.toUpperCase(),
    nomineeRelation: data.nominee.relation.toUpperCase(),
    nomineeMobile: data.nominee.mobile,
  };
};

export const mapDocumentType = (id: string): string => {
  const map: Record<string, string> = {
    aadhaar: 'AADHAAR',
    pan: 'PAN',
    driving: 'DRIVING_LICENSE',
    bank: 'BANK_PASSBOOK',
    education: 'EDUCATION',
    voter: 'VOTER_ID',
    discharge: 'DISCHARGE_BOOK',
    others: 'OTHER',
    forms: 'FORM',
  };
  return map[id] || 'AADHAAR';
};

export function formToOnboarding(formData: import("../types/EmployeeForm").EmployeeFormData) {
  return {
      employment: {
        joiningDate: formData.dateOfJoining,
        unit: formData.unitSite,
      },
      personal: {
        firstName: formData.firstName,
        surname: formData.surname,
        fatherName: formData.fatherName,
        husbandName: formData.husbandName,
        motherName: formData.motherName,
        gender: formData.gender,
        dob: formData.dateOfBirth,
        mobile: formData.mobileNumber,
        bloodGroup: formData.bloodGroup,
        maritalStatus: formData.maritalStatus,
        highestEducation: formData.highestEducation,
      },
      identity: {
        aadhaar: formData.aadhaarNumber,
        pan: formData.panNumber,
        uan: formData.uanNumber,
        esic: formData.esicNumber,
        drivingLicence: formData.drivingLicence,
      },
      address: {
        permanent: formData.permanentAddress,
        current: formData.currentAddress,
        city: formData.city,
        state: formData.state,
        pinCode: formData.pinCode,
        permanentPoliceStation: formData.permanentPoliceStation,
        currentCity: formData.currentCity,
        currentState: formData.currentState,
        currentPinCode: formData.currentPinCode,
      },
      bank: {
        bankName: formData.bankName,
        accountHolderName: formData.accountHolderName,
        accountNumber: formData.accountNumber,
        ifsc: formData.ifscCode,
        micr: formData.micrCode,
      },
      nominee: {
        name: formData.nomineeName,
        relation: formData.nomineeRelation,
        mobile: formData.nomineeMobile,
      },
      emergencyContact: {
        name: formData.em1Name,
        relation: formData.em1Relation,
        mobile: formData.em1Mobile,
      },
  };
}
