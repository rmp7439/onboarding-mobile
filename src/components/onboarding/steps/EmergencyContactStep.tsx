import React, { useRef, useState, useEffect } from "react";
import { View, TextInput, Switch, Text, StyleSheet } from "react-native";
import { Input } from "../../index";
import { FormSection } from "../FormSection";
import { EmployeeFormData } from "../../../types/EmployeeForm";
import { colors, spacing, typography } from "../../../theme";

interface StepProps {
  formData: EmployeeFormData;
  updateField: (field: keyof EmployeeFormData, value: string) => void;
  errors: Partial<Record<keyof EmployeeFormData | string, string>>;
}

export function EmergencyContactStep({
  formData,
  updateField,
  errors,
}: StepProps) {
  const relationRef = useRef<TextInput>(null);
  const mobileRef = useRef<TextInput>(null);
  const [isSameAsNominee, setIsSameAsNominee] = useState(false);

  // Initialize toggle state for existing/edit applications
  useEffect(() => {
    if (
      formData.em1Name &&
      formData.em1Name === formData.nomineeName &&
      formData.em1Relation === formData.nomineeRelation &&
      formData.em1Mobile === formData.nomineeMobile
    ) {
      setIsSameAsNominee(true);
    }
  }, []);

  // Synchronize values if nominee fields change while toggle is ON
  useEffect(() => {
    if (isSameAsNominee) {
      updateField("em1Name", formData.nomineeName);
      updateField("em1Relation", formData.nomineeRelation);
      updateField("em1Mobile", formData.nomineeMobile);
    }
  }, [formData.nomineeName, formData.nomineeRelation, formData.nomineeMobile, isSameAsNominee]);

  const toggleSameAsNominee = (value: boolean) => {
    setIsSameAsNominee(value);
    if (value) {
      updateField("em1Name", formData.nomineeName);
      updateField("em1Relation", formData.nomineeRelation);
      updateField("em1Mobile", formData.nomineeMobile);
    } else {
      updateField("em1Name", "");
      updateField("em1Relation", "");
      updateField("em1Mobile", "");
    }
  };

  return (
    <View>
      <FormSection title="Emergency Contact">
        <View style={styles.switchContainer}>
          <Text style={styles.switchLabel}>Same as Nominee</Text>
          <Switch
            value={isSameAsNominee}
            onValueChange={toggleSameAsNominee}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        </View>

        <Input
          label="Name"
          value={formData.em1Name}
          error={errors.em1Name}
          onChangeText={(text) => updateField("em1Name", text)}
          autoCapitalize="characters"
          returnKeyType="next"
          onSubmitEditing={() => relationRef.current?.focus()}
          submitBehavior="submit"
          editable={!isSameAsNominee}
        />
        <Input
          ref={relationRef}
          label="Relationship"
          value={formData.em1Relation}
          error={errors.em1Relation}
          onChangeText={(text) => updateField("em1Relation", text)}
          autoCapitalize="characters"
          returnKeyType="next"
          onSubmitEditing={() => mobileRef.current?.focus()}
          submitBehavior="submit"
          editable={!isSameAsNominee}
        />
        <Input
          ref={mobileRef}
          label="Mobile Number"
          value={formData.em1Mobile}
          error={errors.em1Mobile}
          onChangeText={(text) =>
            updateField("em1Mobile", text.replace(/\D/g, "").substring(0, 10))
          }
          keyboardType="number-pad"
          maxLength={10}
          returnKeyType="done"
          editable={!isSameAsNominee}
        />
      </FormSection>
    </View>
  );
}

const styles = StyleSheet.create({
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  switchLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.text,
    fontWeight: typography.fontWeight.medium,
  }
});