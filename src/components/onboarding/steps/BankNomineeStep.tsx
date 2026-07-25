import React, { useRef } from "react";
import { View, TextInput } from "react-native";
import { Input } from "../../index";
import { FormSection } from "../FormSection";
import { EmployeeFormData } from "../../../types/EmployeeForm";

interface StepProps {
  formData: EmployeeFormData;
  updateField: (field: keyof EmployeeFormData, value: string) => void;
  errors: Partial<Record<keyof EmployeeFormData | string, string>>;
}

export const BankNomineeStep = React.memo(function BankNomineeStep({ formData, updateField, errors }: StepProps) {
  const bankNameRef = useRef<TextInput>(null);
  const accNumRef = useRef<TextInput>(null);
  const ifscRef = useRef<TextInput>(null);
  const micrRef = useRef<TextInput>(null);

  return (
    <View>
      <FormSection title="Bank Details">
        <Input
          label="Account Holder Name"
          value={formData.accountHolderName}
          error={errors.accountHolderName}
          onChangeText={(text) => updateField("accountHolderName", text)}
          returnKeyType="next"
          onSubmitEditing={() => bankNameRef.current?.focus()}
          submitBehavior="submit"
        />

        <Input
          ref={bankNameRef}
          label="Bank Name"
          value={formData.bankName}
          error={errors.bankName}
          onChangeText={(text) => updateField("bankName", text)}
          returnKeyType="next"
          onSubmitEditing={() => accNumRef.current?.focus()}
          submitBehavior="submit"
        />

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
        />
        <Input
          label="Relationship"
          value={formData.nomineeRelation}
          error={errors.nomineeRelation}
          onChangeText={(text) => updateField("nomineeRelation", text)}
        />
        <Input
          label="Mobile Number"
          value={formData.nomineeMobile}
          error={errors.nomineeMobile}
          onChangeText={(text) => updateField("nomineeMobile", text.replace(/\D/g, '').substring(0, 10))}
          keyboardType="number-pad"
          maxLength={10}
        />
      </FormSection>
    </View>
  );
});