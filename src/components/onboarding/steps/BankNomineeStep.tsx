import React, { useRef, useState, useEffect } from "react";
import { View, TextInput, ActivityIndicator, Text } from "react-native";
import { Input, SearchableDropdown } from "../../index";
import { FormSection } from "../FormSection";
import { EmployeeFormData } from "../../../types/EmployeeForm";
import { api } from "../../../api/apiClient";
import { colors, spacing, typography } from "../../../theme";

interface StepProps {
  formData: EmployeeFormData;
  updateField: (field: keyof EmployeeFormData, value: string) => void;
  errors: Partial<Record<keyof EmployeeFormData | string, string>>;
}

export const BankNomineeStep = React.memo(function BankNomineeStep({
  formData,
  updateField,
  errors,
}: StepProps) {
  const accNumRef = useRef<TextInput>(null);
  const ifscRef = useRef<TextInput>(null);
  const micrRef = useRef<TextInput>(null);

  const [banks, setBanks] = useState<{ label: string; value: string }[]>([]);
  const [loadingBanks, setLoadingBanks] = useState(true);
  const [bankError, setBankError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;
    api
      .getBanks()
      .then((data: any[]) => {
        if (isActive) {
          // Normalize, deduplicate, and alphabetically sort the bank names
          const uniqueBanks = [
            ...new Set(data.map((b) => b.name.toUpperCase())),
          ].sort((a, b) => a.localeCompare(b));
          setBanks(uniqueBanks.map((name) => ({ label: name, value: name })));
          setLoadingBanks(false);
        }
      })
      .catch((err) => {
        console.error("Bank Fetch Error:", err);
        if (isActive) {
          setBankError(err.message);
          setLoadingBanks(false);
        }
      });
    return () => {
      isActive = false;
    };
  }, []);

  return (
    <View>
      <FormSection title="Bank Details">
        <Input
          label="Account Holder Name"
          value={formData.accountHolderName}
          error={errors.accountHolderName}
          onChangeText={(text) => updateField("accountHolderName", text)}
          autoCapitalize="characters"
          returnKeyType="done"
        />

        {loadingBanks ? (
          <ActivityIndicator
            size="small"
            color={colors.primary}
            style={{ alignSelf: "flex-start", marginBottom: spacing.md }}
          />
        ) : bankError ? (
          <Text
            style={{
              color: colors.error,
              fontSize: typography.fontSize.sm,
              marginBottom: spacing.md,
            }}
          >
            Error: {bankError}. Check connection or contact Admin.
          </Text>
        ) : banks.length > 0 ? (
          <SearchableDropdown
            label="Bank Name"
            placeholder="Select Bank"
            value={formData.bankName}
            error={errors.bankName}
            options={banks}
            onSelect={(val) => updateField("bankName", val)}
          />
        ) : (
          <Text
            style={{
              color: colors.error,
              fontSize: typography.fontSize.sm,
              marginBottom: spacing.md,
            }}
          >
            No banks available. Please contact Admin.
          </Text>
        )}

        <Input
          ref={accNumRef}
          label="Account Number"
          value={formData.accountNumber}
          error={errors.accountNumber}
          onChangeText={(text) => updateField("accountNumber", text)}
          returnKeyType="next"
          onSubmitEditing={() => ifscRef.current?.focus()}
          keyboardType="default"
          submitBehavior="submit"
        />

        <Input
          ref={ifscRef}
          label="IFSC Code"
          value={formData.ifscCode}
          error={errors.ifscCode}
          onChangeText={(text) => updateField("ifscCode", text.toUpperCase())}
          returnKeyType="next"
          onSubmitEditing={() => micrRef.current?.focus()}
          autoCapitalize="characters"
          submitBehavior="submit"
        />

        <Input
          ref={micrRef}
          label="MICR Code"
          value={formData.micrCode}
          error={errors.micrCode}
          onChangeText={(text) => updateField("micrCode", text)}
          returnKeyType="done"
          keyboardType="default"
        />
      </FormSection>

      <FormSection title="Nominee Details">
        <Input
          label="Nominee Name"
          value={formData.nomineeName}
          error={errors.nomineeName}
          onChangeText={(text) => updateField("nomineeName", text)}
          autoCapitalize="characters"
        />

        <Input
          label="Relationship"
          value={formData.nomineeRelation}
          error={errors.nomineeRelation}
          onChangeText={(text) => updateField("nomineeRelation", text)}
          autoCapitalize="characters"
        />
        <Input
          label="Mobile Number"
          value={formData.nomineeMobile}
          error={errors.nomineeMobile}
          onChangeText={(text) =>
            updateField(
              "nomineeMobile",
              text.replace(/\D/g, "").substring(0, 10),
            )
          }
          keyboardType="number-pad"
          maxLength={10}
        />
      </FormSection>
    </View>
  );
});