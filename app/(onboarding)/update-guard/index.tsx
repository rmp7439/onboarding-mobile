import { useState, useRef } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  Keyboard,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Screen,
  Card,
  SectionTitle,
  Button,
  Input,
  SearchableDropdown,
} from "../../../src/components";
import { colors, spacing } from "../../../src/theme";
import { lightImpact, warning } from "../../../src/utils/haptics";
import {
  useOnboarding,
  UpdateForOption,
} from "../../../src/context/OnboardingContext";

const UPDATE_OPTIONS = [
  { label: "Bank Details", value: "Bank Details" },
  { label: "Mobile Number", value: "Mobile Number" },
  { label: "Aadhar Details", value: "Aadhar Details" },
  { label: "Other Updates", value: "Other Updates" },
];

export default function UpdateEmployeeScreen() {
  const router = useRouter();
  const { data, updateData } = useOnboarding();
  const updationData = data.updationData;

  const [formData, setFormData] = useState({
    employeeCode: updationData.employeeCode,
    firstName: updationData.firstName,
    surname: updationData.surname,
    fatherName: updationData.fatherName,
    updateFor: updationData.updateFor,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const firstNameRef = useRef<TextInput>(null);
  const surnameRef = useRef<TextInput>(null);
  const fatherNameRef = useRef<TextInput>(null);

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleContinue = () => {
    Keyboard.dismiss();
    const newErrors: Record<string, string> = {};
    let isValid = true;

    if (!formData.employeeCode.trim()) {
      newErrors.employeeCode = "Required";
      isValid = false;
    }
    if (!formData.firstName.trim()) {
      newErrors.firstName = "Required";
      isValid = false;
    }
    if (!formData.surname.trim()) {
      newErrors.surname = "Required";
      isValid = false;
    }
    if (!formData.fatherName.trim()) {
      newErrors.fatherName = "Required";
      isValid = false;
    }
    if (!formData.updateFor) {
      newErrors.updateFor = "Required";
      isValid = false;
    }

    if (!isValid) {
      setErrors(newErrors);
      warning();
      return;
    }

    lightImpact();

    // Baseline empty state to wipe branches the user is NOT selecting
    const resetData = {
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
      aadhaar: {
        aadhaar: "",
        nameAsPerAadhaar: "",
        dob: "",
        address: "",
        frontUri: null,
        frontFilename: null,
        backUri: null,
        backFilename: null,
      },
      other: { 
        description: "", 
        documents: Array(5).fill({ uri: null, filename: null }) 
      },
    };

    // Keep data ONLY for the currently selected update type
    const branchData = {
      bank:
        formData.updateFor === "Bank Details"
          ? updationData.bank
          : resetData.bank,
      bankDocumentUri:
        formData.updateFor === "Bank Details"
          ? updationData.bankDocumentUri
          : resetData.bankDocumentUri,
      bankDocumentFilename:
        formData.updateFor === "Bank Details"
          ? updationData.bankDocumentFilename
          : resetData.bankDocumentFilename,
      mobile:
        formData.updateFor === "Mobile Number"
          ? updationData.mobile
          : resetData.mobile,
      aadhaar:
        formData.updateFor === "Aadhar Details"
          ? updationData.aadhaar
          : resetData.aadhaar,
      other:
        formData.updateFor === "Other Updates"
          ? updationData.other
          : resetData.other,
    };

    // Preserve the inputs securely to context for the preview screen
    updateData({
      updationData: {
        ...updationData,
        ...formData,
        ...branchData,
      },
    });

    // Navigate cleanly using absolute Expo Router paths
    if (formData.updateFor === "Bank Details") {
      router.push("/(onboarding)/update-guard/bank");
    } else if (formData.updateFor === "Mobile Number") {
      router.push("/(onboarding)/update-guard/mobile");
    } else if (formData.updateFor === "Aadhar Details") {
      router.push("/(onboarding)/update-guard/aadhaar");
    } else if (formData.updateFor === "Other Updates") {
      router.push("/(onboarding)/update-guard/other");
    }
  };

  return (
    <Screen style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <SectionTitle
          title="Register for Updation"
          subtitle="Enter employee details and select what needs to be updated."
          style={styles.header}
        />

        <Card style={styles.card}>
          <Input
            label="Employee Code"
            value={formData.employeeCode}
            error={errors.employeeCode}
            onChangeText={(text) =>
              updateField("employeeCode", text.replace(/[^A-Za-z0-9]/g, "").toUpperCase())
            }
            autoCapitalize="characters"
            returnKeyType="next"
            onSubmitEditing={() => firstNameRef.current?.focus()}
            submitBehavior="submit"
          />

          <Input
            ref={firstNameRef}
            label="First Name"
            value={formData.firstName}
            error={errors.firstName}
            onChangeText={(text) =>
              updateField("firstName", text.toUpperCase())
            }
            autoCapitalize="characters"
            returnKeyType="next"
            onSubmitEditing={() => surnameRef.current?.focus()}
            submitBehavior="submit"
          />

          <Input
            ref={surnameRef}
            label="Surname"
            value={formData.surname}
            error={errors.surname}
            onChangeText={(text) => updateField("surname", text.toUpperCase())}
            autoCapitalize="characters"
            returnKeyType="next"
            onSubmitEditing={() => fatherNameRef.current?.focus()}
            submitBehavior="submit"
          />

          <Input
            ref={fatherNameRef}
            label="Father Name"
            value={formData.fatherName}
            error={errors.fatherName}
            onChangeText={(text) =>
              updateField("fatherName", text.toUpperCase())
            }
            autoCapitalize="characters"
            returnKeyType="done"
          />

          <SearchableDropdown
            label="Update For"
            value={formData.updateFor}
            error={errors.updateFor}
            options={UPDATE_OPTIONS}
            onSelect={(val) => updateField("updateFor", val as UpdateForOption)}
            placeholder="Select Update Type"
          />
        </Card>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Continue"
          onPress={handleContinue}
          style={styles.fullButton}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: spacing.xl },
  header: { marginBottom: spacing.md },
  card: { padding: spacing.md, marginBottom: spacing.md },
  footer: {
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  fullButton: { width: "100%" },
});